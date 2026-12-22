// Run against a real Pages-path publish: node Tests/letter-sound-hunt.browser.mjs publish/wwwroot
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path.startsWith('play/'))path='index.html';const file=resolve(root,path);const rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const width of [320,360]){
 const context=await browser.newContext({viewport:{width,height:740},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await context.newPage();
 await page.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'test-parent',Name:'Test parent',Type:1},{Id:'test-child',Name:'Test child',Type:0}],Games:[{Id:'hunt',Title:'Letter Sound Hunt',LaunchTarget:'games/letter-sound-hunt/index.html',LaunchMode:1,IsCatalogEnabled:true}],ProfileGameAccess:{'test-child':['hunt']},PlayHistory:[],DailyUsageSeconds:{}}));});
 await page.addInitScript(()=>{window.huntClips=[];window.huntBuzz=[];const NativeContext=window.AudioContext;window.AudioContext=class extends NativeContext{createOscillator(){const tone=super.createOscillator(),entry={start:null,end:null};window.huntBuzz.push(entry);const start=tone.start.bind(tone);tone.start=(...args)=>{entry.start=this.currentTime;return start(...args)};tone.addEventListener('ended',()=>entry.end=this.currentTime);return tone;}};const original=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){window.huntClips.push(this);return original.call(this)}});
 await page.goto(url);await page.evaluate(async()=>await navigator.serviceWorker.ready);await page.reload();
 await page.getByRole('button',{name:'Test child'}).click();
 await page.locator('.game-grid').getByRole('button',{name:'Letter Sound Hunt',exact:true}).click();await page.locator('.game-start-play').click();
 const frame=page.frameLocator('iframe[title="Letter Sound Hunt"]');
 await context.setOffline(true);
 assert.equal(await frame.locator('body').evaluate(()=>window.huntClips.length),0);
 await frame.getByRole('button',{name:'cup',exact:true}).tap();
 await frame.locator('body').evaluate(()=>new Promise((resolve,reject)=>{const check=()=>{if(window.huntClips.some(a=>a.src.endsWith('reminder-B.mp3')&&a.currentTime>0))resolve();else requestAnimationFrame(check)};check();setTimeout(()=>reject(Error('Missing reminder playback')),15000)}));
 assert.ok(await frame.locator('body').evaluate(()=>window.huntClips.some(a=>a.src.endsWith('/cup.mp3')&&a.currentTime>0)));
 assert.ok(await frame.locator('body').evaluate(()=>window.huntBuzz.some(b=>b.end-b.start>=.09)));
 assert.equal(await frame.locator('#count').textContent(),'0 of 5 found');assert.match(await frame.locator('#feedback').textContent(),/Cup.*letter B/);
 await frame.getByRole('button',{name:/^S /}).click();await frame.getByRole('button',{name:/^B /}).click();
 assert.ok(await frame.locator('body').evaluate(()=>window.huntClips.slice(0,-1).every(a=>a.paused)));
 console.log('PASS first offline Cup tap without Listen: buzz elapsed, Cup and B reminder media advanced, scene change cancelled stale clips',width);
 await context.setOffline(false);
 await frame.getByRole('button',{name:'Sound on',exact:true}).click();
 await frame.getByRole('button',{name:'cake',exact:true}).tap();
 assert.equal(await frame.locator('#count').textContent(),'0 of 5 found');
 const ball=frame.getByRole('button',{name:'ball',exact:true});await ball.focus();await page.keyboard.press('Enter');await page.keyboard.press('Space');
 assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');
 for(const name of ['balloons','bear','book','bow'])await frame.getByRole('button',{name,exact:true}).click();
 assert.match(await frame.locator('#feedback').textContent(),/all five/);
 await frame.getByRole('button',{name:'cake',exact:true}).tap();
 assert.match(await frame.locator('#feedback').textContent(),/all five/);
 await frame.getByRole('button',{name:/^B /}).click();assert.equal(await frame.locator('#count').textContent(),'5 of 5 found');
 await frame.getByRole('button',{name:'Start this picture again'}).click();assert.equal(await frame.locator('#count').textContent(),'0 of 5 found');
 for(const mode of ['Easy','Picture Detective']){
 await frame.getByRole('button',{name:mode,exact:true}).click();
 for(const [letter,targets] of [['B',['balloons','bear','book','bow','ball']],['S',['sun','sandals','sunglasses','sandcastle','starfish']],['M',['moon','map','mouse','mushroom','mittens']],['P',['pear','pizza','pencil','popcorn','pumpkin']],['T',['towel','turtle','table','tree','trophy']]]){
  await frame.getByRole('button',{name:new RegExp(`^${letter} `)}).click();
  assert.equal(await frame.locator('[data-scene]').count(),5);
  for(const button of await frame.locator('[data-scene]').all()){const box=await button.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width);}
  for(const object of await frame.locator('#scene [role=button]').all()){const box=await object.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=740,`${letter} object outside ${width}px viewport`);}
  assert.equal(await frame.locator('#scene [role=button]').count(),8);
  for(const name of targets){const target=frame.getByRole('button',{name,exact:true});const box=await target.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=740);await target.click();}
  assert.equal(await frame.locator('#count').textContent(),'5 of 5 found');
  await frame.getByRole('button',{name:'Next picture'}).click();
  assert.equal(await frame.locator('#count').textContent(),'0 of 5 found');
 }
 }
 await frame.getByRole('button',{name:'ball',exact:true}).tap();
 await frame.getByRole('button',{name:'Easy',exact:true}).click();
 assert.equal(await frame.locator('#count').textContent(),'0 of 5 found');
 await frame.getByRole('button',{name:'bear',exact:true}).tap();
 await frame.getByRole('button',{name:'Picture Detective',exact:true}).click();
 assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');
 const detectiveBall=frame.getByRole('button',{name:'ball',exact:true});await detectiveBall.focus();await page.keyboard.press('Space');
 assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');
 await frame.getByRole('button',{name:'Easy',exact:true}).click();
 assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');
 await mkdir('artifacts',{recursive:true});await page.screenshot({path:`artifacts/letter-hunt-five-${width}.png`,fullPage:true});
 await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
 await context.setOffline(true);await page.goto(url);
 await page.getByRole('button',{name:'Test child'}).click();
 await page.locator('.game-grid').getByRole('button',{name:'Letter Sound Hunt',exact:true}).click();await page.locator('.game-start-play').click();
 await frame.getByRole('button',{name:'balloons',exact:true}).click();assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');
 // Every added picture remains playable after the offline entry-point reopen.
 for(const [letter,target] of [['S','sun'],['M','moon'],['P','pear'],['T','turtle']]){await frame.getByRole('button',{name:new RegExp(`^${letter} `)}).click();await frame.getByRole('button',{name:target,exact:true}).tap();assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');}
 await frame.getByRole('button',{name:'Picture Detective',exact:true}).click();
 for(const [letter,target] of [['B','ball'],['S','sun'],['M','moon'],['P','pear'],['T','turtle']]){await frame.getByRole('button',{name:new RegExp(`^${letter} `)}).click();await frame.getByRole('button',{name:target,exact:true}).tap();assert.equal(await frame.locator('#count').textContent(),'1 of 5 found');}
 console.log(`PASS published catalog, both modes / five scenes, keyboard/replay/Next, ${width}px touch geometry and offline reopen.`);
 await context.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
