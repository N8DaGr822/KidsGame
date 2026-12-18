using KidsGameLauncher.Services;
using Xunit;
using static KidsGameLauncher.Services.WordDefenseRules;

namespace KidsGameLauncher.Tests;

public class WordDefenseTests
{
    private static void Spell(WordDefenseRules game, int lane, string word)
    {
        var slots = game.Lanes[lane].Rack.ToList();
        for (int i = 0; i < word.Length; i++)
        {
            int tile = slots.IndexOf(word[i]);
            Assert.True(tile >= 0);
            Assert.True(game.Place(lane, i, tile));
            slots[tile] = ' ';
        }
    }

    [Fact]
    public void LettersArePermanentEvenBeforeCombatAndWrongOrderStillFires()
    {
        var game = new WordDefenseRules(random: new Random(5));
        Assert.False(game.StartWave());
        Spell(game, 0, "CTA");
        Assert.Equal(6, game.ShotsFor(0));
        Assert.True(game.CanStartWave);
        Assert.False(game.Lanes[0].Combo);
        int a = game.Lanes[0].Slots[2]!.Value;
        Assert.False(game.Place(0, 1, a));
        Assert.False(game.Place(0, 1, -1));
        Assert.Equal("CTA", game.Lanes[0].Built);
        Assert.Equal(0, game.WordsDiscovered);
    }

    [Fact]
    public void CorrectOrderGetsTheBonusAndUsedTileCannotMoveIntoAnEmptySlot()
    {
        var game = new WordDefenseRules(Difficulty.Builder, random: new Random(5));
        Spell(game, 0, "BOA");
        int b = game.Lanes[0].Slots[0]!.Value;
        int spare = game.Lanes[0].Rack.ToList().IndexOf('Y');
        Assert.False(game.Place(0, 3, b));
        Assert.False(game.Place(0, 0, spare));
        Assert.Equal(6, game.ShotsFor(0));
        int t = game.Lanes[0].Rack.ToList().IndexOf('T');
        Assert.True(game.Place(0, 3, t));
        Assert.Equal(12, game.ShotsFor(0));
        Assert.True(game.Lanes[0].Combo);
        Assert.Equal(1, game.WordsDiscovered);
    }

    [Fact]
    public void DuplicateLettersUseDistinctTilesAndNoEditsDuringWave()
    {
        var game = new WordDefenseRules(Difficulty.Builder, random: new Random(1));
        Spell(game, 2, "MOON");
        Assert.Equal(4, game.Lanes[2].Slots.Distinct().Count());
        Assert.True(game.Lanes[2].Combo);
        Assert.True(game.StartWave());
        Assert.False(game.Place(2, 0, 0));
        Assert.False(game.Equip(Effect.Strong, 2));
    }

    [Fact]
    public void EasyHasSupportedOpeningWithoutAdvancedCards()
    {
        var game = new WordDefenseRules();
        Assert.Single(game.Supports);
        Assert.All(Enumerable.Range(0, game.PlannedEnemies), i => Assert.Equal(0, game.PlannedLane(i)));
        Assert.False(game.Place(1, 0, 0));
        Assert.False(game.Equip(Effect.Dig, 0));
        Spell(game, 0, "CAT");
        Assert.True(game.Equip(Effect.Strong, 0));
        Assert.Equal(13, game.ShotsFor(0));
    }

    private static void RunUntilWaveEnds(WordDefenseRules game)
    {
        for (int tick = 0; tick < 140 && game.Phase == Stage.Defending; tick++) game.Tick();
        Assert.NotEqual(Stage.Defending, game.Phase);
    }

    [Fact]
    public void MinerAwardsThreeDistinctMetalsAndUpgradesPreserveLetterPlacement()
    {
        var game = new WordDefenseRules(Difficulty.Builder);
        Assert.DoesNotContain(game.Supports, card => card.Role == Role.Adverb);
        for (int lane = 0; lane < LaneCount; lane++) Spell(game, lane, game.Lanes[lane].Target.Word);
        var before = game.Lanes[0].Slots.ToArray();
        Assert.False(game.Spend(Metal.Gold, 0, 0, out _));
        Assert.True(game.Equip(Effect.Dig, 2));
        Assert.True(game.Equip(Effect.Dig, 2));
        Assert.True(game.Equip(Effect.Dig, 0));
        Assert.Equal(0, game.Gold);
        Assert.True(game.StartWave());
        Assert.False(game.Spend(Metal.Gold, 0, 0, out _));
        RunUntilWaveEnds(game);
        Assert.Equal((1, 1, 0), (game.Silver, game.Gold, game.Platinum));
        Assert.True(game.Spend(Metal.Gold, 0, 0, out _));
        Assert.Equal(14, game.ShotsFor(0));
        Assert.True(game.StartWave());
        RunUntilWaveEnds(game);
        Assert.Equal((2, 1, 1), (game.Silver, game.Gold, game.Platinum));
        Assert.False(game.Spend(Metal.Gold, 0, 0, out _));
        Assert.Equal(1, game.Gold);
        Assert.True(game.Spend(Metal.Platinum, 0, 0, out _));
        Assert.Equal(4, game.Lanes[0].EchoDamage);
        Assert.Equal(0, game.Platinum);
        Assert.Equal(before, game.Lanes[0].Slots);
    }

    [Fact]
    public void AChallengeSilverTradeSuppliesLettersWithoutShiftingExistingTiles()
    {
        var game = new WordDefenseRules(Difficulty.Challenge);
        Spell(game, 0, "CRANE");
        Spell(game, 1, "CLOU");
        Spell(game, 2, "SHEE");
        Assert.DoesNotContain('P', game.Lanes[2].Rack);
        Assert.True(game.Equip(Effect.Dig, 0));
        Assert.True(game.StartWave());
        RunUntilWaveEnds(game);
        var before = game.Lanes[2].Slots.ToArray();
        int originalCount = game.Lanes[2].Rack.Count;
        Assert.True(game.Spend(Metal.Silver, 2, -1, out _));
        Assert.Equal(0, game.Silver);
        Assert.Equal(originalCount + 2, game.Lanes[2].Rack.Count);
        Assert.Contains('P', game.Lanes[2].Rack);
        Assert.Equal(before, game.Lanes[2].Slots);
        Assert.True(game.Place(2, 4, originalCount));
        Assert.True(game.Lanes[2].Combo);
    }

    [Fact]
    public void BurstCanOnlyFireOncePerWaveAndOnlyHitsSelectedLane()
    {
        var game = new WordDefenseRules(Difficulty.Challenge);
        Spell(game, 2, "SHEE");
        Assert.True(game.Equip(Effect.Quickly, 2));
        Assert.True(game.Equip(Effect.Together, 2));
        Assert.Null(game.EquippedAt(Effect.Quickly));
        Assert.True(game.StartWave());
        for (int i = 0; i < 4; i++) game.Tick();
        var other = Assert.Single(game.Enemies, e => e.Lane == 1);
        int otherHp = other.Health;
        Assert.False(game.Pulse(2));
        Assert.True(game.BurstReady);
        Assert.True(game.Pulse(0));
        Assert.False(game.BurstReady);
        Assert.False(game.Pulse(1));
        Assert.Equal(otherHp, other.Health);
    }

    [Theory]
    [InlineData(Difficulty.Easy)]
    [InlineData(Difficulty.Builder)]
    [InlineData(Difficulty.Challenge)]
    public void ACompleteDefenseCanWinAllFiveWaves(Difficulty difficulty)
    {
        var game = new WordDefenseRules(difficulty, random: new Random(2));
        while (!game.IsOver)
        {
            for (int i = 0; i < game.LaneCountOpen; i++)
            {
                var row = game.Lanes[i];
                for (int slot = 0; slot < row.Slots.Count; slot++)
                {
                    if (row.Slots[slot].HasValue) continue;
                    int tile = Enumerable.Range(0, row.Rack.Count).FirstOrDefault(j =>
                        row.Rack[j] == row.Target.Word[slot] && !row.Slots.Contains(j), -1);
                    if (tile < 0 && game.Spend(Metal.Silver, i, -1, out _))
                        tile = Enumerable.Range(0, row.Rack.Count).FirstOrDefault(j =>
                            row.Rack[j] == row.Target.Word[slot] && !row.Slots.Contains(j), -1);
                    if (tile >= 0) Assert.True(game.Place(i, slot, tile));
                }
            }
            if (game.EquippedAt(Effect.Strong) != 0) game.Equip(Effect.Strong, 0);
            if (game.EquippedAt(Effect.Dig) is null) game.Equip(Effect.Dig, 0);
            if (game.EquippedAt(Effect.Quickly) is null) game.Equip(Effect.Quickly, 1);
            if (game.EquippedAt(Effect.Together) is null) game.Equip(Effect.Together, 2);
            Assert.True(game.StartWave());
            for (int tick = 0; tick < 140 && game.Phase == Stage.Defending; tick++)
            {
                game.Tick();
                if (difficulty == Difficulty.Challenge && game.Enemies.Any(e => e.Progress >= 70))
                    game.Pulse(game.Enemies.OrderByDescending(e => e.Progress).First().Lane);
            }
            Assert.NotEqual(Stage.Defending, game.Phase);
        }
        Assert.Equal(Stage.Won, game.Phase);
        Assert.Equal(WaveCount, game.WavesCleared);
        Assert.False(game.StartWave());
    }

    [Fact]
    public void UncoveredLanesCanLoseAndAlternateBoardChangesTheWords()
    {
        var game = new WordDefenseRules(Difficulty.Challenge, board: 1);
        Assert.Equal("HORSE", game.Lanes[0].Target.Word);
        Assert.True(game.Place(0, 0, 0));
        while (!game.IsOver)
        {
            Assert.True(game.StartWave());
            for (int tick = 0; tick < 140 && game.Phase == Stage.Defending; tick++) game.Tick();
            Assert.NotEqual(Stage.Defending, game.Phase);
        }
        Assert.Equal(Stage.Lost, game.Phase);
        Assert.Equal(0, game.Hearts);
    }
}
