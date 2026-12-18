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
 const out="previews/atlas-live-card/";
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
     window.show=(id="meadow-01")=>{ map.open({mapId:id,mapName:id==="town-01"?"หมู่บ้าน":"ทุ่งใบอ่อน",width:7680,height:4320,imageUrl:"/art/v71/map/"+id+".webp",markers:[]});map.update({x:1200,y:1980},[],3) };
     window.map=map; window.show();
   });
   const el=sel=>page.locator(sel);
   const press=async sel=>hasTouch?el(sel).tap({timeout:4500}):el(sel).click({timeout:4500});
   const save=async key=>{
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});
    await page.waitForTimeout(360);
    await page.screenshot({path:out+key+".jpg",quality:94});
   };
   await press(".wmap-continent");await el(".ua-zone").first().waitFor({state:"attached",timeout:7000});
   assert.equal(await el(".ua-zone").count(),37);
   const key=k=>'.ua-zone[data-key="'+k+'"]';
   const earth=await el("#ua-earth").elementHandle();
   const unchanged=async k=>{
     assert(await earth.evaluate(e=>e.isConnected));
     assert.equal(await el(".ua-land").getAttribute("viewBox"),"0 0 1672 941");
     assert.equal(await el(".ua-zone").count(),37);
     assert.equal(await el('.ua-zone[aria-pressed="true"]').getAttribute("data-key"),k);
     assert(await el(".wmap-frame").isHidden());
   };
   const choose=async k=>{
     const pos=await el(key(k)).evaluate(p=>{
       const b=p.getBBox(),pt=new DOMPoint(b.x+b.width/2,b.y+b.height/2).matrixTransform(p.getScreenCTM());
       return [pt.x,pt.y]
     });
     if(hasTouch)await page.touchscreen.tap(...pos);else await page.mouse.click(...pos);
     await unchanged(k);
   };
   assert.equal(await el(".ua-whole").innerText(),"ทั้งทวีป");
   const checkFit=async()=>assert(await el("aside").evaluate(b=>b.scrollWidth<=b.clientWidth+2),"overflow "+width);
   if(width===1440&&!off){
     await el(key("e")).hover();await el(".ua-tip").waitFor({state:"visible",timeout:3000});await save("hover");
     await choose("e-02");assert(await el(".ua-locked").isVisible());
     await el(key("e")).focus();await page.keyboard.press("Enter");await unchanged("e");
     for(const k of ["n","ne","e","nw","c","se","w","sw","s"]){
       await choose(k);
       const count=await el("aside .ua-row").count();
       assert.equal(count,k==="c"?4:["ne","nw","se","sw"].includes(k)?3:2);
       await checkFit();
     }
   }
   await choose("se");await page.mouse.move(0,0);
   assert((await el("aside").innerText()).includes(off?"ยังไม่เปิด":"ต้นหัวใจอำพัน"));
   await checkFit();
   if(!off){
     await press('aside [data-key="e"]');
     assert((await el("aside").innerText()).includes("หัวใจผลึก"));
     await unchanged("e");
     assert.match(await el(".ua-home").innerText(),/ทุ่งใบอ่อน/);
     await page.mouse.move(0,0);
     if(width===1440)await save("crystal");
     await press(".ua-home");await unchanged("ne");
     await checkFit();await save("detail-"+width);
     await press("#roster button:last-child");await press("#loot button:last-child");
     await press("#boss");assert(await el("#ua-lore").isVisible());await checkFit();
     await choose("e");
     await press(".ua-back");assert(await el(".wmap-frame").isVisible());
     assert.equal(await el(".wmap-title").innerText(),"ทุ่งใบอ่อน");
     await page.evaluate(()=>window.map.update({x:2000,y:2000},[{x:300,y:500,id:"p"}],3));
     const pos=()=>el(".wmap-self").evaluate(n=>parseFloat(n.style.top));
     const y=await pos();
     await page.evaluate(()=>window.map.update({x:2000,y:2550},[],3));
     assert((await pos())>y);
     await page.evaluate(()=>window.show("town-01"));await press(".wmap-continent");
     await page.waitForFunction(()=>document.querySelector(".ua-home").innerText.includes("หมู่บ้าน"),null,{timeout:5000});
     await page.keyboard.press("Escape");assert(await el(".wmap").isHidden());
   }else assert.equal(await el(".ua-land.area").count(),0);
   console.log({width,height,off});await page.close();
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();await vite.close()}
