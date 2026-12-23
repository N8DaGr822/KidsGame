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
let browser,lastPage;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[360,740],[740,360],[1000,800]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<1000,hasTouch:width<1000,reducedMotion:width===360?'reduce':'no-preference'});
  const page=await context.newPage();lastPage=page;const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'parent',Name:'Test parent',Type:1},{Id:'kid',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{kid:[]},PlayHistory:[],DailyUsageSeconds:{}}));});
  const settle=()=>page.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');},null,{timeout:45000});
  await page.goto(url);await settle();await page.getByRole('button',{name:'Test parent'}).click();await page.getByRole('button',{name:'Enter',exact:true}).click();await page.getByRole('link',{name:'Manage games',exact:true}).click();await page.getByPlaceholder('Search games…').fill('Critter Café');const row=page.locator('.access-row').filter({hasText:'Critter Café'});assert.equal(await row.count(),1);assert.equal(await row.getByRole('checkbox').isChecked(),false);await row.getByRole('checkbox').check();await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata')),g=d.Games.find(g=>g.Title==='Critter Café');return d.ProfileGameAccess.kid.includes(g.Id);});
  await page.getByRole('link',{name:'Back to admin'}).click();await page.getByRole('link',{name:'Exit admin',exact:true}).click();await settle();await page.getByRole('button',{name:'Test child'}).click();await page.locator('.game-grid').getByRole('button',{name:'Critter Café',exact:true}).click();await page.locator('.game-start-play').click();
  const f=page.frameLocator('iframe[title="Critter Café"]');await f.locator('.pancake').nth(9).waitFor({state:'attached'});await f.getByText('3 pancakes. Add or remove, then serve.',{exact:true}).waitFor();
  const tap=async selector=>{if(width<1000)await f.locator(selector).tap();else await f.locator(selector).click();};
  const number=async n=>assert.equal(await f.locator('#count').textContent(),String(n));
  await number(3);assert.equal(await f.locator('#target').textContent(),'5');assert.equal(await f.locator('.pancake:not(.empty)').count(),3);assert.equal(await f.locator('#feedback b').count(),0);assert.equal(await f.locator('#next').isDisabled(),true);
  // Core café controls are on the first screen, not hidden below an internal scroll.
  for(const selector of ['#orders','#free','#plate','#add','#remove','#serve','#butter','#berries','#strawberry','#banana','#chocolate','#clear','#next']){const b=await f.locator(selector).boundingBox();assert.ok(b.x>=0&&b.x+b.width<=width+1&&b.y>=0&&b.y+b.height<=height+1,`${selector} outside ${width}x${height}: ${JSON.stringify(b)}`);}
  assert.equal(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await mkdir('artifacts',{recursive:true});await page.screenshot({path:`artifacts/cafe-opening-${width}.png`,fullPage:true});
  const toppingNames={butter:'Butter',berries:'Blueberries',strawberry:'Strawberries',banana:'Banana slices',chocolate:'Chocolate chips'};
  async function toppingsCheck(){
   const before=await f.locator('#count').textContent();
   for(const [id,name] of Object.entries(toppingNames)){
    const button=f.getByRole('button',{name,exact:true});const box=await button.boundingBox();assert.ok(box.width>=44&&box.height>=44);
    await tap('#'+id);assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await f.locator('.topping[aria-pressed=true]').count(),1);
    assert.equal(await f.locator('#plate [data-topping="'+id+'"]').count(),Number(before));
    assert.equal(await f.locator('#count').textContent(),before);assert.equal(await button.locator('.topping-check').isVisible(),true);
    await tap('#'+id);assert.equal(await button.getAttribute('aria-pressed'),'false');assert.equal(await f.locator('#plate [data-topping]').count(),0);
   }
  }
  async function zoomCheck(label){
   if(width!==320&&width!==740)return;
   // CSS zoom is a reflow probe, not a claim about physical pinch zoom.
   await f.locator('body').evaluate(el=>el.style.zoom='200%');
   assert.equal(await f.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'200% zoom must not overflow horizontally');
   assert.equal(await f.locator('.tools').evaluate(el=>[...el.querySelectorAll('button')].every(button=>{
    const box=button.getBoundingClientRect();const range=document.createRange();range.selectNodeContents(button);
    return [...range.getClientRects()].every(r=>r.left>=box.left-.5&&r.right<=box.right+.5);
   })),true,'zoomed tool content stays within its own button');
   for(const selector of ['#add','#remove','#serve','.topping','#clear','#next']){
    for(const button of await f.locator(selector).all()){
     await button.scrollIntoViewIfNeeded();
     const box=await button.boundingBox();assert.ok(box.width>=44&&box.height>=44);
     assert.ok(box.x>=-.5&&box.x+box.width<=width+.5,'zoomed control must remain horizontally reachable');
    }
   }
   await page.screenshot({path:`artifacts/cafe-zoom-${label}-${width}.png`,fullPage:true});
   if(label==='served'){
   await f.locator('#butter').click();assert.equal(await f.locator('#butter').getAttribute('aria-pressed'),'true');await number(5);
   await f.locator('#butter').click();assert.equal(await f.locator('#butter').getAttribute('aria-pressed'),'false');
   }
   await f.locator('body').evaluate(el=>{el.style.zoom='';window.scrollTo(0,0);});
  }
  await zoomCheck('initial');
  await toppingsCheck();
  const initial=await f.locator('.pancake').nth(2).boundingBox();
  await tap('#serve');assert.match(await f.locator('#feedback').innerText(),/Add some more/);await number(3);
  for(let i=0;i<3;i++)await tap('#add');await number(6);await tap('#serve');assert.match(await f.locator('#feedback').innerText(),/Take some off/);assert.equal(await f.locator('#next').isDisabled(),true);await zoomCheck('too-many');
  await tap('#remove');await number(5);assert.deepEqual(await f.locator('.pancake').nth(2).boundingBox(),initial);await tap('#serve');assert.equal(await f.locator('#feedback b').textContent(),'3 + 2 = 5');assert.equal(await f.locator('#next').isDisabled(),false);
  const motion=await f.locator('#friend').evaluate(el=>el.getAnimations({subtree:true}).length);assert.equal(motion>0,width!==360);
  await tap('#serve');await number(5);assert.equal(await f.locator('#target').textContent(),'5');
  await page.screenshot({path:`artifacts/cafe-fox-served-${width}.png`,fullPage:true});
  await zoomCheck('served');

  await tap('#next');assert.equal(await f.locator('#friend').getAttribute('aria-label'),'Bear, your customer');await number(1);assert.equal(await f.locator('#feedback b').count(),0);await zoomCheck('new-order');for(let i=0;i<3;i++)await tap('#add');await tap('#serve');assert.match(await f.locator('#feedback').innerText(),/belly rub/);await page.screenshot({path:`artifacts/cafe-bear-${width}.png`,fullPage:true});
  await tap('#next');await number(4);const slot3=await f.locator('.pancake').nth(2).boundingBox();await tap('.pancake:nth-child(1)');await number(3);assert.deepEqual(await f.locator('.pancake').nth(2).boundingBox(),slot3);await tap('#serve');assert.equal(await f.locator('#feedback b').textContent(),'4 − 1 = 3');assert.match(await f.locator('#feedback').innerText(),/Raccoon peeks/);await page.screenshot({path:`artifacts/cafe-raccoon-${width}.png`,fullPage:true});
  // Preserve the fulfilled order across free play, with independent plates and toppings.
  await tap('#free');await number(0);await f.locator('#add').focus();await page.keyboard.press('Enter');await number(1);await toppingsCheck();await f.locator('#berries').focus();await page.keyboard.press('Space');assert.equal(await f.locator('#berries').getAttribute('aria-pressed'),'true');
  await tap('#orders');await number(3);assert.equal(await f.locator('#next').isDisabled(),false);await tap('#free');await number(1);assert.equal(await f.locator('#berries').getAttribute('aria-pressed'),'true');
  if(width<1000){const b=await f.locator('#add').boundingBox(),cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await number(1);await cdp.detach();}
  for(let i=0;i<9;i++)await tap('#add');await number(10);assert.equal(await f.locator('#add').isDisabled(),true);await tap('#serve');assert.equal(await f.locator('#feedback b').count(),0);await page.screenshot({path:`artifacts/cafe-free-${width}.png`,fullPage:true});
  await tap('#clear');await number(0);assert.equal(await f.locator('#berries').getAttribute('aria-pressed'),'true');await tap('#add');assert.equal(await f.locator('#plate [data-topping=berries]').count(),1);await tap('#remove');await number(0);await tap('#serve');assert.match(await f.locator('#feedback').innerText(),/pretend feast/);await tap('#next');assert.equal(await f.locator('#friend').getAttribute('aria-label'),'Bear, your customer');
  await tap('#orders');await number(3);await tap('#next');await number(0);assert.equal(await f.locator('#target').textContent(),'2');
  for(const [target,start] of [[2,0],[5,2],[4,3]]){assert.equal(await f.locator('#target').textContent(),String(target));await number(start);for(let i=start;i<target;i++)await tap('#add');await tap('#serve');assert.equal(await f.locator('#next').isDisabled(),false);await tap('#next');}await number(3);assert.equal(await f.locator('#target').textContent(),'5');
  await f.locator('#orders').focus();await page.keyboard.press('Tab');assert.equal(await f.locator('#free').evaluate(el=>el===document.activeElement),true);await page.keyboard.press('Shift+Tab');assert.equal(await f.locator('#orders').evaluate(el=>el===document.activeElement),true);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});await context.setOffline(true);await page.goto(url);await settle();await page.getByRole('button',{name:'Test child'}).click();await page.locator('.game-grid').getByRole('button',{name:'Critter Café',exact:true}).click();await page.locator('.game-start-play').click();await f.locator('.pancake').nth(9).waitFor({state:'attached'});await f.getByText('3 pancakes. Add or remove, then serve.',{exact:true}).waitFor();await number(3);await toppingsCheck();await tap('#add');await tap('#add');await tap('#serve');assert.equal(await f.locator('#feedback b').textContent(),'3 + 2 = 5');assert.equal(await f.locator('#friend svg').count(),1);
  assert.deepEqual(errors,[]);console.log(`PASS café parent assignment / child launcher, both modes, exact 5/3 order, retries / subtraction, three reactions, keyboard, touch cancel, ${width}x${height}, ${width===360?'reduced':'normal'} motion, offline reopen`);await context.close();
 }
}catch(error){if(lastPage&&!lastPage.isClosed()){await mkdir('artifacts',{recursive:true});await lastPage.screenshot({path:'artifacts/cafe-failure.png',fullPage:true});console.log(await lastPage.locator('body').innerText());}throw error;}finally{await browser?.close();await new Promise(r=>server.close(r));}
