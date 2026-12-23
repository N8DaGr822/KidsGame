// Published /KidsGame/ entry regression for audited native game state machines.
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
const sounds={Moooo:'Cow',Woof:'Dog',Meow:'Cat',Ribbit:'Frog',Quack:'Duck',Oink:'Pig',Baa:'Sheep',Neigh:'Horse',Roar:'Lion',Hoot:'Owl',Tweet:'Bird',Buzzzz:'Bee','Cock-a-doodle-doo':'Rooster',Hisss:'Snake',Pawoo:'Elephant'};
let browser,lastPage;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[360,740]]){
  const c=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true});const p=lastPage=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Unhandled exception'))errors.push(m.text())});
  await p.addInitScript(()=>{if(!localStorage.getItem('kgl_appdata'))localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Test parent',Type:1},{Id:'k',Name:'Test child',Type:0},{Id:'s',Name:'Sibling',Type:0}],Games:[],ProfileGameAccess:{k:[],s:[]},PlayHistory:[]}))});
  await p.goto(url);await p.waitForFunction(()=>{const s=document.querySelector('.app-update [role=status]');return s&&!s.textContent.includes('Checking for updates')});
  await p.getByRole('button',{name:/Test parent/}).click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.locator('.admin-profile-row').filter({hasText:'Test child'}).getByRole('link',{name:'Manage games',exact:true}).click();
  const titles=['Copy the Pattern','Animal Sound Guessing','Treasure Hunt','Robot Commands'];
  for(const title of titles){await p.getByPlaceholder('Search games…').fill(title);const row=p.locator('.access-row').filter({hasText:title});await row.getByRole('checkbox').check();await row.locator('select').selectOption('Easy')}
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('kgl_appdata')).ProfileGameAccess.s),[]);
  await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.getByRole('button',{name:'Test child',exact:true}).click();
  const open=async title=>{await p.locator('.game-grid').getByRole('button',{name:title,exact:true}).click();await p.locator('.game-start-play').click()};
  const back=()=>p.getByRole('button',{name:'Exit game',exact:true}).click();
  const records=title=>p.evaluate(title=>{const d=JSON.parse(localStorage.getItem('kgl_appdata')),g=d.Games.find(x=>x.Title===title);return d.PlayHistory.filter(x=>x.GameId===g.Id&&x.Status===0)},title);
  // Observe the displayed answer during Showing. Do not read hidden component state.
  await p.evaluate(()=>{window.patterns=[];new MutationObserver(()=>{const cells=[...document.querySelectorAll('.cp-cell')],lit=cells.flatMap((e,i)=>e.classList.contains('shown')?[i]:[]);if(lit.length&&JSON.stringify(window.patterns.at(-1))!==JSON.stringify(lit))window.patterns.push(lit)}).observe(document.body,{subtree:true,attributes:true,childList:true})});
  await open('Copy the Pattern');await p.locator('.cp-status').filter({hasText:'Tap the tiles'}).waitFor();
  let answer=await p.evaluate(()=>window.patterns.at(-1));assert.equal(answer.length,3);assert.equal(await p.locator('.cp-cell.shown').count(),0);
  assert.equal(await p.locator('.cp-cell[aria-label*="lit tile"]').count(),0);
  await p.evaluate(()=>window.patterns=[]);
  for(const i of answer)await p.locator('.cp-cell').nth(i).tap();
  await p.locator('.cp-status').filter({hasText:'Tap the tiles'}).waitFor();await p.waitForFunction(()=>window.patterns.at(-1)?.length===4);
  assert.match(await p.locator('.cp-game .game-hud').innerText(),/Round 4/);
  answer=await p.evaluate(()=>window.patterns.at(-1));const wrong=[...Array(9).keys()].find(i=>!answer.includes(i));await p.locator('.cp-cell').nth(wrong).tap();await p.getByRole('heading',{name:'Game Over',exact:true}).waitFor();assert.equal((await records('Copy the Pattern')).length,1);assert.equal((await records('Copy the Pattern'))[0].Moves,3);
  await p.getByRole('button',{name:'Play Again',exact:true}).tap();await p.locator('.cp-status').filter({hasText:'Watch closely'}).waitFor();await p.locator('.cp-game .game-hud button').click();
  await p.locator('.cp-setup').waitFor();await p.waitForTimeout(1500); // Exceeds old reveal delay: setup must remain stable.
  assert.equal(await p.locator('.cp-grid').count(),0);await p.getByText('A parent set this to',{exact:false}).waitFor();
  for(const transition of ['wrong','next']){
   await p.evaluate(()=>window.patterns=[]);await p.getByRole('button',{name:'Start Game',exact:true}).click();await p.locator('.cp-status').filter({hasText:'Tap the tiles'}).waitFor();answer=await p.evaluate(()=>window.patterns.at(-1));
   if(transition==='wrong')await p.locator('.cp-cell').nth([...Array(9).keys()].find(i=>!answer.includes(i))).tap();
   else for(const i of answer)await p.locator('.cp-cell').nth(i).tap();
   await p.locator('.cp-game .game-hud button').click();await p.locator('.cp-setup').waitFor();await p.waitForTimeout(1500);assert.equal(await p.locator('.cp-grid').count(),0);
  }
  await back();console.log('PASS pattern answer/reveal separation, correct next round, wrong result, forced Easy, replay and pending Exit',width);

  await open('Animal Sound Guessing');
  for(const expected of [8,7]){
   for(let round=0;round<8;round++){
    await p.waitForFunction(()=>document.querySelectorAll('.as-choice-btn:not(:disabled)').length===3);
    const priorSound=await p.locator('.as-sound-text').textContent();const sound=await p.locator('.as-sound-text').innerText(),name=Object.entries(sounds).find(([soundPrefix])=>sound.includes(soundPrefix))?.[1];assert.ok(name,sound);
    let choice=p.locator('.as-choice-btn').filter({has:p.getByText(name,{exact:true})});
    if(round===7&&expected===7)choice=p.locator('.as-choice-btn').filter({hasNot:p.getByText(name,{exact:true})}).first();
    await choice.tap();
    if(round===7)await p.locator('.as-game .game-result-panel').waitFor();
    else await p.waitForFunction(prior=>document.querySelector('.as-sound-text')?.textContent!==prior,priorSound);
   }
   assert.equal(await p.locator('.as-sound-card').count(),0);assert.equal(await p.locator('.as-game .game-stat-value').textContent(),`${expected}/8`);
   const saved=await records('Animal Sound Guessing');assert.equal(saved.length,expected===8?1:2);assert.equal(saved.at(-1).Moves,expected);
   await p.getByRole('button',{name:'Play Again',exact:true}).tap();
  }
  await p.locator('.as-choice-btn').first().tap();await p.locator('.as-game .game-hud button').click();await p.locator('.as-setup').waitFor();await p.waitForTimeout(1500);assert.equal(await p.locator('.as-sound-card').count(),0);await back();
  console.log('PASS animal eighth correct/wrong result, exactly one record per run, replay and pending Exit',width);

  await open('Treasure Hunt');
  const findTreasure=async()=>{
   const route=[1,2,3,7,6,5,4,8,9,10,11,15,14,13,12];
   for(const idx of route){await p.locator('.th-cell').nth(idx).tap();if((await p.locator('.th-status').textContent()).includes('Treasure found'))return idx}
   assert.fail('Every room visited without finding treasure');
  };
  for(let round=1;round<=3;round++){
   const idx=await findTreasure();assert.equal(await p.locator('.th-cell:not(:disabled)').count(),0);
   assert.match(await p.locator('.th-game .game-hud').innerText(),new RegExp(`Treasure ${round}/3`));
   const moves=await p.locator('.th-game .game-hud').innerText();const adjacent=idx%4?idx-1:idx+1;
   for(const tile of [adjacent,idx]){const el=p.locator('.th-cell').nth(tile);await el.scrollIntoViewIfNeeded();const b=await el.boundingBox();await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)}
   assert.equal(await p.locator('.th-game .game-hud').innerText(),moves);
   if(round<3){await p.locator('.th-status').filter({hasText:'Step into a room'}).waitFor();assert.match(await p.locator('.th-game .game-hud').innerText(),new RegExp(`Treasure ${round+1}/3`))}
   else await p.getByRole('heading',{name:'🏆 All Treasures Found!',exact:true}).waitFor();
  }
  let saved=await records('Treasure Hunt');assert.equal(saved.length,1);assert.match(saved[0].Difficulty,/Found 3\/3/);
  await p.getByRole('button',{name:'Play Again',exact:true}).tap();await findTreasure();await p.locator('.th-game .game-hud button').click();await p.locator('.th-setup').waitFor();await p.waitForTimeout(1100);assert.equal(await p.locator('.th-grid').count(),0);
  saved=await records('Treasure Hunt');assert.equal(saved.length,2);assert.match(saved.at(-1).Difficulty,/Found 1\/3/);await back();
  console.log('PASS three sequential treasure maps, rapid adjacent/return ignored, completed once, partial-found Exit retained',width);

  await open('Robot Commands');
  for(let maze=1;maze<=3;maze++){
   await p.locator('.rc-cmd-btn').first().waitFor();
   const program=await p.locator('.rc-grid').evaluate(grid=>{
    const cells=[...grid.children],n=Math.sqrt(cells.length),robot=cells.findIndex(e=>e.querySelector('.rc-robot')),goal=cells.findIndex(e=>e.classList.contains('goal'));
    const facing=Number(cells[robot].querySelector('.rc-robot').style.transform.match(/\d+/)[0])/90,queue=[[robot,facing,[]]],seen=new Set();
    while(queue.length){const [pos,dir,path]=queue.shift(),key=pos+','+dir;if(seen.has(key))continue;seen.add(key);if(pos===goal)return path;
     queue.push([pos,(dir+3)%4,[...path,'Turn Left']],[pos,(dir+1)%4,[...path,'Turn Right']]);
     const [dr,dc]=[[-1,0],[0,1],[1,0],[0,-1]][dir],r=Math.floor(pos/n)+dr,c=pos%n+dc,next=r*n+c;
     if(r>=0&&r<n&&c>=0&&c<n&&!cells[next].classList.contains('wall'))queue.push([next,dir,[...path,'Forward']]);
    }return null;
   });
   assert.ok(program&&program.length<=16,'Generated Easy maze must be solvable with offered program capacity');
   for(const command of program)await p.locator('.rc-cmd-btn').filter({hasText:command}).tap();
   await p.locator('.rc-run-btn').tap();
   if(maze<3)await p.waitForFunction(next=>document.querySelector('.rc-game .game-hud')?.textContent.includes(`Maze ${next}/3`)&&document.querySelectorAll('.rc-program-step').length===0,maze+1);
   else await p.locator('.rc-game .game-result-panel').waitFor({timeout:20000});
  }
  assert.match(await p.locator('.rc-game .game-result-panel').innerText(),/3\/3 mazes solved/);saved=await records('Robot Commands');assert.equal(saved.length,1);assert.equal(saved[0].Difficulty,'Solved 3/3');
  await p.getByRole('button',{name:'Play Again',exact:true}).tap();await p.locator('.rc-cmd-btn').filter({hasText:'Turn Left'}).tap();await p.locator('.rc-run-btn').tap();await p.locator('.rc-game .game-hud button').click();await p.locator('.rc-setup').waitFor();await p.getByRole('button',{name:'Start Game',exact:true}).click();await p.waitForTimeout(800);assert.match(await p.locator('.rc-game .game-hud').innerText(),/Maze 1\/3/);assert.equal(await p.locator('.rc-program-step').count(),0);
  assert.deepEqual(errors,[]);assert.equal(await p.locator('#blazor-error-ui').isVisible(),false);
  await mkdir('artifacts',{recursive:true});await p.screenshot({path:`artifacts/audit-state-${width}.png`});await c.close();console.log('PASS Robot three genuine programs, 3/3 display/storage, replay, exit during run',width);
 }
}catch(e){if(lastPage&&!lastPage.isClosed()){await mkdir('artifacts',{recursive:true});await lastPage.screenshot({path:'artifacts/audit-state-failure.png'});console.log(await lastPage.locator('body').innerText())}throw e}finally{await browser?.close();await new Promise(r=>server.close(r))}
