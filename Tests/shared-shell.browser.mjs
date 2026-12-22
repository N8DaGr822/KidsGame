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

let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[360,740],[390,844],[740,360],[1200,800]]) {
  const c=await browser.newContext({viewport:{width,height},isMobile:width<800,hasTouch:width<800});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Parent',Type:1},{Id:'k',Name:'Buddy',Type:0}],Games:[],ProfileGameAccess:{},PlayHistory:[]}));});
  await p.goto(url);const settle=()=>p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates')});await settle();
  await p.getByRole('button',{name:'Parent',exact:false}).first().click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByRole('link',{name:'Manage games',exact:true}).click();
  const titles=['Word Machine','Critter Café','Mine for the One Piece'];
  for(const title of titles){await p.getByPlaceholder('Search games…').fill(title);await p.getByRole('checkbox',{name:`Allow ${title} for Buddy`,exact:true}).check();}
  await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await settle();await p.getByRole('button',{name:'Buddy',exact:true}).click();
  for(const title of titles){await p.locator('.game-grid').getByRole('button',{name:title,exact:true}).click();const back=p.getByRole('button',{name:'Exit game',exact:true});await back.waitFor();assert.equal(await p.locator('.screen-control').count(),1);const bounds=await back.boundingBox();assert.ok(bounds.height>=44&&bounds.y>=0);
   const fs=p.getByRole('button',{name:'Full screen',exact:true});if(await fs.isEnabled()){await fs.click();await p.getByRole('button',{name:'Exit full screen',exact:true}).waitFor();await p.evaluate(()=>document.exitFullscreen());await fs.waitFor();}
   await p.locator(title==='Mine for the One Piece'?'.game-start-choices':'.game-start-play').click();
   if(title==='Word Machine'){const f=p.frameLocator('iframe');const choice=f.getByRole('button',{name:'First letter m',exact:true});await choice.waitFor();const box=await choice.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=height+1,`first letter outside ${width}x${height}: ${JSON.stringify(box)}`);await choice.click();assert.equal(await f.locator('#made-word').textContent(),'mat');await f.locator('#output').evaluate(async el=>{await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished));});}
   else if(title==='Critter Café'){const f=p.frameLocator('iframe');await f.locator('#add').waitFor();const box=await f.locator('#add').boundingBox();assert.ok(box.y+box.height<=height+1,`cafe action outside ${width}x${height}`);await f.locator('#add').click();await f.locator('#add').click();await f.locator('#serve').click();assert.equal(await f.locator('#next').isVisible(),true);}
   else{await p.locator('.game-option-button').filter({hasText:'Easy'}).click();await p.getByRole('button',{name:'Set Sail',exact:true}).click();await p.locator('.mo-field').waitFor();await p.locator('.mo-field').focus();await p.keyboard.press('ArrowDown');}
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/shell-${width}-${title.replaceAll(' ','-')}.png`});await back.click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();
  }
  assert.deepEqual(errors,[]);assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);console.log('PASS shell actual parent assignment, first inputs, fullscreen system exit and Back',width,height);await c.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
