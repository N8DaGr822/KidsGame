using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;
namespace KidsGameLauncher.Tests;
public class CritterCafeTests
{
    [Fact] public async Task CafeCatalogIsIdempotentAndRequiresParentAssignment()
    {
        var storage = new BrowserStorage();
        var data = await new AppDataService(storage).LoadAsync();
        var game = Assert.Single(data.Games, g => g.Title == "Critter Café");
        Assert.Equal(GameLaunchMode.ExternalIframe, game.LaunchMode);
        Assert.Equal("games/critter-cafe/index.html", game.LaunchTarget);
        Assert.DoesNotContain(game.Id, data.ProfileGameAccess["kid"]);
        var again = await new AppDataService(storage).LoadAsync();
        Assert.Single(again.Games, g => g.LaunchTarget == game.LaunchTarget);
        Assert.Equal(new[] { "memory" }, again.ProfileGameAccess["kid"]);
    }
}
