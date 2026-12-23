using System.Numerics;
using System.Reflection;
using KidsGameLauncher.Components;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;
using Xunit.Abstractions;

namespace KidsGameLauncher.Tests;

public sealed class AuditPhoneTests(ITestOutputHelper output) : IAsyncLifetime
{
    private ServiceProvider services = null!;
    private ComponentRenderer renderer = null!;

    public Task InitializeAsync()
    {
        services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<AppState>().AddSingleton<InteropService>()
            .AddSingleton<NavigationManager, TestNavigation>().BuildServiceProvider();
        renderer = new ComponentRenderer(services);
        return Task.CompletedTask;
    }

    public async Task DisposeAsync()
    {
        await renderer.DisposeAsync();
        await services.DisposeAsync();
        Assert.Empty(renderer.Errors);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task HockeyCornerTrajectoryEscapesUnderNormalCpuMotion(bool rightCorner)
    {
        var (game, _) = await renderer.Mount<AirHockey>();
        await renderer.Call(game, "StartGame");
        ComponentRenderer.Field<CancellationTokenSource>(game, "_loopCts").Cancel();
        var puck = ComponentRenderer.Field<PhysicsBody>(game, "puck");
        var cpu = ComponentRenderer.Field<PhysicsBody>(game, "cpuPaddle");
        await renderer.Dispatcher.InvokeAsync(() =>
        {
            puck.Position = new Vector2(rightCorner ? 95.5f : 4.5f, 4.5f);
            puck.Velocity = Vector2.Zero;
            cpu.Position = new Vector2(rightCorner ? 91f : 9f, 9f);
            cpu.Velocity = Vector2.Zero;
        });
        var step = typeof(AirHockey).GetMethod("StepPhysics", BindingFlags.NonPublic | BindingFlags.Instance)!;
        var deepest = puck.Position.Y;
        var distance = 0f;
        var previous = puck.Position;
        for (var i = 0; i < 240; i++)
        {
            var goal = await renderer.Dispatcher.InvokeAsync(() => (bool?)step.Invoke(game, [1f / 120f]));
            Assert.InRange(puck.Position.X, 4.5f, 95.5f);
            if (puck.Position.X < 39.5f || puck.Position.X > 60.5f)
                Assert.InRange(puck.Position.Y, 4.5f, 145.5f);
            Assert.True(puck.Velocity.Length() <= 260.001f, "Existing speed cap must hold");
            deepest = Math.Max(deepest, puck.Position.Y);
            distance += Vector2.Distance(previous, puck.Position);
            previous = puck.Position;
            if (goal is not null) break;
        }
        output.WriteLine($"Corner={(rightCorner ? "right" : "left")}; deepest={deepest:F2}; travel={distance:F2}; final={puck.Position}");
        Assert.True(deepest > 45f && distance > 40f,
            $"Puck must leave the corner under normal CPU motion, not be clamped there: deepest={deepest}, travel={distance}");
    }
}
