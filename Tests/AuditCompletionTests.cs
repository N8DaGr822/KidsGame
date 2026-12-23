using System.Reflection;
using System.Numerics;
using KidsGameLauncher.Components;
using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.JSInterop;
using Xunit;

namespace KidsGameLauncher.Tests;

// Functional fixtures contain their complete answers/deal; no puzzle-solving or
// hidden-data recovery algorithm is used. No production hooks or data are added.
public sealed class AuditCompletionTests : IAsyncLifetime
{
    private readonly ServiceProvider services;
    private readonly ComponentRenderer renderer;
    public AuditCompletionTests()
    {
        services = new ServiceCollection().AddLogging()
            .AddSingleton<IJSRuntime>(new BrowserStorage()).AddSingleton<AppDataService>()
            .AddSingleton<AppState>().AddSingleton<InteropService>()
            .AddSingleton<NavigationManager, TestNavigation>().BuildServiceProvider();
        renderer = new ComponentRenderer(services);
    }
    public Task InitializeAsync() => Task.CompletedTask;
    public async Task DisposeAsync()
    {
        await renderer.DisposeAsync(); await services.DisposeAsync(); Assert.Empty(renderer.Errors);
    }
    private static void Set(object game, string name, object? value) => game.GetType().GetField(name, BindingFlags.Instance | BindingFlags.NonPublic)!.SetValue(game, value);
    private static T Get<T>(object game, string name) => ComponentRenderer.Field<T>(game, name);

    private async Task KnownPhrase(Cryptogram game)
    {
        // Explicit synthetic identity mapping; the test supplies both answer and display.
        await renderer.Dispatcher.InvokeAsync(() =>
        {
            Set(game, "currentPhrase", "CAT"); Set(game, "plainPhrase", "CAT");
            Set(game, "cipherToPlain", new Dictionary<char,char>{{'C','C'},{'A','A'},{'T','T'}});
            Get<Dictionary<char,char>>(game,"guesses").Clear(); Get<HashSet<char>>(game,"locked").Clear();
        });
    }
    private async Task Guess(Cryptogram game, char letter)
    {
        await renderer.Dispatcher.InvokeAsync(() => Set(game,"selectedCipher",(char?)letter));
        await renderer.Call(game,"AssignLetter",letter);
    }
    private async Task PrepareLastGuess(Cryptogram game)
    {
        await KnownPhrase(game); await Guess(game,'C'); await Guess(game,'A');
        await renderer.Dispatcher.InvokeAsync(() => Set(game,"selectedCipher",(char?)'T'));
    }

    [Fact]
    public async Task CryptogramKnownAnswersCompleteThreeRoundsOnceAndReplay()
    {
        var records=new List<Cryptogram.CryptogramResult>();
        var (game,_)=await renderer.Mount<Cryptogram>(new(){["OnComplete"]=EventCallback.Factory.Create<Cryptogram.CryptogramResult>(this,r=>records.Add(r))});
        await renderer.Call(game,"StartGame");
        for(var i=0;i<3;i++){await PrepareLastGuess(game);await renderer.Call(game,"AssignLetter",'T');}
        Assert.Equal("Finished",Get<object>(game,"phase").ToString()); Assert.Single(records);Assert.Equal(3,records[0].PhrasesSolved);
        await renderer.Call(game,"StartGame");Assert.Equal("Playing",Get<object>(game,"phase").ToString());Assert.Equal(0,Get<int>(game,"phraseIndex"));
    }

    [Fact]
    public async Task CryptogramRepeatedFinalTapCannotSkipPhrase()
    {
        var (game,_)=await renderer.Mount<Cryptogram>();await renderer.Call(game,"StartGame");await PrepareLastGuess(game);
        Task a=Task.CompletedTask,b=Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(()=>{a=ComponentRenderer.Invoke(game,"AssignLetter",'T');b=ComponentRenderer.Invoke(game,"AssignLetter",'T');});
        await Task.WhenAll(a,b);Assert.Equal(1,Get<int>(game,"phraseIndex"));
    }

    [Fact]
    public async Task CryptogramExitAndReplayInvalidatePendingSolvedTransition()
    {
        var (game,_)=await renderer.Mount<Cryptogram>();await renderer.Call(game,"StartGame");await PrepareLastGuess(game);
        Task pending=Task.CompletedTask;await renderer.Dispatcher.InvokeAsync(()=>{pending=ComponentRenderer.Invoke(game,"AssignLetter",'T');});
        await renderer.Call(game,"ExitToSetup");await renderer.Call(game,"StartGame");await pending;
        Assert.Equal(0,Get<int>(game,"phraseIndex"));Assert.Equal("Playing",Get<object>(game,"phase").ToString());
    }

    [Fact]
    public async Task SolitaireKnownLegalInitialDealCompletesThroughAll52NormalCardMovesAndReplays()
    {
        var records=new List<Solitaire.SolitaireResult>();
        var (game,_)=await renderer.Mount<Solitaire>(new(){["OnComplete"]=EventCallback.Factory.Create<Solitaire.SolitaireResult>(this,r=>records.Add(r))});
        var cards=Enum.GetValues<CardSuit>().SelectMany(s=>Enumerable.Range(1,13).Select(r=>new PlayingCard{Suit=s,Rank=r})).ToList();
        // A valid seven-column Klondike deal (1..7 cards, only tops face up),
        // selected through a deterministic Random implementation of Fisher-Yates.
        var deal=new List<PlayingCard>();var at=0;
        for(var c=0;c<7;c++){deal.AddRange(cards.Skip(at).Take(c+1).Reverse());at+=c+1;}
        var target=cards.Skip(28).Reverse().Concat(deal.AsEnumerable().Reverse()).ToList();
        Set(game,"rng",new KnownDeckRandom(target));await renderer.Call(game,"StartGame");
        var pileType=typeof(Solitaire).GetNestedType("PileType",BindingFlags.NonPublic)!;
        object Pile(string name)=>Enum.Parse(pileType,name);
        for(var moved=0;moved<52;moved++)
        {
            var foundation=Get<List<PlayingCard>[]>(game,"foundations");var tableau=Get<List<PlayingCard>[]>(game,"tableau");
            var col=Array.FindIndex(tableau,c=>c.Count>0&&c[^1].Rank==foundation[(int)c[^1].Suit].Count+1);
            PlayingCard card;
            if(col>=0){card=tableau[col][^1];await renderer.Call(game,"OnCardClick",Pile("Tableau"),col,tableau[col].Count-1);}
            else{await renderer.Call(game,"OnCardClick",Pile("Stock"),0,0);var waste=Get<List<PlayingCard>>(game,"waste");card=waste[^1];await renderer.Call(game,"OnCardClick",Pile("Waste"),0,waste.Count-1);}
            await renderer.Call(game,"OnCardClick",Pile("Foundation"),(int)card.Suit,0);
        }
        Assert.Equal("Finished",Get<object>(game,"phase").ToString());Assert.Equal(52,Get<List<PlayingCard>[]>(game,"foundations").Sum(f=>f.Count));Assert.Single(records);Assert.True(records[0].Won);
        Set(game,"rng",new Random(42));await renderer.Call(game,"StartGame");Assert.Equal("Playing",Get<object>(game,"phase").ToString());Assert.Equal(24,Get<List<PlayingCard>>(game,"stock").Count);Assert.Empty(Get<List<PlayingCard>[]>(game,"foundations").SelectMany(x=>x));
    }
    [Fact]
    public async Task SolitaireAutoFinishCannotMoveOldKingsIntoReplayedDeal()
    {
        var (game,_)=await renderer.Mount<Solitaire>();await renderer.Call(game,"StartGame");
        // Reachable late-game fixture: every suit through Queen is already home,
        // four exposed Kings remain, and stock/waste are empty.
        var foundation=Enum.GetValues<CardSuit>().Select(s=>Enumerable.Range(1,12).Select(r=>new PlayingCard{Suit=s,Rank=r,FaceUp=true}).ToList()).ToArray();
        var columns=Enumerable.Range(0,7).Select(_=>new List<PlayingCard>()).ToArray();
        for(var i=0;i<4;i++)columns[i].Add(new PlayingCard{Suit=(CardSuit)i,Rank=13,FaceUp=true});
        await renderer.Dispatcher.InvokeAsync(()=>{Set(game,"foundations",foundation);Set(game,"tableau",columns);Set(game,"stock",new List<PlayingCard>());Set(game,"waste",new List<PlayingCard>());});
        Task pending=Task.CompletedTask;await renderer.Dispatcher.InvokeAsync(()=>{pending=ComponentRenderer.Invoke(game,"AutoFinishAsync");});
        await renderer.Call(game,"ExitToSetup");await renderer.Call(game,"StartGame");await pending;
        Assert.Empty(Get<List<PlayingCard>[]>(game,"foundations").SelectMany(x=>x));
        Assert.Equal(52,Get<List<PlayingCard>[]>(game,"tableau").Sum(x=>x.Count)+Get<List<PlayingCard>>(game,"stock").Count+Get<List<PlayingCard>>(game,"waste").Count);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task AirHockeySeventhGoalBoundaryRecordsOnceAndReplays(bool playerWins)
    {
        var records=new List<AirHockey.AirHockeyResult>();
        var (game,_)=await renderer.Mount<AirHockey>(new(){["OnComplete"]=EventCallback.Factory.Create<AirHockey.AirHockeyResult>(this,r=>records.Add(r))});
        await renderer.Call(game,"StartGame");
        // Explicit reachable score/goal-boundary fixture. The real physics loop
        // awards the seventh goal; this is not a claim of seven browser goals.
        await renderer.Dispatcher.InvokeAsync(()=>{
            Set(game,playerWins?"playerScore":"cpuScore",6);
            var puck=Get<PhysicsBody>(game,"puck");puck.Position=new Vector2(50,playerWins?-10:160);puck.Velocity=Vector2.Zero;
        });
        var deadline=DateTime.UtcNow.AddSeconds(5);
        while(records.Count==0&&DateTime.UtcNow<deadline)await Task.Delay(10);
        Assert.Single(records);Assert.Equal(playerWins,records[0].Won);
        Assert.Equal(7,playerWins?records[0].PlayerScore:records[0].CpuScore);
        Assert.Equal("Finished",Get<object>(game,"phase").ToString());
        await renderer.Call(game,"StartGame");Assert.Equal(0,Get<int>(game,"playerScore"));Assert.Equal(0,Get<int>(game,"cpuScore"));Assert.Equal("Playing",Get<object>(game,"phase").ToString());
    }

    [Fact]
    public async Task AirHockeyCpuCornerCollisionKeepsPuckInsideSideAndEndWalls()
    {
        var (game,_)=await renderer.Mount<AirHockey>();await renderer.Call(game,"StartGame");
        Get<CancellationTokenSource>(game,"_loopCts").Cancel();
        await renderer.Dispatcher.InvokeAsync(()=>{
            var puck=Get<PhysicsBody>(game,"puck");puck.Position=new Vector2(4.5f,4.5f);puck.Velocity=Vector2.Zero;
            var cpu=Get<PhysicsBody>(game,"cpuPaddle");cpu.Position=new Vector2(9,9);cpu.Velocity=Vector2.Zero;
        });
        for(var i=0;i<10;i++)await renderer.Call(game,"StepPhysics",1f/120f);
        var position=Get<PhysicsBody>(game,"puck").Position;
        Assert.True(position.X>=4.5f&&position.Y>=4.5f,$"Puck escaped the non-goal corner: {position}");
    }

    private async Task RemoveRoot(int id) => await renderer.Dispatcher.InvokeAsync(() =>
        typeof(Microsoft.AspNetCore.Components.RenderTree.Renderer)
            .GetMethod("RemoveRootComponent", BindingFlags.Instance | BindingFlags.NonPublic)!
            .Invoke(renderer, [id]));

    [Fact]
    public async Task CryptogramDisposalCancelsPendingKnownSolvedFixture()
    {
        var records = new List<Cryptogram.CryptogramResult>();
        var (game, id) = await renderer.Mount<Cryptogram>(new()
        {
            ["OnComplete"] = EventCallback.Factory.Create<Cryptogram.CryptogramResult>(this, r => records.Add(r))
        });
        await renderer.Call(game, "StartGame");
        await PrepareLastGuess(game);
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "AssignLetter", 'T'); });
        await RemoveRoot(id);
        await pending;
        Assert.Equal(0, Get<int>(game, "phraseIndex"));
        Assert.Empty(records);
    }

    [Fact]
    public async Task SolitaireDisposalCancelsPendingAutoFinishFixture()
    {
        var records = new List<Solitaire.SolitaireResult>();
        var (game, id) = await renderer.Mount<Solitaire>(new()
        {
            ["OnComplete"] = EventCallback.Factory.Create<Solitaire.SolitaireResult>(this, r => records.Add(r))
        });
        await renderer.Call(game, "StartGame");
        // Reachable end-state: all four suits through Queen, four exposed Kings.
        var foundations = Enum.GetValues<CardSuit>().Select(s => Enumerable.Range(1, 12)
            .Select(r => new PlayingCard { Suit = s, Rank = r, FaceUp = true }).ToList()).ToArray();
        var tableau = Enumerable.Range(0, 7).Select(_ => new List<PlayingCard>()).ToArray();
        for (var i = 0; i < 4; i++) tableau[i].Add(new() { Suit = (CardSuit)i, Rank = 13, FaceUp = true });
        await renderer.Dispatcher.InvokeAsync(() =>
        {
            Set(game, "foundations", foundations); Set(game, "tableau", tableau);
            Set(game, "stock", new List<PlayingCard>()); Set(game, "waste", new List<PlayingCard>());
        });
        Task pending = Task.CompletedTask;
        await renderer.Dispatcher.InvokeAsync(() => { pending = ComponentRenderer.Invoke(game, "AutoFinishAsync"); });
        var count = foundations.Sum(x => x.Count);
        await RemoveRoot(id);
        await pending;
        Assert.Equal(count, foundations.Sum(x => x.Count));
        Assert.Empty(records);
    }

    private sealed class KnownDeckRandom(List<PlayingCard> target) : Random
    {
        private readonly List<(CardSuit Suit,int Rank)> current=Enum.GetValues<CardSuit>().SelectMany(s=>Enumerable.Range(1,13).Select(r=>(s,r))).ToList();
        public override int Next(int maxValue)
        {
            var desired=target[maxValue-1];var j=current.FindIndex(c=>c.Suit==desired.Suit&&c.Rank==desired.Rank);
            (current[maxValue-1],current[j])=(current[j],current[maxValue-1]);return j;
        }
    }
}
