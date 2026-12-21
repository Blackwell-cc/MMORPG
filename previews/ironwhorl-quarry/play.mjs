// Run with the built client path. Never connects to an existing game.
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {mkdtempSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
const out=mkdtempSync(resolve(tmpdir(),"upclass-journey-"));
const code=randomUUID().toUpperCase();
const campOnly=process.argv.includes("--camp");
const env={...process.env,PORT:campOnly?"29947":"29946",UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_CODES:code,UPCLASS_INVITE_FILE:"",
 UPCLASS_SAVE_FILE:resolve(out,"test.sqlite"),UPCLASS_BACKUP_DIR:resolve(out,"backups"),UPCLASS_CLIENT_DIST:resolve(process.argv[2]||"packages/client/dist")};
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN","BELL_PINES","PLUM_RIDGE","SUN_RUINS","WILDWOOD","POLLEN_BELLS","WIND_RISE","MOON_MIRROR","THUNDER_PLATEAU","IRONWHORL_QUARRY"])env["UPCLASS_"+k]="1";
assert(existsSync(resolve(env.UPCLASS_CLIENT_DIST,"art/atlas/patch1.webp")));
const url="http://127.0.0.1:"+env.PORT;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,args:["--mute-audio","--use-angle=d3d11"]});
const child=spawn(process.execPath,["tools/beta-start.mjs","--no-build"],{env,stdio:["ignore","pipe","pipe"]});
let started=false;
child.stdout.on("data",chunk=>{if(chunk.toString().includes("UPCLASS server:"))started=true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errs=[];
page.on("pageerror",e=>errs.push(e.message));
page.on("response",r=>{if(r.status()>=400)errs.push(new URL(r.url()).pathname)});
page.setDefaultTimeout(26000);
const shot=async name=>page.screenshot({path:"previews/ironwhorl-quarry/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
   window.sparks=0;
   window.cart=new Set();
   const rotate=proto.rotate;
   proto.rotate=function(angle){
     if(Math.abs(angle-Math.atan2(-50,125))<.00001)window.cart.add(Math.round(this.getTransform().e));
     return rotate.call(this,angle);
   };
   proto.stroke=function(...args){
     if(this.strokeStyle==="#ffed87")window.sparks++;
     return stroke.apply(this,args);
   };
 });
 await page.goto(url+"/?mute=1");
 await page.fill("#bg-input",code);await page.click(".bg-submit");
 await page.fill("#nm-input","AtlasHero");await page.click(".nm-submit");
 await page.waitForSelector(".nm-root",{state:"hidden"});
 await page.waitForSelector(".ahud-mini-title",{state:"visible"});
 await page.waitForTimeout(4500);


 const room=()=>page.locator(".ahud-mini-title").innerText();
 const route=page.locator(".wmap-journey");
 const zone=k=>page.locator('.ua-zone[data-key="'+k+'"]');
 const self=()=>page.locator(".wmap-self").evaluate(e=>[e.style.left,e.style.top]);
 const clickAtlas=async()=>{await page.click(".wmap-continent");await zone("ne").waitFor()};
 const openM=async()=>{await page.waitForTimeout(450);await page.keyboard.press("m",{delay:90});await page.waitForTimeout(750);if(!await page.locator(".wmap-continent").isVisible())await page.mouse.click(1270,147);await page.waitForSelector(".wmap-continent");await page.waitForTimeout(300)};
 const closeM=async()=>{await page.keyboard.press("Escape",{delay:80});await page.waitForSelector(".wmap",{state:"hidden"})};

 const go=async (key,match)=>{
   await openM();await clickAtlas();
   assert.equal(await zone(key).count(),1);
   await zone(key).click();
   assert(await route.isHidden());
   if(key==="s-03"){
     const card=await page.locator(".u-atlas aside").innerText();
     for(const side of ["เหนือ · ด่านเกวียน","ตะวันตก · ด่านธงอัสนี","เหล็ก"])assert(card.includes(side),card);
     await page.mouse.move(2,2);await page.waitForTimeout(500);if(!campOnly)await shot("atlas");
   }
   await zone(key).click({button:"right"});
   await route.waitFor({timeout:3500});
   console.log("walking",await room(),await route.innerText());
   await route.waitFor({state:"hidden",timeout:245000});
   await page.waitForTimeout(2400);
   console.log("arrived",await room());assert.match(await room(),match);
 };
 const verify=async(name,x,y)=>{
   await page.mouse.move(620,580);await shot(name);await openM();
   const pos=(await self()).map(parseFloat);console.log(name,pos);
   assert(Math.abs(pos[0]-x)<1&&Math.abs(pos[1]-y)<1);
   if(name==="north")await shot("local");
   await closeM();
 };
 await go("s-03",/เหมืองเกลียวเหล็ก/);
 if(!campOnly){
 await verify("north",50,15.20);
 const walk=async (name,x,y,delay)=>{
   await openM();
   const b=await page.locator(".wmap-port").boundingBox();
   await page.mouse.click(b.x+b.width*x/1672,b.y+b.height*y/941,{button:"right"});
   await page.waitForTimeout(350);
   if(await page.locator(".wmap").isVisible())await closeM();
   await page.mouse.move(10,270);
   await page.waitForTimeout(delay);
   await verify(name,x*100/1672,y*100/941);
 };
 await walk("forge",1315,229,16500);
 assert(await page.evaluate(()=>window.sparks>0),"no visible sparks");
 await page.evaluate(()=>window.cart.clear());
 await page.waitForFunction(()=>window.cart.size>16);
 await page.waitForFunction(()=>{
   const n=performance.now()%3200;
   return (n<100 || (n>=680 && n<780)) && Math.sin(2*Math.PI*performance.now()/12800)<-.22;
 });
 await shot("smith");
 await walk("crane",815,479,17800);
 await walk("spiral",616,580,9200);
 await go("s-02",/ที่ราบอัสนีบาต/);
 await verify("storm",92.35,45.69);
 await go("s-03",/เหมืองเกลียวเหล็ก/);
 await verify("west",10.11,45.70);
 }
 await go("sw",/ค่ายกระโจม/);
 await verify("camp",50,87.72);
 assert.deepEqual(errs,[]);console.log(campOnly?"Camp round trip OK":"Both round trips and field walks OK");
} catch(err){console.log(errs);await shot("failure");throw err} finally {await browser.close();child.kill()}
