import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('../wwwroot/games/word-family-workshop/families.js', import.meta.url), 'utf8');
const dataUrl = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
const { families } = await import(dataUrl(source));
const round = await readFile(new URL('../wwwroot/games/word-family-workshop/round.js', import.meta.url), 'utf8');
const { createWorkshop, createMachine } = await import(dataUrl(round.replace("'./families.js'", JSON.stringify(dataUrl(source)))));

test('six reviewed short-vowel families contain genuine regular CVC words', () => {
    assert.deepEqual(families.map(f => f.ending), ['at','an','et','in','op','ug']);
    assert.deepEqual(families.flatMap(f => f.words.map(w => w.word)),
        ['hat','cat','mat','fan','pan','can','net','jet','wet','pin','fin','bin','mop','top','hop','rug','bug','mug']);
    for (const f of families) {
        assert.equal(new Set(f.words.map(w => w.word[0])).size, 3);
        for (const w of f.words) {
            assert.match(w.word, /^[bcdfghjklmnpqrstvwxyz][aeiou][bcdfghjklmnpqrstvwxyz]$/);
            assert.equal(w.word.slice(1), f.ending);
            assert.ok(w.clue.length > 10);
        }
    }
});
test('worked example swaps cat to mat with a locked ending and no score', () => {
    const s = createWorkshop(); assert.equal(s.view().completedWord, 'cat');
    assert.equal(s.choose('m').result, 'inactive');
    assert.equal(s.exampleSwap().completedWord, 'mat'); assert.equal(s.view().ending, 'at');
    assert.equal(s.exampleSwap().score, 0); assert.equal(s.start().completedWord, null);
    assert.match(s.listenText(), /^hat\./); assert.equal(s.view().first, 'm');
});
for (const f of families) test(`${f.ending}: retries, duplicate taps, progression, replay keep ending fixed`, () => {
    const s = createWorkshop({ random: () => 0 }); s.start(); s.changeFamily(f.ending);
    for (let i = 0; i < f.words.length; i++) {
        const w = f.words[i], before = s.view();
        assert.equal(before.completedWord, null);
        assert.equal(s.next().score, i); // cannot skip unanswered prompts
        assert.equal(s.choose('?').result, 'invalid');
        assert.equal(s.choose(before.choices.find(c => c !== w.word[0])).result, 'retry');
        assert.equal(s.view().score, i); assert.ok(f.words.some(w => w.word === s.view().madeWord));
        assert.equal(s.view().ending, f.ending); assert.equal(s.view().choices.join(), before.choices.join());
        assert.ok(s.clue()); assert.match(s.hint(), new RegExp(w.word[0]));
        s.choose(w.word[0]); assert.equal(s.view().completedWord, w.word);
        assert.equal(s.choose(w.word[0]).result, 'inactive'); assert.equal(s.view().score, i+1);
        assert.equal(s.changeFamily(f.ending).score, i+1); s.next();
    }
    assert.equal(s.view().phase, 'complete'); assert.equal(s.view().score, 3);
    assert.equal(s.replay().score, 0); assert.equal(s.view().ending, f.ending);
});
test('choice order varies; sessions and family changes are independent', () => {
    const a=createWorkshop({random:()=>0}), b=createWorkshop({random:()=>0.99});
    assert.notDeepEqual(a.start().choices,b.start().choices);
    a.choose('h'); a.changeFamily('ug'); assert.equal(a.view().score,0);
    assert.equal(b.view().ending,'at'); assert.equal(b.view().score,0);
    assert.throws(()=>a.changeFamily('ai'),/Unknown/);
    assert.throws(()=>createWorkshop({random:()=>1}).start(),/Random/);
});

const artSource = await readFile(new URL('../wwwroot/games/word-family-workshop/art.js', import.meta.url), 'utf8');
const { picture } = await import(dataUrl(artSource));
test('every request and constructed word has distinct local scalable artwork', () => {
    const art = families.flatMap(f => f.words.map(w => picture(w.word)));
    assert.equal(new Set(art).size, 18);
    for(const svg of art) { assert.match(svg, /viewBox="0 0 200 200"/); assert.doesNotMatch(svg, /https?:|<image|<text|<script/); }
    assert.throws(()=>picture('unknown'),/Unknown/);
});

const motionSource = await readFile(new URL('../wwwroot/games/word-family-workshop/motion.js', import.meta.url), 'utf8');
const { createOutputMotion } = await import(dataUrl(motionSource));

import { runInNewContext } from 'node:vm';
test('actual UI starts silent, transforms real alternatives, locks suffix and handles Listen/mute/replay', async () => {
    class Element {
        constructor(){this.textContent='';this.children=[];this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.classList={add(){},remove(){}};}
        setAttribute(k,v){this.attrs[k]=v;}
        replaceChildren(...items){this.children=items;}
        append(c){this.children.push(c);}
        focus(){this.focused=true;}
        get firstElementChild(){return this.children[0];}
        get lastElementChild(){return this.children.at(-1);}
    }
    const elements={}, nav=new Element(), spoken=[];
    const $=id=>elements[id]??=new Element();
    const document={body:new Element(),getElementById:$,querySelector:q=>q==='nav'?nav:$('request'),querySelectorAll:()=>nav.children,createElement:()=>new Element(),addEventListener(){}};
    const source=await readFile(new URL('../wwwroot/games/word-family-workshop/game.js',import.meta.url),'utf8');
    runInNewContext(source.replace(/^import .*;$/gm,''),{families,createMachine,createWordAudio:()=>({stop(){},async play(t){spoken.push(t);return true;}}),picture,createOutputMotion,document,window:{addEventListener(){},matchMedia(){return {matches:true,addEventListener(){}}}},speak:t=>spoken.push(t),stopSpeaking(){}});
    assert.equal(spoken.length,0);assert.equal($('made-word').textContent,'cat');
    const suffix=$('ending');$('choices').children.find(b=>b.textContent==='m').onclick();assert.equal($('made-word').textContent,'mat');assert.deepEqual(spoken,['mat']);
    $('choices').children.find(b=>b.textContent==='m').onclick();assert.deepEqual(spoken,['mat']);
    nav.children.find(b=>b.dataset.family==='an').onclick();
    $('choices').children.find(b=>b.textContent==='f').onclick();$('choices').children.find(b=>b.textContent==='p').onclick();
    assert.deepEqual(spoken,['mat','fan','pan']);
    nav.children.find(b=>b.dataset.family==='at').onclick();$('challenge').onclick();
    const choose=c=>$('choices').children.find(b=>b.textContent===c).onclick();
    choose('c');assert.equal($('made-word').textContent,'cat');assert.equal($('progress').textContent,'0 / 3 requests');
    choose('h');assert.equal($('made-word').textContent,'hat');assert.equal($('progress').textContent,'1 / 3 requests');
    choose('h');assert.equal($('progress').textContent,'1 / 3 requests');assert.equal(spoken.at(-1),'hat');
    assert.equal($('ending'),suffix);assert.equal(suffix.textContent,'at');
    await $('listen').onclick();assert.equal(spoken.at(-1),'hat');$('mute').onclick();const n=spoken.length;
    $('next').onclick();choose('c');$('next').onclick();choose('m');assert.equal(spoken.length,n);
    assert.equal($('replay').hidden,false);$('replay').onclick();assert.equal($('progress').textContent,'0 / 3 requests');
    nav.children.find(b=>b.dataset.family==='ug').onclick();assert.equal(suffix.textContent,'ug');assert.equal($('made-word').textContent,'• • •');
});

test('JS transition overlaps layers, settles, and cancels without stale completion or timers', async () => {
    const pending=[];
    const container={children:[],get lastElementChild(){return this.children.at(-1);},replaceChildren(...items){this.children=items;},append(item){this.children.push(item);}};
    let reduce=false;
    const motion=createOutputMotion(container, word=>({word,animate(frames,options){
        let resolve,reject;const finished=new Promise((a,b)=>{resolve=a;reject=b;});
        const animation={finished,cancel(){reject(new Error('canceled'));},resolve,options};pending.push(animation);return animation;
    }}),()=>reduce);
    motion.show('cat','');motion.show('mat','');
    assert.deepEqual(container.children.map(n=>n.word),['cat','mat']);
    assert.deepEqual(pending.map(a=>a.options.duration),[190,300]);
    pending.forEach(a=>a.resolve());await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(container.children.map(n=>n.word),['mat']);
    motion.show('hat','');motion.show('cat','');motion.settle();
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(container.children.map(n=>n.word),['cat']);
    motion.show('mat','');motion.show(null,'');await new Promise(resolve=>setImmediate(resolve));
    assert.equal(container.children.length,0);
    reduce=true;const count=pending.length;motion.show('cat','');motion.show('mat','');
    assert.equal(pending.length,count);assert.deepEqual(container.children.map(n=>n.word),['mat']);
});

test('Explore is immediate, repeatable and independent of optional challenge credit', async () => {
 const {createMachine}=await import('../wwwroot/games/word-family-workshop/round.js');const m=createMachine();
 assert.equal(m.view().mode,'explore');assert.equal(m.view().madeWord,'cat');
 for(const letter of ['m','h','h','c']){m.choose(letter);assert.equal(m.view().madeWord,letter+'at');assert.equal(m.view().score,0);}
 m.changeMode('challenge');m.choose('c');assert.equal(m.view().score,0);m.choose('h');m.choose('h');assert.equal(m.view().score,1);
 m.changeMode('explore');m.choose('m');assert.equal(m.view().madeWord,'mat');m.changeFamily('ug');assert.equal(m.view().ending,'ug');m.choose('b');assert.equal(m.view().madeWord,'bug');
});


test('local word audio cancels stale playback and never queues a robot fallback', async () => {
 const {createWordAudio}=await import('../wwwroot/games/word-family-workshop/audio.js');const clips=[];
 const player=createWordAudio(src=>{let resolve;const c={src,currentTime:0,paused:false,play(){return new Promise(r=>resolve=r)},pause(){this.paused=true},finish(){resolve()}};clips.push(c);return c;});
 const a=player.play('cat');const b=player.play('mat');assert.equal(clips[0].paused,true);clips[0].finish();assert.equal(await a,null);clips[1].finish();assert.equal(await b,true);player.stop();assert.equal(clips[1].paused,true);
});
