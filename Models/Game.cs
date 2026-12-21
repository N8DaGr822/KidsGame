namespace KidsGameLauncher.Models;

public class Game
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Title { get; set; } = "";
    public string? Description { get; set; }

    // Local image path under wwwroot, e.g. "images/game-thumbs/memory-match.png".
    // Emoji stays as a fallback so existing localStorage data and partially
    // migrated game records keep rendering.
    public string? ThumbnailImagePath { get; set; }
    public string ThumbnailEmoji { get; set; } = "🎮";

    // Where GameHost navigates to launch this game - a route within this
    // app (e.g. "/play/inland-hauler") for games built as routed pages,
    // or an absolute URL if a game is hosted elsewhere and loaded in an
    // iframe.
    public string LaunchTarget { get; set; } = "";
    public GameLaunchMode LaunchMode { get; set; } = GameLaunchMode.InternalRoute;

    // Admin can hide a game from the entire catalog (e.g. still being
    // built) independent of any one kid's access list.
    public bool IsCatalogEnabled { get; set; } = true;

    // Suggested age range in years, editable per catalog entry (starts as
    // a copy of the BuiltInGame's suggested range when added, but admin
    // can override it - e.g. a custom iframe game has no BuiltInGame to
    // copy from). Null means "not set yet"; both sort as "unset" rather
    // than 0 so old catalog entries from before this field existed don't
    // suddenly look like toddler games.
    public int? MinAge { get; set; }
    public int? MaxAge { get; set; }
}

public enum GameLaunchMode
{
    InternalRoute,
    ExternalIframe
}
