export const orders = [
 {critter:'fox', target:5, start:3}, {critter:'bear',target:4,start:1},
 {critter:'raccoon',target:3,start:4}, {critter:'fox',target:2,start:0},
 {critter:'bear',target:5,start:2}, {critter:'raccoon',target:4,start:3}
];
export const count = state => state.slots.filter(Boolean).length;
export function createPlate(start=0){return {slots:Array.from({length:10},(_,i)=>i<start),start,decoration:'plain',served:false};}
export function edit(state,action,index){
 if(action==='add'){const i=state.slots.indexOf(false);if(i<0)return false;state.slots[i]=true;}
 else if(action==='remove'){const i=index??state.slots.lastIndexOf(true);if(i<0||!state.slots[i])return false;state.slots[i]=false;}
 else if(action==='clear')state.slots.fill(false);
 else return false;
 return true;
}
export function serve(state,target){const n=count(state);if(target===null||n===target){state.served=true;return 'happy';}return n<target?'few':'many';}
export function sentence(state){const n=count(state),difference=n-state.start;return difference>=0?`${state.start} + ${difference} = ${n}`:`${state.start} − ${-difference} = ${n}`;}

export const toppings = [
 {id:'butter',name:'Butter'}, {id:'berries',name:'Blueberries'},
 {id:'strawberry',name:'Strawberries'}, {id:'banana',name:'Banana slices'},
 {id:'chocolate',name:'Chocolate chips'}
];
export function decorate(state,id){
 if(!toppings.some(t=>t.id===id))return false;
 state.decoration=state.decoration===id?'plain':id;
 return true;
}
