// Parent bulk review: run against a real Pages-path publish: node Tests/critter-cafe.browser.mjs publish/wwwroot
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
const fixture={Profiles:[{Id:'parent',Name:'Test parent',Type:1},{Id:'a',Name:'Alex',Type:0},{Id:'b',Name:'Blair',Type:0}],Games:[
 {Id:'existing',Title:'Review Existing',LaunchTarget:'memory-match'},
 {Id:'new',Title:'Review New',LaunchTarget:'quick-math'},
 {Id:'hidden',Title:'Review Hidden',LaunchTarget:'simon-says',IsCatalogEnabled:false},
 {Id:'slots',Title:'Review Party',LaunchTarget:'slot-machine',MinAge:3},
 {Id:'kept',Title:'Review Manual Kept',LaunchTarget:'manual-kept',MinAge:18},
 {Id:'mature',Title:'Review Mature New',LaunchTarget:'manual-new',MinAge:18}
],ProfileGameAccess:{a:['existing','kept'],b:['hidden','slots']},PlayHistory:[],DailyUsageSeconds:{}};
const access=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess);
const settled=page=>page.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');},null,{timeout:45000});
async function enter(page){await page.goto(url);await settled(page);await page.getByRole('button',{name:'Test parent'}).click();await page.getByRole('button',{name:'Enter',exact:true}).click();await page.locator('.admin-profile-row').filter({hasText:'Alex'}).getByRole('link',{name:'Manage games'}).click();}
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[1100,800]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width===320,hasTouch:width===320});const page=await context.newPage();lastPage=page;const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text());});
  await page.addInitScript(f=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify(f));},fixture);await enter(page);
  const search=page.getByPlaceholder('Search games…');await search.fill('Review');
  const add=page.getByRole('button',{name:'Review adding (1)',exact:true});await add.waitFor();
  for(const title of ['Review Existing','Review New','Review Hidden','Review Party','Review Manual Kept','Review Mature New'])assert.equal(await page.getByRole('checkbox',{name:`Allow ${title} for Alex`,exact:true}).count(),1);
  const initial=await access(page);await add.click();const dialog=page.getByRole('dialog');await dialog.waitFor();assert.match(await dialog.innerText(),/Add games for Alex/);assert.equal(await dialog.locator('li').count(),1);assert.match(await dialog.locator('li').innerText(),/Review New/);
  const cancel=dialog.getByRole('button',{name:'Cancel',exact:true});assert.equal(await cancel.evaluate(e=>e===document.activeElement),true);await page.keyboard.press('Tab');assert.equal(await dialog.getByRole('button',{name:'Confirm adding 1'}).evaluate(e=>e===document.activeElement),true);await page.keyboard.press('Shift+Tab');assert.equal(await cancel.evaluate(e=>e===document.activeElement),true);await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await add.evaluate(e=>e===document.activeElement),true);assert.deepEqual(await access(page),initial);
  // Guard stale reviews even if an event changes the filter while the native dialog is open.
  await add.click();await dialog.waitFor();await search.evaluate(e=>{e.value='Review Existing';e.dispatchEvent(new Event('input',{bubbles:true}));});await dialog.getByRole('button',{name:'Confirm adding 1'}).click();await page.getByRole('status').filter({hasText:'Nothing was changed'}).waitFor();assert.deepEqual(await access(page),initial);
  await search.fill('Review');await add.click();await dialog.waitFor();await mkdir('artifacts',{recursive:true});await page.screenshot({path:`artifacts/access-add-review-${width}.png`});
  await dialog.getByRole('button',{name:'Confirm adding 1'}).evaluate(e=>{e.click();e.click();});await dialog.waitFor({state:'detached'});await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.a.includes('new'));assert.deepEqual((await access(page)).a.slice().sort(),['existing','kept','new']);assert.deepEqual((await access(page)).b,initial.b);assert.equal(await page.getByRole('button',{name:'Review adding (0)'}).isDisabled(),true);assert.match(await page.locator('.bulk-status').innerText(),/Added 1 assignment for Alex/);
  // Existing manual assignment stays; a deliberate new individual assignment is allowed.
  assert.equal(await page.getByRole('checkbox',{name:'Allow Review Manual Kept for Alex'}).isChecked(),true);await page.getByRole('checkbox',{name:'Allow Review Party for Alex'}).check();await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.a.includes('slots'));
  await page.getByRole('button',{name:'Review manual-only assignments (2)'}).click();assert.equal(await page.locator('.access-row').count(),2);await page.getByRole('button',{name:'Review removal (2)'}).click();await dialog.waitFor();assert.match(await dialog.innerText(),/Remove games from Alex/);assert.match(await dialog.innerText(),/manual-only/);await dialog.getByRole('button',{name:'Cancel'}).click();assert.equal((await access(page)).a.includes('slots'),true);
  await page.getByRole('button',{name:'Show all games'}).click();await search.fill('Review New');await page.getByRole('button',{name:'Review removal (1)'}).click();await dialog.waitFor();await dialog.getByRole('button',{name:'Cancel'}).click();assert.equal((await access(page)).a.includes('new'),true);
  await page.getByRole('button',{name:'Review removal (1)'}).click();await dialog.getByRole('button',{name:'Confirm removal 1'}).click();await page.waitForFunction(()=>!JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.a.includes('new'));assert.deepEqual((await access(page)).a.slice().sort(),['existing','kept','slots']);assert.deepEqual((await access(page)).b,initial.b);assert.equal(await page.getByRole('button',{name:'Review removal (0)'}).isDisabled(),true);
  // Re-enable the hidden catalog entry through the existing edit UI: bulk add never granted it.
  await search.fill('Review Hidden');await page.locator('.access-row').getByRole('button',{name:'Edit',exact:true}).click();const edit=page.locator('.pin-modal');await edit.getByRole('checkbox',{name:'Show in game catalog'}).check();await edit.getByRole('button',{name:'Save',exact:true}).click();await edit.waitFor({state:'detached'});assert.equal(await page.getByRole('checkbox',{name:'Allow Review Hidden for Alex'}).isChecked(),false);assert.equal((await access(page)).a.includes('hidden'),false);
  await enter(page);await search.fill('Review');assert.equal(await page.getByRole('checkbox',{name:'Allow Review Party for Alex'}).isChecked(),true);assert.equal(await page.getByRole('checkbox',{name:'Allow Review Manual Kept for Alex'}).isChecked(),true);assert.equal(await page.getByRole('checkbox',{name:'Allow Review Hidden for Alex'}).isChecked(),false);assert.deepEqual((await access(page)).b,initial.b);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);for(const e of await page.locator('.access-row input[type=checkbox]').all()){const b=await e.boundingBox();assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.x+b.width<=width+1);}
  await page.screenshot({path:`artifacts/access-final-${width}.png`,fullPage:true});await search.fill('');const manyAdd=page.getByRole('button',{name:/^Review adding \(/});await manyAdd.click();await dialog.waitFor();assert.ok(await dialog.locator('li').count()>50);for(const item of [dialog.getByRole('heading'),dialog.getByRole('button',{name:'Cancel'}),dialog.getByRole('button',{name:/Confirm adding/})]){const b=await item.boundingBox();assert.ok(b.y>=0&&b.y+b.height<=height,`long review control out of view ${JSON.stringify(b)}`);}await page.screenshot({path:`artifacts/access-many-${width}.png`});await dialog.getByRole('button',{name:'Cancel'}).click();assert.deepEqual(errors,[]);console.log(`PASS parent review ${width}: two children, exact policy/counts, cancel/focus/Escape, stale filter, double-submit, explicit manual choice/removal, hidden re-show and persisted access`);await context.close();
 }
}catch(e){if(lastPage&&!lastPage.isClosed()){await mkdir('artifacts',{recursive:true});await lastPage.screenshot({path:'artifacts/access-failure.png'});console.log(await lastPage.locator('body').innerText());}throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
