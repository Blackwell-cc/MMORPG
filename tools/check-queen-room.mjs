import {createRequire} from "node:module";
import {mkdirSync} from "node:fs";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const b=await chromium.launch({channel:"chrome"});
const dir="previews/forest-stairs-queen-fit/rig/";
mkdirSync(dir,{recursive:true});
try{
 const p=await b.newPage({viewport:{width:1350,height:850}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.stack));
 p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
 p.setDefaultTimeout(25000);
 await p.goto("http://127.0.0.1:19651/playtest/queen-fit.html",{waitUntil:"domcontentloaded"});
 const ready=()=>p.waitForFunction(()=>window.fitState?.().loaded&&[...document.images].every(i=>i.naturalWidth));
 const state=()=>p.evaluate(()=>window.fitState());
 const click=async (g,i)=>{await p.locator("#"+g+" button").nth(i).evaluate(e=>e.click());await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));await ready()};
 await ready();
 await p.evaluate(()=>document.fonts.ready);
 const full=(await state()).bits;
 await p.screenshot({path:dir+"lineup.png"});
 await click("moves",1);await p.waitForTimeout(450);await click("actions",0);
 assert.equal((await state()).face,-1);
 await click("moves",2);await p.waitForTimeout(450);await click("actions",0);
 await click("moves",3);await p.waitForFunction(()=>{const {age}=window.fitState(); if(age<.28||age>.34)return false;document.querySelector("#actions button:nth-child(2)").click();return true});
 await p.screenshot({path:dir+"attack.png"});
 await click("moves",0);await click("actions",2);
 await p.screenshot({path:dir+"empty.png"});
 assert.deepEqual((await state()).bits,[0,0,0,0,0]);
 await click("actions",3);
 for(let i=0;i<5;i++){
  await click("roles",i+1);
  for(let k=0;k<5;k++){
   await click("slots",k);
   const off=await state();
   assert.notEqual(off.bits[i],full[i]);
   assert.equal(off.worn[i].filter(Boolean).length,4);
   if(i===3&&k===3)await p.screenshot({path:dir+"off-hand.png"});
   await click("slots",k);
   assert.deepEqual((await state()).bits,full);
  }
  console.log(i+1,"slot swaps OK");
 }
 await p.keyboard.down("d");await p.waitForTimeout(350);await p.keyboard.up("d");
 assert((await state()).dx>0);
 await p.setViewportSize({width:390,height:860});await click("roles",4);
 await p.screenshot({path:dir+"mobile.png",fullPage:true});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual([...new Set(errors)],[]);
 console.log("All five classes and 25 independent switches OK");
}finally{await b.close()}
