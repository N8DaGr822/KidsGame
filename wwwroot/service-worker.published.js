// This file is used only in publish builds. The published asset list
// is injected by the Blazor PWA tooling via service-worker-assets.js,
// referenced below.
self.importScripts('./service-worker-assets.js');

const cacheNamePrefix = `kids-game-launcher-${encodeURIComponent(self.registration.scope)}-`;
const metadataCache = `${cacheNamePrefix}clients`;
const metadataUrl = new URL('__update_clients__', self.registration.scope).href;
const cacheName = `${cacheNamePrefix}${self.assetsManifest.version}`;
const offlineAssetsInclude = [/\.dll$/, /\.pdb$/, /\.wasm/, /\.html/, /\.js$/, /\.json$/, /\.css$/, /\.woff2?$/, /\.png$/, /\.jpe?g$/, /\.svg$/, /\.webp$/, /\.mp3$/, /\.gif$/, /\.ico$/, /\.blat$/, /\.dat$/];
const offlineAssetsExclude = [/^service-worker\.js$/];

self.addEventListener('install', event => event.waitUntil(onInstall(event)));
self.addEventListener('activate', event => event.waitUntil(onActivate(event)));
self.addEventListener('fetch', event => event.respondWith(onFetch(event)));
self.addEventListener('message', event => event.waitUntil(onMessage(event)));

async function readPins() {
    const response = await (await caches.open(metadataCache)).match(metadataUrl);
    return response ? response.json() : { clients: {} };
}
async function writePins(pins) {
    await (await caches.open(metadataCache)).put(metadataUrl, new Response(JSON.stringify(pins)));
}
async function scopedClients() {
    return (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
        .filter(client => client.url.startsWith(self.registration.scope));
}
async function onMessage(event) {
    const reply = value => event.ports[0]?.postMessage(value);
    if (event.data?.type === 'APP_VERSION') {
        reply({ version: self.assetsManifest.version, cacheName });
    } else if (event.data?.type === 'APPLY_UPDATE') {
        const clients = await scopedClients();
        const source = clients.find(client => client.id === event.source?.id);
        const path = source?.url.slice(self.registration.scope.length).split(/[?#]/)[0];
        const previous = event.data.previousCache;
        if (clients.length !== 1 || !source || !['', 'index.html'].includes(path)) {
            reply({ accepted: false, reason: 'Close other KidsGame tabs and app windows, then update from the profile screen.' });
            return;
        }
        if (typeof previous !== 'string' || !previous.startsWith(cacheNamePrefix) || previous === metadataCache
            || !(await caches.keys()).includes(previous)) {
            reply({ accepted: false, reason: 'Close all KidsGame tabs and app windows, then reopen to finish this update.' });
            return;
        }
        // Preserve old documents' asset version, including a tab opened during activation.
        const pins = await readPins();
        pins.previous = previous;
        for (const client of clients) pins.clients[client.id] ??= previous;
        await writePins(pins);
        await self.skipWaiting();
        reply({ accepted: true });
    }
}

async function onInstall(event) {
    console.info('Service worker: install');

    const assetsRequests = self.assetsManifest.assets
        .filter(asset => offlineAssetsInclude.some(pattern => pattern.test(asset.url)))
        .filter(asset => !offlineAssetsExclude.some(pattern => pattern.test(asset.url)))
        .map(asset => new Request(asset.url, { integrity: asset.hash, cache: 'no-cache' }));

    await caches.open(cacheName).then(cache => cache.addAll(assetsRequests));
    // Offline Updates: Let open games finish using their current asset version.
}

async function onActivate(event) {
    console.info('Service worker: activate');

    const pins = await readPins();
    const clients = await scopedClients();
    const live = new Set(clients.map(client => client.id));
    if (pins.previous) {
        for (const client of clients) pins.clients[client.id] ??= pins.previous;
    }
    pins.clients = Object.fromEntries(Object.entries(pins.clients).filter(([id]) => live.has(id)));
    delete pins.previous;
    await writePins(pins);
    const retained = new Set([cacheName, metadataCache, ...Object.values(pins.clients)]);
    await Promise.all((await caches.keys())
        .filter(key => key.startsWith(cacheNamePrefix) && !retained.has(key))
        .map(key => caches.delete(key)));
    // No claim: uncontrolled documents keep their original lifecycle.

}

async function onFetch(event) {
    let cachedResponse = null;
    if (event.request.method === 'GET') {
        const url = new URL(event.request.url);
        const scope = new URL(self.registration.scope);
        const path = url.pathname.slice(scope.pathname.length);
        // Game Routing: Embedded HTML games must receive their own cached document.
        const isLauncherRoute = /^(?:$|index\.html$|games\/?$|play\/[^/]+\/?$|admin(?:\/.*)?$)/.test(path);
        const shouldServeIndexHtml = event.request.mode === 'navigate'
            && url.origin === scope.origin && url.pathname.startsWith(scope.pathname) && isLauncherRoute;
        const request = shouldServeIndexHtml ? 'index.html' : event.request;
        // A navigation starts a new document; outstanding requests from an old
        // document keep its complete cache even after an explicit activation.
        const pins = await readPins();
        const documentCache = event.request.mode === 'navigate' ? cacheName : (pins.clients[event.clientId] || cacheName);
        const cache = await caches.open(documentCache);
        cachedResponse = await cache.match(request);
    }

    return cachedResponse || fetch(event.request);
}
