// Run with the built client path. Never connects to an existing game.
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {mkdtempSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
const out=mkdtempSync(resolve(tmpdir(),"upclass-destination-"));
const code=randomUUID().toUpperCase();
const env={...process.env,PORT:"29866",UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_CODES:code,UPCLASS_INVITE_FILE:"",
 UPCLASS_SAVE_FILE:resolve(out,"test.sqlite"),UPCLASS_BACKUP_DIR:resolve(out,"backups"),UPCLASS_CLIENT_DIST:resolve(process.argv[2]||"packages/client/dist")};
for(const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN"])env["UPCLASS_"+k]="1";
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
const shot=async name=>page.screenshot({path:"previews/map-destination/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
 await page.goto(url+"/?mute=1");
 await page.fill("#bg-input",code);await page.click(".bg-submit");
 await page.fill("#nm-input","AtlasHero");await page.click(".nm-submit");
 await page.waitForSelector(".nm-root",{state:"hidden"});
 await page.waitForTimeout(2800);
 await page.keyboard.press("m");await page.waitForSelector(".wmap-continent");
 await page.waitForTimeout(700);
 const pin=page.locator(".wmap-walk-pin");
 const box=await page.locator(".wmap-port").boundingBox();
 const click=async (x,y,button="right")=>{
   await page.mouse.click(box.x+box.width*x,box.y+box.height*y,{button});
   await page.mouse.move(2,2);
   await page.waitForTimeout(420);
 };
 const cancel=async()=>{
   await page.keyboard.down("s");await page.waitForTimeout(130);await page.keyboard.up("s");
   await pin.waitFor({state:"hidden",timeout:3500});
 };
 await click(.7,.49,"left");assert(await pin.isHidden());
 await click(.7,.49);await pin.waitFor({state:"visible",timeout:3000});
 assert.equal(await pin.getAttribute("data-kind"),"direct");
 await shot("direct");
 await page.keyboard.press("m");await page.waitForSelector(".wmap",{state:"hidden"});
 await page.keyboard.press("m");await pin.waitFor({state:"visible",timeout:3000});
 await cancel();
 for (const [x,y] of [[.578,.39],[.565,.62],[.59,.16],[.607,.31],[.824,.828],[.5,.02]]){
   await click(x,y);
   if(await pin.isVisible()&&await pin.getAttribute("data-kind")==="adjusted"){
     console.log("adjusted",x,y);break;
   }
 }
 assert(await pin.isVisible());assert.equal(await pin.getAttribute("data-kind"),"adjusted");await shot("adjusted");
 await cancel();await page.click(".wmap-continent");await page.waitForSelector(".ua-zone");
 await page.locator('.ua-zone[data-key="e-02"]').click({button:"right"});
 await page.click(".ua-back");await page.waitForTimeout(350);
 assert(await pin.isHidden());assert.deepEqual(errs,[]);
 console.log("built client: direct, reopen, manual stop, adjusted, atlas guard passed");
} catch(err){await shot("failure");throw err} finally {await browser.close();child.kill()}
