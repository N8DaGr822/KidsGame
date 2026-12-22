// Published Blazor lifecycle: controlled delayed watch and rapid re-entry.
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
 for(const width of [320,1100]) {
  const c=await browser.newContext({viewport:{width,height:568},serviceWorkers:'block'});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text())});
  await p.addInitScript(()=>{localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Parent',Type:1},{Id:'k',Name:'Buddy',Type:0}],Games:[],ProfileGameAccess:{},PlayHistory:[]}));window.updateReleases=[];});
  await p.route('**/js/app-updates.js',async route=>{const response=await route.fetch();let source=await response.text();source=source.replace('await start();','await new Promise(resolve => { window.updateReleases.push(resolve); }); await start();');source += '\nexport function testReport(){report("Current watcher active",false)}';await route.fulfill({response,body:source});});
  await p.goto(url);await p.waitForFunction(()=>window.updateReleases.length===1);
  await p.getByRole('button',{name:'Buddy',exact:true}).click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();
  await p.getByRole('link',{name:'Switch profile'}).click();await p.waitForFunction(()=>window.updateReleases.length===2);
  // Complete B before A: A's delayed disposal must not unsubscribe B.
  await p.evaluate(()=>window.updateReleases[1]());await p.getByRole('button',{name:'Check for updates'}).click();await p.evaluate(()=>window.updateReleases[0]());
  for(let i=0;i<3;i++){await p.getByRole('button',{name:'Buddy',exact:true}).click();await p.getByRole('link',{name:'Switch profile'}).click();await p.waitForFunction(n=>window.updateReleases.length===n,i+3);await p.evaluate(()=>window.updateReleases.at(-1)());}
  await p.getByRole('button',{name:'Check for updates'}).click();await p.evaluate(async()=>{const module=await import('./js/app-updates.js');module.testReport();});await p.getByText('Current watcher active',{exact:true}).waitFor();assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);assert.deepEqual(errors,[]);console.log('PASS delayed update ownership / rapid navigation',width);await c.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
