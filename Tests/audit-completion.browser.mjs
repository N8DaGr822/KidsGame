// Independent normal-input Air Hockey completion attempt. No state mutation.
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path),rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 const c=await browser.newContext({viewport:{width:360,height:740},isMobile:true,hasTouch:true}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'qa-parent',Name:'QA parent',Type:1},{Id:'qa-child',Name:'QA child',Type:0}],Games:[],ProfileGameAccess:{},PlayHistory:[]}));});
 await p.goto(`http://127.0.0.1:${server.address().port}/KidsGame/`);
 await p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates')});
 await p.locator('.parent-profile').click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByRole('link',{name:'Manage games',exact:true}).click();
 await p.getByPlaceholder('Search games…').fill('Air Hockey');const row=p.locator('.access-row').filter({hasText:'Air Hockey'});await row.getByRole('checkbox').check();await row.locator('select').selectOption('Easy');
 await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.getByRole('button',{name:'QA child',exact:true}).click();await p.locator('.game-grid').getByRole('button',{name:'Air Hockey',exact:true}).click();await p.locator('.game-start-play').click();
 const field=p.locator('.ah-field');await field.waitFor();await field.scrollIntoViewIfNeeded();const b=await field.boundingBox();
 await p.mouse.move(b.x+b.width/2,b.y+b.height*.85);await p.mouse.down();
 let lastScore='',moves=0;const until=Date.now()+180000;
 while(Date.now()<until&&!await p.locator('.game-result-panel').isVisible()){
  const state=await p.locator('.ah-game').evaluate(e=>{const puck=e.querySelector('.ah-puck');return{x:parseFloat(puck.style.left),y:parseFloat(puck.style.top)*1.5,score:[...e.querySelectorAll('.game-stat')].map(x=>x.textContent).join(' / '),message:e.querySelector('.ah-message')?.textContent}});
  if(moves%100===0)console.log('PUCK',state.x,state.y);
  if(state.score!==lastScore){console.log('SCORE',state.score);lastScore=state.score;}
  let tx=50,ty=137;
  if(state.y>=70){const dx=50-state.x,dy=-state.y,n=Math.hypot(dx,dy);tx=state.x-dx/n*12;ty=state.y-dy/n*12;}
  // Actual mouse input drives the unchanged game's public pointer handlers.
  await p.mouse.move(b.x+Math.max(9,Math.min(91,tx))*b.width/100,b.y+Math.max(84,Math.min(141,ty))*b.height/150);
  await p.waitForTimeout(30);moves++;
 }
 await p.mouse.up();await mkdir('artifacts',{recursive:true});await p.screenshot({path:'artifacts/air-hockey-completion.png',fullPage:true});
 const finished=await p.locator('.game-result-panel').isVisible();const evidence={finished,moves,score:lastScore,errors};
 if(finished){evidence.result=await p.locator('.game-result-panel').innerText();assert.match(evidence.result,/final score (7-\d|\d-7)/);await p.getByRole('button',{name:'Play Again',exact:true}).click();await p.waitForFunction(()=>document.querySelector('.ah-game .game-stat')?.textContent.includes('You 0'));assert.equal(await p.locator('.game-result-panel').count(),0);await p.locator('.ah-game').getByRole('button',{name:'← Exit',exact:true}).click();await p.locator('.ah-setup').waitFor();console.log('PASS actual Air Hockey seven-goal result, replay, Exit',evidence.result);}
 else {console.log('INCONCLUSIVE bounded normal-input completion attempt',lastScore);process.exitCode=2;}
 assert.deepEqual(errors,[]);assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);await writeFile('artifacts/air-hockey-completion.json',JSON.stringify(evidence,null,2));await c.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
