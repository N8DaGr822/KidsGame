namespace KidsGameLauncher.Services;

/// <summary>A spelling workbench feeds a separate, permanent tactical map.</summary>
public sealed class WordDefenseRules
{
    public const int Width = 10, Height = 8, WaveCount = 5, RackLimit = 12;
    public enum Difficulty { Easy, Builder, Challenge }
    public enum Opening { Trail, Lookout, Link, Canopy }
    public enum Threat { Scouts, Rush, Swarm, Armor, Mixed }
    public sealed record WaveBrief(string Title, string Description, Threat Threat, bool TwoEntrances);
    public sealed record TowerLink(Tile At, string Tower, string? Before, string? After);
    public sealed record BuildPreview(IReadOnlyList<Tile> Coverage, IReadOnlyList<string> Links, int Silver, int Gold, int Platinum,
        IReadOnlyList<TowerLink> TowerLinks);
    public sealed record Shot(Tile From, Tile To, Job Style, bool Secondary);
    public enum Stage { Planning, Defending, Won, Lost }
    public enum Terrain { Grass, Road, Bridge, Water, Trees, Rock, Ore, Gate, Entrance }
    public enum FoeKind { Skitter, Runner, Brute }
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
        public int Reload => Math.Max(1,Card.Delay-(Modifier is { Job: Job.Quick } quick ? quick.Impact : 0)-(Link=="CAT"?1:0));
        public int Damage => Card.Job == Job.Mine ? 0 : Card.Damage + (Gilded ? 2 : 0) + (Link is null or "CAT" or "FOG" or "SUN" ? 0 : 3) + (Modifier is { Job: Job.Strong } strong ? strong.Impact : 0);
    }
    public sealed class Enemy(int id, int health, int speed, FoeKind kind, int route = 0)
    {
        public int Id { get; } = id;
        public int Health { get; internal set; } = health;
        public int MaxHealth { get; } = health;
        public int Progress { get; internal set; }
        public int Slow { get; internal set; }
        public int Speed { get; } = speed;
        public FoeKind Kind { get; } = kind;
        public int Route { get; } = route;
        public bool Armored => Kind == FoeKind.Brute;
    }

    private static readonly WordCard[] Catalog =
    [
        ..Nouns(Job.Arrow, 4, 3, 3, "Long reach", "ANT BEE BIRD BOW CAT DART DOG EAGLE HAWK KITE OWL RAT RAVEN ROBIN SUN"),
        ..Nouns(Job.Guard, 8, 2, 4, "Heavy single hit", "ARM BEAR BOX BRICK CAMP CASTLE CAVE DEN FORT GATE HUT LION ROCK TENT TOWER URN WALL WOLF"),
        ..Nouns(Job.Splash, 5, 2, 4, "Hits a second nearby enemy", "ACORN APPLE BOAT CLOUD COMET DRAGON DRUM FOG FROG MOON NEST POND RAIN STAR STORM TOTEM TREE WAVE"),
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
            "DOG" => new(word,Role.Noun,job,"Chases runners first and hits them for +4.",5,3,3),
            "ROCK" => new(word,Role.Noun,job,"Cracks armor for +5 damage to brutes.",7,2,4),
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
        ["CATAR", "OWLSUNA", "TREEBOW", "BEARDOG", "FORTALE"],
        ["CATAR", "DIGOWLA", "TREESUN", "BOWARDE", "FORTCLD"],
        ["CATAR", "DIGOWLA", "TREEICY", "FASTBOW", "FORTCLD"]
    ];
    private static readonly Dictionary<string,string> Lexicon = DefenseLexiconData.Entries
        .Split((char[]?)null,StringSplitOptions.RemoveEmptyEntries)
        .Select(entry=>entry.Split(':',2))
        .ToDictionary(parts=>parts[0],parts=>parts[1],StringComparer.Ordinal);
    public static int DictionaryCount { get; } = Catalog.Select(c=>c.Word).Concat(Lexicon.Keys)
        .Distinct(StringComparer.Ordinal).Count();
    public static bool KnowsWord(string word) => Catalog.Any(c=>c.Word==word) || Lexicon.ContainsKey(word);
    private static Role FromCode(char kind) => kind switch
    {
        'n'=>Role.Noun, 'a'=>Role.Adjective, 'v'=>Role.Verb, _=>Role.Adverb
    };
    private static IEnumerable<WordCard> CardsFor(string word)
    {
        var authored=Catalog.Where(c=>c.Word==word).ToArray();
        foreach(var card in authored)yield return card;
        if(!Lexicon.TryGetValue(word,out var grammar))yield break;
        foreach(char kind in grammar)
        {
            var role=FromCode(kind);
            if(authored.All(card=>card.Role!=role))yield return MakeCard(word,role);
        }
    }
    private static WordCard MakeCard(string word,Role role)
    {
        int seed=0;
        foreach(char letter in word)seed=(seed*31+letter)%997;
        if(role==Role.Noun)
        {
            int tier=Math.Min(3,Math.Max(0,word.Length-3));
            return (seed%3) switch
            {
                0=>new(word,role,Job.Arrow,"Noun: names something. A quick tower with long reach.",3+tier+seed%2,3,2+seed%2),
                1=>new(word,role,Job.Guard,"Noun: names something. A heavy hit at short range.",6+tier+seed%3,2,4+seed%2),
                _=>new(word,role,Job.Splash,"Noun: names something. Hits a second nearby enemy.",4+tier+seed%2,2,3+seed%2)
            };
        }
        return role switch
        {
            Role.Adjective=>new(word,role,Job.Strong,"Adjective: describes something. This card adds +2 damage.",Impact:2),
            Role.Verb=>new(word,role,Job.Quick,"Verb: expresses an action or state. This card shortens reload by one beat.",Impact:1),
            _=>new(word,role,Job.Strong,"Adverb: can describe how an action happens. This card adds +3 damage.",Impact:3)
        };
    }
    private static readonly string[] LookoutSupply = ["BOWLA","GATEDIG","FROSTUN","OWLDOGS","FORTNEO"];
    private static readonly string[] LinkSupply = ["CATAR","ANTDIGO","TREEFOG","SUNGATE","FORTOWL"];
    private static readonly string[] CanopySupply = ["KITEA","CORNSOW","WOLFIRE","TREESUN","FORTLED"];
    private string[] Shipments => ShipmentsFor(Mode,Starter);
    private static string[] ShipmentsFor(Difficulty mode,Opening starter) => starter switch
    {
        Opening.Lookout => LookoutSupply,
        Opening.Link => LinkSupply,
        Opening.Canopy => CanopySupply,
        _ => Supply[(int)mode]
    };
    public static IReadOnlyList<string> OpeningDeliveries(Difficulty mode,Opening starter) =>
        ShipmentsFor(mode,mode==Difficulty.Easy?Opening.Trail:starter)
            .Select((letters,i)=>i==0?letters:letters[..4]).ToArray();
    private static bool IsSpecialLink(string word) => word is "CAT" or "FOG" or "SUN";
    private static string PreferredLink(IEnumerable<string> words) => words.OrderByDescending(IsSpecialLink)
        .ThenByDescending(word=>word.Length).ThenBy(word=>word,StringComparer.Ordinal).First();
    public static string LinkEffect(string word) => word switch
    {
        "CAT" => "linked towers reload one beat sooner",
        "FOG" => "linked towers slow enemies on hit",
        "SUN" => "nearby towers gain +2 damage",
        _ => "linked towers deal +3 damage"
    };
    public static string Describe(string key)
    {
        if(key.StartsWith("Link:",StringComparison.Ordinal)) return LinkEffect(key[5..]);
        int split=key.IndexOf(':');
        if(split>0 && Enum.TryParse<Role>(key[..split],out var role))
            return CardsFor(key[(split+1)..]).FirstOrDefault(c=>c.Role==role)?.Meaning ?? "";
        return CardsFor(key).FirstOrDefault()?.Meaning ?? "";
    }
    private static readonly HashSet<string> LinkWords = new(
        Catalog.Where(c=>c.Role==Role.Noun).Select(c=>c.Word).Concat(
            "ACE AGE AIR APE ARC ART ATE BAD BAG BAT BED BIG BIN BIT BOW BUS CAN CAP CAR CAT COT COW CUP CUT DAY DEW DIG DOT DRY EAR EAT EGG ELM END FAN FAR FIN FIT FLY FOG FOX FUN GEM GET GUM HAT HAY HEN HOT ICE INK JAM JAR JET KEY KIT LAP LAW LEAF LEG LID LOG LOW MAP MAT MIX MOP MUD NAP NET NEW NOD OAK OAR OAT ORE PAN PAW PEA PEN PET PIG PIN POT PUP RAG RAM RAN RAT RAW RAY RED RIP ROW RUB RUG RUN SAD SEA SEE SET SEW SHY SIP SIT SKY SUN TAB TAG TAP TEA TEN TIE TIN TOE TOP TOY TRY TUB VAN WAX WEB WET WIN WIT YAK ZIP ZOO FIRE FISH FROG PLAY SNOW WARM WIND WOOD WORD WORK".Split(' ')),
        StringComparer.Ordinal);

    private static readonly Tile[][] Routes =
    [
        Trail(new(0,1),new(7,1),new(7,3),new(2,3),new(2,6),new(8,6),new(8,7),new(9,7)),
        Trail(new(0,6),new(6,6),new(6,4),new(2,4),new(2,2),new(7,2),new(7,0),new(9,0))
    ];
    private static readonly Tile[] Shortcut = Trail(
        new(9,4),new(7,4),new(7,3),new(2,3),new(2,6),new(8,6),new(8,7),new(9,7));
    private static readonly Tile[][] Ore = [[new(1,3),new(8,3),new(3,7)],[new(1,5),new(7,3),new(9,5)]];
    private static readonly Tile[][] Rocks = [[new(9,0),new(9,1),new(0,4),new(4,4),new(8,5),new(6,7)],[new(0,0),new(0,1),new(2,5),new(6,7),new(8,5),new(8,6)]];
    private static readonly Tile[][] Trees =
    [
        [new(0,0),new(0,3),new(1,5),new(3,0),new(4,0),new(6,0),new(9,2),new(9,3),new(0,5),new(1,7),new(9,5)],
        [new(0,2),new(0,3),new(0,7),new(1,0),new(2,0),new(3,0),new(5,0),new(5,1),new(8,2),new(9,2),new(9,7)]
    ];
    private static Tile[] Trail(params Tile[] bends)
    {
        var result = new List<Tile> { bends[0] };
        for(int i=1;i<bends.Length;i++)
        {
            var end=bends[i]; var at=result[^1];
            while(at!=end)
            {
                at=new Tile(at.X+Math.Sign(end.X-at.X),at.Y+Math.Sign(end.Y-at.Y));
                result.Add(at);
            }
        }
        return result.ToArray();
    }
    private readonly Dictionary<Tile, Structure> structures = [];
    private readonly List<Enemy> foes = [];
    private readonly List<char> rack = [];
    private readonly HashSet<string> discoveries = new(StringComparer.Ordinal);
    private readonly HashSet<string> discoveredRoles = new(StringComparer.Ordinal);
    private readonly HashSet<string> linkDiscoveries = new(StringComparer.Ordinal);
    private bool discardedThisWave;
    private readonly int map;
    private int spawned, waveTick, nextEnemy, builtThisWave;
    public WordDefenseRules(Difficulty difficulty = Difficulty.Easy,int board = 0,Random? random = null,Opening opening = Opening.Trail)
    {
        Mode = difficulty;
        Starter = difficulty==Difficulty.Easy ? Opening.Trail : opening;
        map = board % Routes.Length == 0 ? 0 : 1;
        _ = random; // Shipments are predictable so players can plan around them.
        Hearts = difficulty switch {Difficulty.Easy=>16,Difficulty.Builder=>14,_=>12};
        rack.AddRange(Shipments[0]);
    }

    public Difficulty Mode { get; }
    public Opening Starter { get; }
    public bool HasShortcut => map==0 && Mode==Difficulty.Challenge;
    public Tile SideEntrance => Shortcut[0];
    private readonly List<Shot> shots=[];
    public IReadOnlyList<Shot> Shots => shots;
    public int BreachDamage { get; private set; }
    public static bool InRange(Tile from,Tile to,int range) => range>0 && from.Distance(to)<=range;
    public IReadOnlyList<Tile> TrailCoverage(Tile from,int range) =>
        range>0 ? ActiveTrail.Where(to=>InRange(from,to,range)).ToArray() : [];
    public IReadOnlyList<Tile> ActiveTrail => Brief.TwoEntrances ?
        Routes[map].Concat(Shortcut).Distinct().ToArray() : Path;
    public WaveBrief Brief
    {
        get
        {
            bool two=HasShortcut && Wave>=2;
            return Wave switch
            {
                1 => new("Scouting party","Small packs test the first bend.",Threat.Scouts,two),
                2 => new("Runner rush","Fast runners outpace slower towers. DOG hunts them.",Threat.Rush,two),
                3 => new("Packed swarm","Enemies arrive tightly grouped. Splash towers shine.",Threat.Swarm,two),
                4 => new("Iron guard","Armored brutes take less damage from weak hits. ROCK cracks armor.",Threat.Armor,two),
                _ => new("Last stand","Runners, swarms and armor arrive in alternating packs.",Threat.Mixed,two)
            };
        }
    }
    public IReadOnlyCollection<string> KnownWords => discoveredRoles.Concat(linkDiscoveries.Select(word=>$"Link:{word}")).ToArray();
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
    public int Planned => Mode switch { Difficulty.Easy => 5+Wave*2, Difficulty.Builder => 6+Wave*3, _ => 8+Wave*4 };
    public int PackSize => (Wave==3?5:3+(Wave-1)/2)+(Mode==Difficulty.Challenge?1:0);
    public int RemainingEnemies => Math.Max(0,Planned-spawned);
    public int RackSize { get; private set; } = 6;
    public int LettersPerWave { get; private set; } = 4;
    public int RackUpgradeCost => 1+(RackSize-6)/2;
    public int LastDelivery { get; private set; }
    public int LastCarryover { get; private set; }
    public int WastedLetters { get; private set; }
    public string NextLetters => Wave<WaveCount ? Shipments[Wave][..LettersPerWave] : "";
    public int Miners => structures.Values.Count(s=>s.Card.Job==Job.Mine);
    public bool CanUpgradeRack => Phase==Stage.Planning && RackSize<RackLimit && Silver>=RackUpgradeCost;
    public bool CanDiscard => Phase==Stage.Planning && CanStart && !discardedThisWave;
    public string LastPayout { get; private set; } = "";
    public Structure? At(Tile at) => structures.GetValueOrDefault(at);
    public Terrain Ground(Tile at) => at == Routes[map][0] || (HasShortcut && at==SideEntrance) ? Terrain.Entrance : at == Routes[map][^1] ? Terrain.Gate :
        (Routes[map].Contains(at) || (HasShortcut && Shortcut.Contains(at))) ? (at.X==RiverColumn?Terrain.Bridge:Terrain.Road) : at.X==RiverColumn?Terrain.Water :
        Ore[map].Contains(at)?Terrain.Ore:Rocks[map].Contains(at)?Terrain.Rock:Trees[map].Contains(at)?Terrain.Trees:Terrain.Grass;
    private int RiverColumn => map==0?5:4;
    private bool Inside(Tile at) => at.X>=0 && at.Y>=0 && at.X<Width && at.Y<Height;
    private Tile[] EnemyTrail(Enemy foe) => foe.Route==1 ? Shortcut : Routes[map];
    public Tile Position(Enemy foe)
    {
        var path=EnemyTrail(foe);
        return path[Math.Min(foe.Progress/100,path.Length-1)];
    }
    public Tile? TrailNext(Tile tile)
    {
        foreach(var route in HasShortcut ? new Tile[][] { Routes[map],Shortcut } : [Routes[map]])
        {
            int i=Array.IndexOf(route,tile);
            if(i>=0&&i+1<route.Length)return route[i+1];
        }
        return null;
    }
    public int ShotDamage(Structure tower) => tower.Damage +
        (tower.Damage>0 && structures.Values.Any(s=>s.Link=="SUN" && s.At!=tower.At && s.At.Distance(tower.At)<=1) ? 2 : 0);
    public BuildPreview? Preview(WordCard card,Tile at)
    {
        if(!CanUse(card,at))return null;
        var target=At(at);
        int range=card.IsStructure ? card.Range : target?.Range??0;
        var coverage=TrailCoverage(at,range);
        var all=card.IsStructure ? ScanLinks(spot=>spot==at ? card.Word[0] : At(spot)?.Card.Word[0]).ToArray() : [];
        var newLinks=all.Where(pair=>pair.Tiles.Contains(at)).ToArray();
        var winners=WinningLinks(all);
        var affected=newLinks.SelectMany(pair=>pair.Tiles).Distinct()
            .Select(spot=>new TowerLink(spot,spot==at?card.Word:At(spot)!.Card.Word,At(spot)?.Link,winners.GetValueOrDefault(spot)))
            .OrderBy(outcome=>outcome.At.Y).ThenBy(outcome=>outcome.At.X).ToArray();
        var links=newLinks.Select(pair=>pair.Word).Distinct().Order(StringComparer.Ordinal).ToArray();
        bool mine=card.Job==Job.Mine;
        return new BuildPreview(coverage,links,mine?(Ground(at)==Terrain.Ore?2:1):0,mine?1:0,mine&&Wave%2==0?1:0,affected);
    }

    private bool Available(WordCard c) => Mode switch
    {
        Difficulty.Easy => c.Role is Role.Noun or Role.Adjective && c.Job != Job.Mine,
        Difficulty.Builder => c.Role != Role.Adverb,
        _ => true
    };
    public IReadOnlyList<WordCard> Options(string word) => CardsFor(word).Where(Available).ToArray();
    public WordCard? Find(string word,Role? role=null) =>
        CardsFor(word).FirstOrDefault(c=>Available(c) && (role is null||c.Role==role));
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
    // The larger lexicon checks a lot of candidates; don't allocate a pick list for each one.
    private bool CanSpell(string word)
    {
        if(word.Length>rack.Count)return false;
        int used=0;
        foreach(char letter in word)
        {
            int slot=0;
            while(slot<rack.Count && (rack[slot]!=letter || (used & (1<<slot))!=0))slot++;
            if(slot==rack.Count)return false;
            used |= 1<<slot;
        }
        return true;
    }
    public IReadOnlyList<WordCard> Ideas()
    {
        var ideas=Catalog.Where(Available).Where(c=>CanSpell(c.Word))
            .OrderBy(c=>discoveries.Contains(c.Word)).ThenBy(c=>c.Word=="CAT"?0:1)
            .ThenBy(c=>c.Word.Length).DistinctBy(c=>c.Word).Take(6).ToList();
        if(ideas.Count<6)
        {
            var present=ideas.Select(c=>c.Word).ToHashSet(StringComparer.Ordinal);
            foreach(string word in Lexicon.Keys.Where(CanSpell).OrderBy(w=>discoveries.Contains(w)).ThenBy(w=>w.Length))
            {
                if(present.Contains(word)||Find(word) is not WordCard card)continue;
                ideas.Add(card);
                if(ideas.Count==6)break;
            }
        }
        return ideas;
    }
    public bool UpgradeRack()
    {
        if(!CanUpgradeRack)return false;
        Silver-=RackUpgradeCost; RackSize+=2; LettersPerWave++;
        return true;
    }
    public bool Discard(int tile)
    {
        if(!CanDiscard || tile<0 || tile>=rack.Count)return false;
        rack.RemoveAt(tile); discardedThisWave=true;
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
    public bool Build(IReadOnlyList<int> picks,Tile at,out string message,Role? role=null)
    {
        string word=Draft(picks);
        var card=Find(word,role);
        if(card is null)
        {
            message=KnowsWord(word) ? "That word has no buildable role in this mode." :
                "That word isn't in this game's offline dictionary.";
            return false;
        }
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
        discoveries.Add(word);discoveredRoles.Add($"{card.Role}:{word}");Score+=card.Word.Length;
        return true;
    }

    private static IEnumerable<(string Word,Tile[] Tiles)> ScanLinks(Func<Tile,char?> at)
    {
        for(int y=0;y<Height;y++)
        for(int x=0;x<Width;x++)
        foreach(var step in new[]{new Tile(1,0),new Tile(0,1)})
        {
            var chain=new List<Tile>();
            string word="";
            for(int i=0;i<Math.Max(Width,Height);i++)
            {
                var spot=new Tile(x+step.X*i,y+step.Y*i);
                if(at(spot) is not char letter)break;
                word+=letter;chain.Add(spot);
                if(chain.Count>=3 && (LinkWords.Contains(word)||Lexicon.ContainsKey(word)))yield return (word,chain.ToArray());
            }
        }
    }
    private static Dictionary<Tile,string> WinningLinks(IEnumerable<(string Word,Tile[] Tiles)> combos) =>
        combos.SelectMany(combo=>combo.Tiles.Select(at=>(At:at,combo.Word)))
            .GroupBy(entry=>entry.At).ToDictionary(group=>group.Key,group=>PreferredLink(group.Select(entry=>entry.Word)));
    private void UpdateLinks()
    {
        var combos=ScanLinks(spot=>At(spot)?.Card.Word[0]).ToArray();
        var winners=WinningLinks(combos);
        foreach(var tower in structures.Values)tower.Link=winners.GetValueOrDefault(tower.At);
        Links=combos.Select(combo=>combo.Word).Distinct().Order(StringComparer.Ordinal).ToArray();
        linkDiscoveries.UnionWith(Links);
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
        shots.Clear();BreachDamage=0;
        LastPayout="";
        foreach(var tower in structures.Values)tower.Cooldown=0;
        return true;
    }
    public void Tick()
    {
        if(Phase!=Stage.Defending)return;
        TickCount++;waveTick++;
        shots.Clear();BreachDamage=0;
        int interval=Mode switch {Difficulty.Easy=>11,Difficulty.Builder=>10,_=>9};
        if(spawned<Planned && (waveTick-1)%interval==0)
        {
            int pack=Math.Min(PackSize,Planned-spawned);
            for(int i=0;i<pack;i++)
            {
                var kind=Brief.Threat switch
                {
                    Threat.Rush when spawned%4!=0 => FoeKind.Runner,
                    Threat.Armor when spawned%3==1 => FoeKind.Brute,
                    Threat.Mixed when spawned%6==4 => FoeKind.Brute,
                    Threat.Mixed when spawned%3==1 => FoeKind.Runner,
                    _ => FoeKind.Skitter
                };
                int health=6+Wave*2+(int)Mode*2+(kind==FoeKind.Brute?12:0)-(kind==FoeKind.Runner?2:0);
                int speed=42+(int)Mode*4+(kind==FoeKind.Runner?13:kind==FoeKind.Brute?-10:0);
                int route=Brief.TwoEntrances && spawned%3==2 ? 1 : 0;
                int entrySpacing=Brief.Threat==Threat.Swarm?8:14;
                foes.Add(new Enemy(++nextEnemy,health,speed,kind,route){Progress=(pack-i-1)*entrySpacing});
                spawned++;
            }
        }
        foreach(var t in structures.Values.Where(t=>t.Damage>0))
        {
            if(t.Cooldown>0){t.Cooldown--;continue;}
            var targets=foes.Where(e=>e.Health>0 && InRange(t.At,Position(e),t.Range))
                .OrderByDescending(e=>t.Card.Word=="DOG" && e.Kind==FoeKind.Runner).ThenBy(e=>EnemyTrail(e).Length*100-e.Progress).Take(t.Card.Job==Job.Splash||t.Echo?2:1).ToArray();
            if(targets.Length==0)continue;
            t.LastShot=TickCount;
            t.Cooldown=t.Reload-1;
            for(int i=0;i<targets.Length;i++)
            {
                var foe=targets[i];
                int damage=ShotDamage(t);
                int hit=i==0?damage:(t.Card.Job==Job.Splash?(damage+1)/2:0)+(t.Echo?4:0);
                if(t.Card.Word=="DOG" && foe.Kind==FoeKind.Runner)hit+=4;
                if(foe.Armored)hit=Math.Max(1,hit+(t.Card.Word=="ROCK"?5:-2));
                shots.Add(new Shot(t.At,Position(foe),t.Card.Job,i>0));
                foe.Health-=hit;
                if(t.Link=="FOG")foe.Slow=Math.Max(foe.Slow,2);
                if(t.Modifier is { Job: Job.Frosty } cold)foe.Slow=Math.Max(foe.Slow,cold.Impact);
                if(foe.Health<=0)Score+=5;
            }
        }
        foreach(var e in foes.Where(e=>e.Health>0))
        {
            e.Progress+=e.Slow>0?Math.Max(10,e.Speed/2):e.Speed;
            if(e.Slow>0)e.Slow--;
            if(e.Progress>=EnemyTrail(e).Length*100)
            {
                int damage=Math.Min(Hearts,e.Armored?2:1);
                BreachDamage+=damage;
                Hearts-=damage;
            }
        }
        foes.RemoveAll(e=>e.Health<=0 || e.Progress>=EnemyTrail(e).Length*100);
        if(Hearts==0){Phase=Stage.Lost;return;}
        if(spawned<Planned || foes.Count>0)return;
        WavesCleared++;
        Phase=WavesCleared==WaveCount?Stage.Won:Stage.Planning;
        if(Phase!=Stage.Planning)return;
        builtThisWave=0;
        discardedThisWave=false;
        LastCarryover=rack.Count;
        string arrival=Shipments[WavesCleared][..LettersPerWave];
        LastDelivery=Math.Min(RackSize-rack.Count,arrival.Length);
        WastedLetters=arrival.Length-LastDelivery;
        rack.AddRange(arrival[..LastDelivery]);
        if(Miners>0)
        {
            int ore=structures.Values.Count(t=>t.Card.Job==Job.Mine && Ground(t.At)==Terrain.Ore);
            int silver=Miners+ore, gold=Miners, platinum=WavesCleared%2==0?Miners:0;
            Silver+=silver;Gold+=gold;Platinum+=platinum;
            LastPayout=$"Miners brought back {silver} silver and {gold} gold"+(platinum>0?$", plus {platinum} platinum.":".");
        }
    }
}
