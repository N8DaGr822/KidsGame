using System.Collections;
using System.Reflection;
using KidsGameLauncher.Components;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.RenderTree;
using Microsoft.AspNetCore.Components.Web;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;

namespace KidsGameLauncher.Tests;

public class MannersGardenReadAloudTests
{
    [Fact]
    public async Task ListeningDoesNotAnswerAndMuteDisablesNarration()
    {
        var js = new SpeechBrowser();
        await using var services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(js).AddSingleton<AppDataService>().AddSingleton<InteropService>()
            .AddSingleton<NavigationManager, TestNavigation>().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var (game, id) = await renderer.Mount<MannersGarden>();
        await renderer.Call(game, "StartQuizSession");
        var choices = ComponentRenderer.Field<IList>(game, "shuffledChoices");
        var answer = choices[1]!;
        var expected = (string)answer.GetType().GetProperty("Text")!.GetValue(answer)!;
        var prompt = ComponentRenderer.Field<string>(game, "narratorText");
        js.Lines.Clear();

        var currentFrames = typeof(Renderer).GetMethod("GetCurrentRenderTreeFrames", BindingFlags.Instance | BindingFlags.NonPublic)!;

        (ulong EventId, bool Disabled)? FindInComponent(int componentId, string label)
        {
            var frames = (ArrayRange<RenderTreeFrame>)currentFrames.Invoke(renderer, [componentId])!;
            for (int i = 0; i < frames.Count; i++)
            {
                var frame = frames.Array[i];
                if (frame.FrameType == RenderTreeFrameType.Component && FindInComponent(frame.ComponentId, label) is { } child)
                    return child;
                if (frame.FrameType != RenderTreeFrameType.Element || frame.ElementName != "button") continue;
                string? aria = null;
                ulong eventId = 0;
                bool disabled = false;
                for (int j = i + 1; j < frames.Count && frames.Array[j].FrameType == RenderTreeFrameType.Attribute; j++)
                {
                    var attr = frames.Array[j];
                    if (attr.AttributeName == "aria-label") aria = (string?)attr.AttributeValue;
                    if (attr.AttributeName == "onclick") eventId = attr.AttributeEventHandlerId;
                    if (attr.AttributeName == "disabled") disabled = true;
                }
                if (aria == label) return (eventId, disabled);
            }
            return null;
        }

        (ulong EventId, bool Disabled) Find(string label) => FindInComponent(id, label)
            ?? throw new InvalidOperationException($"No button named '{label}' rendered.");

        Task<bool> IsDisabled(string label) =>
            renderer.Dispatcher.InvokeAsync(() => Find(label).Disabled);

        Task Click(string label) => renderer.Dispatcher.InvokeAsync(() =>
            renderer.DispatchEventAsync(Find(label).EventId, null, new MouseEventArgs()));

        Assert.False(await IsDisabled("Listen to the scenario"));
        Assert.False(await IsDisabled("Listen to answer B"));
        await Click("Listen to the scenario");
        await Click("Listen to answer B");
        Assert.Equal(new[] { prompt, expected }, js.Lines);
        Assert.Null(ComponentRenderer.Field<int?>(game, "selectedChoiceIndex"));
        Assert.Empty(ComponentRenderer.Field<IList>(game, "gardenItems"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "quizIndex"));

        await Click("Mute narration");
        Assert.True(await IsDisabled("Listen to answer B"));
        Assert.True(await IsDisabled("Listen to the scenario"));
        Assert.Equal(1, js.Stops);
        js.Lines.Clear();
        await renderer.Call(game, "ReadQuizChoiceAloud", 1);
        await renderer.Call(game, "ReadQuizPromptAloud");
        Assert.Empty(js.Lines);
        await Click("Unmute narration");
        Assert.False(await IsDisabled("Listen to answer B"));
        await Click("Listen to answer B");
        Assert.Equal(new[] { expected }, js.Lines);
        Assert.Empty(renderer.Errors);
    }

    private sealed class SpeechBrowser : IJSRuntime, IJSObjectReference
    {
        public List<string> Lines { get; } = [];
        public int Stops { get; private set; }

        public ValueTask<T> InvokeAsync<T>(string identifier, object?[]? args) => InvokeAsync<T>(identifier, default, args);

        public ValueTask<T> InvokeAsync<T>(string identifier, CancellationToken cancellationToken, object?[]? args)
        {
            if (identifier == "import") return ValueTask.FromResult((T)(object)this);
            if (identifier == "speak") Lines.Add((string)args![0]!);
            if (identifier == "stopSpeaking") Stops++;
            return ValueTask.FromResult(default(T)!);
        }

        public ValueTask DisposeAsync() => ValueTask.CompletedTask;
    }
}