using System.Text.Json;
using KidsGameLauncher.Models;
using KidsGameLauncher.Services;
using Xunit;
namespace KidsGameLauncher.Tests;
public class MineExpeditionRulesTests
{
    [Fact] public void OpenStarterShaftFindsSolidLandingWithoutChangingWorld()
    {
        var floor = Enumerable.Repeat(true,24).ToArray(); floor[12]=false;
        var before=floor.ToArray();var col=MineExpeditionRules.LandingColumn(floor,12);
        Assert.True(floor[col]);Assert.NotEqual(12,col);Assert.Equal(before,floor);
        Assert.Equal(0,MineExpeditionRules.LandingColumn(new bool[24],12));
    }
    [Theory][InlineData(1,1)][InlineData(2,1)][InlineData(3,2)][InlineData(6,5)]
    public void ExactDrillRequirement(int hardness,int required)=>Assert.Equal(required,MineExpeditionRules.RequiredDrill(hardness));
    [Fact] public void LoadedReturnBudgetExceedsObservedStraightAscentAndScalesWithDepth()
    {
        var medium=MineExpeditionRules.ReturnFuel(25,1,4,21,1);
        Assert.True(medium>19);Assert.True(MineExpeditionRules.ReturnFuel(25,1,4,21,1.2)>23);
        Assert.True(medium>MineExpeditionRules.ReturnFuel(25,0,4,21,1));
        Assert.True(MineExpeditionRules.ReturnFuel(50,1,4,21,1)>medium);
    }
    [Fact] public void OldSaveDefaultsDoNotRewriteTilesOrOfferUnrequestedGuide()
    {
        var save=JsonSerializer.Deserialize<MineSave>("{\"Version\":1,\"Tiles\":\"ABAC\",\"Gold\":100}")!;
        Assert.Equal("ABAC",save.Tiles);Assert.Equal(-1,save.FirstDiveStage);Assert.Empty(save.PaidContracts);
    }
    [Fact] public void ContractRewardIsDockOnlyAndOnceAcrossCheckpointRestore()
    {
        var save=new MineSave{AcceptedContracts=["lantern","bell"],FoundLandmarks=["lantern"],DeepestRow=35};
        Assert.False(MineExpeditionRules.TryClaim("lantern",save.AcceptedContracts,save.PaidContracts,save.FoundLandmarks,35,0,false));
        Assert.True(MineExpeditionRules.TryClaim("lantern",save.AcceptedContracts,save.PaidContracts,save.FoundLandmarks,35,0,true));
        var restored=JsonSerializer.Deserialize<MineSave>(JsonSerializer.Serialize(save))!;
        Assert.False(MineExpeditionRules.TryClaim("lantern",restored.AcceptedContracts,restored.PaidContracts,restored.FoundLandmarks,35,0,true));
        Assert.False(MineExpeditionRules.TryClaim("bell",restored.AcceptedContracts,restored.PaidContracts,restored.FoundLandmarks,35,2,true));
        Assert.True(MineExpeditionRules.TryClaim("bell",restored.AcceptedContracts,restored.PaidContracts,restored.FoundLandmarks,35,3,true));
    }
}
