import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {runInNewContext} from 'node:vm';
const source=await readFile(new URL('../wwwroot/js/interop.js',import.meta.url),'utf8');
test('mining input suppresses movement only and releases on window blur; Tab remains native',()=>{
 const handlers={},root={scrollIntoView(){},addEventListener:(name,fn)=>handlers[name]=fn};let blurred=0,aborted=0;
 const field={closest:()=>root,dispatchEvent:()=>blurred++};const window={addEventListener:(name,fn,options)=>{assert.notEqual(options.capture,true);handlers['window'+name]=fn;}};
 const document={addEventListener:(name,fn)=>handlers['doc'+name]=fn,hidden:true};
 const ctx={window,document,WeakMap,AbortController:class{signal={};abort(){aborted++;}},FocusEvent:class{}};
 runInNewContext(source.slice(source.indexOf('const miningInputs')).replaceAll('export ',''),ctx);
 ctx.configureMiningInput(field);ctx.configureMiningInput(field);
 for(const key of ['Tab','Shift','Escape']){let blocked=false;handlers.keydown({target:field,key,preventDefault(){blocked=true;}});assert.equal(blocked,false);}
 for(const key of ['ArrowUp','w','6']){let blocked=false;handlers.keydown({target:field,key,preventDefault(){blocked=true;}});assert.equal(blocked,true);}
 handlers.windowblur();handlers.docvisibilitychange();assert.equal(blurred,2);ctx.releaseMiningInput(field);assert.equal(aborted,1);
});
