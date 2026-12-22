using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;

namespace KidsGameLauncher.Tests;
public class GameShelfTests
{
    [Fact]
    public void FiltersEntitlementAndVisibilityBeforeChoosingOneRecentGame()
    {
        var available=new Game{Id="available"};var hidden=new Game{Id="hidden",IsCatalogEnabled=false};
        var history=Enumerable.Range(1,8).Select(i=>new PlayHistoryEntry{GameId="revoked",PlayedAtUtc=new DateTime(2026,1,i+2)}).ToList();
        history.Add(new(){GameId="hidden",PlayedAtUtc=new DateTime(2026,2,1)});
        history.Add(new(){GameId="available",PlayedAtUtc=new DateTime(2026,1,1)});
        Assert.Same(available,GameShelf.MostRecent([available,hidden],history));
    }
    [Fact]
    public void EmptyHistoryAndNoEntitledHistoryHaveNoShortcut()
    {
        Assert.Null(GameShelf.MostRecent([new Game{Id="one"}],[]));
        Assert.Null(GameShelf.MostRecent([], [new(){GameId="one"}]));
    }
    [Fact]
    public void MostRecentIsSingleAndDoesNotMutateTheBrowseCollection()
    {
        var games=new List<Game>{new(){Id="first"},new(){Id="second"},new(){Id="unplayed"}};
        var recent=GameShelf.MostRecent(games,[new(){GameId="first",PlayedAtUtc=new DateTime(2026,1,1)},new(){GameId="second",PlayedAtUtc=new DateTime(2026,2,1)},new(){GameId="second",PlayedAtUtc=new DateTime(2026,1,15)}]);
        Assert.Same(games[1],recent);Assert.Equal(new[]{"first","second","unplayed"},games.Select(g=>g.Id));
    }
    [Fact]
    public void BrowseUsesDisplayedTitleIgnoringCaseWithDeterministicTiesWithoutMutatingInput()
    {
        var games = new List<Game> {
            new() { Id="z", Title="Zebra", LaunchTarget="aaa" },
            new() { Id="tie-b", Title="apple" },
            new() { Id="b", Title="Bear", LaunchTarget="zzz" },
            new() { Id="tie-a", Title="Apple" }
        };
        Assert.Equal(new[] { "tie-a", "tie-b", "b", "z" }, GameShelf.Alphabetical(games).Select(g => g.Id));
        Assert.Equal(new[] { "tie-a", "tie-b", "b", "z" }, GameShelf.Alphabetical(games.AsEnumerable().Reverse()).Select(g => g.Id));
        Assert.Equal(new[] { "z", "tie-b", "b", "tie-a" }, games.Select(g => g.Id));
        Assert.Empty(GameShelf.Alphabetical([]));
    }
}
