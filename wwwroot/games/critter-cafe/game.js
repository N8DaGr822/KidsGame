import {orders,createPlate,count,edit,serve,sentence} from './round.js';
import {pancake,critter,bell} from './art.js';
const $=id=>document.getElementById(id);
let mode='orders',orderIndex=0,freeIndex=0;
let orderPlate=createPlate(orders[0].start),freePlate=createPlate();
const names={fox:'Fox',bear:'Bear',raccoon:'Raccoon'};
const reactions={fox:'Fox’s ears perk up. Yum!',bear:'Bear gives a happy belly rub.',raccoon:'Raccoon peeks up. A tasty surprise!'};
const state=()=>mode==='orders'?orderPlate:freePlate;
const kind=()=>mode==='orders'?orders[orderIndex].critter:['fox','bear','raccoon'][freeIndex%3];
const slots=Array.from({length:10},(_,i)=>{const b=document.createElement('button');b.className='pancake';b.addEventListener('click',()=>change('remove',i));$('plate').append(b);return b;});
$('stack').innerHTML=pancake('butter',true);$('bell').innerHTML=bell;
function message(text,equation=''){const status=$('feedback');status.replaceChildren(document.createTextNode(text));if(equation){const b=document.createElement('b');b.textContent=equation;status.append(b);}}
function render(){
 const s=state(),n=count(s),order=orders[orderIndex];
 $('count').textContent=n;$('plate').setAttribute('aria-label',`Plate with ${n} pancake${n===1?'':'s'}`);
 slots.forEach((b,i)=>{b.classList.toggle('empty',!s.slots[i]);b.disabled=!s.slots[i];b.setAttribute('aria-label',`Remove pancake ${i+1}`);b.innerHTML=s.slots[i]?pancake(s.decoration):'';});
 $('add').disabled=n===10;$('remove').disabled=n===0;$('clear').disabled=n===0;
 $('orders').setAttribute('aria-pressed',mode==='orders');$('free').setAttribute('aria-pressed',mode==='free');
 $('butter').setAttribute('aria-pressed',s.decoration==='butter');$('berries').setAttribute('aria-pressed',s.decoration==='berries');
 $('customer').textContent=mode==='orders'?`${names[kind()]} would like`:`${names[kind()]} is visiting`;
 $('target').textContent=mode==='orders'?order.target:'Any';
 $('target-pictures').innerHTML=mode==='orders'?Array.from({length:order.target},()=>pancake()).join(''):'';
 $('friend').setAttribute('aria-label',`${names[kind()]}, your customer`);
 $('next').disabled=mode==='orders'&&!s.served;$('next').textContent=mode==='orders'?'Next customer →':'Next friend →';
}
function greet(){ $('friend').classList.remove('happy');$('friend').innerHTML=critter(kind());render();message(mode==='orders'?`${count(state())} pancakes. Add or remove, then serve.`:'Make a plate your way. Tap a pancake to remove it.');}
function change(action,index){
 const active=document.activeElement;
 if(!edit(state(),action,index))return;
 $('friend').classList.remove('happy');render();message(`${count(state())} on your plate. ${mode==='orders'?'Ring the bell when ready.':'Ready for a taste?'}`);
 // Removing a focused pancake must not strand keyboard focus on an invisible slot.
 if(slots.includes(active)&&active.disabled)$('add').focus();
}
$('add').onclick=()=>change('add');$('remove').onclick=()=>change('remove');$('clear').onclick=()=>change('clear');
for(const decoration of ['butter','berries'])$(decoration).onclick=()=>{const s=state();s.decoration=s.decoration===decoration?'plain':decoration;render();message(s.decoration==='plain'?'Plain pancakes, coming up!':`${decoration==='butter'?'Butter':'Berries'} on top!`);};
for(const nextMode of ['orders','free'])$(nextMode).onclick=()=>{if(mode===nextMode)return;mode=nextMode;greet();};
$('serve').onclick=()=>{
 const s=state(),target=mode==='orders'?orders[orderIndex].target:null,result=serve(s,target);
 $('friend').classList.remove('happy');
 if(result==='happy'){void $('friend').offsetWidth;$('friend').classList.add('happy');message(mode==='free'?count(s)?reactions[kind()]:`${names[kind()]} enjoys a pretend feast!`:reactions[kind()],mode==='orders'?sentence(s):'');}
 else message(result==='few'?`${names[kind()]} would like ${target}. There are ${count(s)}. Add some more and ring again.`:`${names[kind()]} would like ${target}. There are ${count(s)}. Take some off and ring again.`);
 render();
};
$('next').onclick=()=>{if(mode==='orders'){if(!orderPlate.served)return;orderIndex=(orderIndex+1)%orders.length;orderPlate=createPlate(orders[orderIndex].start);}else {freeIndex++;freePlate=createPlate();}greet();};
greet();
