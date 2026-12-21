# Mine for the One Piece: expedition improvements

Continue, Recall and rescue select the nearest solid, non-hazardous surface
column. If no natural landing remains, a permanent edge dock at column zero
supports the pod. Station foundations also remain usable after surrounding ground
is mined. These are collision platforms, rendered as planks; the saved tile grid
and the player's open center shaft are not filled or rewritten. Drilling a dock
explains that it is protected. Tow fees, cargo loss, difficulty values, ore prices,
upgrades and the main treasure objective are unchanged.

New expedition asks before replacing a checkpoint. Cancel leaves it intact.
Keyboard movement and item keys suppress scrolling only while the field is
focused; Tab/Shift+Tab work normally. The D-pad supports held Enter/Space as well
as pointer holds. Blur, pointer cancel and page hiding release held input. Up takes
priority over sideways drilling when launching from solid ground.

On narrow screens, HUD and controls fit together. Supplies can be expanded when
needed; the default layout keeps fuel, hull, cargo, map and joystick/D-pad in view.
The new copper asset is jagged reddish-brown with oxidized facets, rather than a
recolored silver sprite; both the mine and Trader use it.

## Optional first dive

Use First dive / Goals, then Try first dive or Skip. A fresh world has visible
copper beneath the starting column. Coaching follows digging copper, flying up
and sideways over ground, docking at the Trader and selling. Existing worlds are
not modified to add starter ore, and old saves do not automatically start a guide.
Blocked ore/rock reports its exact drill requirement (Gold requires Drill 2).

The fuel-return prompt uses depth, cargo load, engine climb/thrust and difficulty
with acceleration, steering and reserve allowances. It is deliberately an
estimate, not a guarantee: route detours, obstacles and heat still matter. It does
not change fuel consumption or reserve fuel automatically.

## Salvage contracts and landmarks

Goals are opt-in and never gate the One Piece:

- Lantern wreck at 180m, column 4: find the carving and return to a dock (80 gold).
- Silver survey bell at 350m, column 18: reach 350m and deliver three silver at a
  dock (160 gold, consumes those three silver).
- Sunken archive at 700m, column 6: find the carving and return to a dock (300 gold).

Original lantern/wreck, framed bell and archive illustrations mark these depths.
Finding a carving requires approaching within two tiles; it is a marker, not an
obstacle. All goals work in existing worlds without changing terrain. Accepted
contracts, finds and paid IDs are optional fields in the existing version-1 save.
Claims require a grounded surface station and checkpoint gold, consumed cargo and
paid IDs together. Restoring that checkpoint cannot pay the same contract twice.
Progress made during a risky dive follows the existing checkpoint/tow rules.

## Verification

```
dotnet test Tests/KidsGameLauncher.Tests.csproj
node --test Tests/*.test.mjs
node Tests/verify-publish.mjs publish/wwwroot
node Tests/mining.browser.mjs publish/wwwroot
```

Browser acceptance uses Playwright 1.58.2 and a Pages-path Release publish. Set
CHROMIUM_PATH only to select an installed compatible executable. It creates fresh
synthetic parent/child data, enters the test parent PIN dialog, assigns the game,
and launches through the child catalog. Screenshots go to artifacts/.

The tests let the existing AppUpdate status settle before navigation. A separately
reported fast-cold-navigation disposed-reference issue in AppUpdate is outside
this title's changes; the shared component is unchanged. All existing publish,
service-worker and update gates remain required.
