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
const env={...process.env,PORT:"29943",UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_CODES:code,UPCLASS_INVITE_FILE:"",
 UPCLASS_SAVE_FILE:resolve(out,"test.sqlite"),UPCLASS_BACKUP_DIR:resolve(out,"backups"),UPCLASS_CLIENT_DIST:resolve(process.argv[2]||"packages/client/dist")};
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN","BELL_PINES","PLUM_RIDGE","SUN_RUINS","WILDWOOD","POLLEN_BELLS","WIND_RISE","MOON_MIRROR","THUNDER_PLATEAU"])env["UPCLASS_"+k]="1";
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
const shot=async name=>page.screenshot({path:"previews/thunder-plateau/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,stroke=proto.stroke;
   window.arcCount=0;
   proto.stroke=function(...args){
     if(this.strokeStyle==="#fffbd2")window.arcCount++;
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
   if(key==="s-02"){
     const card=await page.locator(".u-atlas aside").innerText();
     for(const side of ["เหนือ · ด่านเสาคู่","สายฟ้า"])assert(card.includes(side),card);
     await page.mouse.move(2,2);await page.waitForTimeout(500);await shot("atlas");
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
 if(process.argv.includes("--tower")){
   await go("w",/หอคอย/);
   await go("s-02",/ที่ราบอัสนีบาต/);
   await verify("north",50,14.56);
   await go("w",/หอคอย/);
   await verify("tower",50,79.63);
   assert.deepEqual(errs,[]);
   console.log("South road round trip OK");
 }else{
 await go("s-02",/ที่ราบอัสนีบาต/);
 await verify("north",50,14.56);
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
 await walk("rods",202,200,17400);
 assert(await page.evaluate(()=>window.arcCount>0),"no visible charge");
 await walk("orb",440,461,10000);
 await walk("bend",839,557,12400);
 await walk("tree",1437,763,16100);
 await walk("wall",1279,442,10000);
 await walk("hollow",865,300,13500);
 await go("w",/หอคอย/);
 await verify("tower",50,79.63);
 assert.deepEqual(errs,[]);console.log("Both directions and all field walks OK");
 }
} catch(err){console.log(errs);await shot("failure");throw err} finally {await browser.close();child.kill()}
