// Dress Up native wardrobe scroll and accessible touch handle on a real Pages-path publish.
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
async function touchDrag(cdp,x,y,toX,toY){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(toX-x)*i/8,y:y+(toY-y)*i/8,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const width of [320,360]){
  const height=width===320?568:740;
  const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true});const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text());});
  await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Parent',Type:1},{Id:'k',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{},PlayHistory:[]}));});await p.goto(url);
  await p.getByRole('button',{name:'Parent',exact:true}).click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByRole('link',{name:'Manage games',exact:true}).click();await p.getByPlaceholder('Search games…').fill('Dress Up');await p.getByRole('checkbox',{name:'Allow Dress Up for Test child',exact:true}).check();await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.getByRole('button',{name:'Test child',exact:true}).click();await p.locator('.game-grid').getByRole('button',{name:'Dress Up',exact:true}).click();await p.locator('.game-start-play').click();
  await p.locator('.du-character-btn').filter({hasText:'Girl'}).first().click();await p.getByRole('button',{name:'Open stickers and drawing tools',exact:true}).click();await p.getByRole('tab',{name:'Outfits',exact:false}).waitFor();await p.getByText('Emerald Gown',{exact:true}).waitFor();await p.getByText('Sapphire Gown',{exact:true}).waitFor();await p.getByText('Pink Puff Dress',{exact:true}).waitFor();
  const scroll=p.locator('.wardrobe-content'),rail=p.getByRole('scrollbar',{name:'Scroll wardrobe items'}),thumb=p.locator('.wardrobe-thumb');await rail.waitFor();await p.waitForFunction(()=>{const r=document.querySelector('.wardrobe-rail').getBoundingClientRect();return r.x>=0&&r.right<=innerWidth;});
  const track=await rail.boundingBox(),grab=await thumb.boundingBox();assert.ok(track.width>=44&&grab.height>=48);assert.ok(track.x>=0&&track.x+track.width<=width);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const noOverlap=()=>p.locator('.du-tray-item').evaluateAll(es=>{const r=document.querySelector('.wardrobe-rail').getBoundingClientRect();return es.every(e=>e.getBoundingClientRect().right<=r.left);});assert.ok(await noOverlap());
  const cdp=await c.newCDPSession(p);await touchDrag(cdp,grab.x+22,grab.y+grab.height/2,grab.x+22,track.y+track.height-5);await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>300);assert.equal(await p.locator('.du-placed-sticker').count(),0);
  await rail.focus();await p.keyboard.press('Home');await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop===0);await p.keyboard.press('End');await p.waitForFunction(()=>+document.querySelector('.wardrobe-rail').getAttribute('aria-valuenow')>=99);await p.keyboard.press('Home');await p.keyboard.press('Tab');assert.equal(await rail.evaluate(e=>e===document.activeElement),false);
  // Native swipe in the tray's padding remains available; no tile is dragged.
  const box=await scroll.boundingBox();await touchDrag(cdp,box.x+7,box.y+box.height-50,box.x+7,box.y+180);await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>30);assert.equal(await p.locator('.du-placed-sticker').count(),0);
  await rail.focus();await p.keyboard.press('Home');await p.getByText('Emerald Gown',{exact:true}).tap();await p.waitForFunction(()=>document.querySelectorAll('.du-placed-sticker').length===1);
  await p.getByRole('button',{name:'Full screen',exact:true}).click();await p.getByRole('button',{name:'Exit full screen',exact:true}).waitFor();await rail.waitFor();assert.ok(await noOverlap());const fullGrab=await thumb.boundingBox(),fullTrack=await rail.boundingBox();await touchDrag(cdp,fullGrab.x+22,fullGrab.y+fullGrab.height/2,fullGrab.x+22,fullTrack.y+fullTrack.height-5);await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>300);
  await rail.focus();await p.keyboard.press('Home');await p.getByRole('button',{name:'Draw',exact:false}).filter({hasText:'Draw'}).first().click();await p.locator('.du-tool-btn').filter({hasText:'Brush'}).waitFor();
  await p.getByRole('button',{name:'Exit full screen',exact:true}).click();await p.waitForFunction(()=>!document.fullscreenElement);await p.setViewportSize({width:1200,height:1200});await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollHeight<=document.querySelector('.wardrobe-content').clientHeight+1);
  // Geometry can fit before ResizeObserver's scheduled animation frame hides the rail.
  await p.locator('.wardrobe-rail').waitFor({state:'hidden'});
  assert.equal(await p.locator('.wardrobe-rail').evaluate(e=>e.hidden),true);
  assert.equal(await rail.count(),0);
  assert.equal(await scroll.evaluate(e=>e.scrollHeight<=e.clientHeight+1),true);
  await p.setViewportSize({width,height});await p.locator('.du-drawer-tab').filter({hasText:'Stickers'}).click();await rail.waitFor();
  await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollHeight>document.querySelector('.wardrobe-content').clientHeight+1);
  assert.ok(await noOverlap());
  const resizedThumb=await thumb.boundingBox(),resizedRail=await rail.boundingBox();
  await touchDrag(cdp,resizedThumb.x+22,resizedThumb.y+resizedThumb.height/2,resizedThumb.x+22,resizedRail.y+resizedRail.height-5);
  await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>300);
  await rail.focus();await p.keyboard.press('Home');
  await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop===0);
  const resizedContent=await scroll.boundingBox();
  await touchDrag(cdp,resizedContent.x+7,resizedContent.y+resizedContent.height-50,resizedContent.x+7,resizedContent.y+180);
  await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>30);
  await rail.focus();await p.keyboard.press('Home');
  await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/wardrobe-scroll-${width}.png`});await rail.focus();await p.keyboard.press('PageDown');await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>30);await p.screenshot({path:`artifacts/wardrobe-scroll-${width}-items.png`});await p.keyboard.press('Home');
  // Pointer cancel releases capture without affecting outfit state.
  const r=await rail.boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+22,y:r.y+30,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal(await p.locator('.wardrobe-rail.dragging').count(),0);assert.equal(await p.locator('.du-placed-sticker').count(),1);
  await p.locator('.du-drawer-tab').filter({hasText:'Draw'}).click();await p.getByRole('button',{name:'Close stickers and drawing tools',exact:true}).click();await p.waitForFunction(()=>document.querySelector('.du-drawer').getBoundingClientRect().left>=document.querySelector('.du-play').getBoundingClientRect().right-1);const canvas=p.locator('.du-draw-canvas');assert.equal(await canvas.evaluate(e=>e.getContext('2d').getImageData(0,0,e.width,e.height).data.some(v=>v!==0)),false);const cb=await canvas.boundingBox();await touchDrag(cdp,cb.x+cb.width*.25,cb.y+cb.height*.4,cb.x+cb.width*.35,cb.y+cb.height*.5);await p.waitForFunction(()=>{const e=document.querySelector('.du-draw-canvas');return e.getContext('2d').getImageData(0,0,e.width,e.height).data.some(v=>v!==0);});await p.locator('.du-undo-btn').click();await p.waitForFunction(()=>{const e=document.querySelector('.du-draw-canvas');return !e.getContext('2d').getImageData(0,0,e.width,e.height).data.some(v=>v!==0);});assert.equal(await p.locator('.du-drawer').getAttribute('inert')!==null,true);await p.locator('.du-done-btn').click();await p.getByRole('heading',{name:'🎉 All dressed up!'}).waitFor();await p.getByRole('button',{name:'Dress Another',exact:true}).click();await p.locator('.du-character-btn').first().waitFor();await p.getByRole('button',{name:'Exit game',exact:true}).click();await p.getByRole('heading',{name:'Pick a game'}).waitFor();assert.deepEqual(errors,[]);assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);await p.evaluate(async()=>await navigator.serviceWorker.ready);await c.setOffline(true);await p.goto(url);await p.getByRole('button',{name:'Test child',exact:true}).click();await p.locator('.game-grid').getByRole('button',{name:'Dress Up',exact:true}).click();await p.locator('.game-start-play').click();await p.locator('.du-character-btn').filter({hasText:'Girl'}).first().click();await p.getByRole('button',{name:'Open stickers and drawing tools',exact:true}).click();await rail.waitFor();await rail.focus();await p.keyboard.press('End');await p.waitForFunction(()=>document.querySelector('.wardrobe-content').scrollTop>300);assert.deepEqual(errors,[]);assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);console.log('PASS wardrobe',width,'touch thumb, native swipe, keyboard, fullscreen, tile tap, drawing/Undo, no overlap, fit hides control, cancel, Back and offline reopen');await c.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
