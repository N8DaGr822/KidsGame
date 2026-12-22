using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;
namespace KidsGameLauncher.Tests;
public class GameStartTests
{
    [Fact] public void ExplicitIntentStartsOnceAndChoicesCancelIt()
    {
        var intent = new GameLaunchIntent();
        Assert.False(intent.TryConsume()); intent.Enable();
        Assert.True(intent.TryConsume()); Assert.False(intent.TryConsume());
        intent.Enable(); intent.Cancel(); Assert.False(intent.TryConsume());
        Assert.True(new GameLaunchIntent(true).TryConsume());
    }
    [Fact] public void EveryShippedNativeIdentityHasAPreviewWithoutChangingAssignment()
    {
        foreach(var native in BuiltInGames.All)
        {
            var game = new Game {Id="test",Title="Renamed",LaunchTarget=native.LaunchTarget,IsCatalogEnabled=false};
            Assert.True(GameStartCatalog.Supports(game));
            Assert.EndsWith(native.LaunchTarget+".svg",GameStartCatalog.Scene(game));
            Assert.Equal("play/test?start=1",GameStartCatalog.Route(game,true));
            Assert.Equal("play/test?start=quick",GameStartCatalog.Route(game,false));
            Assert.False(game.IsCatalogEnabled);
        }
    }
    [Fact] public void UnknownOrThirdPartyEntriesRemainDirectAndCannotBorrowShippedIdentity()
    {
        foreach(var game in new[]{new Game{Id="custom",LaunchTarget="unknown"},new Game{Id="custom",LaunchMode=GameLaunchMode.ExternalIframe,LaunchTarget="https://example.com/game"},new Game{Id="custom",LaunchMode=GameLaunchMode.ExternalIframe,LaunchTarget="memory-match"}})
        {
            Assert.False(GameStartCatalog.Supports(game));
            Assert.Equal("play/custom",GameStartCatalog.Route(game,true));
        }
        var cafe = new Game{LaunchMode=GameLaunchMode.ExternalIframe,LaunchTarget="games/critter-cafe/index.html"};
        Assert.True(GameStartCatalog.Supports(cafe));Assert.Equal("games/critter-cafe/start.webp",GameStartCatalog.Scene(cafe));
    }
}
