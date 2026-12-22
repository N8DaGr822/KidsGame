import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
const source = (await readFile(new URL('../wwwroot/js/app-updates.js', import.meta.url), 'utf8')).replaceAll('export ', '');
function app() {
    const events = {}, workerEvents = {}, messages = [], reloads = [], status = [];
    const worker = { state: 'installed', addEventListener(name, fn) {workerEvents[name]=fn;}, postMessage(data, ports) { messages.push(data); ports[0].send({accepted:false,reason:'Close other KidsGame tabs and app windows, then update from the profile screen.'}); } };
    const registration = { waiting: worker, installing: null, addEventListener() {}, async update() {} };
    const sw = { controller: {postMessage(data,ports) {ports[0].send({cacheName:'version-A'});}}, async register(url, options) { assert.equal(url,'service-worker.js'); assert.equal(options.updateViaCache,'none'); return registration; }, addEventListener(name,fn) {events[name]=fn;} };
    const timers = [];
    const context = { navigator: {serviceWorker:sw}, document: {baseURI:'https://example.test/KidsGame/',addEventListener(name,fn){events[name]=fn;}}, URL,
        location: {replace(url){reloads.push(String(url));}}, setTimeout(fn){timers.push(fn); return timers.length;}, clearTimeout(){},
        MessageChannel: class {constructor(){this.port1={close(){}};this.port2={send:data => this.port1.onmessage({data})};}}
    };
    runInNewContext(source+';globalThis.api={start,watch,setSafe,check,apply,unwatch};',context);
    return { ...context.api, navigator: context.navigator, sw, registration, worker, events, messages, reloads, timers, status,
        async init(){await context.api.watch({invokeMethodAsync(_,text,ready){status.push({text,ready});return Promise.resolve();}});}
    };
}
test('check offers ready update; other tabs block without reload or data writes', async () => {
    const a=app(); await a.init(); a.setSafe(true); await a.apply();
    assert.equal(a.status[0].ready,true);
    assert.match(a.status.at(-1).text,/Close other/);
    assert.equal(a.reloads.length,0);
    // Sandbox intentionally provides no storage API: all operations must avoid it.
});
test('only a confirmed safe-screen activation reloads once to profiles', async () => {
    const a=app();await a.init();
    a.events.controllerchange(); assert.equal(a.reloads.length,0);
    a.setSafe(false);await a.apply();assert.equal(a.messages.length,0);
    a.setSafe(true);
    a.worker.postMessage=(_,ports)=>{a.events.controllerchange();ports[0].send({accepted:true});};
    await a.apply();a.events.controllerchange();
    assert.deepEqual(a.reloads,['https://example.test/KidsGame/']);
});
test('leaving safe screen during handshake cancels reload', async () => {
    const a=app();await a.init();a.setSafe(true);
    a.worker.postMessage=(_,ports)=>{a.setSafe(false);a.events.controllerchange();ports[0].send({accepted:true});};
    await a.apply();assert.equal(a.reloads.length,0);
});
test('failed/offline checks never claim network success or discard a waiting release', async () => {
    const a=app();await a.init();a.registration.update=async()=>{throw Error('offline');};await a.check();
    assert.match(a.status.at(-1).text,/Could not check/);assert.equal(a.status.at(-1).ready,true);assert.equal(a.reloads.length,0);
});
test('legacy controller instructs one-time close without forced activation', async () => {
    const a=app();await a.init();a.setSafe(true);a.sw.controller=null;await a.apply();
    assert.match(a.status.at(-1).text,/first update/);assert.equal(a.messages.length,0);assert.equal(a.reloads.length,0);
});

for (const hasWaitingUpdate of [false, true]) {
    test(`explicit offline check skips even a resolving update API (waiting=${hasWaitingUpdate})`, async () => {
        const a = app();
        a.registration.waiting = hasWaitingUpdate ? a.worker : null;
        a.navigator.onLine = false;
        let checks = 0;
        a.registration.update = async () => { checks++; }; // Browsers may resolve offline.
        await a.init(); // Same start/check path used by the launcher bootstrap.
        await a.check(); // Also covers the profile-screen button.
        assert.equal(checks, 0);
        assert.match(a.status.at(-1).text, /Could not check/);
        assert.equal(a.status.at(-1).ready, hasWaitingUpdate);
        assert.equal(a.registration.waiting, hasWaitingUpdate ? a.worker : null);
        assert.equal(a.reloads.length, 0);
        assert.equal(a.messages.length, 0);
        // No storage API is provided: the coordinator must not touch progress.
        a.navigator.onLine = true;
        await a.check();
        assert.equal(checks, 1); // Offline checks must not leave the check lock set.
    });
}

test('late watcher disposal cannot clear the new owner or its safe state', async () => {
    const a=app();let release; a.sw.register=()=>new Promise(r=>release=r);
    const old=[],current=[];
    const pending=a.watch({invokeMethodAsync(_,text){old.push(text);return Promise.resolve();}},'old');
    const next=a.watch({invokeMethodAsync(_,text){current.push(text);return Promise.resolve();}},'new');
    a.unwatch('old');a.setSafe(false,'old');a.setSafe(true,'new');
    release(a.registration);await Promise.all([pending,next]);
    assert.equal(old.length,0);assert.ok(current.length>0);
    await a.apply('old');assert.equal(a.messages.length,0);
    await a.apply('new');assert.equal(a.messages.length,1);
    a.unwatch('old');await a.check();assert.match(current.at(-1),/ready/);
    a.unwatch('new');const count=current.length;await a.check();assert.equal(current.length,count);
});

test('direct DOM click handler still applies while explicit stale owners cannot', async () => {
 const a=app();await a.init();a.setSafe(true);await a.apply({type:'click'});assert.equal(a.messages.length,1);
 await a.apply('stale');assert.equal(a.messages.length,1);
});
