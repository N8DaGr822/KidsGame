# Kids Game Launcher

A Blazor WebAssembly PWA game launcher for kids: a profile picker
(parent/admin + kid accounts), a per-kid game carousel, a built-in game
catalog, and an admin panel for managing profiles, which games each kid
can access, and daily screen time. Works fully offline — no backend, no
server, no account — everything is stored locally in the browser.

## Requirements

- [.NET 10 SDK](https://dotnet.microsoft.com/download)

## Run it locally

```bash
dotnet restore
dotnet run
```

Then open the URL it prints (typically `http://localhost:5000`).

On first launch it seeds two profiles — an Admin ("Parent") and a Kid
("Buddy") — with four built-in games already unlocked for Buddy. The rest of the
catalog is parent-managed.

## Install it on a tablet

Every push to `main` auto-deploys to GitHub Pages via
[.github/workflows/deploy.yml](.github/workflows/deploy.yml) (enable it
once under repo Settings → Pages → Source → "GitHub Actions"). The site
ends up at `https://<user>.github.io/KidsGame/`.

On the tablet, open that URL in the browser and use **"Add to Home
Screen"** (Chrome on Android, or Safari's Share menu — must be Safari —
on iPad). It installs with its own icon and launches full-screen,
offline-capable. Launch it once while online so the service worker can
cache everything before going offline.

Service workers (and therefore offline support) only register over
HTTPS, which is why this needs a real static host rather than
`python -m http.server` on the home network — that works for a quick
look but won't install as a true offline app.

To publish and host it somewhere else instead (Netlify, Cloudflare
Pages, Azure Static Web Apps, etc. all work — this is a pure static-file
PWA):
```bash
dotnet publish -c Release -o publish
```
Host the contents of `publish/wwwroot`. Note that `<base href="/" />`
in `wwwroot/index.html` and the app's internal navigation assume the
site is served from the host's root; the GitHub Actions workflow patches
`<base href>` to `/KidsGame/` at publish time to account for GitHub
Pages' project-subpath URLs; a host that serves from its own root
domain (Netlify, Cloudflare Pages) needs no such patch.

All the built-in games use touch-friendly tap targets and, where dragging
is involved (Dress Up, Manners Garden, Tank Duel's aiming), [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)
rather than the HTML5 drag-and-drop API, since HTML5 DnD doesn't work on
touch targets in Safari on iOS and is inconsistent elsewhere — Pointer
Events give one code path that works the same for mouse, touch, and pen.

Sound effects (match/mismatch chimes, catch/splash, tank fire/impact/
explosion, UNO card plays, Simon Says pad tones/error buzz) are
procedural — a handful of Web Audio oscillator and noise nodes in
`wwwroot/js/interop.js`, not audio files. They only ever play in
direct response to a user-caused action (a tap, a shot the player fired),
which is exactly what's needed to unlock `AudioContext` playback in every
browser, so there's no separate "enable sound" step.

## What's here

- **Profile picker** (`/`) — carousel of profile cards. Kid profiles go
  straight to their game screen; the Admin profile is PIN-gated (set a
  PIN from the admin panel — it's open by default until you set one).
- **Game select** (`/games`) — a "Recently played" carousel of the
  active kid's last few games, plus an "All games" grid below it.
- **Game host** (`/play/{id}`) — launches a game, either as a built-in
  component or via iframe for externally-hosted games.
- **Admin panel** (`/admin`) — add/edit/remove kid profiles, add games
  to the catalog (built-in games are one click via a picker; external
  web games can be added by URL — Crown & Banner, under
  `wwwroot/games/`, is a worked example), toggle which games each kid
  sees, and (`/admin/history/{id}`) view a kid's play history — each
  entry shows a 🏆 Won/Lost badge for games with a real outcome (Tank
  Duel, UNO) so you can tell at a glance whether a kid is winning or
  struggling — and set or reset their daily time limit. "Manage games"
  (`/admin/access/{id}`) also lets you lock Memory Match, Simon Says,
  Sliding Puzzle, Word Scramble, Minesweeper, or Sudoku to a specific
  difficulty per kid, so a young kid can't set it too hard for themselves
  and older ones don't have to be asked each time; leave it on "Let
  \{kid\} choose" to keep showing them the in-game picker.

### Word games for learners

- **Scrabble** is a solo crossword word board. Tap a rack letter, tap a square, and build connected words for points. Use a hint or exchange the rack if you’re stuck. Its original quick rules and offline word list are designed for practice rather than official competitive play.
- **Math Workshop** is a no-timer arithmetic town. Build bridges (addition), haul rocks (subtraction), plant equal rows (multiplication), and share berries (division). Hands-on and Bigger builds use interactive pieces; Number challenge uses number puzzles. Bigger builds and Number challenge introduce remainders. Decorations and completed-project counts are saved per child. Enable it through the parent's Manage games screen.
- **Scrabble Defense** is a word-building tower defense game on two winding grid maps. Rearrange letters freely in the rack, then place the whole word as a permanent structure beside the trail. Words have different damage, range, reload times and jobs. Adjacent structures can form a second word from their initials (CAT, ANT, TREE spells CAT) to earn a combat bonus. Start with five letters in a six-slot rack. Four new letters arrive between waves if space allows, and unspent tiles carry over. Builder adds verb miners: silver expands rack capacity and future deliveries, gold adds damage, and platinum adds splash. Two 10×8 maps feature bridges and ore patches; enemies attack in packs. Challenge adds adverbs and a second approach at Briar Crossing. Wave briefings describe the next threat, and placement previews show trail coverage, link effects, and mine payouts before commitment. Builder and Challenge offer four starter packs, including Canopy with previewable base deliveries. Gold dots show the exact active trail coverage. Special links stay active when a longer ordinary word overlaps them; previews show which bonus each tower will use. The per-child Word Book saves discoveries with launcher backups. Scrabble Defense checks words entirely on the device. Its list combines the curated Scrabble list, extra game and everyday words, and selected Princeton WordNet 3.0 noun categories (animals, plants, food, natural features, and shapes). The separate Scrabble Word Board uses its original list. Words with multiple supported uses show role choices. Hand-authored tower stats take precedence, and [WordNet licensing](THIRD_PARTY/WordNet-3.0-LICENSE.txt) covers the classification data.

New catalog games are enabled per child in Parent’s Manage Games; installing an update does not change existing permissions.

### Starter and classic games

- **Memory Match** — flip cards to find matching pairs. Choose Animals,
  ABC (uppercase↔lowercase), Numbers, or **Math** (an equation card like
  "5 + 7" matches its result card "12" — reuses the exact same matching
  engine as the other themes, just a different `GeneratePairs` function),
  and a difficulty (unless a parent has locked it - see below). A chime
  plays on a match, a soft buzz on a mismatch.
- **Fishing Catch** — a basket on the dock shows a target letter, number,
  or (in **Colors** mode) a color name; catch 3 matching fish to advance.
  Colors mode matches by the fish's actual on-screen color, not a label -
  each fish gets the sprite for its own color, so "catch the blue one" is
  literally true. A splash plays on a miss, a catch chime on a hit, and
  clearing each target adds a chip to an in-round collection strip.
  Optional "3 Strikes" difficulty ends the round after 3 wrong catches.
- **Dress Up** — pick Girl (Princess/Witch/Unicorn) or Boy (Prince/
  Knight/Dragon), then drag sticker outfit pieces onto the character.
  Free play, no win state — tap "Done!" to log the session. **Undo**
  reverses whichever you did last (place/remove a sticker, or a drawing
  stroke) via one shared history; **Save Picture** composites the
  character, stickers, and drawing into a single PNG and downloads it.
- **Manners Garden** — practice social scenarios (sharing, saying
  please/thank you) for ages 3–5; correct choices grow the garden. The
  garden **persists across every session** (via `AppDataService`, keyed
  per kid profile) rather than resetting each play — "View My Garden" is
  reachable right from the setup screen. The setup screen also offers
  **practicing a single skill** (3 rounds of just "Saying Please", etc.)
  instead of always drawing 3 random lessons.
- **Tank Duel** — turn-based artillery duel vs. one CPU tank. Drag
  anywhere on the battlefield to aim; a dotted trajectory preview shows
  exactly where the shot will land before you release to fire (same
  physics used for the preview and the actual shot). Five hits destroys
  a tank, with a fire/impact/explosion sound cue at each stage. A crate
  wall forces a real arc rather than a flat shot; each win makes the next
  battle harder along two axes at once - the CPU's own aim tightens
  (±30% error at level 1, shrinking to a ±6% floor), and the wall gets
  taller, then shifts off-center, then (level 7+) splits into two walls
  to clear in one shot. Seeded into the catalog but not auto-granted to
  the default kid profile, same reasoning as Crown & Banner - grant it
  per-kid from the admin panel.
- **UNO** — you versus two CPU opponents, a simplified version of the
  classic card game (standard 108-card deck: colors, numbers, Skip,
  Reverse, Draw Two, Wild, Wild Draw Four). Match the top card by color,
  number, or symbol, or play a Wild any time; first to empty their hand
  wins. A pulsing "No playable cards - tap to draw" button appears
  whenever you have no legal play, so you're never stuck wondering what
  to do. Simplified from real UNO on purpose - no "must call UNO"
  penalty, a Wild Draw Four can be played any time rather than only when
  you have no other matching-color card, and Draw Two/Wild Draw Four only
  make the next player draw extra cards rather than also skipping their
  turn (only Skip itself skips a turn) - all three are real-UNO nuances
  that mostly just create "gotcha" penalties for a young player. Seeded
  into the catalog but not auto-granted - grant it per-kid from the
  admin panel.
- **Simon Says** — the classic four-pad sequence memory game. Watch the
  pattern light up (with a distinct musical tone per pad), then repeat
  it by tapping the pads in the same order; every round you get right
  appends one more step (and speeds up slightly), so it keeps getting
  harder the longer you last. Choose a difficulty before playing: **Easy**
  never ends the game (a wrong tap just replays the same round so you can
  try again), **Medium** allows 3 mistakes before it's game over, **Hard**
  ends on the very first one. Reports how far you got either way. Seeded
  into the catalog but not auto-granted - grant it per-kid from the admin
  panel, optionally locking its difficulty there too.
- **Sliding Puzzle** — the classic 15-puzzle: a picture (one of the Dress
  Up scene backdrops) cut into a 3x3/4x4/5x5 grid with one tile missing;
  tap a tile next to the gap to slide it in. Shuffled by making a pile of
  random *legal* moves from the solved state rather than a random tile
  permutation, which guarantees every shuffle is solvable - no separate
  parity check needed. "Show Picture" reveals the target image at any time.
- **Word Scramble** — unscramble a row of letter tiles to spell the word
  shown by a big emoji clue (so it's playable before a kid can read the
  category, not just the word). Difficulty picks word length (3-4 / 5-6 /
  7-10 letters). A wrong guess shakes and the letters go back into the
  scramble to try again - never a dead end.
- **Minesweeper** — reveal every safe square without hitting a mine;
  numbers tell you how many mines touch that square, and revealing an
  empty one cascades outward automatically. Mines are placed only after
  your first tap and never under it (or its neighbors), so the opening
  move is always safe. A flag-mode toggle (or right-click on a mouse)
  marks suspected mines so a stray tap doesn't set one off.
- **Sudoku** — fill the grid so every row, column, and box has each
  number exactly once. Difficulty picks the grid size (4x4/6x6/9x9), not
  just how many clues are given, so a younger kid gets a genuinely
  smaller puzzle rather than the real thing with more numbers filled in.
  Every generated puzzle is checked to have exactly one solution (a
  solution-counting solver backs out any cell removal that would make it
  ambiguous), and a wrong entry shows in red immediately since the one
  correct answer is already known.

## Screen time tracking and limits

`Services/PlayTimeTracker.cs` checks at most every 15 seconds while a Kid profile
is active — regardless of which screen or game is showing, including
iframe-hosted games the app has no visibility into otherwise — and adds
actual elapsed time to the profile's usage total, split at local midnight
(`AppData.DailyUsageSeconds`). `Layout/MainLayout.razor` wraps every
page, so once a profile's daily limit (set from `/admin/history/{id}`)
is reached, a full-screen lockout appears no matter what's on screen,
and stays until the next local day or a parent grants more time. Existing
usage is checked immediately when a child returns, and partial intervals
are saved when profiles switch. Subsecond remainders carry across switches
within the running app.

This total is separate from `AppData.PlayHistory`, which logs
individual play sessions (game, difficulty, moves where applicable, and
duration) for the "recent activity" list on that same admin page.
Built-in games report detailed round results. `GameHost.razor` also owns a
`PlaySession` for each game visit: until the first result arrives, it saves
an unfinished checkpoint every 15 seconds and finalizes it on navigation.
The first result replaces that checkpoint; subsequent reported rounds are
retained. A visit without a result is labeled "Left without a result" on
exit; an iframe visit is labeled "Session ended". A browser crash/close may
lose up to the latest checkpoint interval, and setup time is included in
the host's fallback visit duration. This fallback is visit-level, not a
replacement for each game's detailed round reporting.

Screen-time policy: background/sleep time counts while a child profile is
active. Delayed timer callbacks account for the elapsed interval on return,
up to each day's limit. Switch back to the profile picker to stop counting.

## Data storage

All data (profiles, game catalog, per-kid access lists, play history,
and daily usage totals) lives in browser `localStorage` as a single
JSON blob, via
`Services/AppDataService.cs`. This is intentional for v1: single
device, fully offline, no backend to run.

If you outgrow localStorage (multi-device sync, more complex data),
`AppDataService` is the only place that knows about storage — swap its
internals for a real database or API without touching any page.

### Backup and recovery

Parent admin includes **Export backup** and a validated, confirmed restore.
Backups cover the launcher's profiles, PIN hash, access rules, history, and
managed progress. Dress Up pictures and embedded games' independent saves
are stored separately and are not included. Restore preserves the previous
main storage value under `kgl_appdata_before_restore` before replacing it.

Unreadable saved data opens a recovery screen without seeding over the
original. Download the preserved data, retry reading storage, or restore a
valid backup. Failed saves leave changes in memory and show a persistent
retry message; export before closing if saving continues to fail.

### Reliability checks

```bash
dotnet test Tests/KidsGameLauncher.Tests.csproj
node --test Tests/service-worker.test.mjs Tests/app-updates.test.mjs
dotnet publish -c Release -o publish
node Tests/verify-publish.mjs publish/wwwroot
```

CI runs these checks and sets the GitHub Pages base path **before** publish
so the offline asset hashes match the deployed bytes. Service-worker
updates precache a complete release before offering it. The profile screen has
**Check for updates** and, once ready, **Update and reopen**. Checks also run at
launch and when the page returns to the foreground. No update reloads a round.
Update is disabled while storage recovery or unsaved changes are reported; it
never flushes the profile screen's possibly older snapshot to storage.

Close other KidsGame tabs and installed app windows before confirming an update.
The app returns to the profile picker after activation. An old document caught
in an activation race keeps its previous asset cache, including after the worker
restarts; there is no unconditional `skipWaiting` or `clients.claim`. Cache cleanup
only removes this scope's unneeded release caches on a later activation. Legacy
cache names are left alone because their scope cannot be established safely.
Saved profiles, progress, and unrelated caches are never cleared.

**One-time migration:** devices running the earlier launcher do not yet have
these controls. Open KidsGame online so its browser can download the release,
then close every KidsGame tab and installed app window and reopen it. A normal
refresh with another old tab open can still display the old release. This is a
bootstrap limitation, not evidence that the published files are stale. A failed
or offline update keeps the existing release usable; retry online later.

Browser regression (requires Playwright and its Chromium runtime):

```bash
npm install --no-save --package-lock=false playwright@1.58.2
npx playwright install chromium
node Tests/app-updates.browser.mjs
```

`CHROMIUM_PATH` can select an existing Chromium executable. This test uses a
persistent synthetic profile in ignored `artifacts/`, a local `/KidsGame/` server,
and small A/B fixtures with the real worker and update module. It covers a waiting
release, two tabs, a newer save written in the second tab, confirmed activation,
mid-round refusal, offline restart, failed installation, and legacy bootstrap.
CI runs this Chromium regression as a blocking build step before Pages deployment.
It is not a substitute for testing published Blazor output and real phones.

Reduced-motion mode uses stationary Fruit Slice/Bubble Pop targets and
reveals the ball during Follow the Cups' discrete swaps. Device testing
should cover these modes, offline reloads, backup downloads/restores, and
rapid restart/exit gestures.

## Adding a game

- **Built-in** — implement it as a Razor component (see
  `Components/MemoryMatchGame.razor`, `FishingGame.razor`, or
  `DressUpGame.razor` for the pattern: an `OnComplete` callback carrying
  a result record, wired up in `Pages/GameHost.razor`), register it in
  `Services/BuiltInGames.cs` with a unique `LaunchTarget` key, and add a
  branch in `GameHost.razor`'s `LaunchTarget` switch. It'll then show up
  in the admin "add game" picker automatically.
- **External (iframe)** — host the game elsewhere and add it from the
  admin panel with its full URL. `GameHost` loads it directly in an
  iframe, no code changes needed.

## Adding images

Game thumbnails and profile avatars now support local image paths with
emoji fallbacks. Put artwork under `wwwroot/images/` and enter the path
relative to `wwwroot` in the admin UI.

Examples:

- Profile avatar: `images/profiles/buddy.png`
- Game thumbnail: `images/game-thumbs/memory-match.png`
- Dress Up sticker art: `images/dressup/stickers/crown.png`
- Fishing art: `images/fishing/fish-blue.png`
- Manners Garden art: `images/manners/benny-bear.png`

The reusable renderer is `Components/AssetGlyph.razor`: it shows the
image when a path is present and falls back to the existing emoji when
the path is blank. That lets you migrate one asset at a time without
breaking old localStorage data.

## Known gaps / next steps

- PWA icons in `wwwroot/icons/` are simple placeholders — swap in real
  art before shipping.
- No file upload UI yet — images need to be copied into `wwwroot/images/`
  and referenced by path from the admin screens.
- The admin PIN is a light deterrent (SHA-256 hash stored client-side),
  not real security — fine for a kid's tablet, not for anything that
  needs to resist a determined adult.
- Dress Up's sticker tray (`AllStickers` in `DressUpGame.razor`) is
  shared across every character rather than curated per-character; more
  can be added to that one list without touching the drag-and-drop logic.
