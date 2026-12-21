using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;
namespace KidsGameLauncher.Tests;
public class LetterSoundHuntTests
{
    [Fact]
    public async Task CatalogMigrationIsIdempotentAndPreservesParentAccessChoices()
    {
        var storage = new BrowserStorage();
        var data = await new AppDataService(storage).LoadAsync();
        var game = Assert.Single(data.Games, g => g.Title == "Letter Sound Hunt");
        Assert.Equal(GameLaunchMode.ExternalIframe, game.LaunchMode);
        Assert.Equal("games/letter-sound-hunt/index.html", game.LaunchTarget);
        Assert.DoesNotContain(game.Id, data.ProfileGameAccess["kid"]);
        var again = await new AppDataService(storage).LoadAsync();
        Assert.Single(again.Games, g => g.LaunchTarget == game.LaunchTarget);
        Assert.Equal(new[] { "memory" }, again.ProfileGameAccess["kid"]);
    }
}
