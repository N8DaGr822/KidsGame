const wrap=(content,box='0 0 120 100')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true" focusable="false">${content}</svg>`;
export function pancake(decoration='plain',stack=false){
 const cake=`<ellipse cx="60" cy="67" rx="48" ry="21" fill="#9c4e28"/><path d="M12 59v8c0 27 96 27 96 0v-8" fill="#e5a34e"/><ellipse cx="60" cy="58" rx="48" ry="21" fill="#ffcf75" stroke="#a36332" stroke-width="3"/><ellipse cx="60" cy="56" rx="36" ry="13" fill="#edac57"/><path d="M34 51q18-10 42-2" fill="none" stroke="#ffe0a0" stroke-width="4" stroke-linecap="round"/>`;
 const topping=toppingArt(decoration);
 return wrap(`${stack?`<g transform="translate(0 9)">${cake}</g><g transform="translate(0 -4)">${cake}</g>`:''}<g transform="translate(0 ${stack?-17:-8})">${cake}${topping}</g>`);
}
export function critter(kind){
 const common='<g fill="#372f32"><ellipse cx="70" cy="75" rx="4" ry="6"/><ellipse cx="110" cy="75" rx="4" ry="6"/><path d="M84 88q6-5 12 0l-6 5z"/></g><path d="M78 98q12 12 24 0" stroke="#513938" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#e7977f" opacity=".6"><ellipse cx="59" cy="87" rx="8" ry="4"/><ellipse cx="122" cy="87" rx="8" ry="4"/></g>';
 let body='';
 if(kind==='fox')body='<path d="M47 155q-9-40 14-52h60q24 12 12 52" fill="#c46c41"/><path d="M69 153v-43h42v43" fill="#f7e3ba"/><g class="ears"><path d="m41 62 4-54 39 33M96 39l40-31 4 55" fill="#d87d47" stroke="#864d34" stroke-width="4"/><path d="m50 49 2-26 20 22m38 0 20-22 1 27" fill="#edb291"/></g><path d="M39 57q51-48 103 0l-9 44-43 20-43-20z" fill="#e18b50"/><path d="m43 75 37 13 10 22 10-22 37-13-7 26-40 20-40-20z" fill="#fff0d5"/>';
 if(kind==='bear')body='<ellipse cx="90" cy="137" rx="50" ry="46" fill="#987251"/><ellipse cx="90" cy="141" rx="30" ry="32" fill="#d8b681"/><circle cx="45" cy="40" r="22" fill="#987251"/><circle cx="135" cy="40" r="22" fill="#987251"/><g fill="#d8b681"><circle cx="45" cy="40" r="12"/><circle cx="135" cy="40" r="12"/></g><rect x="41" y="35" width="98" height="86" rx="40" fill="#a58159"/><ellipse cx="90" cy="91" rx="28" ry="24" fill="#ecd3a6"/><path class="paw" d="M126 124q-18-7-29 8q-4 12 11 14l25-5" fill="#987251" stroke="#70523e" stroke-width="3"/>';
 if(kind==='raccoon')body='<path d="M42 153q2-43 28-49h40q29 5 30 49" fill="#858c91"/><path d="M53 62 42 17q32-3 36 25m25 0q11-24 35-25l-11 46" fill="#7b858b" stroke="#48555d" stroke-width="4"/><path d="M41 60q49-49 98 0l-5 43-44 21-44-21z" fill="#a4aeb2"/><path d="M41 65q21-15 49 5q27-20 49-5l-6 27-43 2-43-2z" fill="#46535f"/><path d="m69 92 21-12 21 12-21 24z" fill="#f0ece1"/><path d="M43 142q-36-13-27-44" fill="none" stroke="#7c888e" stroke-width="16"/><path d="m17 107 8 3m-3 15 10-2" stroke="#42525e" stroke-width="9"/>';
 return wrap(`<g class="friend ${kind}">${body}${common}<path d="m69 116 21 9 21-9v42H69z" fill="#517d71"/><path d="M78 132h24v15H78z" fill="#cce0bc"/></g>`,'0 0 180 165');
}
export const bell=wrap('<path d="M25 72h70M34 66q0-34 26-34t26 34z" fill="#efbd50" stroke="#865839" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="26" r="7" fill="#865839"/><path d="M48 80h24" stroke="#865839" stroke-width="6" stroke-linecap="round"/>');

// Shared ingredient silhouettes: the tray and served pancakes depict the same topping.
export function toppingArt(id){
 const shapes={
 butter:'<path d="M42 43L68 39L80 48L53 54Z" fill="#fff19a" stroke="#956d27" stroke-width="2"/><path d="M42 43V53L53 63L80 57V48L53 54Z" fill="#e9bf53" stroke="#956d27" stroke-width="2"/>',
 berries:'<g fill="#526eae" stroke="#263d71" stroke-width="2"><circle cx="45" cy="51" r="10"/><circle cx="66" cy="58" r="10"/><circle cx="77" cy="40" r="10"/></g><g fill="none" stroke="#c3d3ec" stroke-width="2"><path d="m40 48 5 2 3-5m13 10 5 2 3-5m3-14 5 2 3-5"/></g>',
 strawberry:'<path d="M42 38Q30 44 43 61L56 72Q72 65 78 48Q81 31 65 34L55 38Z" fill="#d84a51" stroke="#8f2939" stroke-width="2"/><path d="m40 37 14 3 8-13 1 13 15-3-10 9-13-2-10 5Z" fill="#47734d"/><g fill="#fff0ab"><ellipse cx="44" cy="49" rx="2" ry="3"/><ellipse cx="58" cy="51" rx="2" ry="3"/><ellipse cx="69" cy="49" rx="2" ry="3"/><ellipse cx="54" cy="63" rx="2" ry="3"/></g>',
 banana:'<g fill="#ffed9d" stroke="#a9833e" stroke-width="2"><ellipse cx="44" cy="53" rx="13" ry="11"/><ellipse cx="69" cy="58" rx="13" ry="11"/><ellipse cx="70" cy="35" rx="13" ry="11"/></g><g fill="none" stroke="#c5a164" stroke-width="2"><path d="m40 49 4 5 5-5m-5 5v4m21-4 4 5 5-5m-5 5v4m-4-32 4 5 5-5m-5 5v4"/></g>',
 chocolate:'<g fill="#684238" stroke="#3f2925" stroke-width="2"><path d="M36 58Q35 50 45 39Q48 51 56 57Q48 65 36 58ZM61 65Q60 56 70 45Q73 57 81 64Q73 71 61 65ZM61 40Q60 31 70 23Q73 33 81 40Q72 47 61 40Z"/></g><path d="m42 53 3-5m22 10 3-5m-3-19 3-4" stroke="#b28b6b" stroke-width="2" stroke-linecap="round"/>'
 };
 return shapes[id]?`<g data-topping="${id}">${shapes[id]}</g>`:'';
}
export const toppingIcon=id=>wrap(toppingArt(id),'20 15 80 65');
