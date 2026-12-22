// Critter Café: run against a real Pages-path publish: node Tests/critter-cafe.browser.mjs publish/wwwroot
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path);const rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;
let browser;const results=[];const failures=[];
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[740,360]]){
 const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:width===740?'reduce':'no-preference'});const p=await c.newPage();p.setDefaultTimeout(10000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text());});
 await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Test parent',Type:1},{Id:'k',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{k:[]},PlayHistory:[]}));});
 await p.goto(url);await p.getByRole('button',{name:'Test child',exact:true}).waitFor();
 const games=await p.evaluate(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata'));d.ProfileGameAccess.k=d.Games.filter(g=>g.IsCatalogEnabled).map(g=>g.Id);localStorage.setItem('kgl_appdata',JSON.stringify(d));return d.Games;});assert.equal(games.length,119);
 await p.reload();await p.getByRole('button',{name:'Test child',exact:true}).click();
 for(const game of games){
 const row={title:game.Title,target:game.LaunchTarget,width,height};const before=errors.length;
 try {
 const card=p.locator('.game-grid').getByRole('button',{name:game.Title,exact:true});await card.click();
 const start=p.locator('.game-start'),play=p.locator('.game-start-play'),back=p.getByRole('button',{name:'Exit game',exact:true});await play.waitFor();
 assert.equal(await p.locator('iframe').count(),0,'No game loads behind preview');
 assert.equal(await start.getByRole('heading',{name:game.Title,exact:true}).count(),1);
 await start.locator('.game-start-picture img').evaluate(e=>e.decode());
 for(const control of [play,back]){const r=await control.boundingBox();assert.ok(r.width>=44&&r.height>=44&&r.x>=0&&r.y>=0&&r.x+r.width<=width+1&&r.y+r.height<=height+1,game.Title+JSON.stringify(r));}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await play.focus();await p.keyboard.press('Tab');assert.equal(await back.evaluate(e=>e===document.activeElement),true);await p.keyboard.press('Shift+Tab');assert.equal(await play.evaluate(e=>e===document.activeElement),true);
 const historyBefore=await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).PlayHistory.length);
 if(width===320&&['Critter Café','Memory Match','Mine for the One Piece','Dress Up','Word Machine','Highway Hauler'].includes(game.Title)){await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/start-${game.LaunchTarget.replaceAll('/','-')}-${width}.png`});}
 await back.click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).PlayHistory.length),historyBefore,'Preview Back must not record play');
 await card.click();await play.click();await start.waitFor({state:'detached'});
 if(game.LaunchMode===0&&!['dress-up','math-workshop'].includes(game.LaunchTarget))await p.locator('.game-host-surface .game-setup-panel').waitFor({state:'hidden'});
 if(game.LaunchTarget==='scrabble-defense')await p.locator('.wg-setup').waitFor({state:'hidden'});
 if(game.LaunchMode===1){await p.locator('iframe').waitFor();const frame=await (await p.locator('iframe').elementHandle()).contentFrame();await frame.waitForLoadState('domcontentloaded');if(game.LaunchTarget==='games/crown-and-banner/index.html')await frame.getByRole('button',{name:/End turn/}).waitFor();}
 assert.equal(await p.locator('.game-primary-action,.game-secondary-action').evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return !r.width||!r.height||(r.width>=44&&r.height>=44);})),true,'Shared game actions meet 44px minimum');
 assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);assert.deepEqual(errors.slice(before),[]);
 await p.getByRole('button',{name:'Exit game',exact:true}).click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();assert.deepEqual(errors.slice(before),[]);
 row.pass=true;
 } catch(e) {row.failure=e.message;failures.push(row);await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/start-failure-${game.LaunchTarget.replaceAll('/','-')}-${width}.png`}).catch(()=>{});await p.goto(url);await p.getByRole('button',{name:'Test child',exact:true}).click();}
 results.push(row);await writeFile('artifacts/game-start-results.json',JSON.stringify(results,null,2));console.log(row.pass?'PASS':'FAIL',width,game.Title,row.failure?.split('\n')[0]||'preview/back/play');
 }
 await c.close();
 }
 assert.deepEqual(failures,[]);
}finally{await browser?.close();await new Promise(r=>server.close(r));}
