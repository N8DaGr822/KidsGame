using System.Collections;
using KidsGameLauncher.Components;
using KidsGameLauncher.Pages;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;

namespace KidsGameLauncher.Tests;

public class GameLifecycleTests : IAsyncLifetime
{
    private readonly ServiceProvider services;
    private readonly ComponentRenderer renderer;
    public GameLifecycleTests()
    {
        services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<AppState>().AddSingleton<InteropService>()
            .AddSingleton<NavigationManager, TestNavigation>().BuildServiceProvider();
        renderer = new ComponentRenderer(services);
    }
    public Task InitializeAsync() => Task.CompletedTask;

    [Fact]
    public async Task DefenseWordBookIsPerProfileAndDeduplicatesDiscoveries()
    {
        var data = services.GetRequiredService<AppDataService>();
        await data.RecordDefenseWordsAsync("kid",["Noun:CAT","Link:CAT","Noun:CAT"]);
        await data.RecordDefenseWordsAsync("kid",["Link:CAT","Verb:DOG"]);
        Assert.Equal(new[]{"Link:CAT","Noun:CAT","Verb:DOG"},await data.GetDefenseWordBookAsync("kid"));
        Assert.Empty(await data.GetDefenseWordBookAsync("parent"));
    }
    public async Task DisposeAsync()
    {
        await renderer.DisposeAsync();
        await services.DisposeAsync();
        Assert.Empty(renderer.Errors);
    }

    [Fact]
    public async Task MemoryMismatchCannotTouchRestartedDeck()
    {
        var (game, _) = await renderer.Mount<MemoryMatchGame>();
        await renderer.Call(game, "StartGame");
        var cards = ComponentRenderer.Field<IList>(game, "cards");
        var first = cards[0]!;
        var key = first.GetType().GetProperty("MatchKey")!;
        var other = cards.Cast<object>().First(c => !Equals(key.GetValue(c), key.GetValue(first)));
        await renderer.Call(game, "FlipCard", first);
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "FlipCard", other); });
        await renderer.Call(game, "ResetToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.Null(ComponentRenderer.Field<object?>(game, "firstPick"));
        Assert.False(ComponentRenderer.Field<bool>(game, "isResolvingMismatch"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "moves"));
    }

    [Fact]
    public void FacedownMemoryCardDoesNotExposeItsIdentity()
    {
        var card = new MemoryMatchGame.CardState { Display = "Panda" };
        Assert.Equal("Card 4: face down", MemoryMatchGame.LabelForCard(card, 4, false));
        Assert.Equal("Card 4: Panda", MemoryMatchGame.LabelForCard(card, 4, true));
        card.IsFaceUp = true;
        Assert.Equal("Card 4: Panda", MemoryMatchGame.LabelForCard(card, 4, false));
        card.IsMatched = true;
        Assert.Equal("Card 4: Panda, matched", MemoryMatchGame.LabelForCard(card, 4, false));
        Assert.Equal("time:Animals:Hard", MemoryMatchGame.BestTimeKey("Animals", "Hard", false));
        Assert.NotEqual(MemoryMatchGame.BestTimeKey("Animals", "Hard", false), MemoryMatchGame.BestTimeKey("Animals", "Hard", true));
    }

    [Fact]
    public async Task MemoryPreviewDoesNotStartTimerOrAcceptMoves()
    {
        var (game, _) = await renderer.Mount<MemoryMatchGame>();
        typeof(MemoryMatchGame).GetField("previewEnabled", System.Reflection.BindingFlags.Instance |
            System.Reflection.BindingFlags.NonPublic)!.SetValue(game, true);
        await renderer.Call(game, "StartGame");
        var cards = ComponentRenderer.Field<IList>(game, "cards");
        Assert.True(ComponentRenderer.Field<bool>(game, "isPreviewing"));
        Assert.Null(ComponentRenderer.Field<System.Threading.Timer?>(game, "timer"));
        await renderer.Call(game, "FlipCard", cards[0]!);
        Assert.Null(ComponentRenderer.Field<object?>(game, "firstPick"));
        await renderer.Call(game, "EndPreview");
        Assert.False(ComponentRenderer.Field<bool>(game, "isPreviewing"));
        Assert.NotNull(ComponentRenderer.Field<System.Threading.Timer?>(game, "timer"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "elapsedSeconds"));
        await renderer.Call(game, "FlipCard", cards[0]!);
        Assert.Same(cards[0], ComponentRenderer.Field<object>(game, "firstPick"));
    }

    [Fact]
    public async Task AnimalRoundCannotAdvanceAfterRestart()
    {
        var (game, _) = await renderer.Mount<AnimalSoundGuessingGame>();
        await renderer.Call(game, "StartGame");
        var choices = ComponentRenderer.Field<IList>(game, "currentChoices");
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "OnGuess", choices[0]); });
        await renderer.Call(game, "ExitToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "roundIndex"));
        Assert.Equal("Guessing", ComponentRenderer.Field<object>(game, "roundState").ToString());
    }

    [Fact]
    public async Task ChessCpuCannotMoveOnRestartedBoard()
    {
        var (game, _) = await renderer.Mount<ChessGame>();
        await renderer.Call(game, "StartGame");
        var original = (int[,])ComponentRenderer.Field<int[,]>(game, "board").Clone();
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "ApplyPlayerMoveAsync", 6, 4, 4, 4); });
        await renderer.Call(game, "ExitToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.Equal(original.Cast<int>(), ComponentRenderer.Field<int[,]>(game, "board").Cast<int>());
        Assert.Equal("Player", ComponentRenderer.Field<object>(game, "turn").ToString());
    }

    [Fact]
    public async Task AutoBattleCannotContinueAfterExit()
    {
        var (game, _) = await renderer.Mount<AutoBattler>();
        await renderer.Call(game, "EnterDraft");
        var roster = (IEnumerable)typeof(AutoBattler).GetField("Roster", System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.NonPublic)!.GetValue(null)!;
        foreach (var unit in roster.Cast<object>().Take(3))
            await renderer.Call(game, "ToggleDraft", unit.GetType().GetProperty("Id")!.GetValue(unit));
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "StartBattle"); });
        await renderer.Call(game, "ExitToSetup");
        await renderer.Call(game, "EnterDraft");
        await pending;
        Assert.Equal("Draft", ComponentRenderer.Field<object>(game, "phase").ToString());
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "roundsTaken"));
    }

    [Fact]
    public async Task ParentCanOpenEnabledGamesWithoutAnAssignment()
    {
        var data = services.GetRequiredService<AppDataService>();
        services.GetRequiredService<AppState>().SetCurrentProfile((await data.GetProfilesAsync()).Single(p => p.Id == "parent"));
        var (host, _) = await renderer.Mount<GameHost>(new() { ["GameId"] = "chess" });
        Assert.Equal("chess", ComponentRenderer.Field<Models.Game>(host, "_game").Id);
    }

    [Theory]
    [InlineData(BuiltInGames.Scrabble)]
    [InlineData(BuiltInGames.ScrabbleDefense)]
    [InlineData(BuiltInGames.MathWorkshop)]
    public async Task NewLearningGamesAreInCatalogAndAppearAfterParentAllowsThem(string target)
    {
        var data = services.GetRequiredService<AppDataService>();
        var state = services.GetRequiredService<AppState>();
        var card = (await data.GetAllGamesAsync()).Single(g => g.LaunchTarget == target);
        Assert.DoesNotContain((await data.GetGamesForProfileAsync("kid")), g => g.Id == card.Id);
        await data.SetGameAccessAsync("kid", card.Id, true);
        Assert.Contains((await data.GetGamesForProfileAsync("kid")), g => g.Id == card.Id);
        state.SetCurrentProfile((await data.GetProfilesAsync()).Single(p => p.Id == "kid"));
        var (host, _) = await renderer.Mount<GameHost>(new() { ["GameId"] = card.Id });
        Assert.Equal(target, ComponentRenderer.Field<Models.Game>(host, "_game").LaunchTarget);
    }

    [Fact]
    public async Task GameHostRejectsUnassignedAndDisabledRoutesAndReloadsParameters()
    {
        var data = services.GetRequiredService<AppDataService>();
        var state = services.GetRequiredService<AppState>();
        state.SetCurrentProfile((await data.GetProfilesAsync()).Single(p => p.Id == "kid"));
        var (host, id) = await renderer.Mount<GameHost>(new() { ["GameId"] = "chess" });
        Assert.Equal("games", ((TestNavigation)services.GetRequiredService<NavigationManager>()).Destination);
        Assert.Null(ComponentRenderer.Field<object?>(host, "_game"));
        await renderer.Render(id, new() { ["GameId"] = "memory" });
        Assert.Equal("memory", ComponentRenderer.Field<Models.Game>(host, "_game").Id);
        var memory = (await data.GetAllGamesAsync()).Single(g => g.Id == "memory");
        memory.IsCatalogEnabled = false;
        await renderer.Render(id, new() { ["GameId"] = "memory" });
        Assert.Null(ComponentRenderer.Field<object?>(host, "_game"));
    }
}
