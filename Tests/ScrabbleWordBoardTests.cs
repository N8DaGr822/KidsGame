using KidsGameLauncher.Components;
using KidsGameLauncher.Services;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace KidsGameLauncher.Tests;

public class ScrabbleWordBoardTests
{
    [Theory]
    [InlineData(3)]
    [InlineData(23)]
    [InlineData(62)]
    [InlineData(271)]
    public void StartingRackGuaranteesAnActualValidMove(int seed)
    {
        var board = EmptyBoard();
        var rack = ScrabbleRules.OpeningRack(new Random(seed));
        Assert.Equal(ScrabbleRules.RackSize, rack.Length);
        var hint = ScrabbleRules.FindHint(board, rack);
        Assert.NotNull(hint);
        Assert.Contains(hint.Tiles, tile => tile.Index == ScrabbleRules.CenterIndex);
        Assert.All(hint.Tiles.GroupBy(tile => tile.Letter),
            group => Assert.True(group.Count() <= rack.Count(letter => letter == group.Key)));
        Assert.Contains(hint.Word, ScrabbleRules.Evaluate(board, hint.Tiles).Words);
        Assert.All(board, letter => Assert.Equal('\0', letter));
    }

    [Fact]
    public void OpeningMustTouchTheStarAndUseAContinuousRowOrColumn()
    {
        var board = EmptyBoard();
        Assert.Equal(4, ScrabbleRules.Evaluate(board, [At(3, 2, 'C'), At(3, 3, 'A'), At(3, 4, 'T')]).Points);
        Assert.False(ScrabbleRules.Evaluate(board, [At(2, 2, 'C'), At(2, 3, 'A'), At(2, 4, 'T')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(3, 2, 'C'), At(3, 3, 'A'), At(4, 3, 'T')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(3, 2, 'C'), At(3, 3, 'A'), At(3, 5, 'T')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(3, 3, 'A')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(3, 3, 'Q'), At(3, 4, 'Z')]).Valid);
    }

    [Fact]
    public void CanUseExistingLettersButCannotOverwriteOrDisconnect()
    {
        var board = EmptyBoard();
        board[Index(3, 3)] = 'A';
        Assert.True(ScrabbleRules.Evaluate(board, [At(3, 2, 'C'), At(3, 4, 'T')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(3, 3, 'I'), At(3, 4, 'T')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(1, 2, 'C'), At(1, 3, 'A'), At(1, 4, 'T')]).Valid);
        Assert.False(ScrabbleRules.Evaluate(board, [At(3, 2, 'C'), At(3, 2, 'C'), At(3, 4, 'T')]).Valid);
    }

    [Fact]
    public void ScoresBothLegitimateWordsAndRejectsUnknownCrossings()
    {
        var board = EmptyBoard();
        board[Index(3, 2)] = 'C';
        board[Index(3, 3)] = 'A';
        board[Index(3, 4)] = 'T';
        board[Index(2, 5)] = 'U';
        board[Index(4, 5)] = 'E';

        var both = ScrabbleRules.Evaluate(board, [At(3, 5, 'S')]);
        Assert.True(both.Valid);
        Assert.Equal(new[] { "CATS", "USE" }, both.Words);
        Assert.Equal(8, both.Points);
        board[Index(4, 5)] = 'X';
        var rejected = ScrabbleRules.Evaluate(board, [At(3, 5, 'S')]);
        Assert.False(rejected.Valid);
        Assert.Contains("USX", rejected.Message);
        Assert.Equal(0, rejected.Points);
    }

    [Fact]
    public void AHintUsesOnlyTheAvailableCopiesOfEachLetter()
    {
        var board = EmptyBoard();
        Assert.Null(ScrabbleRules.FindHint(board, "QQQQQQ"));
        var allowed = ScrabbleRules.FindHint(board, "CATZZZ");
        Assert.NotNull(allowed);
        Assert.All(allowed.Tiles.GroupBy(tile => tile.Letter), group => Assert.Single(group));
    }

    [Fact]
    public async Task PlayerCanPlaceUndoAndScoreATurnThenFinishOnlyOnce()
    {
        await using var services = new ServiceCollection().AddLogging().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var reports = new List<ScrabbleGame.ScrabbleResult>();
        var (game, _) = await renderer.Mount<ScrabbleGame>(new()
        {
            ["OnComplete"] = EventCallback.Factory.Create<ScrabbleGame.ScrabbleResult>(this,
                (Action<ScrabbleGame.ScrabbleResult>)reports.Add)
        });
        await renderer.Call(game, "StartRound");
        await renderer.Call(game, "ShowHint");
        var displayedHint = ComponentRenderer.Field<Dictionary<int, char>>(game, "hintTiles");
        Assert.NotEmpty(displayedHint);
        var rack = ComponentRenderer.Field<char[]>(game, "rack");
        var liveDraft = ComponentRenderer.Field<Dictionary<int, int>>(game, "draft");
        var board = ComponentRenderer.Field<char[]>(game, "board");

        var first = displayedHint.First();
        var firstSlot = Array.IndexOf(rack, first.Value);
        await renderer.Call(game, "TapRack", firstSlot);
        await renderer.Call(game, "TapSquare", first.Key);
        Assert.Single(liveDraft);
        await renderer.Call(game, "TapSquare", first.Key);
        Assert.Empty(liveDraft);

        foreach (var tile in displayedHint.ToArray())
        {
            var rackSlot = Enumerable.Range(0, rack.Length).First(slot => rack[slot] == tile.Value && !liveDraft.ContainsValue(slot));
            await renderer.Call(game, "TapRack", rackSlot);
            await renderer.Call(game, "TapSquare", tile.Key);
        }

        Assert.All(board, tile => Assert.Equal('\0', tile));
        await renderer.Call(game, "PlayWord");
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "turns"));
        Assert.Equal(1, ComponentRenderer.Field<int>(game, "wordsPlayed"));
        Assert.NotEqual('\0', board[ScrabbleRules.CenterIndex]);
        Assert.Empty(liveDraft);
        Assert.Empty(reports);

        await renderer.Call(game, "FinishRound");
        await renderer.Call(game, "FinishRound");
        var result = Assert.Single(reports);
        Assert.True(result.Score > 0);
        Assert.Equal(1, result.Turns);

        await renderer.Call(game, "StartRound");
        Assert.All(board, tile => Assert.Equal('\0', tile));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "score"));
        Assert.False(ComponentRenderer.Field<bool>(game, "finished"));
        Assert.Empty(renderer.Errors);
    }

    [Fact]
    public async Task ExchangesGuaranteeAnOpeningAndAreLimitedToTwo()
    {
        await using var services = new ServiceCollection().AddLogging().BuildServiceProvider();
        await using var renderer = new ComponentRenderer(services);
        var (game, _) = await renderer.Mount<ScrabbleGame>();
        await renderer.Call(game, "StartRound");
        await renderer.Call(game, "ExchangeRack");
        var board = ComponentRenderer.Field<char[]>(game, "board");
        Assert.NotNull(ScrabbleRules.FindHint(board, ComponentRenderer.Field<char[]>(game, "rack")));
        await renderer.Call(game, "ExchangeRack");
        await renderer.Call(game, "ExchangeRack");
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "exchanges"));
        Assert.Equal(2, ComponentRenderer.Field<int>(game, "turns"));
        Assert.Equal(0, ComponentRenderer.Field<int>(game, "score"));
        Assert.Empty(renderer.Errors);
    }

    private static int Index(int row, int column) => row * ScrabbleRules.BoardSize + column;
    private static ScrabbleRules.TilePlacement At(int row, int column, char letter) => new(Index(row, column), letter);
    private static char[] EmptyBoard() => new char[ScrabbleRules.BoardSize * ScrabbleRules.BoardSize];
}
