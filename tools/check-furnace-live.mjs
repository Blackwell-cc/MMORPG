import {createRequire} from "node:module";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const host='http://127.0.0.1:'+(2700+Number(process.env.OAK_PORT||2698)),dir='previews/watchtower-fit/';
const b=await chromium.launch({channel:"chrome"});
try{
 const p=await b.newPage({viewport:{width:1440,height:858}}),errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('response',r=>{if(r.status()>=400&&!/account-api|beta/.test(r.url()))console.log(r.status(),r.url())});
 await p.goto(host,{waitUntil:'domcontentloaded',timeout:100000});
 for(let n=0;n<100;n++){
   await p.waitForTimeout(1000);
   const s=await fetch(host+'/oak-state').then(r=>r.json());
   if(n%10===0)console.log(s);
   if(s.player&&s.ready===4&&await p.evaluate(()=>!!window.__upclassGame))break;
 }
 await p.locator('[data-hud="portrait"]').first().waitFor({state:"visible",timeout:60000});
 await p.waitForTimeout(12000);
 const shot=async name=>p.screenshot({path:dir+name+'.jpg',quality:96});
 await shot('field');
 const state=await fetch(host+'/oak-state').then(r=>r.json());console.log(state);
 assert.equal(state.actors.length,5);
 await p.locator('[data-hud="portrait"]').first().evaluate(e=>e.click());await p.waitForTimeout(2800);
 await shot('character');
 assert.deepEqual(errors,[]);
}finally{await b.close()}
