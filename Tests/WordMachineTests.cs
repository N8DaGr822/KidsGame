using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;
namespace KidsGameLauncher.Tests;
public class WordMachineTests
{
    [Fact]
    public async Task CatalogAddsMachineWithoutGrantingAccessOrChangingExistingChoices()
    {
        var storage = new BrowserStorage();
        var data = await new AppDataService(storage).LoadAsync();
        var game = Assert.Single(data.Games, g => g.Title == "Word Machine");
        Assert.Equal(GameLaunchMode.ExternalIframe, game.LaunchMode);
        Assert.Equal("CVC word families", game.Description);
        Assert.Equal("games/word-family-workshop/index.html", game.LaunchTarget);
        Assert.DoesNotContain(game.Id, data.ProfileGameAccess["kid"]);
        var again = await new AppDataService(storage).LoadAsync();
        Assert.Single(again.Games, g => g.LaunchTarget == game.LaunchTarget);
        Assert.Equal(new[] { "memory" }, again.ProfileGameAccess["kid"]);
    }
}
