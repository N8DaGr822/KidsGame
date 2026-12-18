using KidsGameLauncher.Services;
using Xunit;
using static KidsGameLauncher.Services.WordDefenseRules;

namespace KidsGameLauncher.Tests;

public class WordDefenseTests
{
    private static void Build(WordDefenseRules game,string word,int x,int y)
    {
        var picks=game.Pick(word);
        Assert.Equal(word.Length,picks.Length);
        Assert.True(game.Build(picks,new Tile(x,y),out var reason),reason);
    }

    private static void FinishWave(WordDefenseRules game)
    {
        Assert.True(game.Start());
        for(int i=0;i<300&&game.Phase==Stage.Defending;i++)game.Tick();
        Assert.NotEqual(Stage.Defending,game.Phase);
    }

    [Fact]
    public void DraftIsFreeAndRejectingRoadDoesNotSpendTiles()
    {
        var game=new WordDefenseRules();
        var picks=game.Pick("CAT");
        var saved=game.Rack.ToArray();
        Assert.Equal("TAC",game.Draft(picks.Reverse().ToArray()));
        Assert.Equal("CAT",game.Draft(picks));
        Assert.False(game.Build(picks,game.Path[1],out _));
        Assert.Equal(saved,game.Rack);
        Assert.Equal(4,game.RemainingBuilds);
        Build(game,"CAT",1,0);
        Assert.False(game.Build(game.Pick("ANT"),new Tile(1,0),out _));
        Assert.Equal("CAT",game.At(new Tile(1,0))!.Card.Word);
        Assert.False(game.Build(picks,new Tile(6,0),out _));
    }

    [Fact]
    public void ReservedGapCanCompleteAMapWordWithoutAnyTowerMoving()
    {
        var game=new WordDefenseRules();
        Build(game,"CAT",1,0);
        Build(game,"TREE",3,0);
        Assert.Empty(game.Links);
        Build(game,"ANT",2,0);
        Assert.Contains("CAT",game.Links);
        Assert.Equal(8,game.At(new Tile(1,0))!.Damage);
        Assert.Equal(6,game.At(new Tile(2,0))!.Damage);
        Assert.Equal(9,game.At(new Tile(3,0))!.Damage);
        Assert.False(game.Build(game.Pick("BOW"),new Tile(2,0),out _));
    }

    [Fact]
    public void ThreeTilesWithoutAWordDoNotGetABonusAndNounsHaveDifferentStats()
    {
        var game=new WordDefenseRules();
        Build(game,"CAT",1,0);
        Build(game,"TREE",2,0);
        Build(game,"ANT",3,0);
        Assert.Empty(game.Links);
        var cat=game.At(new Tile(1,0))!;
        var ant=game.At(new Tile(3,0))!;
        Assert.NotEqual(cat.Card.Damage,ant.Card.Damage);
        Assert.NotEqual(cat.Range,ant.Range);
    }

    [Fact]
    public void MapsHaveOneConnectedWindingPathAndDifferentTerrain()
    {
        var first=new WordDefenseRules();
        var second=new WordDefenseRules(board:1);
        Assert.NotEqual(first.MapName,second.MapName);
        foreach(var g in new[]{first,second})
        {
            Assert.Equal(Terrain.Entrance,g.Ground(g.Path[0]));
            Assert.Equal(Terrain.Gate,g.Ground(g.Path[^1]));
            Assert.Equal(g.Path.Count,g.Path.Distinct().Count());
            Assert.All(g.Path.Zip(g.Path.Skip(1)),p=>Assert.Equal(1,p.First.Distance(p.Second)));
            Assert.True(g.Path.Select(t=>t.Y).Distinct().Count()>3);
        }
    }

    [Fact]
    public void MinersPayMetalAndUpgradesChangeStatsNotTowerLocation()
    {
        var game=new WordDefenseRules(Difficulty.Builder);
        Build(game,"CAT",3,2);
        Build(game,"ANT",5,0);
        Build(game,"TREE",3,4);
        Build(game,"DIG",1,3);
        Assert.Equal(Terrain.Ore,game.Ground(new Tile(1,3)));
        FinishWave(game);
        Assert.Equal((2,1,0),(game.Silver,game.Gold,game.Platinum));
        var t=new Tile(3,2);
        var placed=game.At(t)!;
        int damage=placed.Damage;
        Assert.True(game.Upgrade(Metal.Gold,t));
        Assert.Equal(damage+2,placed.Damage);
        Assert.Same(placed,game.At(t));
        Assert.True(game.Draw());
        FinishWave(game);
        Assert.True(game.Upgrade(Metal.Platinum,t));
        Assert.True(placed.Echo);
        Assert.Same(placed,game.At(t));
    }

    [Fact]
    public void AdvancedModifiersStayOutOfEasyAndAttachToAPlacedTower()
    {
        var easy=new WordDefenseRules();
        Assert.Null(easy.Find("DIG"));
        Assert.Null(new WordDefenseRules(Difficulty.Builder).Find("FAST"));
        var g=new WordDefenseRules(Difficulty.Challenge);
        Build(g,"CAT",3,2); Build(g,"ANT",5,0); Build(g,"TREE",3,4); Build(g,"DIG",1,3);
        Assert.False(g.Build(g.Pick("FAST"),new Tile(1,3),out _));
        Assert.True(g.Build(g.Pick("FAST"),new Tile(3,2),out var reason),reason);
        Assert.Equal(Job.Quick,g.At(new Tile(3,2))!.Modifier!.Job);
        Assert.Equal(1,g.At(new Tile(3,2))!.Reload);
        Assert.NotEqual(g.Find("FAST")!.Impact,g.Find("QUICKLY")!.Impact);
    }

    [Fact]
    public void AWellPositionedDefenseCanFinishFiveWaves()
    {
        var game=new WordDefenseRules();
        Build(game,"CAT",3,2);Build(game,"ANT",4,2);Build(game,"TREE",3,4);Build(game,"BOW",5,4);
        while(!game.IsOver)
        {
            if(game.Wave==2){Build(game,"STAR",4,0);Build(game,"FORT",1,4); }
            FinishWave(game);
        }
        Assert.Equal(Stage.Won,game.Phase);
        Assert.Equal(WaveCount,game.WavesCleared);
    }
}
