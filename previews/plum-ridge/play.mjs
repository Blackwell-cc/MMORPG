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
const env={...process.env,PORT:"29868",UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_CODES:code,UPCLASS_INVITE_FILE:"",
 UPCLASS_SAVE_FILE:resolve(out,"test.sqlite"),UPCLASS_BACKUP_DIR:resolve(out,"backups"),UPCLASS_CLIENT_DIST:resolve(process.argv[2]||"packages/client/dist")};
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN","BELL_PINES","PLUM_RIDGE"])env["UPCLASS_"+k]="1";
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
const shot=async name=>page.screenshot({path:"previews/plum-ridge/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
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
 const openM=async()=>{await page.keyboard.press("m");await page.waitForSelector(".wmap-continent");await page.waitForTimeout(300)};
 const closeM=async()=>{await page.keyboard.press("Escape");await page.waitForSelector(".wmap",{state:"hidden"})};

 const go=async (key,match)=>{
   await openM();await clickAtlas();
   assert.equal(await zone(key).count(),1);
   await zone(key).click();
   assert(await route.isHidden());
   if(key==="n-04"){
     assert.match(await page.locator(".u-atlas aside").innerText(),/ใต้ · ซุ้มรากไม้/);
     await page.mouse.move(2,2);await page.waitForTimeout(500);await shot("atlas");
   }
   await zone(key).click({button:"right"});
   await route.waitFor({timeout:3500});
   console.log("walking",await room(),await route.innerText());
   await route.waitFor({state:"hidden",timeout:145000});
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
 await go("n-05",/หุบสน/);
 await go("n-04",/เนินเหมย/);await verify("east",87.68,47.18);
 await openM();
 const b=await page.locator(".wmap-port").boundingBox();
 await page.mouse.click(b.x+b.width*633/1672,b.y+b.height*536/941,{button:"right"});
 await page.waitForTimeout(350);
 if(await page.locator(".wmap").isVisible())await closeM();
 await page.mouse.move(20,150);
 await page.waitForTimeout(28500);
 await verify("tree",37.86,56.96);
 await go("n",/โพรงไม้/);await verify("hollowwood",41.15,20.6);
 await go("n-04",/เนินเหมย/);await verify("south",64.3,80.66);
 await openM();
 const port=await page.locator(".wmap-port").boundingBox();
 await page.mouse.click(port.x+port.width*1097/1672,port.y+port.height*809/941,{button:"right"});
 await page.waitForTimeout(300);
 if(await page.locator(".wmap").isVisible())await closeM();
 await page.mouse.move(3,300);await page.waitForTimeout(2500);await shot("arch");
 await go("n-05",/หุบสน/);await verify("pines",8.85,47.18);
 assert.deepEqual(errs,[]);console.log("Both pairs, four crossings and local walk OK");
} catch(err){console.log(errs);await shot("failure");throw err} finally {await browser.close();child.kill()}
