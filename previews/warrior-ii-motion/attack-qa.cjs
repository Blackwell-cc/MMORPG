// Run with the standalone file built by build.cjs <output> --attack.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
(async()=>{
 const b=await chromium.launch({channel:"chrome"});
 try{
   const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
   p.on("pageerror",e=>errors.push(e.message));
   const url=pathToFileURL(path.resolve(process.argv[2])).href;
   // Avoid GPU readback switching backends halfway through pixel comparisons.
   await p.addInitScript(()=>{
     const proto=HTMLCanvasElement.prototype,get=proto.getContext;
     proto.getContext=function(type,options){return get.call(this,type,{...options,willReadFrequently:true})};
   });
   await p.goto(url);
   await p.waitForFunction(()=>document.querySelector("output").textContent!=="");
   const shot=()=>p.evaluate(()=>Array.from(document.querySelectorAll("canvas"),c=>c.toDataURL()));
   const changed=async orig=>{const next=await shot();assert(next.every((v,i)=>v!==orig[i]))};
   const same=async orig=>{const next=await shot();assert(next.every((v,i)=>v===orig[i]))};
   await p.click('[data-f="0"]');const rest=await shot();
   for(const n of [15,29,68,84,120]){
     await p.click('[data-f="'+n+'"]');assert.equal(await p.inputValue("input"),String(n));
     await changed(rest);
   }
   await p.click('[data-f="37"]');const hit=await shot();await changed(rest);
   await p.waitForTimeout(140);await same(hit);
   await p.keyboard.press('ArrowLeft');await changed(hit);
   await p.keyboard.press('ArrowRight');await same(hit);
   for(const selector of ['#mirror','#actual','[data-swap="body"]','[data-swap="legs"]']){
     await p.click(selector);await changed(hit);await p.click(selector);await same(hit);
   }
   for(const [n,col] of [[15,0],[37,0],[84,0],[29,1],[68,1],[120,1]]){
     await p.click('[data-f="'+n+'"]');
     const contact=(await shot())[col];
     await p.click('#fx');const bare=(await shot())[col];
     assert.notEqual(contact,bare);
     await p.selectOption('#mode','miss');
     assert.equal((await shot())[col],bare);
     await p.click('#fx');const swing=(await shot())[col];
     assert.notEqual(swing,contact);assert.notEqual(swing,bare);
     await p.selectOption('#mode','hit');
     assert.equal((await shot())[col],contact);
   }
   await p.click('#reduced');await p.click('#reduced');
   await p.selectOption('#mode','cancel');await same(rest);
   await p.click('#fx');await same(rest);await p.click('#fx');
   await p.click('[data-f="37"]');await p.selectOption('#mode','hit');await same(hit);
   await p.click('[data-speed="0.25"]');
   await p.click('#play');await p.waitForTimeout(230);await p.click('#play');
   assert(Number(await p.inputValue("input"))>37);
   await p.click('[data-speed="1"]');await p.click('#repeat');
   await p.click('#restart');await p.waitForFunction(()=>document.querySelector('input').value==='180');
   await same(rest);
   for(const [width,height] of [[1440,810],[390,844],[844,390],[320,640]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(120);
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }
   await p.goto(url+"#capture");await p.reload();
   await p.waitForFunction(()=>window.seekFrame!==undefined);
   const bad=await p.evaluate(()=>{
     const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,issues=[];
     let frame;
     proto.drawImage=function(img,...args){
       const m=this.getTransform(),w=this.canvas.width,h=this.canvas.height;
       if(![...args,...m.toFloat64Array()].every(Number.isFinite))issues.push(frame);
       const points=img.id==="wolf"&&args[0]===1036?[[180,0],[126,93],[120,-106]]:
        img.id==="lion"&&args[0]===658?[[-161,157]]:[];
       for(const [x,y] of points){
         const p=new DOMPoint(x,y).matrixTransform(m);
         if(Math.min(p.x,w-p.x,p.y,h-p.y)<0)issues.push(frame);
       }
       return draw.call(this,img,...args);
     };
     for(let side=0;side<2;side++){
       for(frame=0;frame<=180;frame+=.5)window.seekFrame(frame);
       document.getElementById("mirror").click();
     }
     return issues;
   });
   assert.deepEqual(bad,[]);assert.deepEqual(errors,[]);
   console.log("PASS FX on/off, miss, cancel, three-hit combos, mirrored playback, timing, stepping, swaps, game scale, return to guard and viewport checks");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
