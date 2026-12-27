import {spawn,execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {tmpdir} from "node:os";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
const root=process.cwd(),output="previews/shadowveil-ground-detail";
const {chromium}=createRequire(path.resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
const env={...process.env};
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN","BELL_PINES","PLUM_RIDGE","SUN_RUINS","WILDWOOD","POLLEN_BELLS","WIND_RISE","MOON_MIRROR","THUNDER_PLATEAU","IRONWHORL_QUARRY","SPIRIT_WRECK","FROSTGLASS_BASIN","EMBERCLIFF_FLATS","SHADOWVEIL_PAVILION"])env["UPCLASS_"+k]="1";
const save=path.join(fs.mkdtempSync(path.join(tmpdir(),"upclass-shadow-texture-")),"only-test.sqlite");
const port=29972,vitePort=29971;
assert(!(await fetch("http://127.0.0.1:"+port).catch(()=>null)),"test port is occupied");
assert(!(await fetch("http://127.0.0.1:"+vitePort).catch(()=>null)),"client test port is occupied");
const serverCommand=`import {configureFieldRoom} from "./packages/server/src/rooms/config.ts"; configureFieldRoom({farmCrowd:false}); process.argv=[process.execPath,"tools/e2e/test-server.mts","--port",${JSON.stringify(String(port))},"--save",${JSON.stringify(save)},"--start-map","shadowveil-pavilion-01"]; await import("./tools/e2e/test-server.mts");`;
const children=[
 spawn(process.execPath,["--import","tsx","--input-type=module","-e",serverCommand],{env,stdio:["ignore","pipe","pipe"]}),
 spawn(process.execPath,["node_modules/vite/bin/vite.js","--config","packages/client/vite.config.ts","--host","127.0.0.1","--port",String(vitePort),"packages/client"],{env,stdio:["ignore","pipe","pipe"]})
];
for(const child of children){child.stdout.on("data",d=>{if(/localhost|ready|ทดสอบ ws/.test(String(d)))console.log(String(d).trim())});child.stderr.on("data",d=>console.log(String(d).slice(0,300)))}
let browser;
async function ready(url){
 for(let i=0;i<160;i++){const response=await fetch(url).catch(()=>null);if(response&&(response.ok||url.endsWith("/health")))return;await new Promise(r=>setTimeout(r,250))}
 throw new Error("not ready "+url)
}
const errors=[],oldFiles=new Map();
const revision=process.env.GROUND_BASE_REF??"7bb2f959";
async function capture(mode){
 const context=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1});
 const page=await context.newPage();let oldCount=0,groundCount=0;
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",async route=>{
   const p=decodeURIComponent(new URL(route.request().url()).pathname);
   const match=p.match(/\/art\/shadowveil-pavilion-01\/(ground\/[0-9-]+\.webp|floor\.webp)$/);
   if(match){
     groundCount++;
     if(mode==="before"){
       const file="packages/client/public/art/shadowveil-pavilion-01/"+match[1];
       if(!oldFiles.has(file))oldFiles.set(file,execFileSync("git",["show",revision+":"+file],{maxBuffer:4*1024*1024}));
       oldCount++;
       return route.fulfill({status:200,contentType:"image/webp",body:oldFiles.get(file)});
     }
   }
   return route.continue();
 });
 try{
   await page.goto("http://127.0.0.1:"+vitePort+"/?mute=1&port="+port+"&map=shadowveil-pavilion-01&name=Texture"+mode+"&slot=texture"+mode,{waitUntil:"domcontentloaded"});
   await page.locator(".nm-submit").waitFor({state:"visible",timeout:55000});
   await page.locator(".nm-submit").click({timeout:30000});
   await page.waitForFunction(()=>window.__upclass?.scene?.link?.state?.mapId==="shadowveil-pavilion-01"&&window.__upclass?.predicted(),{},{timeout:50000});
   await page.waitForTimeout(4000);
   // Start at the south entrance, then walk to two identical viewpoints.
   await page.screenshot({path:output+"/"+mode+"-south.jpg",quality:95});
   async function walk(x,y,name){
     const at=await page.evaluate(({x,y})=>{const sc=window.__upclass.scene,p=window.__upclass.predicted(),t=performance.now();return sc.clickMove.start(p,{x,y,kind:"ground"},t)?t:null;},{x,y});
     assert(at!==null,"click route "+name);
     const record=await page.waitForFunction(t=>{const r=window.__upclass.scene.clickMove.log.find(r=>r.at===t);return r?.stop?r.stop:false;},at,{timeout:60000});
     assert.equal(await record.jsonValue(),"arrived",name);
     await page.waitForTimeout(2500);
     const actual=await page.evaluate(()=>{const p=window.__upclass.predicted();return [p.x,p.y]});
     assert(Math.hypot(actual[0]-x,actual[1]-y)<45,JSON.stringify(actual));
     await page.screenshot({path:output+"/"+mode+"-"+name+".jpg",quality:95});
     console.log(mode,name,actual);
   }
   await walk(7031,2732,"mirror");
   await walk(4180,3508,"grove");
   assert(groundCount>0,"ground tiles were not loaded");
   if(mode==="before")assert(oldCount>0,"old tile override failed");
   console.log(mode,"ground requests",groundCount,"old",oldCount);
 }catch(e){await page.screenshot({path:output+"/debug-"+mode+".jpg"});console.log(await page.evaluate(()=>({title:document.title,text:document.body.innerText.slice(0,500),debug:!!window.__upclass,map:window.__upclass?.scene?.link?.state?.mapId,player:!!window.__upclass?.predicted?.()})));throw e;}finally{await context.close()}
}
try{
 await ready("http://127.0.0.1:"+port+"/health");await ready("http://127.0.0.1:"+vitePort+"/");
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:["--mute-audio","--use-angle=d3d11"]});
 await capture("before");
 await capture("after");
 assert.deepEqual(errors,[]);
 console.log("Both texture versions rendered in real game with the same layout and viewpoints");
}finally{
 await browser?.close();
 for(const p of children)p.kill();
}
