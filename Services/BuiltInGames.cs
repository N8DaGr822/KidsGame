using KidsGameLauncher.Models;

namespace KidsGameLauncher.Services;

/// <summary>
/// Single source of truth for the games built into this app. GameHost
/// switches on a game's LaunchTarget to decide which component to render,
/// so the LaunchTarget keys here must stay in sync with GameHost.razor.
/// The admin "add game" picker lists these instead of asking a parent to
/// type an internal route key by hand.
/// </summary>
public static class BuiltInGames
{
    public const string MemoryMatch = "memory-match";
    public const string Fishing = "fishing-catch";
    public const string DressUp = "dress-up";
    public const string MannersGarden = "manners-garden";
    public const string TankDuel = "tank-duel";
    public const string Uno = "uno";
    public const string SimonSays = "simon-says";
    public const string SlidingPuzzle = "sliding-puzzle";
    public const string WordScramble = "word-scramble";
    public const string Minesweeper = "minesweeper";
    public const string Sudoku = "sudoku";
    public const string WhackAMole = "whack-a-mole";
    public const string CatchGame = "catch-the-falling-objects";
    public const string FruitSlice = "fruit-slice";
    public const string BubblePop = "bubble-pop";
    public const string ReactionTimer = "reaction-timer";
    public const string RedLightGreenLight = "red-light-green-light";
    public const string TicTacToe = "tic-tac-toe";
    public const string ConnectFour = "connect-four";
    public const string RockPaperScissors = "rock-paper-scissors";
    public const string HigherOrLower = "higher-or-lower";
    public const string PeekReveal = "peek-reveal";
    public const string SoundButtons = "sound-buttons";
    public const string PopAndSparkle = "pop-and-sparkle";
    public const string BabyPiano = "baby-piano";
    public const string MagicGarden = "magic-garden";
    public const string FeedTheAnimal = "feed-the-animal";
    public const string TowerDefense = "tower-defense";
    public const string OddOneOut = "odd-one-out";
    public const string PatternComplete = "pattern-complete";
    public const string NumberSequence = "number-sequence";
    public const string QuickMath = "quick-math";
    public const string MathTarget = "math-target";
    public const string JigsawPuzzle = "jigsaw-puzzle";
    public const string SpotTheDifference = "spot-the-difference";
    public const string RoguelikeArena = "roguelike-arena";
    public const string UltimateTicTacToe = "ultimate-tic-tac-toe";
    public const string Hex = "hex";
    public const string SequencePuzzle = "sequence-puzzle";
    public const string LogicGridPuzzle = "logic-grid-puzzle";
    public const string Nonogram = "nonogram";
    public const string ThreesPuzzle = "threes-puzzle";
    public const string ColorMatch = "color-match";
    public const string ShapeSorter = "shape-sorter";
    public const string ShadowMatch = "shadow-match";
    public const string GuessTheWord = "guess-the-word";
    public const string WordSearch = "word-search";
    public const string Mastermind = "mastermind";
    public const string CodeBreaker = "code-breaker";
    public const string Battleships = "battleships";
    public const string DotsAndBoxes = "dots-and-boxes";
    public const string Puzzle2048 = "puzzle-2048";
    public const string Reversi = "reversi";
    public const string Cryptogram = "cryptogram";
    public const string MorseCodeChallenge = "morse-code-challenge";
    public const string RobotCommands = "robot-commands";
    public const string ArcheryChallenge = "archery-challenge";
    public const string BasketballShot = "basketball-shot";
    public const string PenaltyShootout = "penalty-shootout";
    public const string LaserMaze = "laser-maze";
    public const string RhythmGame = "rhythm-game";
    public const string WordLadder = "word-ladder";
    public const string Scrabble = "scrabble";
    public const string ScrabbleDefense = "scrabble-defense";
    public const string MathWorkshop = "math-workshop";
    public const string TriviaBattle = "trivia-battle";
    public const string FlagGuessingGame = "flag-guessing-game";
    public const string AirHockey = "air-hockey";
    public const string PoolBilliards = "pool-billiards";
    public const string FollowTheCups = "follow-the-cups";
    public const string Checkers = "checkers";
    public const string ChessPuzzles = "chess-puzzles";
    public const string ChessGame = "chess";
    public const string SpaceGame = "space-survival";
    public const string RacingGame = "top-down-racing";
    public const string TimeTrialRacer = "time-trial-racer";
    public const string MiniGolf = "mini-golf";
    public const string CopyThePattern = "copy-the-pattern";
    public const string MemorySequenceAdventure = "memory-sequence-adventure";
    public const string HotAndCold = "hot-and-cold";
    public const string TreasureHunt = "treasure-hunt";
    public const string AnimalSoundGuessingGame = "animal-sound-guessing-game";
    public const string BuildAMonster = "build-a-monster";
    public const string DuckShoot = "duck-shoot";
    public const string Dominoes = "dominoes";
    public const string DungeonCrawler = "dungeon-crawler";
    public const string RpgBattle = "rpg-battle";
    public const string CatDefense = "cat-defense";
    public const string BigSmall = "big-small";
    public const string ColorSplash = "color-splash";
    public const string FingerTrails = "finger-trails";
    public const string SleepyAnimals = "sleepy-animals";
    public const string GentleCreatures = "gentle-creatures";
    public const string NightSky = "night-sky";
    public const string FireworksTouch = "fireworks-touch";
    public const string LightsOnOff = "lights-on-off";
    public const string SpinTheWheel = "spin-the-wheel";
    public const string MakeItRain = "make-it-rain";
    public const string SnowDay = "snow-day";
    public const string PuddleSplash = "puddle-splash";
    public const string BathTime = "bath-time";
    public const string FunnyFaces = "funny-faces";
    public const string TouchTheBodyPart = "touch-the-body-part";
    public const string StackTheBlocks = "stack-the-blocks";
    public const string KnockItDown = "knock-it-down";
    public const string RollTheBall = "roll-the-ball";
    public const string CardBattleGame = "card-battle-game";
    public const string AutoBattler = "auto-battler";
    public const string SlotMachine = "slot-machine";
    public const string Solitaire = "solitaire";
    public const string Snake = "snake";
    public const string KnightsMarch = "knights-march";
    public const string MineForTheOnePiece = "mine-for-the-one-piece";

    public static readonly IReadOnlyList<BuiltInGame> All = new List<BuiltInGame>
    {
        new BuiltInGame("Memory Match", "🧠", MemoryMatch, "images/memory/animals/dog.png", MinAge: 3, MaxAge: 8),
        new BuiltInGame("Fishing Catch", "🎣", Fishing, "images/fishing/fish-blue.png", MinAge: 3, MaxAge: 8),
        new BuiltInGame("Dress Up", "👗", DressUp, "images/dressup/Girl.png", MinAge: 3, MaxAge: 9),
        new BuiltInGame("Manners Garden", "🌷", MannersGarden, "images/manners/benny-bear.png", MinAge: 3, MaxAge: 7),
        new BuiltInGame("Tank Duel", "🎯", TankDuel, "images/tanks/tank-body-green.png", MinAge: 6, MaxAge: 12),
        new BuiltInGame("UNO", "🃏", Uno, "images/game-thumbs/uno.svg", MinAge: 6, MaxAge: 12),
        new BuiltInGame("Simon Says", "🔴", SimonSays, "images/game-thumbs/simon-says.svg", MinAge: 4, MaxAge: 9),
        new BuiltInGame("Sliding Puzzle", "🧩", SlidingPuzzle, "images/game-thumbs/sliding-puzzle.svg", MinAge: 5, MaxAge: 10),
        new BuiltInGame("Word Scramble", "🔤", WordScramble, "images/game-thumbs/word-scramble.svg", MinAge: 5, MaxAge: 10),
        new BuiltInGame("Minesweeper", "💣", Minesweeper, "images/game-thumbs/minesweeper.svg", MinAge: 6, MaxAge: 12),
        new BuiltInGame("Sudoku", "🔢", Sudoku, "images/game-thumbs/sudoku.svg", MinAge: 7, MaxAge: 13),
        new BuiltInGame("Whack-a-Mole", "🐹", WhackAMole, "images/whack/mole.png", MinAge: 3, MaxAge: 8),
        new BuiltInGame("Catch the Falling Objects", "🧺", CatchGame, MinAge: 4, MaxAge: 9),
        new BuiltInGame("Fruit Slice", "🍉", FruitSlice, MinAge: 4, MaxAge: 9),
        new BuiltInGame("Bubble Pop", "🫧", BubblePop, MinAge: 3, MaxAge: 8),
        new BuiltInGame("Reaction Timer", "⚡", ReactionTimer, MinAge: 5, MaxAge: 12),
        new BuiltInGame("Red Light, Green Light", "🚦", RedLightGreenLight, MinAge: 4, MaxAge: 9),
        new BuiltInGame("Tic-Tac-Toe", "⭕", TicTacToe, MinAge: 4, MaxAge: 10),
        new BuiltInGame("Ultimate Tic-Tac-Toe", "🎲", UltimateTicTacToe, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Hex", "⬡", Hex, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Sequence Puzzle", "🧠", SequencePuzzle, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Logic Grid Puzzle", "🔍", LogicGridPuzzle, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Nonogram", "🖼️", Nonogram, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Threes", "🔢", ThreesPuzzle, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Connect Four", "🔴", ConnectFour, MinAge: 5, MaxAge: 11),
        new BuiltInGame("Rock Paper Scissors", "✊", RockPaperScissors, MinAge: 4, MaxAge: 10),
        new BuiltInGame("Higher or Lower", "🎴", HigherOrLower, MinAge: 5, MaxAge: 11),
        new BuiltInGame("Peek-a-Boo", "🎁", PeekReveal, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Sound Buttons", "🔔", SoundButtons, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Pop & Sparkle", "✨", PopAndSparkle, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Baby Piano", "🎹", BabyPiano, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Magic Garden", "🦋", MagicGarden, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Feed the Animal", "🍽️", FeedTheAnimal, "images/memory/animals/monkey.png", MinAge: 1, MaxAge: 3),
        new BuiltInGame("Tower Defense", "🏯", TowerDefense, "images/tower-defense/tower-cannon.png", MinAge: 8, MaxAge: 14),
        new BuiltInGame("Odd One Out", "🔎", OddOneOut, MinAge: 3, MaxAge: 7),
        new BuiltInGame("Pattern Complete", "🧩", PatternComplete, MinAge: 4, MaxAge: 8),
        new BuiltInGame("Number Sequence", "🔢", NumberSequence, MinAge: 4, MaxAge: 9),
        new BuiltInGame("Quick Math", "🧮", QuickMath, MinAge: 6, MaxAge: 12),
        new BuiltInGame("Math Target", "🎯", MathTarget, MinAge: 7, MaxAge: 13),
        new BuiltInGame("Jigsaw Puzzle", "🧩", JigsawPuzzle, "images/dressup/Background11.png", MinAge: 5, MaxAge: 10),
        new BuiltInGame("Spot the Difference", "🔍", SpotTheDifference, "images/dressup/Background14.png", MinAge: 4, MaxAge: 10),
        new BuiltInGame("Color Match", "🎨", ColorMatch, MinAge: 3, MaxAge: 7),
        new BuiltInGame("Shape Sorter", "🔷", ShapeSorter, MinAge: 3, MaxAge: 7),
        new BuiltInGame("Shadow Match", "🌑", ShadowMatch, MinAge: 4, MaxAge: 8),
        new BuiltInGame("Guess the Word", "🚀", GuessTheWord, MinAge: 5, MaxAge: 10),
        new BuiltInGame("Word Search", "🔍", WordSearch, MinAge: 6, MaxAge: 12),
        new BuiltInGame("Mastermind", "🎯", Mastermind, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Code Breaker", "🔐", CodeBreaker, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Battleships", "🚢", Battleships, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Dots and Boxes", "⬜", DotsAndBoxes, MinAge: 7, MaxAge: 13),
        new BuiltInGame("2048", "🔢", Puzzle2048, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Reversi", "⚫", Reversi, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Cryptogram", "🕵️", Cryptogram, MinAge: 9, MaxAge: 14),
        new BuiltInGame("Morse Code Challenge", "📡", MorseCodeChallenge, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Robot Commands", "🤖", RobotCommands, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Archery Challenge", "🏹", ArcheryChallenge, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Basketball Shot", "🏀", BasketballShot, MinAge: 7, MaxAge: 13),
        new BuiltInGame("Penalty Shootout", "⚽", PenaltyShootout, MinAge: 6, MaxAge: 12),
        new BuiltInGame("Laser Maze", "🔦", LaserMaze, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Rhythm Game", "🥁", RhythmGame, MinAge: 6, MaxAge: 13),
        new BuiltInGame("Word Ladder", "🪜", WordLadder, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Scrabble", "🔤", Scrabble, "images/game-thumbs/scrabble.svg", MinAge: 6, MaxAge: 14),
        new BuiltInGame("Math Workshop", "🌉", MathWorkshop, "images/game-thumbs/math-workshop.svg", MinAge: 4, MaxAge: 12),
        new BuiltInGame("Scrabble Defense", "🛡️", ScrabbleDefense, "images/game-thumbs/scrabble-defense.svg", MinAge: 6, MaxAge: 14),
        new BuiltInGame("Trivia Battle", "🧠", TriviaBattle, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Flag Guessing Game", "🚩", FlagGuessingGame, MinAge: 7, MaxAge: 13),
        new BuiltInGame("Air Hockey", "🏒", AirHockey, MinAge: 7, MaxAge: 14),
        new BuiltInGame("Pool / Billiards", "🎱", PoolBilliards, MinAge: 8, MaxAge: 14),
        new BuiltInGame("Follow the Cups", "🎩", FollowTheCups, MinAge: 5, MaxAge: 11),
        new BuiltInGame("Checkers", "🔴", Checkers, "images/checkers/red-king.png", MinAge: 6, MaxAge: 13),
        new BuiltInGame("Chess Puzzles", "♟️", ChessPuzzles, "images/chess/white-knight.png", MinAge: 8, MaxAge: 14),
        new BuiltInGame("Chess", "♞", ChessGame, "images/chess/white-king.png", MinAge: 8, MaxAge: 14),
        new BuiltInGame("Space Survival", "🚀", SpaceGame, "images/space/ship.png", MinAge: 6, MaxAge: 13),
        new BuiltInGame("Top-Down Racing", "🏁", RacingGame, "images/racing/car-red.png", MinAge: 7, MaxAge: 14),
        new BuiltInGame("Time Trial Racer", "⏱️", TimeTrialRacer, "images/racing/car-f1.png", MinAge: 6, MaxAge: 13),
        new BuiltInGame("Mini Golf", "⛳", MiniGolf, MinAge: 6, MaxAge: 13),
        new BuiltInGame("Copy the Pattern", "🧩", CopyThePattern, MinAge: 4, MaxAge: 9),
        new BuiltInGame("Memory Sequence Adventure", "🧭", MemorySequenceAdventure, MinAge: 4, MaxAge: 9),
        new BuiltInGame("Hot and Cold", "🔥", HotAndCold, MinAge: 5, MaxAge: 11),
        new BuiltInGame("Treasure Hunt", "🗺️", TreasureHunt, MinAge: 5, MaxAge: 11),
        new BuiltInGame("Animal Sound Guessing", "🔊", AnimalSoundGuessingGame, MinAge: 3, MaxAge: 8),
        new BuiltInGame("Build-a-Monster", "👾", BuildAMonster, "images/buildamonster/body_greenA.png", MinAge: 3, MaxAge: 8),
        new BuiltInGame("Duck Shoot", "🦆", DuckShoot, MinAge: 4, MaxAge: 10),
        new BuiltInGame("Dominoes", "🀫", Dominoes, MinAge: 5, MaxAge: 11),
        new BuiltInGame("Dungeon Crawler", "⚔️", DungeonCrawler, "images/dungeoncrawler/hero.png", MinAge: 9, MaxAge: 14),
        new BuiltInGame("Mini RPG Battle", "🐉", RpgBattle, "images/rpgbattle/monster-dragon.png", MinAge: 9, MaxAge: 14),
        new BuiltInGame("Roguelike Arena", "🗡️", RoguelikeArena, "images/rpgbattle/hero-knight.png", MinAge: 9, MaxAge: 14),
        new BuiltInGame("Cat Defense", "🐱", CatDefense, "images/catdefense/tower-guardian.png", MinAge: 8, MaxAge: 14),
        new BuiltInGame("Big & Small", "🔵", BigSmall, "images/shapes/blue-circle.png", MinAge: 1, MaxAge: 3),
        new BuiltInGame("Color Splash", "🎨", ColorSplash, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Finger Trails", "✨", FingerTrails, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Sleepy Animals", "😴", SleepyAnimals, "images/memory/animals/dog.png", MinAge: 1, MaxAge: 3),
        new BuiltInGame("Gentle Creatures", "🐠", GentleCreatures, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Night Sky", "🌌", NightSky, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Fireworks Touch", "🎆", FireworksTouch, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Lights On, Lights Off", "💡", LightsOnOff, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Spin the Wheel", "🎡", SpinTheWheel, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Make It Rain", "🌦️", MakeItRain, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Snow Day", "❄️", SnowDay, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Puddle Splash", "🐸", PuddleSplash, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Bath Time", "🛁", BathTime, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Funny Faces", "🤪", FunnyFaces, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Touch the Body Part", "🧑", TouchTheBodyPart, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Stack the Blocks", "🧱", StackTheBlocks, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Knock It Down", "🧨", KnockItDown, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Roll the Ball", "⚽", RollTheBall, MinAge: 1, MaxAge: 3),
        new BuiltInGame("Card Battle", "🃏", CardBattleGame, MinAge: 7, MaxAge: 14),
        new BuiltInGame("Auto Battler", "⚔️", AutoBattler, MinAge: 7, MaxAge: 14),
        new BuiltInGame("Lucky Spin Slots", "🎰", SlotMachine, MinAge: 18),
        new BuiltInGame("Solitaire", "♠️", Solitaire, MinAge: 6),
        new BuiltInGame("Snake", "🐍", Snake, MinAge: 6, MaxAge: 13),
        new BuiltInGame("Knight's March", "🛡️", KnightsMarch, MinAge: 6, MaxAge: 13),
        new BuiltInGame("Mine for the One Piece", "🏴‍☠️", MineForTheOnePiece, "images/game-thumbs/mine-for-the-one-piece.svg", MinAge: 7, MaxAge: 14),
    };
}
