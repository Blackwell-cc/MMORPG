import {createRequire} from "node:module";
import {mkdirSync} from "node:fs";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||"playwright");
const b=await chromium.launch({channel:"chrome"});
const furnace=process.argv.includes("--furnace");
const dir=furnace?"previews/watchtower-fit/":"previews/forest-stairs-queen-fit/rig/";
mkdirSync(dir,{recursive:true});
try{
 const p=await b.newPage({viewport:{width:1350,height:850}});
 const errors=[];
 p.on("pageerror",e=>errors.push(e.stack));
 p.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
 p.setDefaultTimeout(60000);
 await p.goto(furnace?"http://127.0.0.1:19654/playtest/furnace-fit.html":"http://127.0.0.1:19651/playtest/queen-fit.html",{waitUntil:"domcontentloaded"});
 const ready=()=>p.waitForFunction(()=>window.fitState?.().loaded&&[...document.images].every(i=>i.naturalWidth));
 const state=()=>p.evaluate(()=>window.fitState());
 const click=async (g,i)=>{await p.locator("#"+g+" button").nth(i).evaluate(e=>e.click());await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));await ready()};
 await ready();
 await p.evaluate(()=>document.fonts.ready);
 const full=(await state()).bits;
 await p.screenshot({path:dir+"lineup.png"});
 if(furnace){
   const data=await p.locator("#view").evaluate(e=>e.toDataURL("image/png").split(",")[1]);
   const {writeFileSync}=await import("node:fs");
   writeFileSync(dir+"comparison.png",Buffer.from(data,"base64"));

 }

 // Verify the fitted sheet, including the projected casting socket, in the game client.
 await p.evaluate(async()=>{
   const {heldForestItem}=await import("/src/art/world/hollowwood-hands.ts");
   const forge=location.pathname.includes("furnace-fit"),id=forge?"wtfb-staff":"fsq-staff";
   const {forestIcons}=await import("/src/art/ui/forest-icons.ts");
   const image=new Image();image.src=forge?forestIcons[id]:"/art/queen-fit/fsq-staff.png";await image.decode();
   const mage=heldForestItem(id,image);
   for(const [fit,rest] of [[mage,-9.5],[mage.clericStaff,-6]]){
     for(const [a,projection] of [[rest,1],[65,1],[124,.72]]){
       const hand={x:18,y:-201,a},ctx=document.createElement("canvas").getContext("2d");
       ctx.translate(hand.x,hand.y);ctx.rotate(a*Math.PI/180);ctx.scale(1,projection);
       const focus=fit.focus({right:{hand},projection});
       let draws=0;
       ctx.drawImage=(sheet,x,y)=>{
         draws++;
         const matrix=ctx.getTransform();
         const project=(v)=>matrix.transformPoint({x:x+96,y:y+v});
         const gem=project(81),grip=project(292),tip=project(540);
         if(Math.hypot(gem.x-focus.x,gem.y-focus.y)>0.001 ||
            Math.hypot(grip.x-hand.x,grip.y-hand.y)>0.001 ||
            (a===rest&&Math.abs(tip.x-gem.x)>0.001))throw Error("Sun staff axis or focus drift");
         const pixels=sheet.getContext("2d").getImageData(96,81,1,460).data;
         if(pixels.subarray(0,forge?448*4:pixels.length).some((v,i)=>i%4===3&&v<240))throw Error("Gap in staff");
       };
       fit.staff(ctx);
       if(draws!==1)throw Error("Staff must swing as one piece");
     }
   }
 });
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
 await click("moves",0);
 for(const [role,name] of [[2,"mage"],[5,"cleric"]]){
   await click("roles",role);
   await p.waitForTimeout(450);
   const box=await p.locator("#view").boundingBox();
   await p.screenshot({path:dir+name+"-staff.png",clip:{
     x:box.x+box.width*.315,y:box.y+box.height*.08,width:box.width*.37,height:box.height*.89
   }});
 }
 await p.keyboard.down("d");await p.waitForTimeout(350);await p.keyboard.up("d");
 assert((await state()).dx>0);
 await p.setViewportSize({width:390,height:860});await click("roles",4);
 await p.screenshot({path:dir+"mobile.png",fullPage:true});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual([...new Set(errors)],[]);
 console.log("All five classes and 25 independent switches OK");
}finally{await b.close()}
