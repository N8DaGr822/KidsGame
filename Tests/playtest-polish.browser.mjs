// Dress Up native wardrobe scroll and accessible touch handle on a real Pages-path publish.
import {createRequire} from 'node:module';
import {readFile,mkdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,extname,relative,isAbsolute,sep} from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const {chromium}=createRequire(import.meta.url)('playwright');
const root=resolve(process.argv[2]||'publish/wwwroot');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{try{let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/KidsGame\//,'');if(!path||path==='games'||path==='admin'||path.startsWith('admin/')||path.startsWith('play/'))path='index.html';const file=resolve(root,path);const rel=relative(root,file);if(rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))throw Error('outside');res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}/KidsGame/`;

let browser;
// Sample the actual rendered stage, not computed CSS: SVG internal fitting can
// letterbox even with background-size:100% 100%. The left edge remains exposed
// with the drawer open. Sky and terrace must paint through both extreme rows.
async function assertStagePaint(p, phase) {
 const stage=p.locator('.du-stage');
 await stage.evaluate(async e=>{const image=new Image();image.src=getComputedStyle(e).backgroundImage.slice(5,-2);await image.decode()});
 await p.locator('.du-castle-shadow').evaluate(e=>e.decode());
 const alignment=await stage.evaluate(e=>{const figure=e.querySelector('.du-base'),shadow=e.querySelector('.du-castle-shadow');const contact=img=>{const b=img.getBoundingClientRect(),scale=Math.min(b.width/img.naturalWidth,b.height/img.naturalHeight);return {x:b.x+b.width/2,y:b.y+b.height/2+(.946-0.5)*img.naturalHeight*scale}};return {figure:contact(figure),shadow:contact(shadow)}});
 assert.ok(Math.abs(alignment.figure.x-alignment.shadow.x)<1&&Math.abs(alignment.figure.y-alignment.shadow.y)<4,'contact shadow must track the fitted figure');
 const pixels=await p.evaluate(async png=>{
  const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
  const x=Math.max(2,Math.floor(image.width*.02));
  return [1,image.height-2].map(y=>Array.from(ctx.getImageData(x,y,1,1).data));
 },(await stage.screenshot()).toString('base64'));
 for(const [i,expected] of [[0,[185,220,239]],[1,[246,232,217]]])
  assert.ok(expected.every((v,c)=>Math.abs(v-pixels[i][c])<=10),`${phase} stage edge ${i} is letterboxed: ${pixels[i]}`);
}

async function touchDrag(cdp,x,y,toX,toY){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(toX-x)*i/8,y:y+(toY-y)*i/8,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
 for(const [width,height] of [[320,568],[360,740],[360,780],[740,360],[1200,800]]){
 const c=await browser.newContext({viewport:{width,height},hasTouch:true});const p=await c.newPage();
 await p.addInitScript(()=>localStorage.setItem('kgl_appdata',JSON.stringify({Profiles:[{Id:'p',Name:'Parent',Type:1},{Id:'k',Name:'Test child',Type:0}],Games:[],ProfileGameAccess:{},PlayHistory:[]})));
 await p.goto(url);await p.getByRole('button',{name:'Parent',exact:true}).click();await p.getByRole('button',{name:'Enter',exact:true}).click();await p.getByRole('link',{name:'Manage games',exact:true}).click();
 for(const name of ['Dress Up','Bath Time']){await p.getByPlaceholder('Search games…').fill(name);await p.getByRole('checkbox',{name:`Allow ${name} for Test child`,exact:true}).check();}
 await p.getByRole('link',{name:'Back to admin'}).click();await p.getByRole('link',{name:'Exit admin',exact:true}).click();await p.getByRole('button',{name:'Test child',exact:true}).click();
 for(const name of ['Bath Time','Dress Up']){
 await p.locator('.game-grid').getByRole('button',{name,exact:true}).click();await p.locator('.game-start-picture img').evaluate(e=>e.decode());
 for(const sel of ['.game-start-play','.game-start-back']){const b=await p.locator(sel).boundingBox();assert.ok(b.y>=0&&b.y+b.height<=height+1&&b.height>=44);}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.screenshot({path:`artifacts/fill-polish-${name.replaceAll(' ','-')}-${width}-${height}.png`});
 if(width===320){const image=p.locator('.game-start-picture img');const original=await image.getAttribute('src');const prior=execFileSync('git',['show',`1c5b6c06d3e53d8b6046970869aa7c2c5527abad:wwwroot/images/game-start/${name==='Dress Up'?'dress-up':'bath-time'}.svg`]).toString('base64');await image.evaluate((e,src)=>{e.src=src;e.style.objectFit='contain'},'data:image/svg+xml;base64,'+prior);await image.evaluate(e=>e.decode());await p.screenshot({path:`artifacts/before-${name.replaceAll(' ','-')}.png`});await image.evaluate((e,src)=>{e.src=src;e.style.objectFit=''},original);await image.evaluate(e=>e.decode());}

 if(name==='Bath Time'){await p.locator('.game-start-back').click();continue;}
 await p.locator('.game-start-play').click();await p.locator('.du-character-btn').filter({hasText:'Blonde Boy'}).click();
 await p.getByRole('button',{name:'Open stickers and drawing tools',exact:true}).click();await p.locator('.du-drawer-tab').filter({hasText:'Scene'}).click();await p.getByRole('button',{name:'Cloud Castle',exact:true}).click();
 const menu=await p.locator('.du-menu-btn').boundingBox(),title=await p.locator('.du-character-title').boundingBox();assert.ok(menu.x>=title.x+title.width-1||menu.y>=title.y+title.height-1);assert.ok(menu.height>=44);
 await assertStagePaint(p,'drawer open');
 await p.screenshot({path:`artifacts/fill-polish-stage-open-${width}-${height}.png`});await p.getByRole('button',{name:'Close stickers and drawing tools',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('.du-drawer').getBoundingClientRect().left>=document.querySelector('.du-play').getBoundingClientRect().right-1);
 assert.equal(await p.locator('.du-stage').evaluate(e=>getComputedStyle(e).backgroundSize),'100% 100%');
 await assertStagePaint(p,'drawer closed');
 await p.screenshot({path:`artifacts/fill-polish-stage-${width}-${height}.png`});
 if(width===320){const stage=p.locator('.du-stage');const prior=await stage.getAttribute('style');await stage.evaluate(async e=>{const image=new Image();image.src='images/dressup/Background3.png';await image.decode();e.style.backgroundImage='url(images/dressup/Background3.png)';e.style.backgroundSize='contain'});await p.screenshot({path:'artifacts/before-stage.png'});await stage.evaluate((e,s)=>e.setAttribute('style',s),prior);}
await p.getByRole('button',{name:'Open dress up menu'}).click();await p.getByRole('button',{name:'Change Character',exact:false}).waitFor();
 }
 console.log('PASS polish entry/cover/stage/menu',width,height);await c.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
