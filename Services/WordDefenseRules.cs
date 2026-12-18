namespace KidsGameLauncher.Services;

/// <summary>A spelling workbench feeds a separate, permanent tactical map.</summary>
public sealed class WordDefenseRules
{
    public const int Width = 7, Height = 6, WaveCount = 5, RackLimit = 14;
    public enum Difficulty { Easy, Builder, Challenge }
    public enum Stage { Planning, Defending, Won, Lost }
    public enum Terrain { Grass, Road, Rock, Ore, Gate, Entrance }
    public enum Role { Noun, Adjective, Verb, Adverb }
    public enum Job { Arrow, Guard, Splash, Mine, Strong, Frosty, Quick }
    public enum Metal { Silver, Gold, Platinum }
    public readonly record struct Tile(int X, int Y)
    {
        public int Distance(Tile other) => Math.Abs(X - other.X) + Math.Abs(Y - other.Y);
    }
    public sealed record WordCard(string Word, Role Role, Job Job, string Meaning, int Damage = 0, int Range = 0, int Delay = 0, int Impact = 0)
    {
        public bool IsStructure => Role == Role.Noun || Job == Job.Mine;
    }
    public sealed class Structure(WordCard card, Tile at)
    {
        public WordCard Card { get; } = card;
        public Tile At { get; } = at;
        public WordCard? Modifier { get; internal set; }
        public bool Gilded { get; internal set; }
        public bool Echo { get; internal set; }
        public string? Link { get; internal set; }
        public int LastShot { get; internal set; } = -100;
        internal int Cooldown;
        public int Range => Card.Range;
        public int Reload => Math.Max(1,Card.Delay-(Modifier is { Job: Job.Quick } quick ? quick.Impact : 0));
        public int Damage => Card.Job == Job.Mine ? 0 : Card.Damage + (Gilded ? 2 : 0) + (Link is null ? 0 : 3) + (Modifier is { Job: Job.Strong } strong ? strong.Impact : 0);
    }
    public sealed class Enemy(int id, int health, int speed, bool armored)
    {
        public int Id { get; } = id;
        public int Health { get; internal set; } = health;
        public int MaxHealth { get; } = health;
        public int Progress { get; internal set; }
        public int Slow { get; internal set; }
        public int Speed { get; } = speed;
        public bool Armored { get; } = armored;
    }

    private static readonly WordCard[] Catalog =
    [
        ..Nouns(Job.Arrow, 4, 3, 3, "Long reach", "ANT BEE BOW CAT DART DOG EAGLE HAWK KITE OWL RAVEN ROBIN SUN"),
        ..Nouns(Job.Guard, 8, 2, 4, "Heavy single hit", "ARM BEAR BOX BRICK CAMP CASTLE CAVE DEN FORT GATE HUT LION ROCK TENT TOWER WALL WOLF"),
        ..Nouns(Job.Splash, 5, 2, 4, "Hits a second nearby enemy", "ACORN APPLE BOAT CLOUD COMET DRAGON DRUM FROG MOON POND RAIN STAR STORM TOTEM TREE WAVE"),
        ..Nouns(Job.Mine, 0, 0, 0, "Collects metal after each wave; ore tiles pay extra", "AXE DRILL PICK SPADE"),
        new("DIG",Role.Verb,Job.Mine,"An action: dig for metal. Builds a miner."),
        new("STRONG",Role.Adjective,Job.Strong,"Describes the tower. Adds +3 damage.",Impact:3),
        new("BOLD",Role.Adjective,Job.Strong,"Describes the tower. Adds +2 damage.",Impact:2),
        new("HARD",Role.Adjective,Job.Strong,"Describes the tower. Adds +4 damage.",Impact:4),
        new("COLD",Role.Adjective,Job.Frosty,"Describes the tower. Slows enemies for 3 beats.",Impact:3),
        new("ICY",Role.Adjective,Job.Frosty,"Describes the tower. Slows enemies for 2 beats.",Impact:2),
        new("FROSTY",Role.Adjective,Job.Frosty,"Describes the tower. Slows enemies for 4 beats.",Impact:4),
        new("FAST",Role.Adverb,Job.Quick,"Fire fast: tells how the tower fires. Reloads 1 beat sooner.",Impact:1),
        new("QUICKLY",Role.Adverb,Job.Quick,"Fire quickly: tells how the tower fires. Reloads 2 beats sooner.",Impact:2)
    ];

    private static IEnumerable<WordCard> Nouns(Job job,int damage,int range,int delay,string meaning,string words) =>
        words.Split(' ').Select((word,i) => word switch
        {
            "CAT" => new(word,Role.Noun,job,"Quick paws. Steady ranged damage.",5,3,2),
            "ANT" => new(word,Role.Noun,job,"Short reach, but fires in quick bursts.",3,2,1),
            "TREE" => new(word,Role.Noun,job,"A sturdy splash tower that covers a bend.",6,2,4),
            "FORT" => new(word,Role.Noun,job,"A heavy hit with a slow reload.",12,2,5),
            "OWL" => new(word,Role.Noun,job,"Long sight for covering several trail tiles.",5,4,2),
            "BOAT" => new(word,Role.Noun,job,"Wide splash from a longer distance.",4,3,4),
            _ => new WordCard(word,Role.Noun,job,meaning,damage==0?0:damage+i%4,
                range==0?0:range+(i/4)%2,delay==0?0:delay+(i/8))
        });
    private static readonly string[][] Supply =
    [
        ["CAT", "ANT", "TREE", "BOW", "STAR", "FORT", "BOLD", "OWL", "DOG", "CAMP"],
        ["CAT", "ANT", "TREE", "DIG", "AXE", "FORT", "COLD", "STAR", "BOLD", "BOAT", "DRILL"],
        ["CAT", "ANT", "TREE", "DIG", "FAST", "AXE", "FORT", "COLD", "STAR", "QUICKLY", "STORM"]
    ];
    private static readonly HashSet<string> LinkWords = new(
        Catalog.Where(c=>c.Role==Role.Noun).Select(c=>c.Word).Concat(
            "ACE AGE AIR APE ARC ART ATE BAD BAG BAT BED BIG BIN BIT BOW BUS CAN CAP CAR CAT COW CUP CUT DAY DEW DIG DOT DRY EAR EAT EGG ELM END FAN FAR FIN FIT FLY FOG FOX FUN GEM GET GUM HAT HAY HEN HOT ICE INK JAM JAR JET KEY KIT LAP LAW LEAF LEG LID LOG LOW MAP MAT MIX MOP MUD NAP NET NEW NOD OAK OAR OAT ORE PAN PAW PEA PEN PET PIG PIN POT PUP RAG RAM RAN RAT RAW RAY RED RIP ROW RUB RUG RUN SAD SEA SEE SET SEW SHY SIP SIT SKY SUN TAB TAG TAP TEA TEN TIE TIN TOE TOP TOY TRY TUB VAN WAX WEB WET WIN WIT YAK ZIP ZOO FIRE FISH FROG PLAY SNOW WARM WIND WOOD WORD WORK".Split(' ')),
        StringComparer.Ordinal);

    private static readonly Tile[][] Routes =
    [
        [new(0,1),new(1,1),new(2,1),new(3,1),new(4,1),new(5,1),new(5,2),new(5,3),
         new(4,3),new(3,3),new(2,3),new(2,4),new(2,5),new(3,5),new(4,5),new(5,5),new(6,5)],
        [new(0,4),new(1,4),new(2,4),new(3,4),new(4,4),new(4,3),new(4,2),new(3,2),
         new(2,2),new(1,2),new(1,1),new(1,0),new(2,0),new(3,0),new(4,0),new(5,0),new(6,0)]
    ];
    private static readonly Tile[][] Ore = [[new(1,3),new(6,2)],[new(1,5),new(6,2)]];
    private static readonly Tile[][] Rocks = [[new(6,0),new(0,4),new(4,4)],[new(0,0),new(2,5),new(6,5)]];
    private readonly Dictionary<Tile, Structure> structures = [];
    private readonly List<Enemy> foes = [];
    private readonly List<char> rack = [];
    private readonly HashSet<string> discoveries = new(StringComparer.Ordinal);
    private readonly Random random;
    private readonly int map;
    private int pack, spawned, waveTick, nextEnemy, builtThisWave;
    public WordDefenseRules(Difficulty difficulty = Difficulty.Easy,int board = 0,Random? random = null)
    {
        Mode = difficulty;
        map = board % Routes.Length == 0 ? 0 : 1;
        this.random = random ?? Random.Shared;
        Hearts = difficulty switch {Difficulty.Easy=>9,Difficulty.Builder=>8,_=>7};
        Deal(10);
    }

    public Difficulty Mode { get; }
    public string MapName => map == 0 ? "Briar Crossing" : "Lantern Bend";
    public IReadOnlyList<Tile> Path => Array.AsReadOnly(Routes[map]);
    public IReadOnlyList<char> Rack => rack;
    public IReadOnlyList<Enemy> Enemies => foes;
    public IReadOnlyCollection<string> Links { get; private set; } = [];
    public Stage Phase { get; private set; }
    public int Hearts { get; private set; }
    public int Silver { get; private set; }
    public int Gold { get; private set; }
    public int Platinum { get; private set; }
    public int Score { get; private set; }
    public int WordsDiscovered => discoveries.Count;
    public int WavesCleared { get; private set; }
    public int Wave => Math.Min(WaveCount,WavesCleared+1);
    public int TickCount { get; private set; }
    public int RemainingBuilds => Math.Max(0,(Wave == 1 ? 4 : 3)-builtThisWave);
    public bool IsOver => Phase is Stage.Won or Stage.Lost;
    public bool CanStart => Phase == Stage.Planning && structures.Values.Any(t=>t.Damage>0);
    public int Planned => Wave + (Mode == Difficulty.Challenge ? 4 : 2);
    public int Miners => structures.Values.Count(s=>s.Card.Job==Job.Mine);
    public bool CanDraw => Phase == Stage.Planning && Silver > 0 && rack.Count <= RackLimit-2;
    public string LastPayout { get; private set; } = "";
    public Structure? At(Tile at) => structures.GetValueOrDefault(at);
    public Terrain Ground(Tile at) => at == Routes[map][0] ? Terrain.Entrance : at == Routes[map][^1] ? Terrain.Gate :
        Routes[map].Contains(at) ? Terrain.Road : Ore[map].Contains(at) ? Terrain.Ore : Rocks[map].Contains(at) ? Terrain.Rock : Terrain.Grass;
    private bool Inside(Tile at) => at.X>=0 && at.Y>=0 && at.X<Width && at.Y<Height;
    public Tile Position(Enemy foe) => Routes[map][Math.Min(foe.Progress/100,Routes[map].Length-1)];

    private bool Available(WordCard c) => Mode switch
    {
        Difficulty.Easy => c.Role is Role.Noun or Role.Adjective && c.Job != Job.Mine,
        Difficulty.Builder => c.Role != Role.Adverb,
        _ => true
    };
    public WordCard? Find(string word) => Catalog.FirstOrDefault(c=>c.Word==word && Available(c));
    public string Draft(IReadOnlyList<int> picks) => picks.Count<=RackLimit && picks.Distinct().Count()==picks.Count &&
        picks.All(i=>i>=0&&i<rack.Count) ? new string(picks.Select(i=>rack[i]).ToArray()) : "";
    public int[] Pick(string word)
    {
        var chosen=new List<int>();
        foreach(char c in word)
        {
            int found=Enumerable.Range(0,rack.Count).FirstOrDefault(i=>rack[i]==c && !chosen.Contains(i),-1);
            if(found<0)return [];
            chosen.Add(found);
        }
        return chosen.ToArray();
    }
    public IReadOnlyList<WordCard> Ideas() => Catalog.Where(Available).Where(c=>Pick(c.Word).Length>0)
        .OrderBy(c=>discoveries.Contains(c.Word)).ThenBy(c=>Array.IndexOf(Supply[(int)Mode],c.Word)<0 ? 99 : Array.IndexOf(Supply[(int)Mode],c.Word))
        .Take(6).ToArray();
    private void Deal(int target)
    {
        var words=Supply[(int)Mode];
        while(rack.Count<target)
        {
            string word=words[pack++%words.Length];
            foreach(char ch in word)
                if(rack.Count<RackLimit)rack.Add(ch);
        }
    }
    public bool Draw()
    {
        if(!CanDraw)return false;
        Silver--;
        // Extra candidates without reordering any existing rack indices.
        string seed=Supply[(int)Mode][pack % Supply[(int)Mode].Length];
        int i=random.Next(seed.Length);
        rack.Add(seed[i]);rack.Add(seed[(i+1)%seed.Length]);
        return true;
    }

    public bool CanUse(WordCard card,Tile at)
    {
        if(Phase!=Stage.Planning || !Inside(at))return false;
        var placed=At(at);
        return card.IsStructure
            ? RemainingBuilds>0 && placed is null && Ground(at) is Terrain.Grass or Terrain.Ore
            : placed is not null && placed.Damage>0 && placed.Modifier is null;
    }
    public bool Build(IReadOnlyList<int> picks,Tile at,out string message)
    {
        string word=Draft(picks);
        var card=Find(word);
        if(card is null){message="That word isn't in this game's word book for this mode.";return false;}
        if(!CanUse(card,at)){message=card.IsStructure?"Choose open ground with a build available.":"Choose a tower that doesn't already have a word power.";return false;}
        if(card.IsStructure)
        {
            structures.Add(at,new Structure(card,at));
            builtThisWave++;
            UpdateLinks();
            message=$"{word} is locked on the map.";
        }
        else
        {
            structures[at].Modifier=card;
            message=$"{word} powered up {structures[at].Card.Word}.";
        }
        foreach(int i in picks.OrderDescending())rack.RemoveAt(i);
        Deal(10);
        discoveries.Add(word);Score+=card.Word.Length;
        return true;
    }

    private void UpdateLinks()
    {
        foreach(var tower in structures.Values)tower.Link=null;
        var links=new HashSet<string>(StringComparer.Ordinal);
        foreach(var start in structures.Keys)
        foreach(var step in new Tile[]{new(1,0),new(0,1)})
        {
            var chain=new List<Structure>();
            for(int i=0;i<7;i++)
            {
                var tower=At(new Tile(start.X+step.X*i,start.Y+step.Y*i));
                if(tower is null)break;
                chain.Add(tower);
                if(chain.Count<3)continue;
                string word=new(chain.Select(x=>x.Card.Word[0]).ToArray());
                if(!LinkWords.Contains(word))continue;
                links.Add(word);
                foreach(var link in chain)if(link.Link is null || link.Link.Length<word.Length)link.Link=word;
            }
        }
        Links=links.Order(StringComparer.Ordinal).ToArray();
    }

    public bool Upgrade(Metal metal,Tile at)
    {
        var t=At(at);
        if(Phase!=Stage.Planning||t is null||t.Damage<=0)return false;
        if(metal==Metal.Gold && Gold>0 && !t.Gilded){Gold--;t.Gilded=true;return true;}
        if(metal==Metal.Platinum && Platinum>0 && !t.Echo){Platinum--;t.Echo=true;return true;}
        return false;
    }
    public bool Start()
    {
        if(!CanStart)return false;
        Phase=Stage.Defending;
        spawned=waveTick=0;
        LastPayout="";
        foreach(var tower in structures.Values)tower.Cooldown=0;
        return true;
    }
    public void Tick()
    {
        if(Phase!=Stage.Defending)return;
        TickCount++;waveTick++;
        int interval=Mode switch {Difficulty.Easy=>6,Difficulty.Builder=>5,_=>4};
        if(spawned<Planned && (waveTick-1)%interval==0)
        {
            bool armor=Wave>=3 && spawned%4==3;
            int health=8+Wave*4+(int)Mode*3+(armor?14:0);
            int speed=26+(int)Mode*4+(spawned%3==1?12:0);
            foes.Add(new Enemy(++nextEnemy,health,speed,armor));
            spawned++;
        }
        foreach(var t in structures.Values.Where(t=>t.Damage>0))
        {
            if(t.Cooldown>0){t.Cooldown--;continue;}
            var targets=foes.Where(e=>e.Health>0 && Position(e).Distance(t.At)<=t.Range)
                .OrderByDescending(e=>e.Progress).Take(t.Card.Job==Job.Splash||t.Echo?2:1).ToArray();
            if(targets.Length==0)continue;
            t.LastShot=TickCount;
            t.Cooldown=t.Reload-1;
            for(int i=0;i<targets.Length;i++)
            {
                var foe=targets[i];
                foe.Health-=i==0?t.Damage:(t.Card.Job==Job.Splash?(t.Damage+1)/2:0)+(t.Echo?4:0);
                if(t.Modifier is { Job: Job.Frosty } cold)foe.Slow=Math.Max(foe.Slow,cold.Impact);
                if(foe.Health<=0)Score+=5;
            }
        }
        foreach(var e in foes.Where(e=>e.Health>0))
        {
            e.Progress+=e.Slow>0?Math.Max(10,e.Speed/2):e.Speed;
            if(e.Slow>0)e.Slow--;
            if(e.Progress>=Routes[map].Length*100)Hearts=Math.Max(0,Hearts-(e.Armored?2:1));
        }
        foes.RemoveAll(e=>e.Health<=0 || e.Progress>=Routes[map].Length*100);
        if(Hearts==0){Phase=Stage.Lost;return;}
        if(spawned<Planned || foes.Count>0)return;
        WavesCleared++;
        Phase=WavesCleared==WaveCount?Stage.Won:Stage.Planning;
        if(Phase!=Stage.Planning)return;
        builtThisWave=0;
        if(Miners>0)
        {
            int ore=structures.Values.Count(t=>t.Card.Job==Job.Mine && Ground(t.At)==Terrain.Ore);
            int silver=Miners+ore, gold=Miners, platinum=WavesCleared%2==0?Miners:0;
            Silver+=silver;Gold+=gold;Platinum+=platinum;
            LastPayout=$"Miners brought back {silver} silver and {gold} gold"+(platinum>0?$", plus {platinum} platinum.":".");
        }
    }
}
