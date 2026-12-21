namespace KidsGameLauncher.Services;

public static class MineExpeditionRules
{
    public record Contract(string Id, string Name, int Row, int Col, string Objective, int Reward, string Mark);
    public static readonly Contract[] Contracts = [
        new("lantern", "Lantern wreck", 18, 4, "Find the lantern carving at 180m, then return to a dock.", 80, "◈"),
        new("bell", "Silver survey bell", 35, 18, "Reach 350m and deliver 3 silver to a dock (uses the silver).", 160, "♧"),
        new("archive", "Sunken archive", 70, 6, "Find the archive carving at 700m, then return to a dock.", 300, "▥")
    ];
    // Column zero is a non-destructive edge dock, separate from the saved grid.
    public static int LandingColumn(IReadOnlyList<bool> safe, int preferred) =>
        Enumerable.Range(1, Math.Max(0, safe.Count - 1)).Where(c => safe[c])
            .OrderBy(c => Math.Abs(c - preferred)).Cast<int?>().FirstOrDefault() ?? 0;
    public static int RequiredDrill(int hardness) => Math.Max(1, hardness - 1);
    public static double ReturnFuel(int depthRows, double cargoFraction, double climb, double thrust, double multiplier)
    {
        // Straight ascent estimate plus acceleration, steering and reserve; detours/heat remain risks.
        var acceleration = Math.Max(.5, thrust - 6 * Math.Clamp(cargoFraction, 0, 1) - 14);
        var seconds = Math.Max(0, depthRows) / Math.Max(1, climb) + climb / acceleration + 4;
        return Math.Ceiling(seconds * (0.5 + 1.8 + 0.6) * multiplier * 1.25 + 5);
    }
    public static bool Eligible(string id, ISet<string> found, int deepest, int silver) => id switch
    {
        "bell" => deepest >= 35 && silver >= 3,
        "lantern" or "archive" => found.Contains(id),
        _ => false
    };
    public static bool TryClaim(string id, ISet<string> accepted, ISet<string> paid, ISet<string> found, int deepest, int silver, bool docked) =>
        docked && accepted.Contains(id) && Contracts.Any(c => c.Id == id) && Eligible(id, found, deepest, silver) && paid.Add(id);
}
