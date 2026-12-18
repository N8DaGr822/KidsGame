namespace KidsGameLauncher.Services;

public enum FishingMode { Letters, Numbers, Colors }
public enum FishingRoundLength { Quick, Full }

/// <summary>Builds a round from the whole mode, with matching kept separate from visual clues.</summary>
public static class FishingRules
{
    public const int QuickTargets = 5;
    public const int CatchesPerTarget = 3;
    public const int PondSize = 7;

    private static readonly string[] Letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".Select(c => c.ToString()).ToArray();
    private static readonly string[] Numbers = Enumerable.Range(1, 20).Select(n => n.ToString(System.Globalization.CultureInfo.InvariantCulture)).ToArray();
    private static readonly string[] Colors = ["Blue", "Orange", "Green", "Pink", "Grey", "Red"];

    private static string[] Pool(FishingMode mode) => mode switch
    {
        FishingMode.Letters => Letters,
        FishingMode.Numbers => Numbers,
        FishingMode.Colors => Colors,
        _ => throw new ArgumentOutOfRangeException(nameof(mode))
    };

    public static bool SupportsChallenge(FishingMode mode) => mode is FishingMode.Letters or FishingMode.Numbers;
    public static int TargetCount(FishingMode mode, FishingRoundLength length) =>
        length == FishingRoundLength.Full ? Pool(mode).Length : Math.Min(QuickTargets, Pool(mode).Length);

    public static int StrikeBudget(int targetCount) => Math.Max(3, targetCount / 2);

    public static string[] RoundTargets(FishingMode mode, FishingRoundLength length, Random random)
    {
        var pool = (string[])Pool(mode).Clone();
        if (length == FishingRoundLength.Full) return pool;
        random.Shuffle(pool.AsSpan());
        return pool.Take(QuickTargets).ToArray();
    }

    public static string[] PondSymbols(FishingMode mode, string target, Random random)
    {
        var other = Pool(mode).Where(symbol => symbol != target).ToArray();
        random.Shuffle(other.AsSpan());
        var choices = Enumerable.Repeat(target, CatchesPerTarget)
            .Concat(other.Take(PondSize - CatchesPerTarget)).ToArray();
        random.Shuffle(choices.AsSpan());
        return choices;
    }

    public static string FishLabel(FishingMode mode, string symbol, bool challenge, bool lowercasePrompt) =>
        mode == FishingMode.Letters && challenge && !lowercasePrompt ? symbol.ToLowerInvariant() : symbol;

    public static string TargetClue(FishingMode mode, string target, bool challenge, bool lowercasePrompt) =>
        challenge && mode == FishingMode.Numbers
            ? $"After {int.Parse(target, System.Globalization.CultureInfo.InvariantCulture) - 1}?"
            : challenge && mode == FishingMode.Letters && lowercasePrompt ? target.ToLowerInvariant() : target;

    public static string Prompt(FishingMode mode, string target, bool challenge, bool lowercasePrompt) => mode switch
    {
        FishingMode.Letters when challenge => $"Find the {(lowercasePrompt ? "uppercase" : "lowercase")} match for {TargetClue(mode, target, true, lowercasePrompt)}.",
        FishingMode.Numbers when challenge => $"Catch the number that comes after {int.Parse(target, System.Globalization.CultureInfo.InvariantCulture) - 1}.",
        FishingMode.Colors => $"Catch the {target.ToLowerInvariant()} fish.",
        _ => $"Catch the fish marked {target}."
    };

    public static string RecordKey(FishingMode mode, FishingRoundLength length, bool challenge, bool strikes) =>
        $"attempts:{mode}:{length}:{(challenge && SupportsChallenge(mode) ? "challenge" : "match")}:{(strikes ? "strikes" : "relaxed")}";
}
