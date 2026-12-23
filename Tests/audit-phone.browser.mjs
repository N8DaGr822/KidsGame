// Published child entry, real taps/keyboard, synthetic profiles only.
// NODE_PATH=<playwright1.58.2> node Tests/audit-phone.browser.mjs publish/wwwroot
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,relative,isAbsolute,sep,extname} from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path),rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;
const titles=['Snow Day','Tower Defense','Cat Defense','Dots and Boxes','Shadow Match'];
const settle=p=>p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates');},null,{timeout:45000});
let browser,lastPage;
async function geometry(page,selector,minSize=44){
 const boxes=await page.locator(selector).evaluateAll(es=>es.map(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,name:e.getAttribute('aria-label')};}));
 assert.ok(boxes.length,selector+' exists');
 for(const b of boxes)assert.ok(b.x>=-.5&&b.x+b.w<=page.viewportSize().width+.5&&b.w>=minSize-.5&&b.h>=minSize-.5,selector+': '+JSON.stringify(b));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'page must not overflow horizontally');
 return boxes;
}
async function back(page){await page.getByRole('button',{name:'Exit game',exact:true}).click();await page.getByRole('heading',{name:'Pick a game',exact:true}).waitFor();}
async function enter(page,title){await page.locator('.game-grid').getByRole('button',{name:title,exact:true}).click();await page.locator('.game-start-play').click();}
function contrast(a,b){const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 await mkdir('artifacts',{recursive:true});
 for(const [width,height] of [[320,568],[360,740],[740,360]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true});const page=await context.newPage();lastPage=page;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text());});
  await page.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'parent',Name:'Test parent',Type:1},{Id:'kid',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{kid:[]},PlayHistory:[],DailyUsageSeconds:{}}));});
  await page.goto(url);await settle(page);await page.getByRole('button',{name:'Test parent Parent',exact:true}).click();await page.getByRole('button',{name:'Enter',exact:true}).click();await page.getByRole('link',{name:'Manage games',exact:true}).click();
  for(const title of titles){await page.getByPlaceholder('Search games…').fill(title);const row=page.locator('.access-row').filter({hasText:title});await row.getByRole('checkbox',{name:`Allow ${title} for Test child`,exact:true}).check();if(await row.locator('select').count())await row.locator('select').selectOption('Easy');}
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.kid.length===5);
  await page.getByRole('link',{name:'Back to admin'}).click();await page.getByRole('link',{name:'Exit admin',exact:true}).click();await settle(page);await page.getByRole('button',{name:'Test child',exact:true}).click();
  await enter(page,'Snow Day');await page.locator('.sno-mound').first().waitFor();await geometry(page,'.sno-mound');
  const scene=await page.locator('.sno-scene').boundingBox(),mounds=await geometry(page,'.sno-mound');assert.equal(mounds.length,5);assert.ok(mounds.every(b=>b.x>=scene.x&&b.x+b.w<=scene.x+scene.width+.5),'every mound stays inside painted scene: '+JSON.stringify({scene,mounds}));
  for(let i=0;i<5;i++){const mound=page.locator('.sno-mound').nth(i);await mound.tap();await page.waitForFunction(i=>document.querySelectorAll('.sno-mound')[i].getAttribute('aria-pressed')==='true',i);assert.equal(await mound.getAttribute('aria-pressed'),'true');}
  await page.getByRole('button',{name:'Cover leaf',exact:true}).tap();await page.getByRole('button',{name:'Reveal snow mound 5',exact:true}).waitFor();await page.getByRole('button',{name:'Start snow',exact:true}).tap();await page.getByRole('button',{name:'Stop snow',exact:true}).waitFor();await page.screenshot({path:`artifacts/audit-snow-${width}.png`});await back(page);
  for(const title of ['Tower Defense','Cat Defense']){
   await enter(page,title);await page.locator('.td-board').waitFor();await geometry(page,'.td-board',24);await geometry(page,'.td-palette-btn',44);await geometry(page,'.td-cell',24);
   await page.locator('.td-palette-btn').first().tap();
   const cell=page.getByRole('button',{name:/^Build at row \d+, column 12$/}).first();await cell.tap();await page.locator('.td-cell.occupied').waitFor();assert.equal(await page.locator('.td-cell.occupied').count(),1);
   await page.locator('.td-cell.occupied').focus();await page.keyboard.press('Enter');await page.locator('.td-tower-panel').waitFor();await geometry(page,'.td-panel-btn',44);await page.getByRole('button',{name:'Close',exact:true}).click();await page.screenshot({path:`artifacts/audit-${title.replaceAll(' ','-')}-${width}.png`});await back(page);
  }
  await enter(page,'Dots and Boxes');await page.locator('.db-edge').first().waitFor();const edges=await geometry(page,'.db-edge',32);
  assert.ok(edges.every(e=>/^Horizontal line|^Vertical line/.test(e.name||'')),'all edges have position/orientation names');
  for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){const a=edges[i],b=edges[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<.5||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<.5,'edge touch targets must not overlap at crossings');}
  const first=page.locator('.db-edge:enabled').first();await first.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');assert.equal(await first.evaluate(e=>e.matches(':focus-visible')),true);await page.keyboard.press('Space');await page.locator('.db-edge.claimed').first().waitFor();
  // Leave during the real CPU delay, then prove its old turn cannot reach replay.
  await page.locator('.db-game .game-hud').getByRole('button',{name:'← Exit',exact:true}).click();
  await page.locator('.db-game').getByRole('button',{name:'Start Game',exact:true}).click();
  assert.equal(await page.locator('.db-edge.claimed').count(),0);
  await page.waitForTimeout(650); // Cross the old 500ms callback deadline, not a readiness wait.
  assert.equal(await page.locator('.db-edge.claimed').count(),0,'old CPU cannot play in replay');
  await page.locator('.db-edge:enabled').first().tap();
  let moves=1;
  while(!(await page.locator('.db-game .game-result-overlay').count())){
   await page.waitForFunction(()=>document.querySelector('.db-game .game-result-overlay')||document.querySelector('.db-edge:not(:disabled)'));
   if(await page.locator('.db-game .game-result-overlay').count())break;
   assert.ok(moves++<25,'finite board must finish');await page.locator('.db-edge:enabled').first().tap();
  }
  await page.locator('.db-game .game-result-panel').waitFor();assert.equal(await page.locator('.db-edge:not(.claimed)').count(),0);
  const scores=await page.locator('.db-game .game-stat').allTextContents();assert.equal(scores.map(s=>Number(s.match(/\d+/)[0])).reduce((a,b)=>a+b,0),9);
  await page.screenshot({path:`artifacts/audit-dots-complete-${width}.png`});await page.getByRole('button',{name:'Play Again',exact:true}).click();assert.equal(await page.locator('.db-edge.claimed').count(),0);await back(page);
  await enter(page,'Shadow Match');await page.locator('.sm-choice').first().waitFor();await geometry(page,'.sm-choice');
  const colors=await page.evaluate(()=>{const rgb=s=>s.match(/[\d.]+/g).slice(0,3).map(Number);return {shadow:rgb(getComputedStyle(document.querySelector('.sm-shadow')).backgroundColor),back:rgb(getComputedStyle(document.querySelector('.sm-target')).backgroundColor),choice:rgb(getComputedStyle(document.querySelector('.sm-choice-shape')).backgroundColor),card:rgb(getComputedStyle(document.querySelector('.sm-choice')).backgroundColor)};});
  assert.ok(contrast(colors.shadow,colors.back)>=3,'silhouette contrast');assert.ok(contrast(colors.choice,colors.card)>=3,'choice shape contrast');
  const oldTarget=(await page.locator('.sm-target').getAttribute('aria-label')).replace('Shadow: ','');
  const wrong=page.locator('.sm-choice');
  for(let i=0;i<await wrong.count();i++)if(await wrong.nth(i).getAttribute('aria-label')!==oldTarget){await wrong.nth(i).tap();break;}
  await page.getByText("So close - here's the match!",{exact:true}).waitFor();
  await page.locator('.sm-game .game-hud').getByRole('button',{name:'← Exit',exact:true}).click();
  await page.locator('.sm-game').getByRole('button',{name:'Start Game',exact:true}).click();
  await page.waitForTimeout(1150); // Cross the discarded answer's 1000ms transition deadline.
  await page.getByText('Round 1/8',{exact:true}).waitFor();
  assert.equal(await page.locator('.sm-choice:enabled').count(),3,'new round remains answerable');
  for(let round=1;round<=8;round++){
   await page.getByText(`Round ${round}/8`,{exact:true}).waitFor();const shape=(await page.locator('.sm-target').getAttribute('aria-label')).replace('Shadow: ','');const choice=page.locator('.sm-choices').getByRole('button',{name:shape,exact:true});
   if(round===1){await choice.focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');assert.equal(await choice.evaluate(e=>e.matches(':focus-visible')),true);await page.keyboard.press('Enter');}else await choice.tap();
   if(round<8)await page.getByText(`Round ${round+1}/8`,{exact:true}).waitFor();
  }
  await page.locator('.sm-game .game-result-panel').waitFor();assert.equal(await page.locator('.sm-game .game-stat-value').first().textContent(),'8/8');
  await page.waitForFunction(()=>{const d=JSON.parse(localStorage.getItem('kgl_appdata')),g=d.Games.find(g=>g.Title==='Shadow Match');return d.PlayHistory.filter(h=>h.GameId===g.Id&&h.Status===0&&h.Moves===8).length===1;});
  await page.screenshot({path:`artifacts/audit-shadow-complete-${width}.png`});await page.getByRole('button',{name:'Play Again',exact:true}).click();await page.getByText('Round 1/8',{exact:true}).waitFor();await back(page);
  assert.deepEqual(errors,[]);assert.equal(await page.locator('#blazor-error-ui').isVisible(),false);console.log('PASS audit phone',width,height,'parent assignment, Snow five targets, both defense rightmost cells, Dots non-overlap/keyboard/complete/replay, Shadow contrast/names/8-of-8/replay');await context.close();
 }
}catch(error){if(lastPage&&!lastPage.isClosed()){await lastPage.screenshot({path:'artifacts/audit-phone-failure.png',fullPage:true});console.log(await lastPage.locator('body').innerText());}throw error;}
finally{await browser?.close();await new Promise(r=>server.close(r));}
