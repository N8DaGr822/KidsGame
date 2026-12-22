using KidsGameLauncher.Models;

namespace KidsGameLauncher.Services;

// Bulk convenience is deliberately narrower than a parent's individual choice.
// LaunchTarget is the built-in identity; titles, IDs and age advice are editable.
public static class GameAccessPolicy
{
    public static bool IsManualOnly(Game game) =>
        string.Equals(game.LaunchTarget.Trim().Trim('/'), BuiltInGames.SlotMachine, StringComparison.OrdinalIgnoreCase)
        || game.MinAge >= 18;

    public static List<Game> Additions(IEnumerable<Game> filtered, IReadOnlyCollection<string> allowed) =>
        filtered.Where(g => g.IsCatalogEnabled && !IsManualOnly(g) && !allowed.Contains(g.Id)).ToList();

    public static List<Game> Removals(IEnumerable<Game> filtered, IReadOnlyCollection<string> allowed) =>
        filtered.Where(g => allowed.Contains(g.Id)).ToList();
}
