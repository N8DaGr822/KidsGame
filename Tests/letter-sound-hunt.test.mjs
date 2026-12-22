import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../wwwroot/games/letter-sound-hunt/scenes.js',import.meta.url),'utf8');
const {scenes,select,backgrounds}=await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const detectiveSource=(await readFile(new URL('../wwwroot/games/letter-sound-hunt/detective.js',import.meta.url),'utf8')).replace(/^import .*;$/gm,'');
const {detectiveScenes}=await import(`data:text/javascript;base64,${Buffer.from('const scenes='+JSON.stringify(scenes)+';'+detectiveSource).toString('base64')}`);

for(const scene of scenes){
 test(`${scene.letter}: five distinct targets, gentle errors, no duplicate scoring, replay`,()=>{
  const found=new Set(),targets=scene.objects.filter(o=>o.target);
  assert.equal(targets.length,5);assert.ok(scene.objects.filter(o=>!o.target).length>=3);
  assert.equal(new Set(scene.objects.map(o=>o.name)).size,scene.objects.length);
  for(const object of scene.objects){assert.equal(object.name.startsWith(scene.letter.toLowerCase()),object.target);assert.ok(object.art);}
  assert.equal(select(scene,found,scene.objects.find(o=>!o.target).name),'wrong');assert.equal(found.size,0);
  assert.equal(select(scene,found,'missing'),'unknown');
  targets.forEach((o,i)=>{assert.equal(select(scene,found,o.name),i===4?'complete':'correct');assert.equal(select(scene,found,o.name),'duplicate');assert.equal(found.size,i+1);});
  assert.equal(select(scene,new Set(),targets[0].name),'correct');
 });
 test(`${scene.letter}: all object hit areas fit the shared mobile viewBox and do not overlap`,()=>{
  for(const a of scene.objects){assert.ok(a.x>=5&&a.y>=5&&a.x+105<=600&&a.y+105<=500);for(const b of scene.objects){if(a===b)continue;assert.ok(Math.abs(a.x-b.x)>=110||Math.abs(a.y-b.y)>=110,`${a.name}/${b.name} overlap`);}}
 });
}

// Curated opening sounds: spelling alone must never admit /sh/ as /s/.
test('targets have reviewed, unambiguous opening sounds and prompts do not reveal them',()=>{
 const expected={B:['balloons','bear','book','ball','bow'],S:['sun','sandals','sandcastle','sunglasses','starfish'],M:['moon','mushroom','mouse','map','mittens'],P:['pear','pizza','pencil','popcorn','pumpkin'],T:['towel','turtle','table','tree','trophy']};
 for(const scene of scenes){assert.deepEqual(scene.objects.filter(x=>x.target).map(x=>x.name).sort(),expected[scene.letter].sort());assert.ok(!scene.objects.some(x=>x.name===scene.example));}
});

test('actual UI preserves completion and same-letter progress; Next/Replay and Listen work',async()=>{
 const {runInNewContext}=await import('node:vm');
 class Element{
  constructor(){this.children=[];this.attrs={};this.events={};this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};}
  set innerHTML(v){this.html=v;this.children=[];} get innerHTML(){return this.html;}
  setAttribute(k,v){this.attrs[k]=String(v);} addEventListener(k,v){this.events[k]=v;}
  append(el){this.children.push(el);} focus(){this.focused=true;}
  querySelectorAll(){return this.children.filter(el=>el.classes.has('trying'));}
 }
 const elements={};const buttons=scenes.map((_,i)=>Object.assign(new Element(),{dataset:{scene:String(i)}}));const spoken=[];
 const document={getElementById:id=>elements[id]??=new Element(),querySelectorAll:()=>buttons,createElementNS:()=>new Element(),addEventListener(){}};
 const code=(await readFile(new URL('../wwwroot/games/letter-sound-hunt/game.js',import.meta.url),'utf8')).replace(/^import .*;$/gm,'');
 runInNewContext(code,{scenes,select,backgrounds,detectiveScenes,document,window:{addEventListener(){}},createHuntAudio:()=>({play:names=>spoken.push(names.join(",")),stop(){}})});
 const tap=name=>elements.scene.children.find(el=>el.attrs['aria-label']===name).events.click();
 assert.equal(elements.completion.hidden,true);
 assert.match(elements.sound.textContent,/letter B/);tap('cup');assert.equal(elements.count.textContent,'0 of 5 found');assert.equal(spoken.at(-1),'cup,reminder-B');
 tap('ball');buttons[0].onclick();assert.equal(elements.count.textContent,'1 of 5 found');
 elements['detective-mode'].onclick();assert.equal(elements.count.textContent,'0 of 5 found');
 tap('bear');elements['detective-mode'].onclick();assert.equal(elements.count.textContent,'1 of 5 found');
 elements['easy-mode'].onclick();assert.equal(elements.count.textContent,'1 of 5 found');
 assert.equal(elements.scene.children.find(el=>el.attrs['aria-label']==='ball').attrs['aria-pressed'],'true');
 elements['detective-mode'].onclick();assert.equal(elements.count.textContent,'1 of 5 found');
 elements.replay.onclick();assert.equal(elements.count.textContent,'0 of 5 found');
 elements['easy-mode'].onclick();assert.equal(elements.count.textContent,'1 of 5 found');
 elements.next.onclick();assert.equal(elements.count.textContent,'1 of 5 found');
 for(const name of ['bear','book','bow','balloons'])tap(name);
 const victory=elements.feedback.textContent;
 elements.listen.onclick();assert.match(spoken.at(-1),/complete/);
 tap('cake');tap('ball');assert.equal(elements.feedback.textContent,victory);assert.equal(elements.completion.hidden,false);
 elements.next.onclick();assert.match(elements.prompt.textContent,/S s/);assert.equal(elements.count.textContent,'0 of 5 found');assert.equal(elements.completion.hidden,true);assert.ok(elements.listen.focused);
 tap('sun');elements.replay.onclick();assert.match(elements.prompt.textContent,/S s/);assert.equal(elements.count.textContent,'0 of 5 found');
 elements.mute.onclick();assert.equal(elements.mute.textContent,'Sound off');
 elements.listen.onclick();assert.equal(elements.mute.textContent,'Sound on');assert.match(spoken.at(-1),/prompt-S/);
 for(let i=1;i<scenes.length;i++){
  for(const target of scenes[i].objects.filter(o=>o.target))tap(target.name);
  assert.equal(elements.count.textContent,'5 of 5 found');assert.equal(elements.completion.hidden,false);
  elements.next.onclick();assert.ok(elements.prompt.textContent.startsWith(scenes[(i+1)%scenes.length].letter+' '));
  assert.equal(elements.count.textContent,'0 of 5 found');
 }

});

test('exactly five scenes; birthday content, art and placements remain frozen',async()=>{
 assert.deepEqual(scenes.map(s=>s.letter),['B','S','M','P','T']);
 assert.equal(backgrounds.length,5);
 const {createHash}=await import('node:crypto');
 assert.equal(createHash('sha256').update(JSON.stringify(scenes[0])+backgrounds[0]).digest('hex'),'47f767d05228a85a2aa737ade23b324816b86d1897e06c3ec8b3b2b64aaf78c6');
});

for(const scene of detectiveScenes){
 test(`Detective ${scene.letter}: anchored, bounded art and generous non-overlapping regions`,()=>{
  const easy=scenes.find(s=>s.letter===scene.letter);
  assert.equal(scene.objects.length,8);assert.ok(scene.background);
  assert.deepEqual(scene.objects.map(o=>[o.name,o.target,o.art]),easy.objects.map(o=>[o.name,o.target,o.art]));
  const found=new Set();
  for(const a of scene.objects){
   assert.ok(a.x>=5&&a.y>=5&&a.x+105<=600&&a.y+105<=500);
   assert.ok(a.scale>=.8&&a.scale<=1);
   assert.ok(a.foot*a.scale<=100);
   for(const b of scene.objects){if(a!==b)assert.ok(Math.abs(a.x-b.x)>=110||Math.abs(a.y-b.y)>=110,`${a.name}/${b.name}`);}
   assert.equal(select(scene,found,a.name),!a.target?'wrong':found.size===5?'complete':'correct');
  }
  assert.equal(found.size,5);
 });
}


test('local feedback sequence cancels stale object/reminder and stops on exit',async()=>{
 const {createHuntAudio}=await import('../wwwroot/games/letter-sound-hunt/audio.js');const clips=[];
 const audio=createHuntAudio(src=>{const clip={src,currentTime:0,paused:false,play(){return Promise.resolve()},pause(){this.paused=true}};clips.push(clip);return clip;});
 const old=audio.play(['cup','reminder-B']);await Promise.resolve();
 const next=audio.play(['prompt-S']);await Promise.resolve();await old;
 assert.equal(clips[0].paused,true);assert.equal(clips.length,2);assert.match(clips[1].src,/prompt-S/);
 audio.stop();await next;assert.equal(clips[1].paused,true);assert.equal(clips.length,2);
});
