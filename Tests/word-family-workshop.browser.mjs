// Word Machine: run against a real Pages-path publish: node Tests/word-family-workshop.browser.mjs publish/wwwroot
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path);const rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const width of [320,360]) {
  const context=await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true,reducedMotion:width===320?'no-preference':'reduce'});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'test-parent',Name:'Test parent',Type:1},{Id:'test-child',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{'test-child':[]},PlayHistory:[],DailyUsageSeconds:{}}));
   window.spoken=[]; window.clipRequests=[]; const originalPlay=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){window.clipRequests.push(this.src);return originalPlay.call(this);};
   if(window.speechSynthesis){window.speechSynthesis.speak=u=>window.spoken.push(u.text);window.speechSynthesis.cancel=()=>{};}
  });
  await page.goto(url);
  await page.getByRole('button',{name:'Test parent'}).click();
  await page.getByRole('button',{name:'Enter',exact:true}).click();
  await page.getByRole('link',{name:'Manage games',exact:true}).click();
  await page.getByPlaceholder('Search games…').fill('Word Machine');
  const row=page.locator('.access-row').filter({hasText:'Word Machine'});
  assert.equal(await row.count(),1);assert.equal(await row.getByRole('checkbox').isChecked(),false);
  await row.getByRole('checkbox').check();
  await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata'));const g=d.Games.find(g=>g.Title==='Word Machine');return g&&d.ProfileGameAccess['test-child'].includes(g.Id);});
  await page.getByRole('link',{name:'Back to admin'}).click();
  await page.getByRole('link',{name:'Exit admin'}).click();
  await page.getByRole('button',{name:'Test child'}).click();
  await page.locator('.game-grid').getByRole('button',{name:'Word Machine',exact:true}).click();await page.locator('.game-start-play').click();
  const f=page.frameLocator('iframe[title="Word Machine"]');
  await f.getByRole('button',{name:'First letter m',exact:true}).waitFor();
  assert.equal(await f.locator('#made-word').textContent(),'cat');
  assert.equal(await f.locator('body').evaluate(()=>window.spoken.length),0);
  assert.equal(await f.locator('body').evaluate(()=>window.clipRequests.length),0);
  const outputPosition=()=>f.locator('#output').evaluate(e=>{const r=e.getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,w:r.width,h:r.height}});
  const machineBefore=await outputPosition();
  // Observe real overlapping layers on the next paint, without timing sleeps.
  if(width===320)await f.locator('#output').evaluate(el=>{window.machineOverlap=new Promise(resolve=>{
   const observer=new MutationObserver(()=>{
    if(el.children.length!==2)return;
    observer.disconnect();requestAnimationFrame(()=>resolve({words:[...el.children].map(n=>n.dataset.word),animations:el.getAnimations({subtree:true}).length,hidden:[...el.children].every(n=>n.getAttribute('aria-hidden')==='true')}));
   });observer.observe(el,{childList:true});
  });});
  await f.getByRole('button',{name:'First letter m',exact:true}).tap();
  if(width===320){const seen=await f.locator('body').evaluate(()=>window.machineOverlap);assert.deepEqual(seen.words,['cat','mat']);assert.equal(seen.animations,2);assert.equal(seen.hidden,true);}
  await f.locator('#output').evaluate(async el=>{await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished));});
  assert.equal(await f.locator('#output .output-art').count(),1);
  assert.equal(await f.locator('#output .output-art').getAttribute('data-word'),'mat');
  assert.deepEqual(await outputPosition(),machineBefore);
  if(width===360)assert.equal(await f.locator('#output').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  assert.equal(await f.locator('#made-word').textContent(),'mat');
  assert.deepEqual(await f.locator('body').evaluate(()=>window.clipRequests.map(s=>s.split('/').pop())),['mat.mp3']);
  await f.getByRole('button',{name:'First letter m',exact:true}).tap();
  assert.equal(await f.locator('body').evaluate(()=>window.clipRequests.length),1);
  await f.getByRole('button',{name:'Picture challenges',exact:true}).tap();
  assert.equal(await f.locator('#ending').textContent(),'at');
  assert.ok(!/\bhat\b/i.test(await f.locator('body').innerText()));
  await f.getByRole('button',{name:'First letter c',exact:true}).tap();
  assert.equal(await f.locator('#made-word').textContent(),'cat');
  assert.equal(await f.locator('#progress').textContent(),'0 / 3 requests');
  const h=f.getByRole('button',{name:'First letter h',exact:true});await h.focus();await page.keyboard.press('Enter');
  assert.equal(await f.locator('#made-word').textContent(),'hat');
  assert.equal(await h.isDisabled(),true);
  assert.equal(await f.locator('#progress').textContent(),'1 / 3 requests');
  await f.getByRole('button',{name:'at word family',exact:true}).tap();
  assert.equal(await f.locator('#progress').textContent(),'1 / 3 requests');
  await f.locator('#listen').tap();
  assert.ok((await f.locator('body').evaluate(()=>window.clipRequests)).some(t=>t.endsWith('/hat.mp3')));
  assert.equal(await f.locator('body').evaluate(()=>window.spoken.length),0);
  const clipCount=await f.locator('body').evaluate(()=>window.clipRequests.length);
  await f.getByRole('button',{name:'Sound on',exact:true}).tap();
  const spoken=await f.locator('body').evaluate(()=>window.spoken.length);
  const words={at:['hat','cat','mat'],an:['fan','pan','can'],et:['net','jet','wet'],in:['pin','fin','bin'],op:['mop','top','hop'],ug:['rug','bug','mug']};
  for(const [ending,targets] of Object.entries(words)) {
   await f.getByRole('button',{name:`${ending} word family`,exact:true}).tap();
   const start=ending==='at'?1:0;
   if(ending==='at')await f.locator('#next').tap();
   for(let i=start;i<targets.length;i++) {
    const word=targets[i];
    // Native focus can scroll the iframe. Compare page coordinates, not viewport scroll.
     const suffixPosition=()=>f.locator('#ending').evaluate(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return {x:x+window.scrollX,y:y+window.scrollY,width,height};
     });
     const suffix=await suffixPosition();
    for(const button of await f.locator('button:visible').all()) {
     const box=await button.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width,`${ending} button geometry at ${width}`);
    }
    assert.equal(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const choice=f.getByRole('button',{name:`First letter ${word[0]}`,exact:true});await choice.focus();await page.keyboard.press('Space');
    assert.equal(await f.locator('#made-word').textContent(),word);
    assert.equal(await f.locator('#progress').textContent(),`${i+1} / 3 requests`);
    assert.deepEqual(await suffixPosition(),suffix,'locked ending moved in the layout');
    const slot=await f.locator('#first').boundingBox();assert.ok(slot.y>=0&&slot.y+slot.height<=800, 'builder visible after selection');
    if(i<targets.length-1)await f.locator('#next').tap();
   }
   assert.equal(await f.locator('#replay').isVisible(),true);
   assert.match(await f.locator('#feedback').textContent(),/Family complete!/);
   await f.locator('#replay').tap();assert.equal(await f.locator('#progress').textContent(),'0 / 3 requests');
  }
  assert.equal(await f.locator('body').evaluate(()=>window.spoken.length),spoken);
  assert.equal(await f.locator('body').evaluate(()=>window.clipRequests.length),clipCount);
  // Interrupt a real output transition with a family change, then with replay.
  await f.locator('body').evaluate(()=>{document.querySelector('[data-family="at"]').click();document.querySelector('#choices button').click();document.querySelector('[data-family="an"]').click();});
  assert.equal(await f.locator('#output .output-art').count(),0);
  assert.equal(await f.locator('#ending').textContent(),'an');
  await f.locator('body').evaluate(()=>{
   const choose=letter=>[...document.querySelectorAll('#choices button')].find(b=>b.textContent===letter).click();
   choose('f');document.getElementById('next').click();choose('p');document.getElementById('next').click();choose('c');
   if(document.getElementById('replay').hidden)throw Error('Replay must be available');
   document.getElementById('replay').click();
  });
  assert.equal(await f.locator('#output .output-art').count(),1);
  assert.equal(await f.locator('#output').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  assert.equal(await f.locator('#progress').textContent(),'0 / 3 requests');
  await mkdir('artifacts',{recursive:true});await page.screenshot({path:`artifacts/word-machine-${width}.png`,fullPage:true});
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await context.setOffline(true);await page.goto(url);
  await page.getByRole('button',{name:'Test child'}).click();await page.locator('.game-grid').getByRole('button',{name:'Word Machine',exact:true}).click();await page.locator('.game-start-play').click();
  for(const [ending,targets] of Object.entries(words)) {
   await f.getByRole('button',{name:`${ending} word family`,exact:true}).tap();
   if(ending==='at')await f.getByRole('button',{name:'Picture challenges',exact:true}).tap();
   await f.getByRole('button',{name:`First letter ${targets[0][0]}`,exact:true}).tap();
   assert.equal(await f.locator('#made-word').textContent(),targets[0]);
  }
  await f.getByRole('button',{name:'Explore',exact:true}).tap();
  for(const word of Object.values(words).flat()) {
   await f.getByRole('button',{name:`${word.slice(1)} word family`,exact:true}).tap();await f.getByRole('button',{name:`First letter ${word[0]}`,exact:true}).tap();
   const decoded=await f.locator('body').evaluate(async (_,word)=>{const response=await fetch(`audio/${word}.mp3`);const context=new AudioContext();try{const b=await context.decodeAudioData(await response.arrayBuffer());return {duration:b.duration,channels:b.numberOfChannels};}finally{await context.close();}},word);assert.ok(decoded.duration>0.5&&decoded.duration<3);assert.equal(decoded.channels,1);
  }
  await f.locator('#listen').tap();assert.ok((await f.locator('body').evaluate(()=>window.clipRequests)).at(-1).endsWith('/mug.mp3'));
  assert.deepEqual(errors,[]);console.log(`PASS Word Machine parent assignment, child launch, six families, keyboard, optional audio requests, ${width}px and offline reopen.`);
  await context.close();
 }
} finally {await browser?.close();await new Promise(r=>server.close(r));}
