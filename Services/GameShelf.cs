using KidsGameLauncher.Models;

namespace KidsGameLauncher.Services;

public static class GameShelf
{
    // Sort only the already-entitled browse list, without changing saved order.
    public static List<Game> Alphabetical(IEnumerable<Game> games) => games
        .OrderBy(game => game.Title, StringComparer.OrdinalIgnoreCase)
        .ThenBy(game => game.Id, StringComparer.Ordinal)
        .ToList();

    public static Game? MostRecent(IReadOnlyCollection<Game> entitledGames, IEnumerable<PlayHistoryEntry> history)
    {
        var visible = entitledGames.Where(g => g.IsCatalogEnabled).ToDictionary(g => g.Id);
        // Filter before limiting: newer archived/revoked history must not hide an
        // older game the child can still play. This is a shortcut, not saved-state resume.
        return history.OrderByDescending(h => h.PlayedAtUtc)
            .Where(h => visible.ContainsKey(h.GameId))
            .Select(h => visible[h.GameId]).FirstOrDefault();
    }
}
