# Critter Café

An original, silent, offline pancake toy for early counting, missing addends and
taking away. The first Customer Order is Fox: five wanted, three already served
onto the plate. Six repeatable orders stay within five; Free Play supports zero
to ten. Both modes are available immediately and retain their own plate during
this visit. Reload starts a fresh café; no new storage, account or backend is used.
The launcher continues to manage parent assignment and ordinary play history.

Tap **Add** to take a pancake from the stack. Tap a pancake or **Remove** to take
one off; the remaining pancakes keep their positions. The picture buttons add **Butter**, **Blueberries**, **Strawberries**, **Banana slices**
or **Chocolate chips** in both modes. One topping is selected per plate; tap it again
to return to plain pancakes. A checkmark marks the choice. Toppings never change
the pancake count or whether an order is correct. **Clear plate** removes pancakes. Ring **Serve**, then choose **Next customer**
when ready. Too few or too many simply invites another try. Free Play accepts
any plate, even an imaginary empty feast. It is intentionally tap/keyboard based,
with no drag-only gesture, timer, automatic advancement, sound or spoken prompt.

The small equation is shown only after a matching order, comparing the starting
plate with the final plate. A removal order uses subtraction. Fox's ears perk,
Bear rubs a belly, and Raccoon peeks; reduced motion retains the written reaction
and removes animation. All illustration code in art.js is original repo-native
SVG. Buttons have labels, visible focus, and native touch cancellation.

Validation: `node --test Tests/critter-cafe.test.mjs`, the existing .NET suite,
`node Tests/verify-publish.mjs publish/wwwroot`, and
`node Tests/critter-cafe.browser.mjs publish/wwwroot` after a Pages-path Release
publish. Browser acceptance uses Playwright 1.58.2 and optionally CHROMIUM_PATH.
It uses synthetic parent/child profiles, never user data.
