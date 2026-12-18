namespace KidsGameLauncher.Services;

/// <summary>Offline letter placement, contextual word roles, and deterministic combat.</summary>
public sealed class WordDefenseRules
{
    public const int LaneCount = 3, WaveCount = 5;
    public enum Stage { Planning, Defending, Won, Lost }
    public enum Difficulty { Easy, Builder, Challenge }
    public enum Role { Noun, Adjective, Verb, Adverb }
    public enum Metal { Silver, Gold, Platinum }
    public enum Effect { Strong, Frosty, Dig, Quickly, Together }

    public sealed record Noun(string Word, string Icon, string Clue, string Sentence);
    public sealed record Support(string Word, Role Role, Effect Effect, string Description, string Sentence);
    public sealed class Lane
    {
        public Lane(Noun target, char[] rack)
        {
            Target = target;
            letters = [.. rack];
            Rack = letters.AsReadOnly();
            gilded = new bool[target.Word.Length]; echoes = new bool[target.Word.Length];
            Slots = Array.AsReadOnly(tiles = new int?[target.Word.Length]);
        }
        private readonly int?[] tiles;
        private readonly List<char> letters;
        private readonly bool[] gilded, echoes;
        public bool IsGilded(int slot) => gilded[slot];
        public bool HasEcho(int slot) => echoes[slot];
        public int GoldDamage => 2 * gilded.Count(value => value);
        public int EchoDamage => 4 * echoes.Count(value => value);
        internal void AddLetter(char letter) => letters.Add(letter);
        internal void Gild(int slot) => gilded[slot] = true;
        internal void Echo(int slot) => echoes[slot] = true;
        public Noun Target { get; }
        public IReadOnlyList<char> Rack { get; }
        public IReadOnlyList<int?> Slots { get; }
        public int LastShot { get; internal set; } = -100;
        internal int Cooldown;
        public int Count => tiles.Count(t => t.HasValue);
        public string Built => new(tiles.Select(t => t is int index ? Rack[index] : ' ').ToArray());
        public bool Combo => Built == Target.Word;
        internal void Set(int slot, int tile) => tiles[slot] = tile;
    }
    public sealed class Enemy(int id, int lane, int health, int speed, bool tough)
    {
        public int Id { get; } = id;
        public int Lane { get; } = lane;
        public int Health { get; internal set; } = health;
        public int Progress { get; internal set; }
        public int SlowTicks { get; internal set; }
        public int Speed { get; } = speed;
        public bool Tough { get; } = tough;
    }

    private static readonly Noun[][] Boards =
    [
        [new("CAT","🐈","A pet that purrs.","A CAT sat by the gate."), new("SUN","☀️","The star that lights our day.","The SUN warms the wall."), new("BEE","🐝","A buzzing insect that makes honey.","A BEE buzzes by the flowers.")],
        [new("BOAT","⛵","It carries you across water.","A BOAT floats on the lake."), new("FROG","🐸","A hopping animal that says ribbit.","A FROG jumps into the pond."), new("MOON","🌙","You often see it in the night sky.","The MOON lights the path.")],
        [new("CRANE","🪶","A tall bird with long legs.","A CRANE stands in the marsh."), new("CLOUD","☁️","A white or gray shape in the sky.","A CLOUD hides the sun."), new("SHEEP","🐑","A farm animal that grows wool.","A SHEEP grazes near the gate.")],
        [new("DOG","🐕","A pet that barks.","The DOG guards the door."), new("HAT","🎩","You wear it on your head.","A HAT hangs by the door."), new("OWL","🦉","A bird that hoots.","An OWL watches from a branch.")],
        [new("KITE","🪁","It flies on a string.","A KITE flies above the hill."), new("DUCK","🦆","A bird that quacks.","A DUCK swims in the pond."), new("BELL","🔔","It rings when you shake it.","The BELL rings at the gate.")],
        [new("HORSE","🐎","A large animal you can ride.","A HORSE trots past the wall."), new("WHALE","🐋","A giant mammal that lives in the sea.","A WHALE swims past the island."), new("ROBOT","🤖","A machine that can do a job.","A ROBOT guards the library.")]
    ];
    private static readonly Support[] Cards =
    [
        new("STRONG", Role.Adjective, Effect.Strong, "+3 damage per shot", "The STRONG wall holds. Strong describes the wall."),
        new("FROSTY", Role.Adjective, Effect.Frosty, "Shots slow the enemy", "The FROSTY path sparkles. Frosty describes the path."),
        new("DIG", Role.Verb, Effect.Dig, "Mine metals after each cleared wave", "The miners DIG for metal. Dig tells what they do."),
        new("QUICKLY", Role.Adverb, Effect.Quickly, "Towers shoot more often", "The towers fire QUICKLY. Quickly tells how they fire."),
        new("TOGETHER", Role.Adverb, Effect.Together, "A shot can hit two enemies", "The towers fire TOGETHER. Together tells how they fire.")
    ];
    private static readonly string[] LaneNames = ["Meadow", "River", "Lookout"];
    public static string LaneName(int lane) => LaneNames[lane];

    private readonly List<Enemy> enemies = [];
    private readonly Dictionary<Effect, int> equipped = [];
    private readonly HashSet<string> words = new(StringComparer.Ordinal);
    private int spawned, waveTick, nextId;
    public WordDefenseRules(Difficulty difficulty = Difficulty.Easy, int board = 0, Random? random = null)
    {
        Mode = difficulty;
        random ??= Random.Shared;
        var nouns = Boards[(int)difficulty + (board % 2 == 0 ? 0 : 3)];
        Lanes = Array.AsReadOnly(nouns.Select((noun, index) =>
        {
            // Two Challenge lanes lean on trades; the opening lane is always fully supplied.
            string supplied = difficulty == Difficulty.Challenge && index > 0 ? noun.Word[..^1] : noun.Word;
            var rack = (supplied + (difficulty == Difficulty.Easy ? "" :
                difficulty == Difficulty.Builder ? "Y" : "IZ")).ToCharArray();
            random.Shuffle(rack.AsSpan());
            return new Lane(noun, rack);
        }).ToArray());
        Hearts = difficulty switch { Difficulty.Easy => 8, Difficulty.Builder => 7, _ => 6 };
        Supports = Array.AsReadOnly(Cards.Where(c => difficulty == Difficulty.Challenge ||
            difficulty == Difficulty.Builder && c.Role != Role.Adverb ||
            c.Effect == Effect.Strong).ToArray());
    }

    public Difficulty Mode { get; }
    public IReadOnlyList<Lane> Lanes { get; }
    public IReadOnlyList<Support> Supports { get; }
    public IReadOnlyList<Enemy> Enemies => enemies;
    public Stage Phase { get; private set; }
    public int Hearts { get; private set; }
    public int Score { get; private set; }
    public int Silver { get; private set; }
    public int Gold { get; private set; }
    public int Platinum { get; private set; }
    public bool BurstReady { get; private set; }
    public bool EarnedMetalLastWave { get; private set; }
    public int WavesCleared { get; private set; }
    public int TickCount { get; private set; }
    public int WordsDiscovered => words.Count;
    public int WaveNumber => Math.Min(WavesCleared + 1, WaveCount);
    public bool IsOver => Phase is Stage.Won or Stage.Lost;
    public bool CanStartWave => Phase == Stage.Planning && Lanes.Any(l => l.Count > 0);
    public int LaneCountOpen => Mode == Difficulty.Easy ? Math.Min(3, WaveNumber) : LaneCount;
    public bool IsOpen(int lane) => lane >= 0 && lane < LaneCountOpen;
    public int PlannedEnemies => WaveNumber + (Mode switch { Difficulty.Easy => 1, Difficulty.Builder => 3, _ => 4 });
    public int PlannedLane(int enemyIndex) => (WaveNumber - 1 + enemyIndex + (Mode == Difficulty.Challenge ? enemyIndex / 3 : 0)) % LaneCountOpen;
    public int Incoming(int lane) => Enumerable.Range(0, PlannedEnemies).Count(i => PlannedLane(i) == lane);
    public int? EquippedAt(Effect effect) => equipped.TryGetValue(effect, out int lane) ? lane : null;
    public bool HasMiner => equipped.ContainsKey(Effect.Dig);
    public int ShotsFor(int lane) => Lanes[lane].Count == 0 ? 0 : Lanes[lane].Count * 2 + (Lanes[lane].Combo ? 4 : 0) +
        (EquippedAt(Effect.Strong) == lane ? 3 : 0) + Lanes[lane].GoldDamage;

    public bool CanPlace(int lane, int slot, int tile)
    {
        if (Phase != Stage.Planning || !IsOpen(lane)) return false;
        var tower = Lanes[lane];
        return slot >= 0 && slot < tower.Slots.Count && !tower.Slots[slot].HasValue &&
            tile >= 0 && tile < tower.Rack.Count && !tower.Slots.Contains(tile);
    }

    public bool Place(int lane, int slot, int tile)
    {
        if (!CanPlace(lane, slot, tile)) return false;
        var tower = Lanes[lane];
        tower.Set(slot, tile);
        if (tower.Combo) words.Add(tower.Target.Word);
        return true;
    }

    public bool Equip(Effect effect, int lane)
    {
        if (Phase != Stage.Planning || !IsOpen(lane)) return false;
        var card = Supports.FirstOrDefault(c => c.Effect == effect);
        if (card is null) return false;
        int destination = card.Role == Role.Verb ? -1 : lane;
        if (equipped.TryGetValue(effect, out int current) && current == destination)
        {
            equipped.Remove(effect);
            return true;
        }
        if (destination != -1)
            foreach (var other in Supports.Where(c => c.Role == card.Role && EquippedAt(c.Effect) == destination))
                equipped.Remove(other.Effect);
        equipped[effect] = destination;
        words.Add(card.Word);
        return true;
    }

    public bool CanSpend(Metal metal, int lane, int slot = -1)
    {
        if (Phase != Stage.Planning || !IsOpen(lane)) return false;
        var row = Lanes[lane];
        if (metal == Metal.Silver) return Silver > 0 && row.Count < row.Slots.Count && row.Rack.Count <= 10;
        if (slot < 0 || slot >= row.Slots.Count || !row.Slots[slot].HasValue) return false;
        return metal switch
        {
            Metal.Gold => Gold > 0 && !row.IsGilded(slot),
            Metal.Platinum => Platinum > 0 && !row.HasEcho(slot),
            _ => false
        };
    }

    public bool Spend(Metal metal, int lane, int slot, out string feedback)
    {
        feedback = "";
        if (!CanSpend(metal, lane, slot)) return false;
        var row = Lanes[lane];
        switch (metal)
        {
            case Metal.Silver:
                Silver--;
                // Prefer letters needed in empty slots that are not already available.
                var used = row.Slots.OfType<int>().ToHashSet();
                var available = row.Rack.Where((_, i) => !used.Contains(i)).ToList();
                var needed = Enumerable.Range(0, row.Slots.Count).Where(i => !row.Slots[i].HasValue)
                    .Select(i => row.Target.Word[i]).ToArray();
                var missing = new List<char>();
                foreach (char letter in needed)
                    if (!available.Remove(letter)) missing.Add(letter);
                char first = missing.Count > 0 ? missing[0] : needed[0];
                char second = missing.Count > 1 ? missing[1] : needed.Reverse().FirstOrDefault(c => c != first, row.Target.Word.FirstOrDefault(c => c != first, first));
                row.AddLetter(first); row.AddLetter(second);
                feedback = $"Silver drew {first} and {second} for {LaneName(lane)}.";
                break;
            case Metal.Gold:
                Gold--; row.Gild(slot);
                feedback = $"Gold upgraded tower {slot + 1}: +2 damage per shot.";
                break;
            case Metal.Platinum:
                Platinum--; row.Echo(slot);
                feedback = $"Platinum upgraded tower {slot + 1}: +4 damage to a second enemy when present.";
                break;
        }
        return true;
    }

    public bool StartWave()
    {
        if (!CanStartWave) return false;
        Phase = Stage.Defending;
        spawned = waveTick = 0;
        BurstReady = true;
        foreach (var tower in Lanes) tower.Cooldown = 0;
        Score += Lanes.Count(lane => lane.Combo) * 10;
        return true;
    }
    public bool CanPulse(int lane) => Phase == Stage.Defending && BurstReady && enemies.Any(e => e.Lane == lane);
    public bool Pulse(int lane)
    {
        if (!CanPulse(lane)) return false;
        BurstReady = false;
        foreach (var enemy in enemies.Where(e => e.Lane == lane)) Hit(enemy, 13);
        enemies.RemoveAll(e => e.Health <= 0);
        return true;
    }

    public void Tick()
    {
        if (Phase != Stage.Defending) return;
        waveTick++; TickCount++;
        int spacing = Mode == Difficulty.Challenge ? 3 : Mode == Difficulty.Builder ? 4 : 5;
        if (spawned < PlannedEnemies && (waveTick - 1) % spacing == 0)
        {
            bool tough = WaveNumber >= 3 && spawned % 4 == 2;
            bool scout = WaveNumber >= 2 && spawned % 4 == 1;
            int health = 7 + WaveNumber * 3 + (int)Mode * 5 + (tough ? 12 : 0) + (WaveNumber == WaveCount ? 5 : 0);
            enemies.Add(new Enemy(++nextId, PlannedLane(spawned), health, (scout ? 10 : 7) + (int)Mode, tough));
            spawned++;
        }
        for (int lane = 0; lane < LaneCountOpen; lane++)
        {
            var tower = Lanes[lane];
            if (tower.Count == 0) continue;
            if (tower.Cooldown > 0) { tower.Cooldown--; continue; }
            bool spreads = EquippedAt(Effect.Together) == lane;
            var targets = enemies.Where(e => e.Lane == lane && e.Health > 0).OrderByDescending(e => e.Progress)
                .Take(spreads || tower.EchoDamage > 0 ? 2 : 1).ToArray();
            if (targets.Length == 0) continue;
            tower.Cooldown = EquippedAt(Effect.Quickly) == lane ? 0 : 1;
            tower.LastShot = TickCount;
            int damage = ShotsFor(lane);
            for (int i = 0; i < targets.Length; i++)
            {
                Hit(targets[i], i == 0 ? damage : (spreads ? (damage + 1) / 2 : 0) + tower.EchoDamage);
                if (EquippedAt(Effect.Frosty) == lane) targets[i].SlowTicks = 3;
            }
        }
        foreach (var enemy in enemies.Where(e => e.Health > 0))
        {
            enemy.Progress += enemy.SlowTicks > 0 ? 3 : enemy.Speed;
            if (enemy.SlowTicks > 0) enemy.SlowTicks--;
            if (enemy.Progress >= 100) Hearts = Math.Max(0, Hearts - (enemy.Tough ? 2 : 1));
        }
        enemies.RemoveAll(e => e.Health <= 0 || e.Progress >= 100);
        if (Hearts == 0) Phase = Stage.Lost;
        else if (spawned == PlannedEnemies && enemies.Count == 0)
        {
            WavesCleared++;
            EarnedMetalLastWave = HasMiner && WavesCleared < WaveCount;
            if (EarnedMetalLastWave)
            {
                Silver++;
                Gold++;
                if (WavesCleared % 2 == 0) Platinum++;
            }
            Phase = WavesCleared == WaveCount ? Stage.Won : Stage.Planning;
        }
    }

    private void Hit(Enemy enemy, int damage)
    {
        enemy.Health = Math.Max(0, enemy.Health - damage);
        if (enemy.Health == 0) Score += 5;
    }
}
