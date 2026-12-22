// Shared by the bootstrap and the Blazor safe-screen control. No storage is reset.
let registration, listener, listenerOwner, safe = false, applying = false, checking = false;
let status = { message: 'Checking for updates…', ready: false };
const watched = new WeakSet();
function report(message, ready = !!registration?.waiting) {
    status = { message, ready };
    listener?.invokeMethodAsync('UpdateStatus', message, ready).catch(() => {});
}
function observe(worker) {
    if (!worker || watched.has(worker)) return;
    watched.add(worker);
    worker.addEventListener('statechange', () => {
        if (worker.state === 'installed') {
            if (registration.waiting) report('An update is ready. Finish playing, then update from the profile screen.', true);
            else report('Ready for offline play.', false);
        }
        if (worker.state === 'redundant') report('The update could not finish. Your current games are still available.', false);
    });
}
let starting;
export function start() {
    return starting ??= (async () => {
        if (!('serviceWorker' in navigator)) { report('Updates are available when you reopen this page online.', false); return; }
        try {
            registration = await navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' });
            registration.addEventListener('updatefound', () => observe(registration.installing));
            observe(registration.installing);
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                // Only the player who confirmed may reload, and only while still safe.
                if (applying && safe) { applying = false; location.replace(new URL('.', document.baseURI)); }
                else report('The app version changed. Return to profiles before refreshing.', false);
            });
            document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
            await check();
        } catch { report('Could not check for updates. Try again when connected.', false); }
    })();
}
export async function watch(reference, owner) {
    listener = reference; listenerOwner = owner; safe = false; applying = false;
    await start();
    if (listenerOwner === owner && listener === reference) report(status.message, status.ready);
}
export function setSafe(value, owner) { if (owner !== listenerOwner) return; safe = value; if (!safe) applying = false; }
export function unwatch(owner) { if (owner !== listenerOwner) return; listenerOwner = undefined; listener = undefined; safe = false; applying = false; }
export async function check() {
    if (!registration || checking) return;
    // update() can resolve without a network check while the browser is offline.
    if (navigator.onLine === false) {
        report('Could not check for updates. Your downloaded games are still available. Try again when connected.');
        return;
    }
    checking = true;
    report('Checking for updates…');
    try {
        await registration.update();
        if (registration.waiting) report('An update is ready. Update from the profile screen.', true);
        else if (registration.installing) report('Downloading an update. Keep playing while it gets ready.', false);
        else report('Update check finished. No new release is ready.', false);
    } catch { report('Could not check for updates. Your downloaded games are still available. Try again when connected.'); }
    finally { checking = false; }
}
function ask(worker, message) {
    return new Promise(resolve => {
        if (!worker) return resolve(null);
        const channel = new MessageChannel();
        const timer = setTimeout(() => { channel.port1.close(); resolve(null); }, 5000);
        channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data); };
        try { worker.postMessage(message, [channel.port2]); }
        catch { clearTimeout(timer); channel.port1.close(); resolve(null); }
    });
}
export async function apply(owner = listenerOwner) {
    // Also remains usable directly as a DOM click handler.
    if (owner && typeof owner === "object" && owner.type === "click") owner = listenerOwner;
    if (owner !== listenerOwner || !safe || applying || !registration?.waiting) return;
    const current = await ask(navigator.serviceWorker.controller, { type: 'APP_VERSION' });
    if (!safe || owner !== listenerOwner) return;
    if (!current?.cacheName) {
        report('To finish this first update, close all KidsGame tabs and app windows, then reopen KidsGame. Saved progress stays on this device.');
        return;
    }
    applying = true;
    report('Preparing to update…');
    const result = await ask(registration.waiting, { type: 'APPLY_UPDATE', previousCache: current.cacheName });
    if (result?.accepted) {
        // Activation can arrive before the acknowledgement. Never trigger a second reload.
        setTimeout(() => {
            if (applying) { applying = false; report('Update is taking longer than expected. Return to profiles and try again.'); }
        }, 10000);
    } else {
        applying = false;
        report(result?.reason || 'Could not start the update. Close other KidsGame tabs and try again.');
    }
}
