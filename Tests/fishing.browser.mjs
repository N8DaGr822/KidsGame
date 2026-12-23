// Published real parent-to-child Fishing acceptance; synthetic profiles only.
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path),rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;
let browser, lastPage;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height,mode] of [[320,568,"Colors"],[360,740,"Colors"],[740,360,"Colors"],[320,568,"Numbers"]]) {
 const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:mode==='Numbers'?'reduce':'no-preference'});const p=lastPage=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Test parent',Type:1},{Id:'k',Name:'Test child',Type:0},{Id:'s',Name:'Sibling',Type:0}],Games:[],ProfileGameAccess:{k:[],s:[]},PlayHistory:[]}))});
 await p.goto(url);await p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates')});
 console.log('Picker ready',width);await p.getByRole('button',{name:/Test parent/}).click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.locator('.admin-profile-row').filter({hasText:'Test child'}).getByRole('link',{name:'Manage games',exact:true}).click();
 await p.getByPlaceholder('Search games…').fill('Fishing');const row=p.locator('.access-row').filter({hasText:'Fishing'});await row.getByRole('checkbox').first().check();await row.locator('summary').click();await row.getByLabel('Learning mode').selectOption(mode);if(mode==='Numbers')await row.getByLabel('Challenge clues (letters and numbers)').check();await row.getByLabel('Round length').selectOption('Quick');await row.getByText('Fishing settings saved.',{exact:true}).waitFor();
 console.log('Parent settings saved',width);assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.s),[]);
 await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.getByRole('button',{name:'Test child',exact:true}).click();
 await p.locator('.game-card').filter({hasText:'Fishing'}).first().click();await p.locator('.game-start-play').waitFor();await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/fishing-preview-${width}-${mode}.png`});const playBox=await p.locator('.game-start-play').boundingBox();assert.ok(playBox.y+playBox.height<=height);await p.locator('.game-start-play').click();await p.getByRole('button',{name:'Cast',exact:true}).waitFor();
 assert.equal(await p.locator('.fg-setup').count(),0);if(mode==='Numbers')assert.equal(await p.locator('.fg-fish-body').first().evaluate(e=>getComputedStyle(e).animationName),'none');
 assert.equal(await p.locator('.fs-angler').getAttribute('aria-disabled'),'false');
 const bounds=await p.locator('.fg-main').boundingBox();assert.ok(bounds.x>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height,JSON.stringify(bounds));
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const clueText=await p.locator('.fg-target').innerText();const clue=mode==='Numbers'?String(Number(clueText.match(/\d+/)[0])+1):clueText;await p.getByRole('button',{name:'Cast',exact:true}).tap();await p.waitForFunction(()=>document.querySelector('.fs-scene')?.dataset.pose==='waiting');
 await p.getByRole('button',{name:clue+' fish',exact:true}).first().tap();await p.getByRole('button',{name:'Reel in!',exact:true}).waitFor();assert.equal(await p.locator('.fg-catches .filled').count(),0);
 assert.equal(await p.locator('.fg-fish.hooked').count(),1);
 assert.equal(await p.locator('.fs-scene').getAttribute('data-pose'),'bite');
 await p.getByRole('button',{name:'Reel in!',exact:true}).tap();await p.waitForFunction(()=>document.querySelectorAll('.fg-catches .filled').length===1);await p.getByRole('button',{name:'Cast',exact:true}).waitFor();
 const beforeGesture=await p.locator('.fg-catches .filled').count();
 for(const gesture of ['wave','hat-adjust','cheer']) {
 await p.getByRole('button',{name:'Say hello to the angler',exact:true}).tap();
 assert.equal(await p.locator('.fs-scene').getAttribute('data-gesture'),gesture);
 await p.waitForFunction(()=>document.querySelector('.fs-scene')?.dataset.gesture==='none');
 }
 assert.equal(await p.locator('.fg-catches .filled').count(),beforeGesture);
 await mkdir('artifacts' ,{recursive:true});await p.screenshot({path:`artifacts/fishing-${width}-${mode}.png`});await p.getByRole('button',{name:'Cast',exact:true}).tap();
 await p.waitForFunction(()=>document.querySelector('.fishing-game')?.dataset.phase==='waiting');
 const currentText=await p.locator('.fg-target').innerText();const currentClue=mode==='Numbers'?String(Number(currentText.match(/\d+/)[0])+1):currentText;
 await p.locator('.fg-fish:not(:disabled)').filter({hasNot:p.getByText(currentClue,{exact:true})}).first().tap();
 await p.getByRole('button',{name:'Reel in!',exact:true}).tap();
 await p.waitForFunction(()=>document.querySelector('.fishing-game')?.dataset.phase==='ready');
 assert.equal(await p.locator('.fg-catches .filled').count(),1);
 if(width===320 && mode==='Colors') {
  for(let n=0;n<14;n++) {
   await p.getByRole('button',{name:'Cast',exact:true}).focus();await p.keyboard.press('Enter');
   await p.waitForFunction(()=>document.querySelector('.fishing-game')?.dataset.phase==='waiting');
   const target=await p.locator('.fg-target').innerText();await p.locator('.fg-fish:not(.caught)').filter({has:p.getByText(target,{exact:true})}).first().tap();
   const reel=p.getByRole('button',{name:'Reel in!',exact:true});await reel.evaluate(e=>{e.click();e.click()});
   await p.waitForFunction(()=>document.querySelector('.fishing-game')?.dataset.phase==='ready');
  }
  await p.getByRole('heading',{name:/You caught them all/}).waitFor();
 const back=p.getByRole('button',{name:'Exit game',exact:true});assert.ok(await back.isVisible());const backBox=await back.boundingBox();assert.ok(backBox.y>=0&&backBox.y+backBox.height<=height); 
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')));
  const fishId=saved.Games.find(g=>g.LaunchTarget==='fishing-catch').Id;const records=saved.PlayHistory.filter(r=>r.GameId===fishId);
  assert.equal(records.length,1);assert.equal(records[0].Moves,16);
  await p.getByRole('button',{name:'Play Again',exact:true}).tap();assert.equal(await p.locator('.fg-catches .filled').count(),0);
 }
 console.log('Completed play checks; warming offline',width,mode);
 await p.evaluate(()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('Offline worker activation deadline exceeded')),30000))]));await p.reload();await p.getByRole('button',{name:'Test child',exact:true}).click();await p.locator('.game-grid .game-card').filter({hasText:'Fishing'}).click();await p.locator('.game-start-play').click();await p.getByRole('button',{name:'Cast',exact:true}).waitFor();
 console.log('Online reopen passed; testing offline',width,mode);await c.setOffline(true);await p.reload();await p.getByRole('button',{name:'Test child',exact:true}).click();await p.locator('.game-grid .game-card').filter({hasText:'Fishing'}).click();await p.locator('.game-start-play').click();await p.getByRole('button',{name:'Cast',exact:true}).waitFor();
 assert.equal(await p.locator('.fg-fish').count(),7);await c.setOffline(false);
 assert.deepEqual(errors,[]);await c.close();console.log('PASS parent settings, child phases, first catch and geometry',width,height);
 }
} catch(error) { if(lastPage){await lastPage.screenshot({path:'artifacts/fishing-failure.png'});console.error(await lastPage.locator('body').innerText());} throw error; } finally {await browser?.close();server.close();}
