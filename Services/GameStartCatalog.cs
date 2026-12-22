using KidsGameLauncher.Models;

namespace KidsGameLauncher.Services;

// Stable shipped launch identities only. Custom URLs and unknown routes retain
// their existing direct behavior; this never grants access or loads a remote page.
public static class GameStartCatalog
{
    private static readonly HashSet<string> Embedded = new(StringComparer.Ordinal)
    {
        "games/crown-and-banner/index.html", "games/highway-hauler/index.html",
        "games/critter-cafe/index.html", "games/word-family-workshop/index.html",
        "games/letter-sound-hunt/index.html", "games/truck-repair-bay/index.html"
    };
    public static bool Supports(Game game) => game.LaunchMode == GameLaunchMode.InternalRoute
        ? BuiltInGames.All.Any(g => g.LaunchTarget == game.LaunchTarget)
        : Embedded.Contains(game.LaunchTarget);
    public static string Scene(Game game) => game.LaunchTarget == "games/critter-cafe/index.html"
        ? "games/critter-cafe/start.webp"
        : $"images/game-start/{(game.LaunchMode == GameLaunchMode.InternalRoute ? game.LaunchTarget : game.LaunchTarget.Split('/')[1])}.svg";
    public static string Route(Game game, bool showStart) => $"play/{game.Id}" +
        (Supports(game) ? (showStart ? "?start=1" : "?start=quick") : "");
}
