using KidsGameLauncher.Services;
using Xunit;
using static KidsGameLauncher.Services.WordDefenseRules;

namespace KidsGameLauncher.Tests;

public class WordDefenseTests
{
    [Fact]
    public void PreviewAndInspectionUseTheSameActiveTrail()
    {
        var game=new WordDefenseRules(Difficulty.Challenge);
        var center=new Tile(7,5);
        var preview=game.Preview(game.Find("CAT")!,center)!;
        Build(game,"CAT",7,5);
        var tower=game.At(center)!;
        Assert.Equal(8,preview.Coverage.Count);
        Assert.Equal(preview.Coverage,game.TrailCoverage(center,tower.Range));
        Assert.DoesNotContain(new Tile(9,4),preview.Coverage); // inactive entrance J5
        Assert.DoesNotContain(new Tile(5,3),preview.Coverage); // within circle, outside tile reach
        FinishWave(game);
        Assert.Contains(new Tile(9,4),game.TrailCoverage(center,tower.Range));
    }

    [Fact]
    public void ExtendingCatToCatsPreservesTheSpecialLinkAndPreviewsEachTower()
    {
        var game=new WordDefenseRules(Difficulty.Builder,opening:Opening.Link);
        Build(game,"CAT",6,4);
        FinishWave(game);
        Build(game,"ANT",7,4);
        Assert.True(game.Discard(game.Rack.ToList().IndexOf('D')));
        FinishWave(game);
        Build(game,"TREE",8,4);
        FinishWave(game);
        var cat=game.At(new Tile(6,4))!;
        var before=cat.Reload;
        var preview=game.Preview(game.Find("SUN",Role.Noun)!,new Tile(9,4))!;
        Assert.Contains("CATS",preview.Links);
        Assert.Contains(preview.TowerLinks,x=>x.Tower=="CAT"&&x.Before=="CAT"&&x.After=="CAT");
        Assert.Contains(preview.TowerLinks,x=>x.Tower=="SUN"&&x.Before==null&&x.After=="CATS");
        Build(game,"SUN",9,4);
        Assert.Equal(before,cat.Reload);
        Assert.Equal("CAT",cat.Link);
        Assert.Equal("CATS",game.At(new Tile(9,4))!.Link);
        Assert.All(preview.TowerLinks,x=>Assert.Equal(x.After,game.At(x.At)!.Link));
    }

    [Theory]
    [InlineData(Difficulty.Builder,0)]
    [InlineData(Difficulty.Challenge,1)]
    public void CanopyStarterSpellsItsFeaturedWordWithNormalDeliveries(Difficulty mode,int board)
    {
        var game=new WordDefenseRules(mode,board,opening:Opening.Canopy);
        Assert.Equal(new[]{"KITEA","CORN","WOLF","TREE","FORT"},OpeningDeliveries(mode,Opening.Canopy));
        Assert.Equal(6,game.RackSize);
        Assert.Equal(4,game.LettersPerWave);
        Build(game,"KITE",board==0?4:3,board==0?2:3);
        Assert.Equal("A",new string(game.Rack.ToArray()));
        FinishWave(game);
        Assert.Equal("ACORN",new string(game.Rack.ToArray()));
        Build(game,"ACORN",board==0?6:5,board==0?2:5);
        Assert.Contains("Noun:ACORN",game.KnownWords);
    }

    [Fact]
    public void CombatFeedbackMatchesRealShotsAndGateDamage()
    {
        var game=new WordDefenseRules(Difficulty.Builder);
        var from=new Tile(0,2);
        Build(game,"CAT",from.X,from.Y);
        Assert.True(game.Start());
        bool shot=false,breach=false;
        for(int i=0;i<300&&game.Phase==Stage.Defending;i++)
        {
            int hearts=game.Hearts;
            game.Tick();
            Assert.Equal(hearts-game.Hearts,game.BreachDamage);
            breach|=game.BreachDamage>0;
            foreach(var trace in game.Shots)
            {
                shot=true;
                Assert.Equal(from,trace.From);
                Assert.Contains(trace.To,game.TrailCoverage(from,3));
            }
        }
        Assert.True(shot);
        Assert.True(breach);
    }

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
    public void FiveToStartAndSixSlotsWithNoRefillOnPlacement()
    {
        var game=new WordDefenseRules();
        Assert.Equal(5,game.Rack.Count);
        Assert.Equal(6,game.RackSize);
        Assert.False(game.Discard(0));
        var picks=game.Pick("CAT");
        Assert.Equal("TAC",game.Draft(picks.Reverse().ToArray()));
        Assert.False(game.Build(picks,game.Path[1],out _));
        Assert.Equal("CATAR",new string(game.Rack.ToArray()));
        Build(game,"CAT",4,2);
        Assert.Equal("AR",new string(game.Rack.ToArray()));
        FinishWave(game);
        Assert.Equal("AROWLS",new string(game.Rack.ToArray()));
        Assert.Equal((2,4,0),(game.LastCarryover,game.LastDelivery,game.WastedLetters));
    }

    [Fact]
    public void UnspentLettersKeepTheirOrderAndExcessShipmentDoesNotReplaceThem()
    {
        var game=new WordDefenseRules();
        Build(game,"CAT",4,2);
        FinishWave(game);
        var kept=game.Rack.ToArray();
        FinishWave(game);
        Assert.Equal(kept,game.Rack);
        Assert.Equal((6,0,4),(game.LastCarryover,game.LastDelivery,game.WastedLetters));
        Assert.True(game.Discard(1));
        Assert.False(game.Discard(1));
    }

    [Fact]
    public void SavingLettersLetsAPlayerCompleteALinkOnALaterWave()
    {
        var game=new WordDefenseRules();
        Build(game,"CAT",2,2);
        FinishWave(game);
        Build(game,"OWL",3,2);
        Assert.True(game.Discard(game.Rack.ToList().IndexOf('S')));
        FinishWave(game);
        Assert.Equal("ARTREE",new string(game.Rack.ToArray()));
        var tree=game.Pick("TREE");
        Assert.False(game.Build(tree,new Tile(2,2),out _));
        Assert.Equal("CAT",game.At(new Tile(2,2))!.Card.Word);
        Assert.Empty(game.Links);
        Build(game,"TREE",4,2);
        Assert.Contains("COT",game.Links);
        Assert.NotEqual(game.Find("OWL")!.Range,game.Find("CAT")!.Range);
    }

    [Fact]
    public void BothLargerMapsHaveAContinuousTrailWithBridgesAndBlockedWater()
    {
        Assert.Equal((10,8),(Width,Height));
        var first=new WordDefenseRules();
        var second=new WordDefenseRules(board:1);
        Assert.NotEqual(first.MapName,second.MapName);
        foreach(var g in new[]{first,second})
        {
            Assert.Equal(Terrain.Entrance,g.Ground(g.Path[0]));
            Assert.Equal(Terrain.Gate,g.Ground(g.Path[^1]));
            Assert.True(g.Path.Count>22);
            Assert.Contains(g.Path,t=>g.Ground(t)==Terrain.Bridge);
            Assert.Equal(g.Path.Count,g.Path.Distinct().Count());
            Assert.All(g.Path.Zip(g.Path.Skip(1)),p=>Assert.Equal(1,p.First.Distance(p.Second)));
        }
        Assert.False(first.Build(first.Pick("CAT"),new Tile(5,2),out _));
        Assert.Equal(Terrain.Water,first.Ground(new Tile(5,2)));
    }

    [Fact]
    public void HordeSpawnsTogetherAndChallengeRushUsesBothEntrances()
    {
        var game=new WordDefenseRules(Difficulty.Challenge);
        Build(game,"CAT",4,2);
        Assert.True(game.Start());
        game.Tick();
        Assert.Equal(game.PackSize,game.Enemies.Count);
        Assert.All(game.Enemies,foe=>Assert.Equal(FoeKind.Skitter,foe.Kind));
        Assert.Equal(game.Planned-game.PackSize,game.RemainingEnemies);
        Assert.Contains(game.Enemies.GroupBy(game.Position), group=>group.Count()>1);
        for(int i=0;i<300&&game.Phase==Stage.Defending;i++)game.Tick();
        Assert.Equal(Stage.Planning,game.Phase);
        Assert.Equal(Threat.Rush,game.Brief.Threat);
        Assert.True(game.Brief.TwoEntrances);
        Build(game,"DOG",7,5);
        Assert.True(game.Start());
        game.Tick();
        Assert.Contains(game.Enemies,foe=>foe.Kind==FoeKind.Runner);
        Assert.Contains(game.Enemies,foe=>foe.Route==1);
        Assert.Contains(game.Enemies,foe=>foe.Route==0);
    }

    [Fact]
    public void SilverFromAnOreMinerExpandsFutureDeliveriesNotTheCurrentRack()
    {
        var game=new WordDefenseRules(Difficulty.Builder);
        Build(game,"CAT",4,2);
        FinishWave(game);
        Build(game,"DIG",1,3);
        Assert.Equal(Terrain.Ore,game.Ground(new Tile(1,3)));
        Assert.True(game.Discard(game.Rack.ToList().IndexOf('O')));
        FinishWave(game);
        Assert.Equal((2,1,1),(game.Silver,game.Gold,game.Platinum));
        var before=game.Rack.ToArray();
        var at=new Tile(4,2);
        var tower=game.At(at)!;
        Assert.True(game.UpgradeRack());
        Assert.Equal((8,5,1),(game.RackSize,game.LettersPerWave,game.Silver));
        Assert.Equal(before,game.Rack);
        Assert.True(game.Upgrade(Metal.Gold,at));
        Assert.True(game.Upgrade(Metal.Platinum,at));
        Assert.Same(tower,game.At(at));
        Build(game,"TREE",6,2);
        FinishWave(game);
        Assert.Equal(5,game.LastDelivery);
        Assert.Equal("ARBOWAR",new string(game.Rack.ToArray()));
    }

    [Fact]
    public void AWellPositionedDefenseCanFinishFiveWavesOnTheLimitedRack()
    {
        var g=new WordDefenseRules();
        Build(g,"CAT",4,2);
        FinishWave(g);
        Build(g,"OWL",6,2);
        FinishWave(g);
        Build(g,"STAR",3,4);
        FinishWave(g);
        Build(g,"BEAR",7,5);
        FinishWave(g);
        Build(g,"FORT",8,4);
        FinishWave(g);
        Assert.Equal(Stage.Won,g.Phase);
        Assert.Equal(WaveCount,g.WavesCleared);
    }

    [Fact]
    public void StarterOfferChangesRackButEasyAlwaysUsesFamiliarLetters()
    {
        var trail=new WordDefenseRules(Difficulty.Builder);
        var scout=new WordDefenseRules(Difficulty.Builder,opening:Opening.Lookout);
        var links=new WordDefenseRules(Difficulty.Builder,opening:Opening.Link);
        Assert.Contains(trail.Ideas(),w=>w.Word=="CAT");
        Assert.Contains(scout.Ideas(),w=>w.Word=="OWL");
        Assert.Equal("ANTD",links.NextLetters);
        Assert.Equal("DIGO",trail.NextLetters);
        var easy=new WordDefenseRules(Difficulty.Easy,opening:Opening.Lookout);
        Assert.Equal("CATAR",new string(easy.Rack.ToArray()));
    }

    [Fact]
    public void PlacementPreviewExplainsRangeAndFutureLinksWithoutCommitting()
    {
        var g=new WordDefenseRules(Difficulty.Builder,opening:Opening.Link);
        Build(g,"CAT",2,2);
        FinishWave(g);
        // Keep ANT for after TREE; the test takes the earliest viable place order while preserving the positions.
        Build(g,"ANT",3,2);
        Assert.True(g.Discard(g.Rack.ToList().IndexOf('D')));
        FinishWave(g);
        var target=new Tile(4,2);
        var preview=g.Preview(g.Find("TREE")!,target);
        Assert.NotNull(preview);
        Assert.Contains("CAT",preview.Links);
        Assert.NotEmpty(preview.Coverage);
        Assert.Empty(g.Links);
        Assert.Null(g.At(target));
        Build(g,"TREE",4,2);
        Assert.Equal(1,g.At(new Tile(2,2))!.Reload);
        Assert.Contains("Link:CAT",g.KnownWords);
        var miner=g.Find("DIG")!;
        var ore=g.Preview(miner,new Tile(1,3));
        Assert.NotNull(ore);
        Assert.Equal((2,1),(ore.Silver,ore.Gold));
        Assert.Null(g.Preview(miner,new Tile(5,2)));
    }
    [Theory]
    [InlineData("FORD")]
    [InlineData("TRESTLE")]
    [InlineData("AURORA")]
    [InlineData("SANDPIPER")]
    [InlineData("CAVERN")]
    public void NewWordsAreAvailableAsNounTowersOnEasy(string word)
    {
        var game=new WordDefenseRules();
        var tower=Assert.Single(game.Options(word),card=>card.Role==Role.Noun);
        Assert.True(tower.IsStructure);
        Assert.True(game.CanUse(tower,new Tile(4,2)));
    }

    [Fact]
    public void FordCanBeBuiltFromTheExistingBuilderShipments()
    {
        var game=new WordDefenseRules(Difficulty.Builder,opening:Opening.Lookout);
        Build(game,"BOW",4,2);
        FinishWave(game);
        Build(game,"GATE",6,2);
        FinishWave(game);
        Build(game,"FOAL",7,5);
        FinishWave(game);
        Build(game,"OWL",3,4);
        Assert.True(game.Discard(game.Rack.ToList().IndexOf('S')));
        FinishWave(game);
        Assert.Equal(5,game.Wave);
        Build(game,"FORD",4,5);
        Assert.Equal(Role.Noun,game.At(new Tile(4,5))!.Card.Role);
        Assert.Contains("Noun:FORD",game.KnownWords);
    }

    [Fact]
    public void FordOffersItsVerbOnlyWhereVerbsAreEnabled()
    {
        Assert.True(KnowsWord("FORD"));
        Assert.DoesNotContain(new WordDefenseRules().Options("FORD"),card=>card.Role==Role.Verb);
        var game=new WordDefenseRules(Difficulty.Builder);
        Assert.Contains(game.Options("FORD"),card=>card.Role==Role.Verb);
        Assert.False(KnowsWord("CUNT"));
    }

    [Fact]
    public void ExpandedDictionaryBuildsCommonNounsAndClassifiesRealInflections()
    {
        var game=new WordDefenseRules(Difficulty.Easy);
        Assert.True(DictionaryCount>=9000);
        Assert.Equal(Role.Noun,game.Find("BICYCLE",Role.Noun)!.Role);
        Assert.Equal(Role.Noun,game.Find("BUTTERFLY",Role.Noun)!.Role);
        Assert.Null(game.Find("CALMLY"));
        Assert.True(KnowsWord("CALMLY"));
        var challenge=new WordDefenseRules(Difficulty.Challenge);
        Assert.Equal(Role.Adverb,challenge.Find("CALMLY",Role.Adverb)!.Role);
        Assert.Equal(Role.Verb,challenge.Find("JUMPED",Role.Verb)!.Role);
        Assert.Contains(challenge.Options("SMOOTH"),card=>card.Role==Role.Adjective);
        Assert.Contains(challenge.Options("SMOOTH"),card=>card.Role==Role.Verb);
        Assert.False(KnowsWord("ZXZXZ"));
        Assert.True(game.Build(game.Pick("CAR"),new Tile(4,2),out var error),error);
        Assert.Contains("Noun:CAR",game.KnownWords);
    }

    [Fact]
    public void ChoosingAnAlternateRoleDoesNotChangeAnAuthoredTowerDefinition()
    {
        var game=new WordDefenseRules(Difficulty.Builder);
        Build(game,"CAT",4,2);
        FinishWave(game);
        var dogVerb=game.Find("DOG",Role.Verb);
        Assert.NotNull(dogVerb);
        Assert.False(dogVerb.IsStructure);
        Assert.True(game.Find("DOG",Role.Noun)!.IsStructure);
        Assert.True(game.Build(game.Pick("DOG"),new Tile(4,2),out var error,Role.Verb),error);
        Assert.Equal("CAT",game.At(new Tile(4,2))!.Card.Word);
        Assert.Contains("Verb:DOG",game.KnownWords);
        Assert.Equal("Chases runners first and hits them for +4.",game.Find("DOG")!.Meaning);
    }
}
