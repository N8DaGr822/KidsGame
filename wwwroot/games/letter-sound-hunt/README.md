# Letter Sound Hunt

Five original SVG picture hunts: B (birthday), S (seaside), M (moonlit campsite),
P (park picnic), and T (pool day). The reviewed birthday artwork is unchanged.
Each picture has five targets and three distractors. There is no timer. Objects
share one viewBox with their focus/hit areas; the scene scales as a unit. Native
SVG buttons support Tab, Enter, and Space and expose names and found state.
S targets are sun, sandals, sandcastle, sunglasses, and starfish (never /sh/ shell).
M uses mittens, not an ambiguous cup/mug. P targets pear, pizza, pencil, popcorn,
and pumpkin; T targets towel, turtle, table, tree, and trophy. Off-picture anchor words bus/sock/milk/penguin/ten
teach the sound without naming a hidden answer. Five visible tokens fill as the
child finds targets. Completed pictures stay complete after extra taps; Next
Picture advances, Replay resets, and reselecting the active letter keeps progress.
Listen explicitly enables sound and speaks the coaching, even after muting.

The catalog uses the existing iframe game path. As with other iframe games,
parents grant access per child in the admin panel; existing child permissions are
not changed. The host tracks the play session. Hunt results stay within the round
and do not write or overwrite saved profile data. All art, styles, and code are
local publish assets. Listen uses the launcher's existing speech helper with an
in-round mute control; available voices depend on the device, including offline.
Written articulation and example words remain visible without speech support.

Verification commands from repository root:

    node --test Tests/letter-sound-hunt.test.mjs
    dotnet test Tests/KidsGameLauncher.Tests.csproj
    node Tests/verify-publish.mjs publish/wwwroot
    node Tests/letter-sound-hunt.browser.mjs publish/wwwroot

The last command requires Playwright and Chromium and published base href
`/KidsGame/`. It seeds synthetic local data in a fresh context, opens the actual
catalog entry, checks errors/duplicates/replay/keyboard/all five scenes, all object and selector
bounds at 320px and 360px touch viewports, and offline reopening of every scene. `CHROMIUM_PATH` can select an installed browser.


To try the staged game through the normal launcher, open a published build at
`/KidsGame/`, use the parent profile to allow **Letter Sound Hunt** for a child,
then choose that child and the game in their catalog. B starts first. Tap objects
in the picture; use Listen for the opening-sound prompt. Find all five to reveal
Next Picture, or choose a different letter. Replay resets only the current round.
Sound is optional; motion is not used. Backgrounds are low-contrast, original SVG
layers in the same module as the objects and are included in the offline cache.

Easy remains the default with the original art and positions. Picture Detective
uses the same vocabulary in five new staged compositions: props rest on chairs,
tables, picnic blankets, branches, and shoreline features. Tap the illustrated
objects; hit regions are invisible until focus, feedback, or a find. Mode buttons
keep each mode's current scene and finds independently during this visit. Replay
resets only the active mode's round. Neither mode persists results across closing
the game, matching the original Easy behavior. Offline reopening starts in Easy;
all Detective artwork is also cached. The browser acceptance covers both modes,
all five scenes, mode progress isolation, and offline reopening at both widths.
