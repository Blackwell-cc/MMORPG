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
const shot=async name=>page.screenshot({path:"previews/world-journey/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
 await page.goto(url+"/?mute=1");
 await page.fill("#bg-input",code);await page.click(".bg-submit");
 await page.fill("#nm-input","AtlasHero");await page.click(".nm-submit");
 await page.waitForSelector(".nm-root",{state:"hidden"});
 await page.waitForTimeout(2800);

 const mini=page.locator(".ahud-mini-port canvas");
 const room=()=>page.locator(".ahud-mini-title").innerText();
 const route=page.locator(".wmap-journey");
 const zone=k=>page.locator('.ua-zone[data-key="'+k+'"]');
 const self=()=>page.locator(".wmap-self").evaluate(e=>[e.style.left,e.style.top]);
 const clickAtlas=async()=>{await page.click(".wmap-continent");await zone("ne").waitFor()};
 const openM=async()=>{await page.keyboard.press("m");await page.waitForSelector(".wmap-continent");await page.waitForTimeout(300)};
 const closeM=async()=>{await page.keyboard.press("Escape");await page.waitForSelector(".wmap",{state:"hidden"})};
 await openM();const before=await self();await closeM();
 await mini.click({button:"right"});await page.waitForTimeout(950);
 assert(await page.locator(".wmap").isHidden());
 await page.locator(".ahud-mini-ctl button:enabled").first().click();
 assert(await page.locator(".wmap").isHidden());
 await mini.click();await page.waitForSelector(".wmap-continent");await page.waitForTimeout(360);
 assert.deepEqual(await self(),before);console.log("minimap: RMB idle, +/- isolated, LMB opens M");
 await clickAtlas();
 await zone("e-02").click({button:"right"});assert(await page.locator(".ua-locked").isVisible());
 await zone("ne").click({button:"right"});assert(await page.locator("#roster").isVisible());
 await zone("e").click();assert(await route.isHidden());assert(await page.locator(".ua-land").isVisible());
 await zone("e").click({button:"right"});await route.waitFor({timeout:3000});
 await route.locator("button").click();assert(await route.isHidden());
 await openM();await clickAtlas();await zone("c").click({button:"right"});await route.waitFor({timeout:3000});
 await page.keyboard.down("s");await page.waitForTimeout(160);await page.keyboard.up("s");assert(await route.isHidden());
 console.log("locked, current, info-only, stop and manual input OK");
 await openM();await clickAtlas();await zone("sw").click({button:"right"});await route.waitFor({timeout:3000});
 console.log("journey",await room(),await route.innerText());
 await page.waitForTimeout(950);await shot("journey");await openM();await page.waitForSelector(".wmap-walk-pin");
 await shot("leg");await closeM();
 let last="",seenTown=false;
 for(let i=0;i<180;i++){
   const here=await room();const label=await route.innerText();
   if(last!==here+label){console.log(i,here,label);last=here+label}
   if(here.includes("หมู่บ้าน")&&label.includes("2/2")&&!seenTown){
     seenTown=true;await page.waitForTimeout(2200);await shot("town");
   }
   if(await route.isHidden())break;
   await page.waitForTimeout(960);
 }
 assert(seenTown);assert.match(await room(),/กระโจม/);assert(await route.isHidden());
 await page.waitForTimeout(2000);await shot("arrived");assert.deepEqual(errs,[]);
 console.log("meadow -> town -> camp OK");
} catch(err){console.log(errs);await shot("failure");throw err} finally {await browser.close();child.kill()}
