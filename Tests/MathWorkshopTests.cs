using static KidsGameLauncher.Services.MathWorkshopRules;
using Xunit;

namespace KidsGameLauncher.Tests;

public class MathWorkshopTests
{
    [Theory]
    [InlineData(Mode.Addition,3,4,7,0)]
    [InlineData(Mode.Subtraction,9,4,5,0)]
    [InlineData(Mode.Subtraction,7,7,0,0)]
    [InlineData(Mode.Multiplication,3,4,12,0)]
    [InlineData(Mode.Division,12,3,4,0)]
    [InlineData(Mode.Division,13,3,4,1)]
    public void AnswersAreUniqueAndContainTheCorrectResult(Mode mode,int a,int b,int count,int left)
    {
        var p=new Problem(mode,a,b);
        Assert.Equal(new Answer(count,left),p.Solution);
        var choices=Choices(p,new Random(4));
        Assert.Equal(4,choices.Distinct().Count());
        Assert.Contains(p.Solution,choices);
        Assert.All(choices,x=>Assert.True(x.Count>=0&&x.Left>=0));
    }

    [Fact]
    public void BridgeCountsEachPlankOnceAndKeepsProgressAfterAMistake()
    {
        var task=new Work(First(Mode.Addition,Level.HandsOn),true);
        Assert.False(task.Move(-1));
        Assert.True(task.Move(0));
        Assert.False(task.Move(0));
        Assert.False(task.Submit(new(7)));
        for(int i=1;i<7;i++)Assert.True(task.Move(i));
        Assert.False(task.Submit(new(6)));
        Assert.Equal(7,task.Moved);
        Assert.True(task.Submit(new(7)));
        Assert.False(task.Submit(new(7)));
        Assert.False(task.Move(0));
    }
    [Fact]
    public void TrailStopsAtTheRequiredNumberAndResetReturnsRocks()
    {
        var task=new Work(First(Mode.Subtraction,Level.HandsOn),true);
        for(int i=0;i<4;i++)Assert.True(task.Move(i));
        Assert.False(task.Move(4));
        Assert.True(task.Ready);
        task.Reset();
        Assert.Equal(0,task.Moved);
        for(int i=0;i<4;i++)Assert.True(task.Move(i));
        Assert.True(task.Submit(new(5)));
    }

    [Fact]
    public void PlantingRowsMeasuresEqualGroups()
    {
        var task=new Work(First(Mode.Multiplication,Level.HandsOn),true);
        Assert.False(task.Ready);
        for(int i=0;i<3;i++)Assert.True(task.Move(i));
        Assert.True(task.Submit(new(12)));
        Assert.Equal(12,new Problem(Mode.Multiplication,4,3).Solution.Count);
    }

    [Fact]
    public void PicnicRequiresEqualSharesAndSeparatelyCountsLeftovers()
    {
        var task=new Work(First(Mode.Division,Level.BiggerBuilds),true);
        Assert.False(task.SetAside());
        for(int i=0;i<3;i++)
        {
            for(int j=0;j<4;j++)Assert.True(task.Share(i));
            Assert.False(task.Share(i));
        }
        Assert.Equal(1,task.Remaining);
        Assert.False(task.Submit(new(4,1)));
        Assert.True(task.SetAside());
        Assert.False(task.SetAside());
        Assert.False(task.Submit(new(4,0)));
        Assert.True(task.Submit(new(4,1)));
    }

    [Fact]
    public void NumberChallengeDoesNotRequireManipulatives()
    {
        var task=new Work(First(Mode.Division,Level.NumberChallenge),false);
        Assert.True(task.Ready);
        Assert.False(task.Share(0));
        Assert.True(task.Submit(new(4,5)));
    }

    [Fact]
    public void NewProjectsStayInBoundsAndDoNotImmediatelyRepeat()
    {
        Random rng=new(17);
        foreach(var mode in Enum.GetValues<Mode>())
        foreach(var difficulty in Enum.GetValues<Level>())
        {
            var last=First(mode,difficulty);
            for(int n=0;n<40;n++)
            {
                var p=Next(mode,difficulty,rng,last);
                Assert.NotEqual(last,p);
                Assert.Equal(mode,p.Mode);
                Assert.True(p.Solution.Count>=0);
                if(mode==Mode.Division)
                {
                    Assert.True(p.B>=2);
                    Assert.InRange(p.Solution.Left,0,p.B-1);
                    if(difficulty==Level.HandsOn)Assert.Equal(0,p.Solution.Left);
                }
                last=p;
            }
        }
    }
}