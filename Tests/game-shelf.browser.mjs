// Compact child shelf: run against a real Pages-path publish: node Tests/game-shelf.browser.mjs publish/wwwroot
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
let browser,lastPage;
const catalog=[
 ['Critter Café','games/critter-cafe/index.html',1,'games/critter-cafe/thumb.svg'],
 ['Word Machine','games/word-family-workshop/index.html',1,'games/word-family-workshop/thumb.svg'],
 ['Memory Match — SupercalifragilisticMemoryAdventure','memory-match',0],
 ['fishing','fishing',0],['Dress Up','dress-up',0],['Connect Four','connect-four',0],['Simon Says','simon-says',0],['Tic Tac Toe','tic-tac-toe',0],['Math Workshop','math-workshop',0],['Number Sequence','number-sequence',0],['Color Match','color-match',0],['Shape Sorter','shape-sorter',0]
];
function fixture(n,history){const games=catalog.map(([Title,LaunchTarget,LaunchMode,ThumbnailImagePath],i)=>({Id:'g'+i,Title,LaunchTarget,LaunchMode,ThumbnailImagePath,ThumbnailEmoji:'🎮'}));games.push({Id:'hidden',Title:'Archived game',LaunchTarget:'archived',IsCatalogEnabled:false},{Id:'revoked',Title:'Revoked game',LaunchTarget:'revoked'});const past=history?[{Id:'eligible',ProfileId:'kid',GameId:'g0',Moves:7,PlayedAtUtc:'2026-01-01T00:00:00Z'}]:[];if(history==='many'){for(let i=0;i<8;i++)past.push({Id:'excluded'+i,ProfileId:'kid',GameId:i%2?'hidden':'revoked',PlayedAtUtc:`2026-02-${String(i+1).padStart(2,'0')}T00:00:00Z`});past.push({Id:'other',ProfileId:'other',GameId:'g1',PlayedAtUtc:'2026-03-01T00:00:00Z'});}return{Profiles:[{Id:'parent',Name:'Test parent',Type:1},{Id:'kid',Name:'Test child',Type:0},{Id:'other',Name:'Other child',Type:0}],Games:games,ProfileGameAccess:{kid:[...games.slice(0,n).map(g=>g.Id),'hidden'],other:['g1','revoked']},PlayHistory:past,DailyUsageSeconds:{}};}
const settle=p=>p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');},null,{timeout:45000});
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[360,740],[390,844],[740,360],[1200,800]]){
  for(const [n,history] of [[0,null],[1,'one'],[3,null],[12,'many']]){
   const context=await browser.newContext({viewport:{width,height},isMobile:width<800,hasTouch:width<800});const page=await context.newPage();lastPage=page;const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text());});const data=fixture(n,history);const parentAssign=width===320&&n===3;if(parentAssign)data.ProfileGameAccess.kid=[];
   await page.addInitScript(d=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify(d));},data);await page.goto(url);await settle(page);
   if(parentAssign){await page.getByRole('button',{name:'Test parent'}).click();await page.getByRole('button',{name:'Enter',exact:true}).click();await page.locator('.admin-profile-row').filter({hasText:'Test child'}).getByRole('link',{name:'Manage games'}).click();for(const [title] of catalog.slice(0,3)){await page.getByPlaceholder('Search games…').fill(title);await page.getByRole('checkbox',{name:`Allow ${title} for Test child`,exact:true}).check();}await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.kid.length===3);await page.getByRole('link',{name:'Back to admin'}).click();await page.getByRole('link',{name:'Exit admin',exact:true}).click();await settle(page);}
   await page.getByRole('button',{name:'Test child'}).click();await page.getByRole('heading',{name:'Pick a game'}).waitFor();assert.equal(await page.locator('.game-grid .game-card').count(),n);assert.equal(await page.locator('.carousel-track').count(),0);assert.equal(await page.locator('.play-again').count(),history?1:0);
   if(history){assert.equal(await page.locator('.play-again').getAttribute('aria-label'),'Play Critter Café again');assert.equal(await page.locator('.play-again-copy > span').innerText(),'Critter Café');assert.doesNotMatch(await page.locator('.play-again').innerText(),/Resume/);}
   if(n===0)await page.getByText('No games have been added for this profile yet.',{exact:false}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
   const expectedOrder = n === 12
    ? ['Color Match','Connect Four','Critter Café','Dress Up','fishing','Math Workshop','Memory Match — SupercalifragilisticMemoryAdventure','Number Sequence','Shape Sorter','Simon Says','Tic Tac Toe','Word Machine']
    : n === 3 ? ['Critter Café','Memory Match — SupercalifragilisticMemoryAdventure','Word Machine'] : n === 1 ? ['Critter Café'] : [];
   assert.deepEqual(await page.locator('.game-grid .game-card-title').allTextContents(),expectedOrder);
   if(history){const shortcut=await page.locator('.play-again').boundingBox(),grid=await page.locator('.game-grid').boundingBox();assert.ok(shortcut.y+shortcut.height<=grid.y,'Play again stays above alphabetical browse');}
   const cards=page.locator('.game-grid .game-card');for(let i=0;i<n;i++){const card=cards.nth(i),box=await card.boundingBox();assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1,JSON.stringify(box));assert.equal(await card.getAttribute('aria-label'),expectedOrder[i]);assert.equal(await card.locator('[aria-hidden=true]').count(),1);for(const img of await card.locator('img').all())assert.equal(await img.getAttribute('alt'),'');assert.equal(await card.locator('.game-card-title').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);}
   if(width<=390&&n>=2){const a=await cards.nth(0).boundingBox(),b=await cards.nth(1).boundingBox();assert.equal(await cards.nth(0).evaluate(e=>e.offsetTop),await cards.nth(1).evaluate(e=>e.offsetTop));assert.ok(b.x>a.x);assert.ok(a.height<228,'normal phone cards must be compact');}
   if(width===1200&&n===12)assert.equal(await cards.nth(3).evaluate(e=>e.offsetTop),await cards.nth(0).evaluate(e=>e.offsetTop),'desktop uses wider grid');
   if(n>=3){await cards.first().focus();await page.keyboard.press('Tab');assert.equal(await cards.nth(1).evaluate(e=>e===document.activeElement),true);await page.keyboard.press('Shift+Tab');assert.equal(await cards.first().evaluate(e=>e===document.activeElement),true);}
   await mkdir('artifacts',{recursive:true});await page.screenshot({path:`artifacts/shelf-${width}x${height}-${n}.png`,fullPage:false});
   if(n===3){const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess);await cards.first().focus();await page.keyboard.press('Enter');await page.locator('.game-start-play').click();const f=page.frameLocator('iframe[title="Critter Café"]');await f.locator('#add').waitFor();await f.locator('#add').click();assert.equal(await f.locator('#count').textContent(),'4');await page.getByRole('button',{name:'Exit game',exact:true}).click();await page.getByRole('heading',{name:'Pick a game'}).waitFor();assert.equal(await page.locator('.game-grid .game-card').count(),3);
    await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await context.setOffline(true);await page.goto(url);await settle(page);await page.getByRole('button',{name:'Test child'}).click();await page.locator('.game-grid').getByRole('button',{name:'Critter Café',exact:true}).click();await page.locator('.game-start-play').click();await f.locator('#add').waitFor();await f.locator('#add').click();assert.equal(await f.locator('#count').textContent(),'4');await page.getByRole('button',{name:'Exit game',exact:true}).click();assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess),before);
   }
   if(n===1&&width===320){await page.locator('.play-again').focus();await page.keyboard.press('Enter');await page.frameLocator('iframe[title="Critter Café"]').locator('#add').waitFor();await page.getByRole('button',{name:'Exit game',exact:true}).click();await page.locator('.play-again').waitFor();}
   if(history)assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).PlayHistory.find(h=>h.Id==='eligible').Moves),7);assert.deepEqual(errors,[]);assert.equal(await page.locator('#blazor-error-ui').isVisible(),false);console.log(`PASS shelf ${width}x${height}, ${n} games, history=${history}: alphabetical titles, exact entitlement, pinned shortcut, keyboard, geometry${n===3?', actual launch/back and offline reopen':''}`);await context.close();
  }
 }
}catch(e){if(lastPage&&!lastPage.isClosed()){await mkdir('artifacts',{recursive:true});await lastPage.screenshot({path:'artifacts/shelf-failure.png'});console.log(await lastPage.locator('body').innerText());}throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
