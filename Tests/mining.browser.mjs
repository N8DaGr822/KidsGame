// Isolated synthetic profiles only. Pages-path publish, Playwright 1.58.2.
import {createRequire} from 'node:module';import {readFile,mkdir} from 'node:fs/promises';import {createServer} from 'node:http';import {resolve,relative,isAbsolute,sep,extname} from 'node:path';import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'artifacts/publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path),rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;await mkdir('artifacts',{recursive:true});
let browser,lastPage;const errors=[];
function save({shaft=true,allOpen=false,hull=17.5,advanced=false,goldRock=false}={}){const cells=Array(121*24).fill('B');for(let c=0;c<24;c++)cells[c]='A';if(shaft)for(let r=1;r<=12;r++)cells[r*24+12]='A';if(allOpen)for(let c=0;c<24;c++)cells[24+c]='A';if(goldRock)cells[24+12]='I';return{Version:1,Difficulty:'Easy',Tiles:cells.join(''),Gold:advanced?500:100,DrillTier:1,EngineTier:1,FuelTankTier:1,CargoTier:1,HullTier:1,RadiatorTier:1,Fuel:17.5,Hull:hull,Cargo:{},Items:{Recall:1},DeepestRow:0,NextMilestone:0,ElapsedSeconds:0};}
async function launch({width=1000,height=800,seed=null,assign=false}={}){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<500,hasTouch:width<500});const page=await context.newPage();lastPage=page;page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({seed,assign})=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'parent',Name:'Test parent',Type:1},{Id:'kid',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{kid:assign?[]:['mine']},PlayHistory:[],DailyUsageSeconds:{},MineSaves:seed?{kid:seed}:{},MineProfiles:{kid:{OwnedPaints:[],SelectedPaint:'classic',UseButtons:false}}}));}, {seed,assign});
 await page.goto(url);
 await page.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');},{},{timeout:45000});
 if(assign){await page.getByRole('button',{name:'Test parent'}).click();await page.getByRole('button',{name:'Enter',exact:true}).click();await page.getByRole('link',{name:'Manage games',exact:true}).click();await page.getByPlaceholder('Search games…').fill('Mine for the One Piece');const row=page.locator('.access-row').filter({hasText:'Mine for the One Piece'});await row.getByRole('checkbox').check();await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata')),g=d.Games.find(g=>g.Title==='Mine for the One Piece');return d.ProfileGameAccess.kid.includes(g.Id);});await page.getByRole('link',{name:'Back to admin'}).click();await page.getByRole('link',{name:'Exit admin'}).click();await page.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');});}
 else {await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata'));const g=d.Games.find(g=>g.Title==='Mine for the One Piece');d.ProfileGameAccess.kid=[g.Id];localStorage.setItem('kgl_appdata',JSON.stringify(d));});await page.reload();await page.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');});}
 await page.getByRole('button',{name:'Test child'}).click();await page.getByRole('button',{name:/Mine for the One Piece/}).first().click();await page.locator('.game-start-choices').click();await page.locator('.mo-setup').waitFor();return{page,context};
}
async function start(page,continued=false){if(continued)await page.getByRole('button',{name:'Continue expedition',exact:false}).click();else{await page.locator('.game-option-button').filter({hasText:'Easy'}).click();await page.getByRole('button',{name:'Set Sail',exact:true}).click();}await page.locator('.mo-field').waitFor();await page.waitForFunction(()=>document.querySelector('.mo-stage')?.clientWidth<1000);}
const stored=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.kid);
async function keyUntil(page,key,predicate,timeout=12000){await page.locator('.mo-field').focus();await page.keyboard.down(key);try{await page.waitForFunction(predicate,null,{timeout});}finally{await page.keyboard.up(key);}}
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[320,640],[360,740]]){
  const {page,context}=await launch({width,height,assign:true});await start(page);
  await page.screenshot({path:`artifacts/mine-${width}x${height}.png`,fullPage:true});
  const boxes=await page.locator('.mo-hud,.mo-field,.mo-stick,.mo-control-toggle').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {class:el.className,x:r.x,y:r.y,w:r.width,h:r.height};}));console.log('GEOMETRY',width,height,JSON.stringify(boxes));
  assert.ok(boxes.every(b=>b.x>=0&&b.x+b.w<=width+1&&b.y>=0&&b.y+b.h<=height+1),'HUD/map/control must fit together');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  if(height===740){await page.getByRole('button',{name:'First dive / Goals',exact:true}).click();await page.getByRole('button',{name:'Skip first dive',exact:true}).click();await page.getByRole('button',{name:'Back to mine',exact:true}).click();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.kid.FirstDiveStage===-1);}
  await page.getByRole('button',{name:'Use buttons',exact:false}).click();
  assert.equal(await page.locator('.mo-dpad-btn,.mo-control-toggle').evaluateAll(els=>els.every(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth+1&&r.y>=0&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})),true,'Every compact control must fit and receive taps');
  const down=page.getByRole('button',{name:'Drill down',exact:true});await down.focus();await page.keyboard.down('Enter');try{await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.depth>=1);}finally{await page.keyboard.up('Enter');}
  assert.equal(await down.evaluate(el=>document.activeElement===el),true);await page.keyboard.press('Tab');assert.equal(await down.evaluate(el=>document.activeElement===el),false);
  await page.locator('.mo-field').focus();await page.keyboard.press('Tab');assert.equal(await page.locator('.mo-field').evaluate(el=>document.activeElement===el),false);await page.keyboard.press('Shift+Tab');
  await down.dispatchEvent('pointerdown',{pointerId:1});await down.dispatchEvent('pointercancel',{pointerId:1});
  await page.screenshot({path:`artifacts/mine-drilling-${width}x${height}.png`,fullPage:true});await context.close();
 }
 for(const options of [{shaft:true},{shaft:false},{allOpen:true},{hull:0},{goldRock:true}]){
  const seed=save(options),{page,context}=await launch({seed});await start(page,true);
  if(options.hull===0){await page.getByRole('button',{name:'Back to work!',exact:true}).click();}
  await page.waitForTimeout(2800); // More than the reproduced unassisted shaft fall; input is deliberately absent.
  assert.equal(await page.getByRole('button',{name:'Back to work!',exact:true}).count(),0);assert.equal(await page.locator('.mo-field').getAttribute('data-depth'),'0');
  if(options.goldRock){await page.locator('.mo-field').focus();await page.keyboard.down('ArrowDown');try{await page.getByText('⛏️ Gold requires Drill 2. Visit the Shipwright.',{exact:true}).waitFor();}finally{await page.keyboard.up('ArrowDown');}}
  assert.equal((await stored(page)).Gold,options.hull===0?90:100);assert.equal((await stored(page)).Tiles,seed.Tiles);
  if(options.allOpen||options.hull===0)await page.screenshot({path:`artifacts/mine-${options.allOpen?'edge-dock':'rescue-safe'}.png`,fullPage:true});
  if(options.shaft===false){
   await page.getByRole('button',{name:'Use buttons',exact:false}).click();const down=page.getByRole('button',{name:'Drill down',exact:true});
   await down.focus();await page.keyboard.down('Enter');await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.depth>=1);await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('Enter');
   await page.waitForFunction(()=>!document.querySelector('.mo-cell.digging'));let depth=await page.locator('.mo-field').getAttribute('data-depth');await page.waitForTimeout(900);assert.equal(await page.locator('.mo-field').getAttribute('data-depth'),depth);
   const box=await down.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForFunction(d=>+document.querySelector('.mo-field').dataset.depth>+d,depth);await down.dispatchEvent('pointercancel',{pointerId:1});await page.mouse.up();
   await page.waitForFunction(()=>!document.querySelector('.mo-cell.digging'));depth=await page.locator('.mo-field').getAttribute('data-depth');await page.waitForTimeout(900);assert.equal(await page.locator('.mo-field').getAttribute('data-depth'),depth);
  }
  await page.getByRole('button',{name:'Exit',exact:false}).last().click();await page.getByRole('button',{name:'New expedition',exact:true}).click();await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal((await stored(page)).Tiles,seed.Tiles);
  await page.getByRole('button',{name:'New expedition',exact:true}).click();await page.getByRole('button',{name:'Replace expedition',exact:true}).click();await page.waitForFunction(old=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.kid.Tiles!==old,seed.Tiles);await context.close();
 }

 // Fresh first dive: actual drill, thrust/steer, dock, sell and buy Drill 2.
 {
  const {page,context}=await launch({assign:true});await start(page);
  await page.getByRole('button',{name:'First dive / Goals',exact:true}).click();await page.getByRole('button',{name:'Try first dive',exact:true}).click();await page.getByRole('button',{name:'Back to mine',exact:true}).click();
  await keyUntil(page,'ArrowDown',()=>document.querySelector('.mo-hud').textContent.includes('1/8'));
  await page.locator('.mo-field').focus();await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowLeft');
  try{await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.column<=10);}finally{await page.keyboard.up('ArrowLeft');}
  await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.depth===0);await page.keyboard.up('ArrowUp');
  await page.getByRole('dialog',{name:'Treasure Trader',exact:true}).waitFor();await page.screenshot({path:'artifacts/mine-first-dive-trader.png',fullPage:true});
  await page.getByRole('button',{name:/Sell everything/}).click();assert.match(await page.locator('.mo-panel').innerText(),/empty/i);
  await page.locator('.mo-panel').getByRole('button',{name:/Back|Close|Leave/i}).click();
  await page.locator('.mo-field').focus();await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowRight');
  try{await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.column>=13);}finally{await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');}
  await page.getByRole('dialog',{name:'Shipwright',exact:true}).waitFor();await page.locator('.mo-shop-drill button').click();
  await page.locator('.mo-panel').getByRole('button',{name:/Back|Close|Leave/i}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.kid.DrillTier===2);
  assert.equal((await stored(page)).FirstDiveStage,4);await context.close();
 }
 // Old world with a deep open survey shaft: find two landmarks with normal falling,
 // Recall home, dock, and claim all three optional contracts exactly once.
 {
  const seed=save({shaft:false});let cells=seed.Tiles.split('');for(let r=1;r<=72;r++)for(let c=3;c<=6;c++)cells[r*24+c]='A';seed.Tiles=cells.join('');
  Object.assign(seed,{Fuel:350,Hull:350,FuelTankTier:6,HullTier:6,Cargo:{Silver:3},AcceptedContracts:['lantern','bell','archive'],FoundLandmarks:[],PaidContracts:[]});
  const {page,context}=await launch({seed});await start(page,true);
  // Fly over station roofs, then release above column four's open shaft.
  await page.locator('.mo-field').focus();await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowLeft');
  try{await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.column<=6);}finally{await page.keyboard.up('ArrowLeft');await page.keyboard.up('ArrowUp');}
  await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.depth>=70,null,{timeout:20000});
  await page.screenshot({path:'artifacts/mine-deep-landmarks.png',fullPage:true});await page.keyboard.press('6');
  await page.waitForFunction(()=>+document.querySelector('.mo-field').dataset.depth===0);
  await keyUntil(page,'ArrowLeft',()=>+document.querySelector('.mo-field').dataset.column<=10);
  await page.getByRole('dialog',{name:'Treasure Trader',exact:true}).waitFor();await page.locator('.mo-panel').getByRole('button',{name:/Back|Close|Leave/i}).click();
  await page.getByRole('button',{name:'Goals',exact:true}).click();
  for(const reward of [80,160,300])await page.getByRole('button',{name:`Claim ${reward} gold at dock`,exact:true}).click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).MineSaves.kid.PaidContracts.length===3);
  const paid=await stored(page);assert.equal(paid.Cargo.Silver,undefined);await page.screenshot({path:'artifacts/mine-contracts-paid.png',fullPage:true});
  await page.getByRole('button',{name:'Back to mine',exact:true}).click();await page.locator('.mo-hud').getByRole('button',{name:/Exit/}).click();await start(page,true);
  assert.equal((await stored(page)).Gold,paid.Gold);assert.equal((await stored(page)).PaidContracts.length,3);
  await page.getByRole('button',{name:'Goals',exact:true}).click();assert.equal(await page.getByText('Completed ✓',{exact:true}).count(),3);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await context.setOffline(true);await page.goto(url);
  await page.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');});
  await page.getByRole('button',{name:'Test child'}).click();await page.locator('.game-grid').getByRole('button',{name:'Mine for the One Piece',exact:true}).click();await page.locator('.game-start-choices').click();await start(page,true);
  assert.equal((await stored(page)).Gold,paid.Gold);await page.getByRole('button',{name:'Goals',exact:true}).click();assert.equal(await page.getByText('Completed ✓',{exact:true}).count(),3);
  const offlineAssets=await page.evaluate(async()=>Promise.all(['copper','landmark-lantern','landmark-bell','landmark-archive'].map(async name=>{const response=await fetch(`images/mining/${name}.svg`);return response.ok&&(await response.text()).includes('<svg');})));assert.deepEqual(offlineAssets,[true,true,true,true]);
  console.log('PASS offline child launcher reopen, retained paid goals and all four new SVG assets');await context.close();
 }
 console.log('PASS first dive, fly/steer, dock, sell, Drill 2, deep landmarks, Recall, all contracts and checkpoint reward retention');
 console.log('PASS mining mobile, parent assignment, keyboard, safe continue/rescue, world preservation and replacement confirmation');
 assert.deepEqual(errors,[]);
}catch(error){if(lastPage&&!lastPage.isClosed()){await lastPage.screenshot({path:'artifacts/mine-failure.png',fullPage:true});console.log(await lastPage.locator('body').innerText());}throw error;}finally{await browser?.close();await new Promise(r=>server.close(r));}
