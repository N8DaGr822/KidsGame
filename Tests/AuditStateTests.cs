using System.Collections;
using System.Reflection;
using KidsGameLauncher.Components;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.RenderTree;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;

namespace KidsGameLauncher.Tests;

public sealed class AuditStateTests : IAsyncLifetime
{
    private readonly ServiceProvider services;
    private readonly ComponentRenderer renderer;
    public AuditStateTests()
    {
        services = new ServiceCollection().AddLogging().AddSingleton<IJSRuntime>(new BrowserStorage())
            .AddSingleton<AppDataService>().AddSingleton<AppState>().AddSingleton<InteropService>()
            .AddSingleton<NavigationManager, TestNavigation>().BuildServiceProvider();
        renderer = new ComponentRenderer(services);
    }
    public Task InitializeAsync() => Task.CompletedTask;
    public async Task DisposeAsync()
    {
        await renderer.DisposeAsync();
        await services.DisposeAsync();
        Assert.Empty(renderer.Errors);
    }
    private static void Set(object game, string name, object value) => game.GetType()
        .GetField(name, BindingFlags.Instance | BindingFlags.NonPublic)!.SetValue(game, value);
    private static string Phase(object game) => ComponentRenderer.Field<object>(game, "phase").ToString()!;
    private async Task<Task> Begin(object game, string method, params object?[] args)
    {
        Task task = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { task = ComponentRenderer.Invoke(game, method, args); });
        return task;
    }
    private static string Label(object game, int tile) => (string)game.GetType()
        .GetMethod("CellLabel", BindingFlags.Instance | BindingFlags.NonPublic)!.Invoke(game, [tile])!;
    private async Task<string> RenderText(int id)
    {
        string result = "";
        await renderer.Dispatcher.InvokeAsync(() =>
        {
            var frames = (ArrayRange<RenderTreeFrame>)typeof(Renderer).GetMethod("GetCurrentRenderTreeFrames",
                BindingFlags.Instance | BindingFlags.NonPublic)!.Invoke(renderer, [id])!;
            result = string.Concat(frames.Array.Take(frames.Count).Where(f => f.FrameType == RenderTreeFrameType.Text).Select(f => f.TextContent));
        });
        return result;
    }

    [Fact]
    public async Task PatternKeepsAnswerButOnlyRevealsItDuringShowingAndAdvances()
    {
        var records = new List<CopyThePattern.CopyThePatternResult>();
        var (game, _) = await renderer.Mount<CopyThePattern>(new()
        {
            ["ForcedDifficulty"] = "Easy",
            ["OnComplete"] = EventCallback.Factory.Create<CopyThePattern.CopyThePatternResult>(this, records.Add)
        });
        var reveal = await Begin(game, "StartGame");
        var answer = ComponentRenderer.Field<HashSet<int>>(game, "patternCells").ToArray();
        Assert.Equal(3, answer.Length);
        Assert.Contains("lit tile", Label(game, answer[0]));
        await reveal;
        Assert.Equal("Guessing", Phase(game));
        Assert.DoesNotContain("lit tile", Label(game, answer[0]));
        foreach (var tile in answer) await renderer.Call(game, "OnCellTap", tile);
        Assert.Equal("Guessing", Phase(game));
        Assert.Equal(4, ComponentRenderer.Field<int>(game, "patternSize"));
        Assert.Equal(3, ComponentRenderer.Field<int>(game, "roundsReached"));
        var wrong = Enumerable.Range(0, 9).First(x => !ComponentRenderer.Field<HashSet<int>>(game, "patternCells").Contains(x));
        await renderer.Call(game, "OnCellTap", wrong);
        await renderer.Call(game, "EndRoundAsync");
        Assert.Equal("RoundEnd", Phase(game));
        Assert.Single(records); Assert.Equal(3, records[0].RoundsReached);
        await renderer.Call(game, "StartGame");
        Assert.Equal(3, ComponentRenderer.Field<int>(game, "patternSize"));
    }

    [Theory]
    [InlineData("reveal")]
    [InlineData("wrong")]
    [InlineData("next")]
    public async Task PatternExitInvalidatesEveryPendingTransition(string transition)
    {
        var records = new List<CopyThePattern.CopyThePatternResult>();
        var (game, _) = await renderer.Mount<CopyThePattern>(new() { ["ForcedDifficulty"] = "Easy", ["OnComplete"] = EventCallback.Factory.Create<CopyThePattern.CopyThePatternResult>(this, records.Add) });
        Task pending;
        if (transition == "reveal") pending = await Begin(game, "StartGame");
        else
        {
            await renderer.Call(game, "StartGame");
            var answer = ComponentRenderer.Field<HashSet<int>>(game, "patternCells").ToArray();
            if (transition == "wrong") pending = await Begin(game, "OnCellTap", Enumerable.Range(0,9).First(x => !answer.Contains(x)));
            else
            {
                foreach (var tile in answer.SkipLast(1)) await renderer.Call(game, "OnCellTap", tile);
                pending = await Begin(game, "OnCellTap", answer[^1]);
            }
        }
        await renderer.Call(game, "ExitToSetup"); await pending;
        Assert.Equal("Setup", Phase(game)); Assert.Single(records);
        await renderer.Call(game, "StartGame");
        Assert.Equal(3, ComponentRenderer.Field<int>(game, "patternSize"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "roundsReached"));
        Assert.False(ComponentRenderer.Field<bool>(game, "isHandlingTap"));
    }

    [Theory]
    [InlineData(false, 8)]
    [InlineData(true, 7)]
    public async Task EighthAnimalAnswerRendersResultExactlyOnce(bool lastWrong, int expected)
    {
        var records = new List<AnimalSoundGuessingGame.AnimalSoundGuessingGameResult>();
        var (game, id) = await renderer.Mount<AnimalSoundGuessingGame>(new() { ["ForcedDifficulty"] = "Easy", ["OnComplete"] = EventCallback.Factory.Create<AnimalSoundGuessingGame.AnimalSoundGuessingGameResult>(this, records.Add) });
        await renderer.Call(game, "StartGame");
        for (var i = 0; i < 8; i++)
        {
            var answer = ComponentRenderer.Field<IList>(game, "sessionAnimals")[i]!;
            var choice = i == 7 && lastWrong ? ComponentRenderer.Field<IList>(game, "currentChoices").Cast<object>().First(x => !Equals(x, answer)) : answer;
            await renderer.Call(game, "OnGuess", choice);
        }
        await renderer.Call(game, "FinishGame");
        Assert.Empty(renderer.Errors); Assert.Equal("Finished", Phase(game));
        Assert.Contains($"{expected}/8", await RenderText(id));
        Assert.Single(records); Assert.Equal(expected, records[0].Score);
        await renderer.Call(game, "ExitToSetup"); Assert.Single(records);
        await renderer.Call(game, "StartGame"); Assert.Equal(0, ComponentRenderer.Field<int>(game, "roundIndex"));
    }

    [Fact]
    public async Task TreasureClaimsOnceBeforeAwaitAndExitKeepsPartialCredit()
    {
        var records = new List<TreasureHunt.TreasureHuntResult>();
        var (game, _) = await renderer.Mount<TreasureHunt>(new() { ["OnComplete"] = EventCallback.Factory.Create<TreasureHunt.TreasureHuntResult>(this, records.Add) });
        await renderer.Call(game, "StartGame"); Set(game, "treasureIdx", 1);
        var pending = await Begin(game, "OnRoomTap", 1);
        await renderer.Call(game, "OnRoomTap", 2); await renderer.Call(game, "OnRoomTap", 1);
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "roundIndex"));
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "totalMoves"));
        await renderer.Call(game, "ExitToSetup"); await renderer.Call(game, "StartGame"); await pending;
        Assert.Single(records); Assert.Equal(1, records[0].TreasuresFound);
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "roundIndex"));
        for (var i = 0; i < 3; i++) { Set(game, "treasureIdx", 1); await renderer.Call(game, "OnRoomTap", 1); }
        await renderer.Call(game, "FinishGame");
        Assert.Equal("Finished", Phase(game)); Assert.Equal(2, records.Count); Assert.Equal(3, records[1].TreasuresFound);
    }

    [Fact]
    public async Task RobotResultUsesSolvedCounterAndPendingRunCannotTouchReplay()
    {
        var records = new List<RobotCommands.RobotCommandsResult>();
        var (game, id) = await renderer.Mount<RobotCommands>(new() { ["OnComplete"] = EventCallback.Factory.Create<RobotCommands.RobotCommandsResult>(this, records.Add) });
        await renderer.Call(game, "StartGame");
        for (var i = 0; i < 3; i++) await renderer.Call(game, "SolvedMazeAsync", 1);
        Assert.Contains("3/3 mazes solved", await RenderText(id)); Assert.Single(records); Assert.Equal(3, records[0].MazesSolved);
        await renderer.Call(game, "StartGame");
        var command = Enum.Parse(typeof(RobotCommands).GetNestedType("Command", BindingFlags.NonPublic)!, "TurnLeft");
        await renderer.Call(game, "AddCommand", command);
        var pending = await Begin(game, "RunProgramAsync");
        await renderer.Call(game, "ExitToSetup"); await renderer.Call(game, "StartGame"); await pending;
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "mazeNumber")); Assert.Equal(0, ComponentRenderer.Field<int>(game, "mazesSolved"));
        Assert.False(ComponentRenderer.Field<bool>(game, "running"));
        pending = await Begin(game, "SolvedMazeAsync", 1);
        await renderer.Call(game, "ExitToSetup"); await renderer.Call(game, "StartGame"); await pending;
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "mazeNumber")); Assert.Equal(0, ComponentRenderer.Field<int>(game, "mazesSolved"));
    }
    [Theory]
    [InlineData("pattern")]
    [InlineData("animal")]
    [InlineData("treasure")]
    [InlineData("robot")]
    public async Task RemovingComponentInvalidatesPendingContinuation(string kind)
    {
        object game; int id; Task pending;
        if (kind == "pattern")
        {
            var mounted = await renderer.Mount<CopyThePattern>(); (game, id) = (mounted.Component, mounted.Id);
            pending = await Begin(game, "StartGame");
        }
        else if (kind == "animal")
        {
            var mounted = await renderer.Mount<AnimalSoundGuessingGame>(); (game, id) = (mounted.Component, mounted.Id);
            await renderer.Call(game, "StartGame");
            pending = await Begin(game, "OnGuess", ComponentRenderer.Field<IList>(game, "currentChoices")[0]);
        }
        else if (kind == "treasure")
        {
            var mounted = await renderer.Mount<TreasureHunt>(); (game, id) = (mounted.Component, mounted.Id);
            await renderer.Call(game, "StartGame"); Set(game, "treasureIdx", 1);
            pending = await Begin(game, "OnRoomTap", 1);
        }
        else
        {
            var mounted = await renderer.Mount<RobotCommands>(); (game, id) = (mounted.Component, mounted.Id);
            await renderer.Call(game, "StartGame"); pending = await Begin(game, "SolvedMazeAsync", 1);
        }
        await renderer.Dispatcher.InvokeAsync(() => typeof(Renderer).GetMethod("RemoveRootComponent",
            BindingFlags.Instance | BindingFlags.NonPublic)!.Invoke(renderer, [id]));
        await pending;
        Assert.Empty(renderer.Errors);
        if (kind == "pattern") Assert.Equal("Showing", Phase(game));
        if (kind == "animal") Assert.Equal(0, ComponentRenderer.Field<int>(game, "roundIndex"));
        if (kind == "treasure") Assert.Equal(1, ComponentRenderer.Field<int>(game, "playerIdx"));
        if (kind == "robot") Assert.Equal(1, ComponentRenderer.Field<int>(game, "mazeNumber"));
    }

}
