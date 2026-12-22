import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';

const root = resolve(process.argv[2] ?? 'publish/wwwroot');
const manifest = {};
runInNewContext(await readFile(resolve(root, 'service-worker-assets.js'), 'utf8'), { self: manifest });
for (const asset of manifest.assetsManifest.assets) {
    const content = await readFile(resolve(root, asset.url));
    const hash = `sha256-${createHash('sha256').update(content).digest('base64')}`;
    assert.equal(hash, asset.hash, `Published integrity mismatch: ${asset.url}`);
}
const index = await readFile(resolve(root, 'index.html'), 'utf8');
assert.match(index, /js\/app-updates\.js/);
const updates = await readFile(resolve(root, 'js/app-updates.js'), 'utf8');
assert.match(updates, /navigator\.serviceWorker\.register\('service-worker\.js', \{ updateViaCache: 'none' \}/);
assert.ok(!manifest.assetsManifest.assets.some(asset => asset.url.startsWith('Tests/')));
const assetNames = new Set(manifest.assetsManifest.assets.map(asset => asset.url));
for (const name of ['index.html', 'game.js', 'detective.js', 'scenes.js', 'style.css', 'thumb.svg'])
    assert.ok(assetNames.has(`games/letter-sound-hunt/${name}`), `Missing hunt offline asset: ${name}`);
assert.ok(assetNames.has('js/interop.js'), 'Missing shared speech helper');
assert.ok(assetNames.has('js/access-review.js'), 'Bulk review dialog must work offline');
const sceneSource = await readFile(resolve(root, 'games/letter-sound-hunt/scenes.js'), 'utf8');
const { scenes, backgrounds } = await import(`data:text/javascript;base64,${Buffer.from(sceneSource).toString('base64')}`);
assert.deepEqual(scenes.map(scene => scene.letter), ['B', 'S', 'M', 'P', 'T']);
assert.equal(backgrounds.length, 5);
console.log(`Verified ${manifest.assetsManifest.assets.length} published asset hashes, service-worker registration, and all five hunt scenes.`);

const detectiveSource = await readFile(resolve(root, 'games/letter-sound-hunt/detective.js'), 'utf8');
const detectiveModule = `const scenes = ${JSON.stringify(scenes)};\n` + detectiveSource.replace(/import .*?from .*?;\r?\n/, '');
const { detectiveScenes } = await import(`data:text/javascript;base64,${Buffer.from(detectiveModule).toString('base64')}`);
assert.equal(detectiveScenes.length, 5);
assert.ok(detectiveScenes.every(scene => scene.background && scene.objects.length === 8));

for (const name of ['index.html','style.css','families.js','round.js','art.js','motion.js','game.js','thumb.svg'])
    assert.ok(assetNames.has(`games/word-family-workshop/${name}`), `Missing Word Machine offline asset: ${name}`);
console.log('Verified every Word Machine module, illustration and UI asset is in the offline manifest.');

assert.ok(assetNames.has('images/mining/copper.svg'), 'Dedicated copper art must be cached offline');
for(const id of ['lantern','bell','archive']) assert.ok(assetNames.has(`images/mining/landmark-${id}.svg`));

for (const name of ['index.html','style.css','art.js','round.js','game.js','thumb.svg'])
    assert.ok(assetNames.has(`games/critter-cafe/${name}`), `Missing café offline asset: ${name}`);
console.log('Verified all Critter Café modules, style and original art are cached offline.');

assert.ok(assetNames.has('js/fullscreen-control.js'));
for(const name of ['audio.js',...('hat cat mat fan pan can net jet wet pin fin bin mop top hop rug bug mug'.split(' ').map(w=>`audio/${w}.mp3`)), 'audio/VOICE-PROVENANCE.md']) assert.ok(assetNames.has(`games/word-family-workshop/${name}`), `Missing offline voice asset: ${name}`);

assert.ok(assetNames.has('js/wardrobe-scroll.js'), 'Wardrobe touch scrollbar must work offline');

assert.ok(assetNames.has('games/critter-cafe/start.webp'), 'Café start scene must work offline');

// Every shipped native and bundled game has a self-contained scene offline.
const builtins = await readFile(new URL('../Services/BuiltInGames.cs', import.meta.url), 'utf8');
const targets = [...builtins.matchAll(/public const string \w+ = "([^"]+)"/g)].map(m=>m[1]);
const sceneDigests = new Set();
for(const target of [...targets,'crown-and-banner','highway-hauler','word-family-workshop','letter-sound-hunt','truck-repair-bay']) {
    const name = `images/game-start/${target}.svg`;
    assert.ok(assetNames.has(name), `Missing game start scene: ${name}`);
    const svg = await readFile(resolve(root,name),'utf8');
    const digest=createHash('sha256').update(svg).digest('hex');
    assert.ok(!sceneDigests.has(digest), `Duplicate start composition: ${name}`);sceneDigests.add(digest);
    const selfContained = svg.replace(/href="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/g, (_, encoded) => {
        const image = Buffer.from(encoded, 'base64');
        assert.equal(image.toString('ascii', 0, 4), 'RIFF');
        assert.equal(image.toString('ascii', 8, 12), 'WEBP');
        assert.ok(image.length < 100000, 'Embedded sprite must remain compact');
        return '';
    });
    assert.doesNotMatch(selfContained, /<script|<foreignObject|(?:href|src)=/i, 'Start vectors must be self contained');
}
console.log(`Verified ${targets.length + 6} distinct game start scenes offline.`);

assert.ok(assetNames.has('games/crown-and-banner/launch.js'), 'Explicit campaign Play adapter must work offline');

for(const scene of scenes){
 for(const name of [`prompt-${scene.letter}`,`reminder-${scene.letter}`,...scene.objects.map(o=>o.name)])
  assert.ok(assetNames.has(`games/letter-sound-hunt/audio/${name}.mp3`),`Missing local Hunt clip ${name}`);
}
for(const name of ['audio.js','audio/complete.mp3','audio/duplicate.mp3'])assert.ok(assetNames.has(`games/letter-sound-hunt/${name}`));
assert.ok(assetNames.has('images/dressup/cloud-castle.svg'));
assert.ok(assetNames.has('images/dressup/cloud-castle-shadow.svg'));
