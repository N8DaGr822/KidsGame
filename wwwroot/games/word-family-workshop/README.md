# Word Machine

A CVC word-family toy: keep the ending locked and swap only the first letter.
The worked example changes **cat → mat**. Then the child makes the pictured
request. Every offered letter makes a real word in that family; an alternative
shows its own picture without scoring the request. Matching the request unlocks
Next. Three requests complete a family; replay and six family selectors are
explicit actions. Selecting the current family preserves the round.

Families: -at (hat, cat, mat), -an (fan, pan, can), -et (net, jet, wet),
-in (pin, fin, bin), -op (mop, top, hop), -ug (rug, bug, mug).
Wet and hop use an illustrated state/action plus a written clue. Listen supplies
the full requested word, avoiding reliance on synthesis of isolated sounds.

All 18 SVG illustrations are original local code. Mat is a coir welcome mat
at a doorstep. JavaScript overlaps outgoing and incoming SVG layers for 190/300ms,
then removes the old product. Family/replay/next actions cancel pending motion;
reduced motion settles immediately. Only the feedback region announces results. Sound starts off. Listen
explicitly enables speech; Sound off cancels it. Picture and written clues work
without audio. Speech availability/pronunciation depends on the device and its
installed voices, particularly offline. No timer, drag requirement, dependencies,
new personal data or storage writes. Round progress lasts for the game visit.
The launcher continues tracking play time through its existing iframe path.

Parents enable **Word Machine** through **Manage games** for the child; adding
the catalog entry never automatically grants access. Its card description is
“CVC word families”. The game uses the existing atomic offline update pipeline.

## Checks

```
node --test Tests/*.test.mjs
dotnet test Tests/KidsGameLauncher.Tests.csproj
node Tests/verify-publish.mjs publish/wwwroot
node Tests/word-family-workshop.browser.mjs publish/wwwroot
```

The browser script requires Playwright 1.58.2 with Chromium (`CHROMIUM_PATH` may
select an installed Chrome). It starts a private localhost server at /KidsGame/,
seeds only synthetic profiles with no game access, grants access using the parent
UI, then launches as the child. It checks all families, examples, alternatives,
repeat prevention, keyboard, geometry at 320/360, normal-motion layer overlap and reduced motion,
mid-transition family/replay cancellation, explicit speech
requests and mute, and offline reentry. Speech is captured, not pronunciation-
verified. It writes browser screenshots under artifacts/. Pages CI runs this
acceptance as a blocking build step, preserving all existing release gates.

On Windows, publish the real static entry with PowerShell (from repository root):

```powershell
$entry = Join-Path $PWD 'wwwroot/index.html'
$original = [IO.File]::ReadAllText($entry)
try {
  [IO.File]::WriteAllText($entry, $original.Replace('<base href="/" />', '<base href="/KidsGame/" />'))
  dotnet publish KidsGameLauncher.csproj -c Release -o publish
  if ($LASTEXITCODE -ne 0) { throw 'Publish failed' }
} finally { [IO.File]::WriteAllText($entry, $original) }
node Tests/verify-publish.mjs publish/wwwroot
node Tests/word-family-workshop.browser.mjs publish/wwwroot
```

To preview manually, serve published wwwroot at the /KidsGame/ subpath; a bare
root-only server doesn't match the Pages entry. The automated script supplies
that server. No remote publish is needed.
