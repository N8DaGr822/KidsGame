namespace KidsGameLauncher.Services;

// One visit, one explicit Play gesture. A later Change Game/Replay never
// accidentally starts a second round. No preference or save data lives here.
public sealed class GameLaunchIntent(bool enabled = false)
{
    private bool pending = enabled;
    public void Enable() => pending = true;
    public void Cancel() => pending = false;
    public bool TryConsume()
    {
        if (!pending) return false;
        pending = false;
        return true;
    }
}
