// Critter Café: run against a real Pages-path publish: node Tests/critter-cafe.browser.mjs publish/wwwroot
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path);const rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[360,740],[390,844],[740,360],[1280,800]]){
 const c=await browser.newContext({viewport:{width,height},isMobile:width<800,hasTouch:width<800,reducedMotion:width===390?'reduce':'no-preference'});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text());});
 await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Test parent',Type:1},{Id:'k',Name:'Test child',Type:0},{Id:'b',Name:'Other child',Type:0}],Games:[],ProfileGameAccess:{k:[],b:[]},PlayHistory:[]}));});await p.goto(url);await p.getByRole('button',{name:'Test parent'}).click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.locator('.admin-profile-row').filter({hasText:'Test child'}).getByRole('link',{name:'Manage games'}).click();
 for(const title of ['Memory Match','Critter Café','Highway Hauler','Truck Repair Bay','Crown & Banner']){await p.getByPlaceholder('Search games…').fill(title);const row=p.locator('.access-row').filter({hasText:title});await row.getByRole('checkbox').check();if(title==='Memory Match')await row.locator('select').selectOption('Hard');}
 await p.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata')),g=d.Games.find(g=>g.Title==='Memory Match');return d.GameDifficultyOverrides.k[g.Id]==='Hard'&&d.ProfileGameAccess.k.length===5;});assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.b),[]);
 await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.getByRole('button',{name:'Test child',exact:true}).click();
 const enter=async title=>{await p.locator('.game-grid').getByRole('button',{name:title,exact:true}).click();await p.locator('.game-start-play').waitFor();};const back=()=>p.getByRole('button',{name:'Exit game',exact:true}).click();
 await enter('Memory Match');await p.locator('.game-start-play').click();await p.locator('.mg-card').first().waitFor();assert.equal(await p.locator('.mg-card').count(),24,'Parent Hard preset applies without child setup');await p.getByRole('button',{name:'Change Game',exact:true}).click();await p.locator('.mg-setup').waitFor();await p.getByText('Hard',{exact:true}).waitFor();assert.equal(await p.locator('.mg-card').count(),0,'One-shot intent must not restart Change Game');await back();await p.locator('.play-again').click();await p.locator('.mg-card').first().waitFor();assert.equal(await p.locator('.game-start').count(),0);assert.equal(await p.locator('.mg-card').count(),24);await back();
 // A direct route without the shelf flag retains the old setup path.
 const memoryId=await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).Games.find(g=>g.Title==='Memory Match').Id);await p.evaluate(href=>{const a=document.createElement('a');a.href=href;document.body.append(a);a.click();a.remove();},url+'play/'+memoryId);await p.locator('.mg-setup').waitFor();assert.equal(await p.locator('.game-start').count(),0);await back();
 if(width===320){const usageBefore=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('kgl_appdata')).DailyUsageSeconds?.k||{}).reduce((a,b)=>a+b,0));const history=await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).PlayHistory);await p.getByRole('button',{name:'Play Memory Match again',exact:true}).waitFor();await enter('Critter Café');assert.equal(await p.locator('iframe').count(),0);await p.waitForTimeout(16100); // Exceeds the host's 15-second checkpoint interval.
 assert.equal(await p.locator('iframe').count(),0);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).PlayHistory),history);await back();assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).PlayHistory),history);await p.getByRole('button',{name:'Play Memory Match again',exact:true}).waitFor();assert.ok(await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('kgl_appdata')).DailyUsageSeconds?.k||{}).reduce((a,b)=>a+b,0))>usageBefore,'Child-wide menu timer must keep counting');console.log('PASS preview-only visit beyond checkpoint: no mount/history, prior Play again retained, daily timer advances');}
 await enter('Critter Café');await p.locator('.game-start-picture img').evaluate(e=>e.decode());for(const selector of ['.game-start-play','.game-start-back']){const b=await p.locator(selector).boundingBox();assert.ok(b.width>=44&&b.height>=44&&b.y>=0&&b.y+b.height<=height+1);}
 const fs=p.getByRole('button',{name:'Full screen',exact:true});if(await fs.isEnabled()){await fs.click();await p.getByRole('button',{name:'Exit full screen',exact:true}).waitFor();await p.evaluate(()=>document.exitFullscreen());await fs.waitFor();}
 await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/cafe-start-${width}x${height}.png`});
 if(width===320){await p.evaluate(()=>document.documentElement.style.fontSize='200%');for(const selector of ['.game-start-play','.game-start-back']){await p.locator(selector).scrollIntoViewIfNeeded();const b=await p.locator(selector).boundingBox();assert.ok(b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height+1);}assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await p.evaluate(()=>document.documentElement.style.fontSize='');}
 await p.locator('.game-start-play').focus();await p.keyboard.press('Enter');const cafe=p.frameLocator('iframe');
 // Static HTML exposes enabled controls before the module installs handlers.
 // Wait for its generated plate and first live greeting, then each input result.
 const cafeFrame=await(await cafe.locator('#add').elementHandle()).ownerFrame();
 await cafeFrame.waitForFunction(()=>document.querySelectorAll('#plate .pancake').length===10
  && document.querySelector('#feedback')?.textContent==='3 pancakes. Add or remove, then serve.');
 await cafe.locator('#add').click();
 await cafeFrame.waitForFunction(()=>document.querySelector('#count')?.textContent==='4');
 await cafe.locator('#add').click();
 await cafeFrame.waitForFunction(()=>document.querySelector('#count')?.textContent==='5');
 await cafe.locator('#serve').click();assert.equal(await cafe.locator('#feedback b').textContent(),'3 + 2 = 5');await cafe.locator('#next').click();assert.equal(await p.locator('.game-start').count(),0);if(width===320)await p.waitForTimeout(1200); // Existing history intentionally ignores sub-second visits.
 await back();
 if(width===320){await p.getByRole('button',{name:'Play Critter Café again',exact:true}).waitFor();assert.equal(await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata'));const id=d.Games.find(g=>g.Title==='Critter Café').Id;return d.PlayHistory.some(h=>h.GameId===id);}),true);console.log('PASS actual Play records Café history and updates Play again');}
 if(width===320){
 await enter('Highway Hauler');await p.locator('.game-start-play').click();
 const f=p.frameLocator('iframe');const gas=f.getByRole('button',{name:'GAS',exact:true});
 await gas.waitFor({state:'attached'});
 const frame=await(await gas.elementHandle()).ownerFrame();
 // A focusable button can precede the inline handlers while the external
 // stylesheet is loading. Wait for initialization, not an arbitrary delay.
 await frame.waitForLoadState('domcontentloaded');
 const held=async expected=>{
  await frame.waitForFunction(value=>document.getElementById('bGas').classList.contains('held')===value,expected);
  assert.equal(await gas.evaluate(e=>e.classList.contains('held')),expected);
 };
 await gas.focus();assert.equal(await gas.evaluate(e=>document.activeElement===e),true);
 await p.keyboard.down('Enter');await held(true);await p.keyboard.up('Enter');await held(false);
 await p.keyboard.down('Space');await held(true);await p.keyboard.up('Space');await held(false);
 await gas.dispatchEvent('pointerdown',{pointerId:5});await held(true);
 await gas.dispatchEvent('pointercancel',{pointerId:5});await held(false);
 const box=await gas.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
 await p.mouse.move(x,y);await p.mouse.down();await held(true);await p.mouse.up();await held(false);
 const input=await c.newCDPSession(p);
 try {
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,radiusX:6,radiusY:6}]});await held(true);
  await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await held(false);
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,radiusX:6,radiusY:6}]});await held(true);
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await held(false);
 } finally {await input.detach();}
 assert.doesNotMatch(await f.locator('meta[name=viewport]').getAttribute('content'),/user-scalable=no/);
 console.log('PASS Highway Hauler initialized keyboard, mouse, touch release/cancel');
 await back();
 await enter('Truck Repair Bay');await p.locator('.game-start-play').click();const t=p.frameLocator('iframe');const truck=t.locator('.qtruck').first();await truck.waitFor();await t.locator('body').evaluate(()=>document.querySelector('.qtruck').focus());await p.keyboard.press('Enter');await t.locator('.qtruck[aria-pressed=true]').waitFor();const bay=t.locator('.bay.empty').first();await t.locator('body').evaluate(()=>document.querySelector('.bay.empty').focus());await p.keyboard.press('Enter');await t.locator('.bay:not(.empty)').first().waitFor();assert.equal(await t.locator('body').evaluate(()=>document.activeElement?.dataset.focusKey), 'bay-0');assert.equal(await t.locator('.qtruck,.bay').evaluateAll(es=>es.every(e=>{const b=e.getBoundingClientRect();return b.width>=44&&b.height>=44;})),true);await back();
 await enter('Crown & Banner');await p.locator('.game-start-choices').click();const crown=p.frameLocator('iframe');await crown.getByRole('button',{name:/Crimson Host/}).click();const campaign=crown.locator('.start-button');assert.ok((await campaign.boundingBox()).height>=44);await campaign.click();await crown.getByRole('button',{name:/End turn/}).waitFor();await crown.getByText('Crimson Host',{exact:true}).first().waitFor();await back();
 }
 const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).GameDifficultyOverrides);await p.evaluate(async()=>await navigator.serviceWorker.ready);await c.setOffline(true);await p.goto(url);await p.getByRole('button',{name:'Test child',exact:true}).click();await enter('Critter Café');await p.locator('.game-start-picture img').evaluate(e=>e.decode());await p.locator('.game-start-play').click();await p.frameLocator('iframe').locator('#add').click();assert.equal(await p.frameLocator('iframe').locator('#count').textContent(),'4');await back();await enter('Memory Match');await p.locator('.game-start-picture img').evaluate(e=>e.decode());await p.locator('.game-start-play').click();await p.locator('.mg-card').first().waitFor();assert.equal(await p.locator('.mg-card').count(),24);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).GameDifficultyOverrides),saved);
 assert.deepEqual(errors,[]);assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);console.log('PASS start flow',width,height,'parent preset, quick replay, choices, direct route, café, keyboard, fullscreen, offline art and game');await c.close();
 }
 // Existing expeditions are never replaced by a convenient Play button.
 for(const mismatch of [false,true]){
 const c=await browser.newContext({viewport:{width:320,height:568},isMobile:true,hasTouch:true});const p=await c.newPage();const cells=Array(121*24).fill('B');for(let col=0;col<24;col++)cells[col]='A';for(let row=1;row<=12;row++)cells[row*24+12]='A';
 await p.addInitScript(({tiles,mismatch})=>localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Parent',Type:1},{Id:'k',Name:'Saved child',Type:0}],Games:[{Id:'m',Title:'Mine for the One Piece',LaunchTarget:'mine-for-the-one-piece',LaunchMode:0,IsCatalogEnabled:true}],ProfileGameAccess:{k:['m']},PlayHistory:[],GameDifficultyOverrides:mismatch?{k:{m:'Hard'}}:{},MineSaves:{k:{Version:1,Difficulty:'Easy',Tiles:tiles,Gold:100,DrillTier:1,EngineTier:1,FuelTankTier:1,CargoTier:1,HullTier:1,RadiatorTier:1,Fuel:17.5,Hull:17.5,Cargo:{},Items:{Recall:1},DeepestRow:0,NextMilestone:0,ElapsedSeconds:0}}})),{tiles:cells.join(''),mismatch});
 await p.goto(url);await p.getByRole('button',{name:'Saved child',exact:true}).click();const before=await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves));const card=p.locator('.game-grid').getByRole('button',{name:'Mine for the One Piece',exact:true});await card.click();await p.getByRole('button',{name:'Exit game',exact:true}).click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();assert.equal(await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves)),before);await card.click();await p.locator('.game-start-play').click();
 if(mismatch){await p.locator('.mo-setup').waitFor();assert.equal(await p.locator('.mo-field').count(),0);}
 else{await p.locator('.mo-field').waitFor();await p.waitForTimeout(2800);assert.equal(await p.locator('.mo-field').getAttribute('data-depth'),'0');assert.equal(await p.getByRole('button',{name:'Back to work!',exact:true}).count(),0);}
 const stored=await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.k);assert.equal(stored.Tiles,cells.join(''));assert.equal(stored.Gold,100);
 if(mismatch){await p.getByRole('button',{name:'New expedition',exact:true}).click();await p.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.k.Tiles),cells.join(''));await p.getByRole('button',{name:'New expedition',exact:true}).click();await p.getByRole('button',{name:'Replace expedition',exact:true}).click();await p.locator('.mo-field').waitFor();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.k.Difficulty==='Hard');await p.locator('.mo-hud').getByRole('button',{name:/Exit/}).click();await p.locator('.mo-setup').waitFor();assert.equal(await p.locator('.mo-field').count(),0);}
 assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);console.log('PASS start saved expedition',mismatch?'incompatible preset preserves save and waits':'compatible save continues safely over an open shaft');await c.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
