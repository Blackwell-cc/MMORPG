import {createServer} from "vite";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {mkdirSync} from "node:fs";
import assert from "node:assert/strict";
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
const off=process.argv.includes("--locked");
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN"])process.env["UPCLASS_"+k]=off?"0":"1";
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
const vite=await createServer({root:resolve("packages/client"),server:{host:"127.0.0.1",port:29557,strictPort:true,hmr:false},plugins:[{
 name:"world-test",configureServer(s){s.middlewares.use("/map-check",(_,res)=>{res.setHeader("Content-Type","text/html");res.end('<!doctype html><meta charset="utf-8"><style>body{background:#061919;margin:0}</style><div id="game"></div>')})}
}]});
try{
 await vite.listen();
 const errors=[];
 const out="previews/beta-atlas/";
 mkdirSync(out,{recursive:true});
 for(const [width,height,hasTouch] of (off?[[1440,900,false]]:[[1440,900,false],[1366,768,false],[390,844,true],[844,390,true]])){
   const page=await browser.newPage({viewport:{width,height},hasTouch});
   page.on("pageerror",e=>errors.push(e.message));
   page.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
   await page.goto("http://127.0.0.1:29557/map-check");
   await page.evaluate(async()=>{
     await import("/@vite/client");
     const {WorldMap}=await import("/src/ui/world-map.ts");
     const map=new WorldMap(document.querySelector("#game"));
     window.show=(id="meadow-01")=>{ map.open({mapId:id,mapName:"ทุ่งใบอ่อน",width:7680,height:4320,imageUrl:"/art/v71/map/"+id+".webp",markers:[]});map.update({x:1200,y:1980},[],3) };
     window.show();
   });
   const el=sel=>page.locator(sel);
   const press=async sel=>hasTouch?el(sel).tap({timeout:4500}):el(sel).click({timeout:4500});
   const save=async key=>{
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});
    await page.waitForTimeout(220);
    await page.screenshot({path:out+key+".jpg",quality:94});
   };
   await press(".wmap-continent");await el(".ua-zone").first().waitFor({state:"attached",timeout:7000});
   assert.equal(await el(".ua-zone").count(),37);
   const key=k=>'.ua-zone[data-key="'+k+'"]';
   const choose=async k=>{
     const pos=await el(key(k)).evaluate(p=>{
       const b=p.getBBox(),pt=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(p.getScreenCTM());
       return [pt.x,pt.y]
     });
     if(hasTouch)await page.touchscreen.tap(...pos);else await page.mouse.click(...pos);
     assert.equal(await el(key(k)).getAttribute("aria-pressed"),"true",k);
   };
   if(width===1440&&!off){
     await el("summary").click();await page.mouse.move(1,1);await save("meadow");
     await el(key("e")).hover();await el(".ua-tip").waitFor({state:"visible",timeout:3000});await save("hover");
     for(const k of ["n","ne","e","nw","c","se","w","sw","s"]){
       await choose(k);
       const count=await el("aside .ua-row").count();
       assert.equal(count,k==="c"?4:["ne","nw","se","sw"].includes(k)?3:2);
     }
   }
   await choose("se");await page.mouse.move(0,0);
   await save(off?"locked":width===1440?"amber":"amber-"+width);
   assert((await el("aside").innerText()).includes(off?"ยังไม่เปิด":"ต้นหัวใจอำพัน"));
   const overflow=await el('aside').evaluate(box=>[box.scrollWidth-box.clientWidth,box.scrollHeight-box.clientHeight]);
   assert(overflow[0]<3);
   if(!off){
     await press('aside [data-key="e"]');
     assert((await el("aside").innerText()).includes("หัวใจผลึก"));
     await press('[data-z="0"]');
     if(width===1440){
       await save("continent");
       const mismatches=await page.evaluate(async()=>{
        const {geometry:g}=await import("/src/ui/atlas-geometry.ts");
        return g.outer.filter(o=>!document.querySelector('.ua-zone[data-key="'+o.id+'"]').isPointInFill(new DOMPoint(...o.anchor))).map(o=>o.id)
       });assert.deepEqual(mismatches,[]);
       await choose("e-02");await page.mouse.move(0,0);await save("frontier");
     }
     await press(".ua-home");assert((await el("h3").innerText()).includes("ทุ่งใบอ่อน"));
     await press(".ua-back");assert(await el(".wmap-frame").isVisible());
     await page.evaluate(()=>window.show("town-01"));await press(".wmap-continent");
     await page.waitForFunction(()=>document.querySelector(".ua-home").innerText.includes("หมู่บ้าน"),null,{timeout:5000});
     await page.keyboard.press("Escape");assert(await el(".wmap").isHidden());
   }
   console.log({width,height,overflow,off});await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await vite.close()}
