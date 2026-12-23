using KidsGameLauncher.Components;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;

namespace KidsGameLauncher.Tests;

public class FishingRemasterTests
{
    [Fact]
    public async Task ParentSettingsAreIsolatedBackwardCompatibleAndDoNotWriteOnRead()
    {
        var storage = new BrowserStorage();
        var service = new AppDataService(storage);
        var data = await service.LoadAsync();
        data.Profiles.Add(new() { Id = "sibling", Name = "Sibling" });
        await service.SaveAsync();
        var original = storage.Values["kgl_appdata"];
        var json = System.Text.Json.Nodes.JsonNode.Parse(original)!;
        json.AsObject().Remove("FishingSettings");
        storage.Values["kgl_appdata"] = json.ToJsonString();
        service = new AppDataService(storage);
        await service.LoadAsync();
        var writes = storage.Writes;
        Assert.Equal(new KidsGameLauncher.Models.FishingSettings(), await service.GetFishingSettingsAsync("kid"));
        Assert.Equal(writes, storage.Writes);
        var settings = new KidsGameLauncher.Models.FishingSettings { Mode = FishingMode.Numbers, Length = FishingRoundLength.Full, Challenge = true, Strikes = true };
        await service.SetFishingSettingsAsync("kid", settings);
        service = new AppDataService(storage);
        Assert.Equal(settings, await service.GetFishingSettingsAsync("kid"));
        Assert.Equal(new KidsGameLauncher.Models.FishingSettings(), await service.GetFishingSettingsAsync("sibling"));
        Assert.Contains("memory", (await service.LoadAsync()).ProfileGameAccess["kid"]);
        await service.DeleteProfileAsync("kid");
        Assert.False((await service.LoadAsync()).FishingSettings.ContainsKey("kid"));
    }

    [Theory]
    [InlineData(FishingMode.Letters, 26, "A", "Z")]
    [InlineData(FishingMode.Numbers, 20, "1", "20")]
    [InlineData(FishingMode.Colors, 6, "Blue", "Red")]
    public void QuickUsesFiveUniqueShuffledTargetsAndFullKeepsWholeMode(
        FishingMode mode, int count, string first, string last)
    {
        var full = FishingRules.RoundTargets(mode, FishingRoundLength.Full, new Random(2));
        Assert.Equal(count, full.Length);
        Assert.Equal(first, full[0]);
        Assert.Equal(last, full[^1]);
        var deals = Enumerable.Range(1, 6)
            .Select(seed => FishingRules.RoundTargets(mode, FishingRoundLength.Quick, new Random(seed))).ToArray();
        foreach (var quick in deals)
        {
            Assert.Equal(5, quick.Length);
            Assert.Equal(5, quick.Distinct().Count());
            Assert.All(quick, symbol => Assert.Contains(symbol, full));
        }
        Assert.True(deals.Select(deal => string.Join(",", deal)).Distinct().Count() > 1);
        Assert.Equal(3, FishingRules.StrikeBudget(deals[0].Length));
        Assert.Equal(Math.Max(3, count / 2), FishingRules.StrikeBudget(count));
    }

    [Theory]
    [InlineData(FishingMode.Letters, "G")]
    [InlineData(FishingMode.Numbers, "20")]
    [InlineData(FishingMode.Colors, "Red")]
    public void EachPondHasExactlyThreeCorrectFishAndFourDistinctDistractors(FishingMode mode, string target)
    {
        var pond = FishingRules.PondSymbols(mode, target, new Random(17));
        Assert.Equal(7, pond.Length);
        Assert.Equal(3, pond.Count(symbol => symbol == target));
        Assert.Equal(4, pond.Where(symbol => symbol != target).Distinct().Count());
    }

    [Fact]
    public void ChallengeCluesDifferFromTheAnswerAndDoNotChangeColorRules()
    {
        Assert.Equal("a", FishingRules.FishLabel(FishingMode.Letters, "A", true, false));
        Assert.Equal("A", FishingRules.TargetClue(FishingMode.Letters, "A", true, false));
        Assert.Equal("A", FishingRules.FishLabel(FishingMode.Letters, "A", true, true));
        Assert.Equal("a", FishingRules.TargetClue(FishingMode.Letters, "A", true, true));
        Assert.Equal("After 7?", FishingRules.TargetClue(FishingMode.Numbers, "8", true, false));
        Assert.Equal("After 0?", FishingRules.TargetClue(FishingMode.Numbers, "1", true, false));
        Assert.Equal("8", FishingRules.FishLabel(FishingMode.Numbers, "8", true, false));
        Assert.False(FishingRules.SupportsChallenge(FishingMode.Colors));
        Assert.Equal("Red", FishingRules.TargetClue(FishingMode.Colors, "Red", true, false));
    }

    [Fact]
    public void PersonalBestKeysDoNotMixDifferentRulesets()
    {
        var keys = from length in Enum.GetValues<FishingRoundLength>()
                   from challenge in new[] { false, true }
                   from strikes in new[] { false, true }
                   select FishingRules.RecordKey(FishingMode.Letters, length, challenge, strikes);
        Assert.Equal(8, keys.Distinct().Count());
        Assert.Equal(FishingRules.RecordKey(FishingMode.Colors, FishingRoundLength.Quick, false, true),
            FishingRules.RecordKey(FishingMode.Colors, FishingRoundLength.Quick, true, true));
    }

    [Fact]
    public async Task QuickGameFinishesOnItsFifteenthCatchAndReportsExactlyOnce()
    {
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var reports = new List<FishingGame.FishingResult>();
        var (game, _) = await renderer.Mount<FishingGame>(new()
        {
            ["OnComplete"] = EventCallback.Factory.Create<FishingGame.FishingResult>(this, (Action<FishingGame.FishingResult>)reports.Add)
        });
        await renderer.Call(game, "StartGame");
        FishingGame.FishState? oldFish = null;

        for (var round = 0; round < 5; round++)
        {
            Assert.Equal(round, ComponentRenderer.Field<int>(game, "targetIndex"));
            var target = ComponentRenderer.Field<string>(game, "target");
            var fish = ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes")
                .Where(entry => entry.Symbol == target).ToArray();

            foreach (var chosen in fish)
            {
                await renderer.Call(game, "Cast");
                await renderer.Call(game, "CatchFish", chosen);
                var before = ComponentRenderer.Field<int>(game, "attempts");
                await renderer.Call(game, "CatchFish", chosen);
                Assert.Equal(before, ComponentRenderer.Field<int>(game, "attempts"));
                Task reel = Task.CompletedTask;
                await renderer.Dispatcher.InvokeAsync(() => { reel = ComponentRenderer.Invoke(game, "Reel"); });
                await renderer.Call(game, "Reel");
                await reel;
                Assert.Equal(before + 1, ComponentRenderer.Field<int>(game, "attempts"));
            }

            if (round < 4) Assert.Empty(reports);
            oldFish = fish[0];
        }

        await renderer.Call(game, "CatchFish", oldFish!);
        Assert.True(ComponentRenderer.Field<bool>(game, "gameWon"));
        var result = Assert.Single(reports);
        Assert.Equal(5, result.TargetsCompleted);
        Assert.Equal(15, result.Attempts);
        Assert.Contains("Quick", result.Mode);
        Assert.Empty(renderer.Errors);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ThreeMissesOnlyEndTheQuickRoundWhenStrikesAreEnabled(bool enabled)
    {
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var reports = new List<FishingGame.FishingResult>();
        var (game, _) = await renderer.Mount<FishingGame>(new() {
            ["OnComplete"] = EventCallback.Factory.Create<FishingGame.FishingResult>(this, (Action<FishingGame.FishingResult>)reports.Add)
        });
        await renderer.Dispatcher.InvokeAsync(() =>
        {
            var strikes = typeof(FishingGame).GetField("strikesEnabled",
                System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic)!;
            strikes.SetValue(game, enabled);
        });
        await renderer.Call(game, "StartGame");

        var target = ComponentRenderer.Field<string>(game, "target");
        var misses = ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes")
            .Where(entry => entry.Symbol != target).Take(3).ToArray();
        for (var index = 0; index < misses.Length; index++)
        {
            await renderer.Call(game, "Cast");
            await renderer.Call(game, "CatchFish", misses[index]);
            await renderer.Call(game, "Reel");
            Assert.Equal(enabled && index == 2, ComponentRenderer.Field<bool>(game, "gameOver"));
        }

        var matching = ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes")
            .First(entry => entry.Symbol == target);
        await renderer.Call(game, "Cast");
        await renderer.Call(game, "CatchFish", matching);
        await renderer.Call(game, "Reel");
        Assert.Equal(enabled ? 3 : 4, ComponentRenderer.Field<int>(game, "attempts"));
        Assert.Equal(enabled ? 0 : 1, ComponentRenderer.Field<int>(game, "caughtCount"));
        Assert.Equal(enabled ? 1 : 0, reports.Count);
        Assert.Empty(renderer.Errors);
    }


    [Fact]
    public async Task CatchAnimationFromAnAbandonedRoundCannotAffectTheNewRound()
    {
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var (game, _) = await renderer.Mount<FishingGame>();
        await renderer.Call(game, "StartGame");
        var target = ComponentRenderer.Field<string>(game, "target");
        var fish = ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes").First(entry => entry.Symbol == target);
        await renderer.Call(game, "Cast");
        await renderer.Call(game, "CatchFish", fish);
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "Reel"); });
        await renderer.Call(game, "ResetToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "caughtCount"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "attempts"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "targetIndex"));
        Assert.Equal(7, ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes").Count);
        Assert.Empty(renderer.Errors);
    }
    [Theory]
    [InlineData("Cast")]
    [InlineData("Bite")]
    [InlineData("Reel")]
    public async Task ResetDuringEachPhaseCancelsOldActions(string exitPhase)
    {
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var reports = new List<FishingGame.FishingResult>();
        var (game, _) = await renderer.Mount<FishingGame>(new() {
            ["OnComplete"] = EventCallback.Factory.Create<FishingGame.FishingResult>(this, (Action<FishingGame.FishingResult>)reports.Add)
        });
        Task pending = Task.CompletedTask;
        if (exitPhase == "Cast")
            await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "Cast"); });
        else
        {
            await renderer.Call(game, "Cast");
            var target = ComponentRenderer.Field<string>(game, "target");
            var fish = ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes").First(f => f.Symbol == target);
            await renderer.Call(game, "CatchFish", fish);
            if (exitPhase == "Reel")
                await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "Reel"); });
        }
        await renderer.Call(game, "ResetToSetup");
        await renderer.Call(game, "ResetToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.Single(reports);
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "attempts"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "caughtCount"));
        Assert.Empty(renderer.Errors);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ComponentRemovalCancelsOwnedAnimation(bool reel)
    {
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var (game, id) = await renderer.Mount<FishingGame>();
        if (reel)
        {
            await renderer.Call(game, "Cast");
            var target = ComponentRenderer.Field<string>(game, "target");
            await renderer.Call(game, "CatchFish", ComponentRenderer.Field<List<FishingGame.FishState>>(game, "fishes").First(f => f.Symbol == target));
        }
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, reel ? "Reel" : "Cast"); });
        await renderer.Dispatcher.InvokeAsync(() => typeof(Microsoft.AspNetCore.Components.RenderTree.Renderer).GetMethod("RemoveRootComponent",
            System.Reflection.BindingFlags.Instance | System.Reflection.BindingFlags.NonPublic)!.Invoke(renderer, [id]));
        await pending;
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "attempts"));
        Assert.Empty(renderer.Errors);
    }

    [Fact]
    public async Task SavedParentSettingsAreAppliedBeforeAutomaticStart()
    {
        var storage = new BrowserStorage();
        var data = new AppDataService(storage);
        await data.SetFishingSettingsAsync("kid", new() { Mode = FishingMode.Colors, Length = FishingRoundLength.Full, Strikes = true });
        await using var services = new ServiceCollection().AddLogging().AddSingleton<IJSRuntime>(storage)
            .AddSingleton(data).AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var (game, _) = await renderer.Mount<FishingGame>(new() { ["ProfileId"] = "kid" });
        Assert.True(ComponentRenderer.Field<bool>(game, "started"));
        Assert.Equal(6, ComponentRenderer.Field<string[]>(game, "roundTargets").Length);
        Assert.True(ComponentRenderer.Field<bool>(game, "strikesEnabled"));
        Assert.Equal("Blue", ComponentRenderer.Field<string>(game, "target"));
        Assert.Empty(renderer.Errors);
    }

    [Fact]
    public async Task CompletionIsReportedBeforeAnImmediateReplayCancelsOldBestWork()
    {
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<InteropService>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        FishingGame? game = null;
        var reports = new List<FishingGame.FishingResult>();
        var mounted = await renderer.Mount<FishingGame>(new() {
            ["ProfileId"] = "kid",
            ["OnComplete"] = EventCallback.Factory.Create<FishingGame.FishingResult>(this, async result => {
                reports.Add(result);
                await renderer.Call(game!, "StartGame");
            })
        });
        game = mounted.Component;
        var token = ComponentRenderer.Field<CancellationTokenSource>(game, "run").Token;
        await renderer.Call(game, "FinishGame", token);
        Assert.Single(reports);
        Assert.True(token.IsCancellationRequested);
        Assert.False(ComponentRenderer.Field<bool>(game, "gameWon"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "attempts"));
        Assert.Empty(renderer.Errors);
    }

}
