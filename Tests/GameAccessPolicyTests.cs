using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;

namespace KidsGameLauncher.Tests;
public class GameAccessPolicyTests
{
    [Fact]
    public void AddReviewOnlyContainsNewVisibleEligibleGames()
    {
        var games = new[] {
            new Game {Id="existing",LaunchTarget="memory-match"},
            new Game {Id="new",LaunchTarget="quick-math",MinAge=12},
            new Game {Id="hidden",IsCatalogEnabled=false},
            new Game {Id="renamed-slot",Title="Happy puzzle",LaunchTarget=BuiltInGames.SlotMachine,MinAge=3},
            new Game {Id="mature-custom",LaunchTarget="custom",MinAge=18}
        };
        Assert.Equal(new[]{"new"},GameAccessPolicy.Additions(games,["existing"]).Select(g=>g.Id));
        Assert.Equal(new[]{"existing","hidden","renamed-slot"},GameAccessPolicy.Removals(games,["existing","hidden","renamed-slot"]).Select(g=>g.Id));
    }
    [Fact]
    public void StableIdentitySurvivesRenamingAgeEditsAndDifferentStorageIds()
    {
        Assert.True(GameAccessPolicy.IsManualOnly(new Game{Id="anything",Title="Any name",LaunchTarget="/SLOT-MACHINE/",MinAge=null}));
        Assert.False(GameAccessPolicy.IsManualOnly(new Game{Title="Lucky Spin Slots",LaunchTarget="memory-match",MinAge=6,MaxAge=18}));
    }
    [Fact]
    public void FilteredRemovalAndRepeatAddAreExactNoOps()
    {
        var visible=new Game{Id="one"};var outside=new Game{Id="two"};
        Assert.Empty(GameAccessPolicy.Additions([visible],["one","two"]));
        Assert.Equal(new[]{"one"},GameAccessPolicy.Removals([visible],["one","two"]).Select(g=>g.Id));
        Assert.Empty(GameAccessPolicy.Removals([outside],["one"]));
    }
}
