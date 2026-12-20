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
const env={...process.env,PORT:"29937",UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_CODES:code,UPCLASS_INVITE_FILE:"",
 UPCLASS_SAVE_FILE:resolve(out,"test.sqlite"),UPCLASS_BACKUP_DIR:resolve(out,"backups"),UPCLASS_CLIENT_DIST:resolve(process.argv[2]||"packages/client/dist")};
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN","BELL_PINES","PLUM_RIDGE","SUN_RUINS","WILDWOOD","POLLEN_BELLS","WIND_RISE","MOON_MIRROR"])env["UPCLASS_"+k]="1";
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
const shot=async name=>page.screenshot({path:"previews/moon-mirror/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
 // Observe rendered wake arcs in the real game canvas during movement and after stopping.
 await page.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype,ellipse=proto.ellipse;
   window.wakeCount=0;
   proto.ellipse=function(...args){
     if(this.strokeStyle==="#a4faff" && Math.abs(args[2]*.44-args[3])<.01) window.wakeCount++;
     return ellipse.apply(this,args);
   };
 });
 await page.goto(url+"/?mute=1");
 await page.fill("#bg-input",code);await page.click(".bg-submit");
 await page.fill("#nm-input","AtlasHero");await page.click(".nm-submit");
 await page.waitForSelector(".nm-root",{state:"hidden"});
 await page.waitForTimeout(2800);


 const room=()=>page.locator(".ahud-mini-title").innerText();
 const route=page.locator(".wmap-journey");
 const zone=k=>page.locator('.ua-zone[data-key="'+k+'"]');
 const self=()=>page.locator(".wmap-self").evaluate(e=>[e.style.left,e.style.top]);
 const clickAtlas=async()=>{await page.click(".wmap-continent");await zone("ne").waitFor()};
 const openM=async()=>{await page.waitForTimeout(450);await page.keyboard.press("m",{delay:90});await page.waitForSelector(".wmap-continent");await page.waitForTimeout(300)};
 const closeM=async()=>{await page.keyboard.press("Escape",{delay:80});await page.waitForSelector(".wmap",{state:"hidden"})};

 const go=async (key,match)=>{
   await openM();await clickAtlas();
   assert.equal(await zone(key).count(),1);
   await zone(key).click();
   assert(await route.isHidden());
   if(key==="w-07"){
     const card=await page.locator(".u-atlas aside").innerText();
     for(const side of ["เหนือ · โคมคู่","ตะวันออก · เสาหินหลังคาแดง"])assert(card.includes(side),card);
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
   if(name==="east")await shot("local");
   await closeM();
 };
 await go("w-07",/แอ่งจันทร์สะท้อน/);
 await verify("east",87.2,52.07);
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
 await go("w-05",/ทุ่งกระดิ่งเกสร/);
 await verify("bells",42.82,85.85);
 await go("w-07",/แอ่งจันทร์สะท้อน/);
 await verify("north",45.21,14.56);
 await walk("shore",817,328,10000);
 await walk("harp",580,474,11500);
 const dry=await page.evaluate(()=>window.wakeCount);
 await page.keyboard.down("d");
 await page.waitForTimeout(550);
 await page.keyboard.up("d");
 assert.equal(await page.evaluate(()=>window.wakeCount),dry,"wake on land");
 await walk("pools",1360,699,26000);
 const wakes=()=>page.evaluate(()=>window.wakeCount);
 const before=await wakes();
 await page.keyboard.down("d");
 await page.waitForTimeout(650);
 await shot("ripples");
 await page.keyboard.up("d");
 assert((await wakes())>before,"missing water ripples");
 await page.waitForTimeout(1300);
 const stopped=await wakes();
 await page.waitForTimeout(450);
 assert.equal(await wakes(),stopped,"wake while stationary");
 await go("w",/หอคอย/);
 await verify("tower",14.92,52.07);
 assert.deepEqual(errs,[]);console.log("Both reciprocal gates OK");
} catch(err){console.log(errs);await shot("failure");throw err} finally {await browser.close();child.kill()}
