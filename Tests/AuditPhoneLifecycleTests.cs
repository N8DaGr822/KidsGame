using System.Reflection;
using KidsGameLauncher.Components;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;
namespace KidsGameLauncher.Tests;

public sealed class AuditPhoneLifecycleTests : IAsyncLifetime
{
    private readonly ServiceProvider services;
    private readonly ComponentRenderer renderer;
    public AuditPhoneLifecycleTests()
    {
        services = new ServiceCollection().AddLogging().AddSingleton<IJSRuntime>(new BrowserStorage())
            .AddSingleton<AppDataService>().AddSingleton<AppState>().AddSingleton<InteropService>()
            .AddSingleton<NavigationManager, TestNavigation>().BuildServiceProvider();
        renderer = new ComponentRenderer(services);
    }
    public Task InitializeAsync() => Task.CompletedTask;
    public async Task DisposeAsync()
    {
        await renderer.DisposeAsync(); await services.DisposeAsync(); Assert.Empty(renderer.Errors);
    }
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task ShadowPendingAnswerCannotAdvanceAnotherSession(bool correct)
    {
        var (game, _) = await renderer.Mount<ShadowMatch>();
        await renderer.Call(game, "StartGame");
        var target = ComponentRenderer.Field<string>(game, "targetId");
        var choices = ComponentRenderer.Field<List<string>>(game, "choices");
        var index = choices.FindIndex(s => (s == target) == correct);
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "Pick", index); });
        Assert.True(ComponentRenderer.Field<bool>(game, "locked"));
        await renderer.Call(game, "ExitToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "round"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "score"));
        Assert.False(ComponentRenderer.Field<bool>(game, "locked"));
    }
    [Fact]
    public async Task DotsPendingCpuCannotClaimAnEdgeInAnotherSession()
    {
        var (game, _) = await renderer.Mount<DotsAndBoxes>();
        await renderer.Call(game, "StartGame");
        var player = Enum.Parse(typeof(DotsAndBoxes).GetNestedType("Turn", BindingFlags.NonPublic)!, "Player");
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "ClaimHEdge", 0, 0, player); });
        Assert.Equal(1, ComponentRenderer.Field<int[,]>(game, "hEdges")[0, 0]);
        await renderer.Call(game, "ExitToSetup");
        await renderer.Call(game, "StartGame");
        await pending;
        Assert.All(ComponentRenderer.Field<int[,]>(game, "hEdges").Cast<int>(), n => Assert.Equal(0, n));
        Assert.All(ComponentRenderer.Field<int[,]>(game, "vEdges").Cast<int>(), n => Assert.Equal(0, n));
    }
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task RemovingComponentInvalidatesPendingTransition(bool shadow)
    {
        object game; int id; Task pending = Task.CompletedTask;
        if (shadow)
        {
            var mounted = await renderer.Mount<ShadowMatch>(); game = mounted.Component; id = mounted.Id;
            await renderer.Call(game, "StartGame");
            await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "Pick", 0); });
        }
        else
        {
            var mounted = await renderer.Mount<DotsAndBoxes>(); game = mounted.Component; id = mounted.Id;
            await renderer.Call(game, "StartGame");
            var player = Enum.Parse(typeof(DotsAndBoxes).GetNestedType("Turn", BindingFlags.NonPublic)!, "Player");
            await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "ClaimHEdge", 0, 0, player); });
        }
        await renderer.Dispatcher.InvokeAsync(() => typeof(Microsoft.AspNetCore.Components.RenderTree.Renderer)
            .GetMethod("RemoveRootComponent", BindingFlags.Instance | BindingFlags.NonPublic)!.Invoke(renderer, [id]));
        await pending;
        if (shadow) Assert.Equal(1, ComponentRenderer.Field<int>(game, "round"));
        else Assert.Equal(1, ComponentRenderer.Field<int[,]>(game, "hEdges").Cast<int>().Count(n => n != 0)
            + ComponentRenderer.Field<int[,]>(game, "vEdges").Cast<int>().Count(n => n != 0));
        Assert.Empty(renderer.Errors);
    }

}
