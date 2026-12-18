namespace KidsGameLauncher.Services;

/// <summary>Small offline, single-player word board rules. No official word list or board layout.</summary>
public static class ScrabbleRules
{
    public const int BoardSize = 7;
    public const int Center = BoardSize / 2;
    public const int RackSize = 6;
    public const int RoundTurns = 8;
    public const int ExchangesPerRound = 2;
    public const int CenterIndex = Center * BoardSize + Center;

    public readonly record struct TilePlacement(int Index, char Letter);
    public sealed record MoveResult(bool Valid, string Message, IReadOnlyList<string> Words, int Points);
    public sealed record MoveHint(string Word, IReadOnlyList<TilePlacement> Tiles);

    private static readonly string[] OpeningWords = ["CAT", "DOG", "SUN", "MAP", "PIG", "HEN", "BUS", "CUP"];
    private const string AlphabetBag = "AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIJKKLLLLMMNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ";
    private const string WordText = """
        AM AN AS AT BE BY DO GO HE HI IF IN IS IT ME MY NO OF ON OR OX SO TO UP US WE
        ACE ACT ADD AGE AGO AID AIM AIR ALL AND ANT ANY APE APP ARE ARK ARM ART ASH ASK ATE AWE AXE
        BAD BAG BAN BAR BAT BAY BED BEE BET BIG BIN BIT BOW BOX BOY BUD BUG BUN BUS BUT BUY BYE
        CAB CAN CAP CAR CAT CAW COB COD COG COP COT COW CRY CUB CUP CUT
        DAD DAM DAY DEN DEW DID DIG DIM DIP DOC DOG DOT DRY DUE DUG DYE
        EAR EAT EEL EGG ELF ELK ELM EMU END ERA EVE EWE EYE
        FAN FAR FED FEE FEW FIG FIN FIR FIT FIX FLY FOG FOR FOX FRY FUN FUR
        GAP GAS GEL GEM GET GIG GOT GUM GUT GUY GYM
        HAD HAM HAS HAT HAY HEM HEN HER HEY HID HIM HIP HIS HIT HOG HOP HOT HOW HUB HUE HUG HUM HUT
        ICE ICY ILL INK INN ION IVY JAM JAR JAW JAY JET JIG JOB JOG JOY JUG KEG KEY KID KIT
        LAB LAD LAG LAP LAW LAY LED LEG LET LID LIE LIP LIT LOG LOT LOW LUG
        MAD MAN MAP MAT MAY MEN MET MEW MID MIX MOB MOM MOO MOP MUD MUG
        NAP NET NEW NIB NIL NIP NOD NOR NOT NOW NUB NUT
        OAK OAR OAT ODD OFF OIL OLD ONE ORE OUR OUT OWE OWL OWN
        PAD PAL PAN PAT PAW PAY PEA PEG PEN PET PEW PIE PIG PIN PIT POD POP POT PUG PUN PUP PUT
        RAG RAM RAN RAP RAT RAW RAY RED RIB RID RIG RIM RIP ROB ROD ROT ROW RUB RUG RUN RUT RYE
        SAD SAG SAP SAT SAW SAY SEA SEE SET SEW SHY SIP SIR SIT SIX SKI SKY SLY SOB SOD SON SOW SOY SPA SPY SUB SUM SUN
        TAB TAG TAN TAP TAR TAX TEA TEE TEN THE TIE TIN TIP TOE TON TOO TOP TOW TOY TRY TUB TUG TWO
        URN USE VAN VAT VET VOW WAD WAG WAN WAR WAS WAX WAY WEB WED WEE WET WHO WHY WIG WIN WIT WOK WON WOW
        YAK YAM YAP YAW YAY YES YET YOU YUM ZAP ZIP ZOO
        ABLE ACHE AGED AIRS ALSO ANTS ARCH AREA ARMS ARTS AUNT AWAY
        BABY BACK BAKE BALL BAND BANG BANK BARK BARN BASE BATH BEAD BEAK BEAM BEAN BEAR BEAT BEEF BEEN BEES BEET
        BELL BELT BEND BENT BEST BIKE BILL BIRD BITE BITS BLUE BOAR BOAT BODY BOIL BOLD BOLT BOND BONE BOOK BOOM
        BOOT BORE BORN BOSS BOTH BOWL BOXY BROW BUCK BULB BUMP BUNK BUNS BURN BURP BURY BUSH BUSY BUZZ
        CAFE CAGE CAKE CALF CALL CALM CAME CAMP CANE CANS CAPE CAPS CARD CARE CARP CART CARS CASE CASH CAST CATS CAVE
        CELL CENT CHAT CHEF CHEW CHIN CHIP CHOP CHOW CLAM CLAP CLAW CLAY CLIP CLUB CLUE COAL COAT CODE COIL
        COIN COLD COLT COMB COME CONE COOK COOL COOP COPE COPY CORD CORE CORK CORN COST COZY CRAB CREW CROP CUBE CURE CURL CUTE CUPS CUTS
        DAMP DARE DARK DART DASH DATA DATE DAWN DAYS DAZE DEAF DEAL DEAR DECK DEED DEEP DEER DENT
        DIAL DICE DIET DIME DINE DING DIRT DISH DIVE DOCK DOGS DOLL DOME DONE DOOR DORM DOSE DOVE DOWN DRAW DRIP DROP DRUM
        DUAL DUCK DUEL DUET DULL DUMP DUNE DUNK DUSK DUST DUTY EACH EARN EAST EASY ECHO EDGE EDIT EELS EGGS EVEN EVER EXAM EXIT EYED EYES
        FACE FACT FADE FAIL FAIR FAKE FALL FAME FANG FARM FAST FATE FAWN FEAR FEAT FEED FEEL FEET FELL FELT FERN FIGS
        FILE FILL FILM FIND FINE FINS FIRE FIRM FISH FIST FIVE FIZZ FLAG FLAP FLAT FLEA FLED FLEW FLIP FLOP FLOW FOAL FOAM
        FOIL FOLD FOLK FOOD FOOL FOOT FORK FORM FORT FOUR FOWL FREE FROG FROM FUEL FULL FUND FUSE FUZZ
        GAIN GALE GAME GAPS GATE GAVE GAZE GEAR GECKO GEMS GENE GERM GIFT GIRL GIVE GLAD GLEE GLOW GLUE GNAT GNAW GOAL GOAT
        GOES GOLD GOLF GONG GOOD GOWN GRAB GRAM GRAY GREW GRID GRIN GRIP GRIT GROW GRUB GULL GULP GUMS GUSH GUST
        HAIL HAIR HALF HALL HALO HALT HAMS HAND HANG HARE HARM HARP HASH HATS HAUL HAVE HAWK HAZE HEAD HEAL HEAP HEAR HEAT
        HEED HEEL HELD HELM HELP HENS HERB HERD HERE HERO HERS HIDE HIGH HIKE HILL HIND HINT HIPS HIRE HISS HITS HIVE HOGS
        HOLD HOLE HOME HONE HONK HOOD HOOF HOOK HOOP HOOT HOPE HOPS HORN HOSE HOST HOUR HOWL HUFF HUGE HUGS HULA HULK HULL
        HUNG HUNT HURL HURT HUSH HYMN IDEA IDLE IDOL INCH INKS INKY INTO IONS IRIS IRON ISLE ITEM
        JADE JAIL JAMS JARS JAVA JAWS JAZZ JEAN JEST JETS JIGS JOBS JOGS JOIN JOKE JOLT JOTS JOYS JUDO JUGS JUMP JUNE JUNK JURY JUST
        KALE KEEL KEEN KEEP KEGS KELP KEPT KEYS KICK KIDS KILN KILO KIND KING KITE KITS KNEE KNEW KNIT KNOB KNOT KNOW
        LACE LACK LACY LADS LADY LAID LAIR LAKE LAMB LAME LAMP LAND LANE LAPS LARK LASH LAST LATE LAVA LAWN LAWS LAYS
        LAZY LEAD LEAF LEAK LEAN LEAP LEFT LEGS LEND LENS LENT LESS LICE LICK LIDS LIED LIES LIFE LIFT LIKE LILY LIMA LIMB LIME
        LIMO LIMP LINE LINK LINT LION LIPS LISP LIST LIVE LOAD LOAF LOAM LOAN LOCK LOFT LOGS LONE LONG LOOK LOOM LOON LOOP LOOT
        LORD LORE LOSE LOSS LOST LOTS LOUD LOVE LUCK LUGE LULL LUMP LUNG LURE LURK LUSH LUTE LYNX
        MAIL MAIN MAKE MALE MALL MALT MAMA MANE MANY MAPS MARE MARK MARS MART MASH MASK MASS MAST MATE MATH MATS MAZE MEAD
        MEAL MEAN MEAT MEEK MEET MELT MEMO MEND MENU MEOW MERE MESH MESS MEWS MICE MILD MILE MILK MILL MIME MIND MINE MINK MINT
        MIRE MISS MIST MITE MITT MOAN MOAT MOCK MODE MOLD MOLE MOLT MOMS MONK MOOD MOON MOOR MOPS MORE MOSS MOST MOTH MOVE MOWS
        MULE MULL MURK MUSH MUST MUTE MYTH NAIL NAME NAPS NAVY NEAR NEAT NECK NEED NEST NETS NEWS NEWT NEXT NICE NICK NINE
        NODS NONE NOOK NOON NOPE NORM NOSE NOSY NOTE NOUN NOVA NUMB NUNS NUTS
        OAKS OARS OATH OATS OBEY OBOE ODDS ODOR OGRE OILS OILY OKAY OKRA OMEN OMIT ONCE ONES ONLY ONTO OOZE OPAL OPEN OPTS
        ORAL ORBS ORCA ORES OUCH OURS OUTS OVAL OVEN OVER OWED OWES OWLS OWNS
        PACE PACK PACT PADS PAGE PAID PAIL PAIN PAIR PALE PALM PALS PANE PANG PANS PANT PAPA PARE PARK PART PASS PAST PATH
        PATS PAVE PAWN PAWS PAYS PEAK PEAR PEAS PEAT PECK PEEL PEEP PEER PEGS PELT PENS PERK PEST PETS PEWS PICK PIER PIES PIGS
        PIKE PILE PILL PINE PING PINK PINS PINT PIPE PIPS PITA PITS PITY PLAN PLAY PLEA PLOD PLOP PLOT PLOW PLOY PLUG PLUM PLUS
        POEM POET POKE POLE POLL POLO POMP POND PONY POOL POOR POPS PORE PORK PORT POSE POSH POST POSY POTS POUR POUT PRAM
        PRAY PREP PREY PROD PROP PROS PUCK PUFF PUGS PULL PULP PUMA PUMP PUNK PUNS PUNT PUNY PUPA PUPS PURE PURR PUSH PUTS PUTT
        QUAD QUIP QUIT QUIZ RACE RACK RAFT RAGE RAGS RAID RAIL RAIN RAKE RAMP RAMS RANG RANK RANT RAPS RARE RASH RATE RATS RAVE
        RAYS READ REAL REAM REAP REAR REED REEF REEK REEL REIN RELY RENT REST RIBS RICE RICH RIDE RIFT RIGS RILE RIMS RIND RING
        RINK RIPE RIPS RISE RISK RITE ROAD ROAM ROAR ROBE ROBS ROCK RODE RODS ROLE ROLL ROMP ROOF ROOK ROOM ROOT ROPE ROSE ROSY
        ROTE ROTS ROVE ROWS RUBS RUBY RUDE RUES RUGS RUIN RULE RUMP RUNE RUNG RUNS RUNT RUSE RUSH RUST RUTS
        SAFE SAGE SAIL SALE SALT SAME SAND SANE SANG SANK SASH SASS SAVE SAWS SAYS SCAB SCAN SCAR SEAL SEAM SEAR SEAS SEAT SEED
        SEEK SEEM SEEN SEEP SEES SELF SELL SEND SENT SETS SEWN SEWS SHAM SHED SHIN SHIP SHOE SHOO SHOP SHOT SHOW SHUN SHUT SICK
        SIDE SIFT SIGH SIGN SILK SILL SILO SILT SING SINK SIPS SIRE SIRS SITE SITS SIZE SKID SKIM SKIN SKIP SKIS SKIT SLED SLEW SLID
        SLIM SLIP SLIT SLOB SLOG SLOP SLOT SLOW SLUG SLUM SMOG SMUG SNAG SNAP SNIP SNOW SNUB SNUG SOAK SOAP SOAR SOCK SODA
        SODS SOFA SOIL SOLD SOLE SOLO SOME SONG SONS SOON SOOT SORE SORT SOUL SOUP SOUR SOWN SOWS SPAN SPAR SPAS SPAT
        SPED SPEW SPIN SPIT SPOT SPUD SPUN SPUR STAB STAG STAR STAY STEM STEP STEW STIR STOP STOW STUB STUD STUN SUCH SUDS
        SUED SUES SUIT SULK SUMO SUMP SUMS SUNG SUNK SUNS SURE SURF SWAB SWAG SWAM SWAN SWAP SWAT SWAY SWIG SWIM SWUM SYNC
        TABS TACK TACO TACT TAGS TAIL TAKE TALE TALK TALL TAME TANG TANK TANS TAPE TAPS TARE TART TASK TATS TAUT TAXI
        TEAL TEAM TEAR TEAS TECH TEEM TEEN TEES TELL TEMP TEND TENS TENT TERM TERN TEST TEXT THAN THAT THAW THEM THEN THEY
        THIN THIS THUD TICK TIDE TIDY TIED TIER TIES TIFF TILE TILL TILT TIME TINE TING TINS TINT TINY TIPS TIRE TOAD
        TOED TOES TOFU TOGA TOIL TOLD TOLL TOMB TOME TONE TONS TOOK TOOL TOOT TOPS TORE TORN TOSS TOTE TOUR TOWN TOWS
        TOYS TRAM TRAP TRAY TREE TREK TRIM TRIO TRIP TROT TRUE TUBA TUBE TUBS TUCK TUFT TUGS TUNA TUNE TURF TURN TUSK TWIG
        TWIN TWOS TYPE TYPO UGLY UNDO UNIT UNTO UPON URGE URNS USED USER USES
        VAIN VALE VANE VANS VARY VASE VAST VATS VEAL VEER VEIL VEIN VEND VENT VERB VEST VETO VETS VIAL VIBE VICE VIED VIES VIEW
        VILE VINE VISA VISE VOID VOLE VOLT VOTE VOWS
        WADE WADS WAFT WAGE WAGS WAIL WAIT WAKE WALK WALL WAND WANE WANT WARD WARE WARM WARN WARP WARS WART WARY WASH
        WASP WATT WAVE WAVY WAYS WEAK WEAN WEAR WEBS WEED WEEK WEEP WEES WEIR WELD WELL WENT WEPT WERE WEST WETS
        WHAT WHEE WHEN WHET WHEW WHEY WHIM WHIR WHIZ WHOM WICK WIDE WIFE WIGS WILD WILE WILL WILT WILY WIND WINE WING
        WINK WINS WIPE WIRE WIRY WISE WISH WISP WITS WOKE WOKS WOLF WOMB WOOD WOOF WOOL WOOS WORD WORE WORK WORM
        WORN WOVE WOWS WRAP WREN WRIT YAKS YAMS YANK YARD YARN YAWN YEAH YEAR YELL YELP YETI YOGA YOGI YOKE YOLK YORE
        YOUR YOWL YULE ZANY ZAPS ZEAL ZEBU ZERO ZEST ZINC ZING ZIPS ZITS ZONE ZONK ZOOM ZOOS
        APPLE APRON BEACH BEADS BERRY BIRDS BLACK BLOCK BLOOM BLUNT BOARD BOATS BREAD BRICK BROOM BROWN BRUSH BUNNY
        CANDY CANOE CHAIR CHALK CHARM CHESS CHICK CHIPS CLEAN CLOCK CLOUD CLOWN COAST COLOR COMET CORAL CRANE CRATE CREAM CREEK CROWN
        DANCE DIARY DINGO DONUT DRAFT DREAM DRESS DRINK DRIVE DUCKS EAGLE EARTH EIGHT ERASER FEAST FIELD FLAME FLOOR FLOUR FLUFF FLUTE FOCUS FOREST FROGS FRUIT FUNNY
        GAMES GHOST GIANT GLOBE GLOVE GOATS GOOSE GRACE GRADE GRAIN GRAPE GRASS GREEN GRILL GROOM GUESS GUPPY
        HAPPY HEART HEDGE HELLO HERON HIPPO HONEY HORSE HOUSE HUMAN IDEAS IMAGE JUICE JUMBO KAYAK KOALA LADLE LARGE LASER LATER LAUGH LEARN LEMON LIGHT LILAC LLAMA LUNCH LUNAR
        MAGIC MAPLE MARCH MATCH MEDAL MELON METAL MINTY MOUSE MUSIC NIGHT NINJA NOBLE NOISE NORTH OASIS OCEAN OLIVE ONION OTTER OWLET
        PAINT PANSY PAPER PARTY PASTA PEACH PEARL PENNY PIANO PIECE PILOT PIZZA PLACE PLAID PLANE PLANT PLATE POINT POUCH PRICE PRIDE PRINT PRIZE PULSE PUPIL PUPPY PURSE PUZZLE
        QUEEN QUICK QUIET QUILL QUILT RADIO RANCH RAVEN REACH RHYME RIGHT RIVER ROBIN ROBOT ROUND ROYAL RUGBY RULER SANDY SCALE SCARF SCOUT SEEDS SHARK SHEEP SHELF SHELL SHINE SHIRT SHORE SKATE SKUNK SLATE SLEEP SLIDE SLOPE SLURP SMALL SMART SMILE SNAIL SNAKE SNACK SOLAR SOUND SOUTH SPACE SPARK SPELL SPICE SPIKE SPLAT SPOON SPORT SPRAY SQUAD STACK STAGE STAMP STAND STARS STEAM STEEL STICK STING STOMP STONE STORM STORY STRAW SUGAR SUNNY SUSHI SWEET SWIFT SWING
        TABLE TALON TANGO TASTY TEACH THANK THESE THICK THING THINK THREE THYME TIGER TIMER TOAST TODAY TORCH TOTAL TOUCH TOWER TRACK TRAIL TRAIN TRICK TROLL TRUCK TRUNK TULIP TWICE TWIRL ULTRA UNCLE UNDER UNION UNITY VAPOR VAULT VIDEO VIOLA VIPER VISIT VOICE WAGON WALTZ WATER WHALE WHEAT WHEEL WHERE WHITE WIDTH WINDY WITCH WOMAN WORDS WORLD WOVEN WRIST WRITE YACHT YEARN YEAST YOUNG ZEBRA ZIPPY
        BEEPS BELLS BENCH BIKES BLINK BLUSH BOOKS BOTTLE BOXES BRAIN BUNCH CATCH CHAIRS CHEAP CHEER CLIMB CLOSE COCOA
        COINS COWBOY DAISY DANCE DOORS DOUGH DREAM FAIRY FENCE FIRST FIZZY FLASH FLOAT FLUSH FRESH FRIEND FRONT FROST
        GHOST GLASS GLOW GRAIN GRAND GREAT GRINS GUARD GUIDE HALLS HANDS HEARD HILLS HINTS HONEY HORNS HOTEL INCHES
        ISLAND JELLY JEWEL JOLLY JUICY KIWI LAKES LAMPS LEAFY LEASH LEAVES LEMON LITTLE LOTUS LUCKY MANGO MARBLE MARSH
        MONEY MONTH MOOSE MOUTH MOVIE MURAL NEVER NOISE NOVEL NURSE ORBIT PATCH PAUSE PEACE PEACHY PLUSH PLAIN POLAR
        PORCH POWER PRESS PRIME PROOF PROUD QUEST QUOTE RALLY RANGE RAPID REALM RESET RIDER RINGS RINSE ROCKS ROUTE
        SALAD SALSA SCENE SCENT SCOPE SCORE SENSE SHADE SHAPE SHARE SHARP SHE SHEET SHIFT SHINE SHINY SHOES SHORT SHOUT
        SHRUB SIGHT SIGNS SILLY SINCE SIXTY SKILL SKIRT SLICE SLIME SLOTH SMELL SMOKE SNEAK SNIFF SNORE SNOWY SOFT SOLID
        SOLVE SONAR SORRY SPADE SPARE SPEAK SPEED SPEND SPILL SPINE SPLIT SPOKE SQUID STAIR STAR STARE START STATE STEEP
        STEER STILL STOOL STORE STORK STOVE STRAP STRAY STRIP STUCK STUDY STUFF STUMP STUNT STYLE SUPER SURGE SWIRL SYRUP
        TEAK TEAMS TEARS TEETH TEMPO TENTS THEME THERE THIRD THORN THOSE THREW THUMB THUMP TIER TIERS TILE TILES TIGHT
        TIMES TITLE TOOLS TOOTH TOPIC TOUGH TOWEL TRACE TRADE TRAIT TRAPS TRASH TREAT TREES TRIAL TRIBE TRIPS TROUT
        TRUST TRUTH TUBES TUNES TURNS TUTOR TWEAK TWEET TWINE TWINS TWIST UNITE UNTIE UNTIL UPPER USUAL VALUE VALVE
        VERSE VIEWS VINYL VIRUS VISTA VITAL VIVID VOWEL WACKY WAIST WAITS WALKS WALLS WANDS WANTS WARMS WARPS WASTE
        WATCH WAVED WAVES WEARY WEAVE WEEDS WEIGH WEIRD WHICH WHILE WHIP WHIRL WHISK WHOLE WHOSE WIDEN WINCE WINDS
        WINGS WIPES WIRED WIRES WISER WIVES WOKE WOKEN WOMEN WOODS WOOZY WORMS WORRY WORSE WORST WORTH WOULD WRAPS
        WRONG WROTE YELLS YELPS YIELD YODEL YOLKS YOURS YOUTH YUCK YUMMY ZAPS ZEROS ZESTY ZONED ZONES ZOOMS
        ACORNS ANIMAL BALLOON BASKET BEAVER BICYCLE BUTTON CAMERA CASTLE CHEESE CHERRY CHICKEN CIRCLE COOKIE COYOTE CRAYON DESIGN DINNER DOCTOR DOLPHIN DRAGON DUGOUT ENGINE FARMER FIDDLE FLOWER FROGGY FROZEN GARDEN GENTLE GUITAR HAMMER HELMET INSECT JUNGLE KETTLE KITTEN LADDER LANTERN LIZARD MAMMAL MARBLE MONKEY MUFFIN MUSEUM NATURE ORANGE PARROT PENCIL PENGUIN PICKLE PILLOW PIRATE PLANET POCKET POTATO RABBIT RACCOON RIBBON ROCKET ROWBOAT SALMON SCHOOL SHADOW SHIELD SILVER SIMPLE SKATER SMOOTH SOCCER SPIDER SPRING SQUARE SUMMER SUNSET SWIMMER TOMATO TOUCAN TRAILS TUMBLE TUNNEL TURTLE VIOLET WAFFLE WALRUS WINDOW WINTER
        """;

    private static readonly HashSet<string> Words = new(
        WordText.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries), StringComparer.Ordinal);
    private static readonly string[] HintWords = Words
        .Where(word => word.Length is >= 2 and <= BoardSize)
        .OrderBy(w => Array.IndexOf(OpeningWords, w) < 0 ? 1 : 0)
        .ThenBy(w => Math.Abs(w.Length - 3)).ThenBy(w => w, StringComparer.Ordinal)
        .ToArray();

    public static char[] MakeRack(Random random, IEnumerable<char> starter)
    {
        var letters = starter.Take(RackSize).ToArray().ToList();
        while (letters.Count < RackSize) letters.Add(DrawLetter(random));
        var rack = letters.ToArray();
        random.Shuffle(rack.AsSpan());
        return rack;
    }

    public static char[] OpeningRack(Random random) => MakeRack(random, OpeningWords[random.Next(OpeningWords.Length)]);

    public static char DrawLetter(Random random) => AlphabetBag[random.Next(AlphabetBag.Length)];
    public static int TileValue(char letter) => letter switch
    {
        'Q' or 'Z' => 5, 'J' or 'X' => 4, 'F' or 'H' or 'K' or 'V' or 'W' or 'Y' => 3,
        'B' or 'C' or 'G' or 'M' or 'P' => 2, _ => 1
    };

    /// <summary>A placement may bridge settled letters, and must read left-to-right or top-to-bottom.</summary>
    public static MoveResult Evaluate(char[] settled, IReadOnlyCollection<TilePlacement> placements)
    {
        if (placements.Count == 0) return Reject("Place a tile from your rack first.");
        var board = (char[])settled.Clone();
        var indices = new HashSet<int>();
        foreach (var tile in placements)
        {
            if (tile.Index < 0 || tile.Index >= board.Length || tile.Letter is < 'A' or > 'Z'
                || board[tile.Index] != '\0' || !indices.Add(tile.Index))
                return Reject("Place each letter on its own empty square.");
            board[tile.Index] = tile.Letter;
        }

        var first = placements.First().Index;
        var sameRow = placements.All(tile => tile.Index / BoardSize == first / BoardSize);
        var sameColumn = placements.All(tile => tile.Index % BoardSize == first % BoardSize);
        if (!sameRow && !sameColumn) return Reject("Keep your new letters in one row or one column.");

        if (settled.All(c => c == '\0'))
        {
            if (!indices.Contains(CenterIndex)) return Reject("Put one letter on the star in the middle to start.");
        }
        else if (!placements.Any(tile => Neighbors(tile.Index).Any(index => settled[index] != '\0')))
            return Reject("Connect your word to a letter already on the board.");

        var boardWords = new List<(int Start, bool Across, string Text)>();
        void AddWord((int Start, bool Across, string Text) word)
        {
            if (word.Text.Length >= 2 && !boardWords.Contains(word)) boardWords.Add(word);
        }

        if (placements.Count == 1)
        {
            AddWord(ReadWord(board, first, true));
            AddWord(ReadWord(board, first, false));
        }
        else
        {
            var across = sameRow;
            var direction = across ? 1 : BoardSize;
            var mainWord = ReadWord(board, first, across);
            // Every new tile belongs to the same uninterrupted reading of the line.
            if (placements.Any(tile => tile.Index < mainWord.Start || tile.Index >= mainWord.Start + direction * mainWord.Text.Length))
                return Reject("Fill the gaps between your letters.");
            AddWord(mainWord);
            foreach (var tile in placements) AddWord(ReadWord(board, tile.Index, !across));
        }

        if (boardWords.Count == 0) return Reject("Make a word with at least two letters.");
        var unknown = boardWords.FirstOrDefault(word => !Words.Contains(word.Text));
        if (unknown.Text is not null)
            return Reject($"{unknown.Text} is not in this game's word list. Try another word or ask for a hint.");

        var accepted = boardWords.Select(word => word.Text).ToArray();
        return new(true, "", accepted, accepted.Sum(w => w.Sum(TileValue)));
    }

    /// <summary>Finds a legal placement with the current rack. An omitted rack is used for helpful exchanges.</summary>
    public static MoveHint? FindHint(char[] board, IEnumerable<char>? rack = null)
    {
        var actualRack = rack?.Where(letter => letter != '\0').ToArray();
        var opening = board.All(c => c == '\0');
        var remaining = new int[26];
        if (actualRack is not null)
            foreach (var letter in actualRack) remaining[letter - 'A']++;

        var placed = new List<TilePlacement>(RackSize);
        Span<int> used = stackalloc int[26];
        foreach (var word in HintWords)
        {
            for (var axis = 0; axis < 2; axis++)
            {
                var across = axis == 0;
                var step = across ? 1 : BoardSize;
                for (var start = 0; start < board.Length; start++)
                {
                    var row = start / BoardSize;
                    var col = start % BoardSize;
                    if ((across ? col : row) + word.Length > BoardSize) continue;
                    var finish = start + (word.Length - 1) * step;
                    if (opening && (CenterIndex < start || CenterIndex > finish ||
                        (across ? row != Center : col != Center))) continue;
                    // Match the complete line, not a prefix/suffix of an unlisted word.
                    if ((CanMove(start, across, -1) && board[start - step] != '\0')
                        || (CanMove(finish, across, 1) && board[finish + step] != '\0')) continue;

                    placed.Clear();
                    used.Clear();
                    var touches = opening;
                    var fits = true;
                    for (var i = 0; i < word.Length; i++)
                    {
                        var index = start + i * step;
                        var letter = word[i];
                        if (board[index] == letter) { touches = true; continue; }
                        if (board[index] != '\0' || placed.Count >= RackSize ||
                            (actualRack is not null && ++used[letter - 'A'] > remaining[letter - 'A']))
                        {
                            fits = false;
                            break;
                        }
                        if (!touches)
                        {
                            if (across)
                                touches = (row > 0 && board[index - BoardSize] != '\0')
                                    || (row < BoardSize - 1 && board[index + BoardSize] != '\0');
                            else
                                touches = (col > 0 && board[index - 1] != '\0')
                                    || (col < BoardSize - 1 && board[index + 1] != '\0');
                        }
                        placed.Add(new(index, letter));
                    }
                    if (fits && touches && placed.Count > 0 && Evaluate(board, placed).Valid)
                        return new(word, placed.ToArray());
                }
            }
        }
        return null;
    }

    private static MoveResult Reject(string message) => new(false, message, [], 0);

    private static (int Start, bool Across, string Text) ReadWord(char[] board, int index, bool across)
    {
        var step = across ? 1 : BoardSize;
        while (CanMove(index, across, -1) && board[index - step] != '\0') index -= step;
        var start = index;
        Span<char> buffer = stackalloc char[BoardSize];
        var count = 0;
        while (true)
        {
            buffer[count++] = board[index];
            if (!CanMove(index, across, 1) || board[index + step] == '\0') break;
            index += step;
        }
        return (start, across, new(buffer[..count]));
    }

    private static bool CanMove(int index, bool across, int direction)
    {
        var coordinate = across ? index % BoardSize : index / BoardSize;
        return coordinate + direction is >= 0 and < BoardSize;
    }

    private static IEnumerable<int> Neighbors(int index)
    {
        if (CanMove(index, true, -1)) yield return index - 1;
        if (CanMove(index, true, 1)) yield return index + 1;
        if (CanMove(index, false, -1)) yield return index - BoardSize;
        if (CanMove(index, false, 1)) yield return index + BoardSize;
    }
}
