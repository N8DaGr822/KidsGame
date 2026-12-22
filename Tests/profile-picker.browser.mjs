// Published responsive profile picker and parent-entry regression.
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
 for(const [width,height] of [[320,568],[360,740],[390,844],[740,360],[1200,800]]) for(const count of [0,1,2,8]) {
  const c=await browser.newContext({viewport:{width,height},isMobile:width<800,hasTouch:width<800});const p=await c.newPage();
  await p.addInitScript(n=>{localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'parent',Name:'Parent',Type:1},...Array.from({length:n},(_,i)=>({Id:'kid'+i,Name:i===0?'Buddy':i===1?'Alex':'A very long child name '+i,Type:0,AvatarEmoji:i===0?'🦖':'🐻'}))],Games:[],ProfileGameAccess:{},PlayHistory:[],DailyUsageSeconds:{}}));},count);
  await p.goto(url);await p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates')});
  assert.equal(await p.locator('.child-profiles .profile-card').count(),count);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const boxes=await p.locator('.child-profiles .profile-card').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return{x:r.x,w:r.width,h:r.height,top:e.offsetTop}}));
  for(const b of boxes)assert.ok(b.x>=0&&b.x+b.w<=width+1&&b.h>=44);
  if(count>=2&&width<=390)assert.equal(boxes[0].top,boxes[1].top);
  const parent=p.locator('.parent-profile');await parent.focus();await p.keyboard.press('Enter');await p.getByLabel('Parent PIN',{exact:true}).waitFor();assert.equal(await p.getByLabel('Parent PIN',{exact:true}).evaluate(e=>e===document.activeElement),true);
  await p.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(await parent.evaluate(e=>e===document.activeElement),true);
  await parent.click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).waitFor();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates')});
  if(count===2){await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/picker-${width}.png`});await p.getByRole('button',{name:'Buddy',exact:true}).click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();}
  assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);console.log(`PASS picker ${width}x${height}, ${count} children, parent Enter/cancel/focus`);await c.close();
 }
 const c=await browser.newContext();const p=await c.newPage();
 const {createHash}=await import('node:crypto');const hash=createHash('sha256').update('2468').digest('hex').toUpperCase();
 await p.addInitScript(hash=>localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'parent',Name:'Parent',Type:1,PinHash:hash}],Games:[],ProfileGameAccess:{},PlayHistory:[]})),hash);
 await p.goto(url);await p.locator('.parent-profile').click();await p.getByLabel('Parent PIN',{exact:true}).fill('0000');await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByText("That PIN didn't match. Try again.").waitFor();
 await p.getByRole('button',{name:'Cancel',exact:true}).click();await p.locator('.parent-profile').click();await p.getByLabel('Parent PIN',{exact:true}).fill('2468');await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).waitFor();console.log('PASS configured parent PIN wrong/cancel/correct');await c.close();
}finally{await browser?.close();await new Promise(r=>server.close(r));}
