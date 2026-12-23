// Faithful same-path fixtures: real published worker/update module, tiny atomic releases.
// Run: node Tests/app-updates.browser.mjs (requires Playwright and Chromium).
import { createRequire } from 'node:module';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const worker = await readFile(new URL('../wwwroot/service-worker.published.js', import.meta.url), 'utf8');
const updates = await readFile(new URL('../wwwroot/js/app-updates.js', import.meta.url), 'utf8');
const legacy = require('node:child_process').execFileSync('git', ['show', 'df6a2775b40708910f5068aa3f2bf460ba3d25f1:wwwroot/service-worker.published.js'], { encoding: 'utf8' });
let release = 'A', broken = false, legacyMode = false;
function files() {
    const html = `<!doctype html><base href="/KidsGame/"><h1>${release}</h1><p id="status"></p><button id="check">Check for updates</button><button id="apply" disabled>Update and reopen</button><script type="module">import * as updates from './js/app-updates.js'; window.updates=updates; await updates.watch({invokeMethodAsync(_,text,ready){document.querySelector('#status').textContent=text;document.querySelector('#apply').disabled=!ready;return Promise.resolve()}});updates.setSafe(true);document.querySelector('#check').onclick=updates.check;document.querySelector('#apply').onclick=updates.apply;window.testReady=true;</script>`;
    return { 'index.html': legacyMode ? `<!doctype html><base href="/KidsGame/"><h1>${release}</h1><script>window.legacyRegistration = navigator.serviceWorker.register('service-worker.js', {updateViaCache:'none'});</script>` : html, 'js/app-updates.js': updates, 'asset.txt': release };
}
const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    const path = new URL(req.url, 'http://localhost').pathname.replace(/^\/KidsGame\//, '');
    if (path === '/harness.html') { res.setHeader('Content-Type', 'text/html'); res.end('<!doctype html><title>Test controller outside worker scope</title>'); return; }
    const assets = files();
    if (path === 'service-worker.js') { res.setHeader('Content-Type', 'text/javascript'); res.end((legacyMode ? legacy : worker) + `\n// release ${release}`); }
    else if (path === 'service-worker-assets.js') {
        res.setHeader('Content-Type', 'text/javascript');
        res.end(`self.assetsManifest=${JSON.stringify({ version: release, assets: Object.entries(assets).filter(([p]) => p !== 'asset.txt').map(([url, text]) => ({url, hash: 'sha256-' + createHash('sha256').update(text).digest('base64')})) })};`);
    } else if (broken && path === 'index.html') { res.statusCode = 503; res.end('failed installation'); }
    else { const key = path === '' || path.startsWith('play/') ? 'index.html' : path; res.setHeader('Content-Type', key.endsWith('.js') ? 'text/javascript' : 'text/html'); res.end(assets[key] ?? 'not found'); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/KidsGame/`;
const profile = new URL('../artifacts/update-browser-profile', import.meta.url).pathname;
await mkdir(profile, {recursive:true});
await rm(profile, { recursive: true, force: true });
let context;
async function open() { context = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROMIUM_PATH || chromium.executablePath(), headless: true, args: ['--no-sandbox'] }); return context.pages()[0]; }
async function registrationFor(page, scope) {
    const registration = await page.evaluateHandle(path => window.legacyRegistration ?? navigator.serviceWorker.getRegistration(path), scope);
    assert.ok(await registration.evaluate(value => !!value), 'Fixture service-worker registration must exist');
    return registration;
}
// Resolve asynchronous browser APIs first. Playwright's poll predicate must be
// synchronous: a Promise itself is truthy even when it resolves to false.
async function installed(page) {
    await page.waitForFunction(() => window.testReady === true || !!window.legacyRegistration);
    const registration = await registrationFor(page);
    await page.waitForFunction(value => value.active?.state === 'activated', registration);
    await registration.dispose();
}
async function waiting(page) {
    const registration = await registrationFor(page);
    await page.waitForFunction(value => !!value.waiting, registration);
    await registration.dispose();
}
async function ready(page) { await page.waitForFunction(() => window.testReady === true); }
async function check(page) { await ready(page); await page.evaluate(() => window.updates.check()); }
const saved = JSON.stringify({children:[{name:'Synthetic test child',progress:42}]});
try {
    let page = await open();
    await page.goto(url); await installed(page); await page.reload();
    const other = await context.newPage(); await other.goto(url);
    // Durable value is newer than anything loaded in the first tab.
    await other.evaluate(value => localStorage.setItem('kgl_appdata',value), saved);
    release = 'B'; await check(page); await waiting(page);
    assert.equal(await page.locator('h1').textContent(), 'A');
    await page.reload(); await ready(page); assert.equal(await page.locator('h1').textContent(), 'A');
    await page.locator('#apply').click();
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Close other'));
    assert.equal(await other.locator('h1').textContent(), 'A');
    await other.close();
    // Mid-round callers cannot activate or reload.
    await page.evaluate(() => { history.pushState({}, '', 'play/round'); updates.setSafe(false); return updates.apply(); });
    assert.equal(await page.locator('h1').textContent(), 'A');
    await page.evaluate(() => { history.replaceState({}, '', '/KidsGame/'); updates.setSafe(true); });
    await page.locator('#apply').click(); await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'B'); await ready(page);
    assert.equal(await page.evaluate(() => localStorage.getItem('kgl_appdata')), saved);
    console.log('PASS A→B: waiting survives refresh; multiple tabs block; round does not reload; confirmed update preserves progress.');
    await context.setOffline(true); await page.reload();
    assert.equal(await page.locator('h1').textContent(), 'B');
    await check(page); assert.match(await page.locator('#status').textContent(), /Could not check/);
    await context.close(); page = await open(); await context.setOffline(true); await page.goto(url);
    assert.equal(await page.locator('h1').textContent(), 'B');
    assert.equal(await page.evaluate(() => localStorage.getItem('kgl_appdata')), saved);
    console.log('PASS persistent profile offline reopen and offline check.');
    await context.setOffline(false); release = 'C'; broken = true; await check(page);
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('could not finish'));
    assert.equal(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting), false);
    await page.reload(); assert.equal(await page.locator('h1').textContent(), 'B');
    assert.equal(await page.evaluate(() => localStorage.getItem('kgl_appdata')), saved);
    console.log('PASS failed precache leaves B usable, no false ready/reload and saved progress intact.');
    // New profile, legacy worker: installation remains waiting, no forced migration.
    await context.close(); await rm(profile, {recursive:true,force:true});
    release='legacy';broken=false;legacyMode=true;page=await open();await page.goto(url);await installed(page);await page.reload();
    // Reload starts a new registration job in the legacy fixture. Establish its
    // actual controlling worker before changing the server's release underneath it.
    const legacyRegistration = await registrationFor(page, url);
    const legacyReady = await page.waitForFunction(({ registration, scope }) => {
        const controller = navigator.serviceWorker.controller;
        const script = new URL('service-worker.js', scope).href;
        return registration?.scope === scope && registration.active?.state === 'activated'
            && controller?.state === 'activated' && registration.active.scriptURL === script
            && controller.scriptURL === script
            ? { active: registration.active.state, controller: controller.state, scope, script } : false;
    }, { registration: legacyRegistration, scope: url });
    console.log('Legacy fixture ready:', await legacyReady.jsonValue());
    await legacyReady.dispose(); await legacyRegistration.dispose();
    await page.evaluate(value => localStorage.setItem('kgl_appdata',value),saved);
    legacyMode=false;release='D';await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());await waiting(page);
    assert.equal(await page.evaluate(() => typeof window.updates), 'undefined');
    assert.equal(await page.locator('h1').textContent(), 'legacy');
    // Close every scoped tab but keep the browser alive long enough to observe
    // the waiting worker's natural activation, avoiding browser-shutdown races.
    const control = await context.newPage(); await control.goto(new URL('/harness.html', url).href);
    await page.close();
    const closingRegistration = await registrationFor(control, url);
    await control.waitForFunction(registration =>
        registration.active?.state === 'activated' && !registration.waiting, closingRegistration);
    await closingRegistration.dispose();
    await context.close(); page=await open(); await page.goto(url); await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'D'); await ready(page);
    assert.equal(await page.evaluate(() => localStorage.getItem('kgl_appdata')),saved);
    console.log('PASS legacy bootstrap requires closing all tabs once, then D loads with saved progress.');
} finally { await context?.close(); await new Promise(resolve => server.close(resolve)); }
