import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = await readFile(new URL('../wwwroot/service-worker.published.js', import.meta.url), 'utf8');

function worker(scope = 'https://example.test/KidsGame/', clients = []) {
    const listeners = new Map();
    const cached = new Map();
    const installed = [];
    const cacheNames = new Set();
    const deleted = [];
    const opened = [];
    let claimed = false;
    let skipped = false;
    const cache = {
        async match(request) { const value = cached.get(typeof request === 'string' ? new URL(request, scope).href : request.url); return value instanceof Response ? value.clone() : value; },
        async put(key, response) { cached.set(key, response); },
        async addAll(requests) { installed.push(...requests); }
    };
    runInNewContext(source, {
        self: {
            registration: { scope },
            assetsManifest: { version: 'test', assets: [{ url: 'index.html', hash: 'test' }, { url: 'images/thumb.svg', hash: 'test' }, { url: 'games/letter-sound-hunt/audio/cup.mp3', hash: 'test' }] },
            importScripts() {}, addEventListener(name, callback) { listeners.set(name, callback); },
            skipWaiting() { skipped = true; }, clients: { async claim() { claimed = true; }, async matchAll() { return clients; } }
        },
        URL, Response,
        Request: class { constructor(url, options) { this.url = new URL(url, scope).href; this.integrity = options.integrity; } },
        caches: { async open(name) { opened.push(name); cacheNames.add(name); return cache; }, async keys() { return [...cacheNames]; }, async delete(name) { deleted.push(name); cacheNames.delete(name); } },
        fetch: async request => `network:${request.url}`,
        console: { info() {} }
    });
    return {
        cached, installed, cacheNames, deleted, opened, skipped: () => skipped, claimed: () => claimed,
        async message(data, source) {
            let completion, reply;
            listeners.get('message')({ data, source, ports: [{ postMessage(value) { reply = value; } }], waitUntil(value) { completion = value; } });
            await completion;
            return reply;
        },
        async activate() {
            let completion;
            listeners.get('activate')({ waitUntil(value) { completion = value; } });
            await completion;
        },
        async fetch(path, mode = 'navigate', method = 'GET', clientId = '') {
            let response;
            listeners.get('fetch')({ clientId, request: { url: new URL(path, scope).href, mode, method }, respondWith(value) { response = value; } });
            return response;
        },
        async install() {
            let completion;
            listeners.get('install')({ waitUntil(value) { completion = value; } });
            await completion;
        }
    };
}

for (const scope of ['https://example.test/', 'https://example.test/KidsGame/']) {
    test(`launcher routes use the app shell under ${scope}`, async () => {
        const sw = worker(scope);
        sw.cached.set(`${scope}index.html`, 'launcher');
        for (const route of ['', 'games', 'play/abc', 'admin', 'admin/access/kid'])
            assert.equal(await sw.fetch(route), 'launcher');
    });

    test(`embedded games retain their own HTML under ${scope}`, async () => {
        const sw = worker(scope);
        sw.cached.set(`${scope}index.html`, 'launcher');
        for (const game of ['crown-and-banner', 'highway-hauler', 'truck-repair-bay']) {
            const path = `games/${game}/index.html`;
            sw.cached.set(`${scope}${path}`, game);
            assert.equal(await sw.fetch(path), game);
        }
    });
}

test('external navigations and non-GET requests do not receive the launcher', async () => {
    const sw = worker();
    sw.cached.set('https://example.test/KidsGame/index.html', 'launcher');
    assert.equal(await sw.fetch('https://elsewhere.test/play/abc'), 'network:https://elsewhere.test/play/abc');
    assert.equal(await sw.fetch('play/abc', 'navigate', 'POST'), 'network:https://example.test/KidsGame/play/abc');
    assert.equal(await sw.fetch('/outside'), 'network:https://example.test/outside');
});

test('installation includes SVG thumbnails and lets existing games finish before updating', async () => {
    const sw = worker();
    await sw.install();
    assert.ok(sw.installed.some(request => request.url.endsWith('.svg')));
    assert.ok(sw.installed.every(request => request.integrity === 'test'));
    assert.equal(sw.skipped(), false);
});

const scope = 'https://example.test/KidsGame/';
const prefix = `kids-game-launcher-${encodeURIComponent(scope)}-`;
test('activation never claims clients or deletes unrelated/legacy caches', async () => {
    const sw = worker();
    sw.cacheNames.add('unrelated');
    sw.cacheNames.add('kids-game-launcher-cache-legacy');
    sw.cacheNames.add(prefix + 'obsolete');
    await sw.activate();
    assert.equal(sw.claimed(), false);
    assert.deepEqual(sw.deleted, [prefix + 'obsolete']);
});
test('explicit update requires a single profile-screen client and a known cache', async () => {
    const clients = [{ id: 'player', url: scope }, { id: 'other', url: scope + 'play/round' }];
    const sw = worker(scope, clients);
    sw.cacheNames.add(prefix + 'A');
    const message = { type: 'APPLY_UPDATE', previousCache: prefix + 'A' };
    assert.equal((await sw.message(message, clients[0])).accepted, false);
    clients.pop(); clients[0].url = scope + 'play/round';
    assert.equal((await sw.message(message, clients[0])).accepted, false);
    clients[0].url = scope;
    assert.equal((await sw.message({ ...message, previousCache: 'unrelated' }, clients[0])).accepted, false);
    assert.equal(sw.skipped(), false);
    assert.equal((await sw.message(message, clients[0])).accepted, true);
    assert.equal(sw.skipped(), true);
    // A tab that races the update stays pinned to the previous release.
    clients.push({ id: 'late', url: scope + 'play/round' });
    await sw.activate();
    const pins = await sw.cached.get(new URL('__update_clients__', scope).href).clone().json();
    assert.equal(pins.clients.player, prefix + 'A');
    assert.equal(pins.clients.late, prefix + 'A');
    assert.ok(!sw.deleted.includes(prefix + 'A'));
    await sw.fetch('js/late-module.js', 'cors', 'GET', 'late');
    assert.equal(sw.opened.at(-1), prefix + 'A');
    await sw.fetch('', 'navigate', 'GET', 'late');
    assert.equal(sw.opened.at(-1), prefix + 'test');
});


test('packaged speech clips are precached during atomic installation',async()=>{
 const sw=worker();await sw.install();assert.ok(sw.installed.some(r=>r.url.endsWith('/audio/cup.mp3')&&r.integrity==='test'));assert.equal(sw.skipped(),false);
});
