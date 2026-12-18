// Run with the built client path. Never connects to an existing game.
import {spawn} from "node:child_process";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {mkdtempSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
const out=mkdtempSync(resolve(tmpdir(),"upclass-atlas-"));
const code=randomUUID().toUpperCase();
const secondCode=randomUUID().toUpperCase();
const env={...process.env,PORT:"29866",UPCLASS_HOST:"127.0.0.1",UPCLASS_INVITE_CODES:code+","+secondCode,UPCLASS_INVITE_FILE:"",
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
const shot=async name=>page.screenshot({path:"previews/atlas-live-card/"+name+".jpg",quality:93});
try{
 for(let i=0;i<200&&!started&&child.exitCode===null;i++)await page.waitForTimeout(100);
 assert(started,"temporary server did not start");
 await page.goto(url+"/?mute=1");
 await page.fill("#bg-input",code);await page.click(".bg-submit");
 await page.fill("#nm-input","AtlasHero");await page.click(".nm-submit");
 await page.waitForSelector(".nm-root",{state:"hidden"});
 await page.waitForTimeout(2800);
 await page.keyboard.press("m");await page.waitForSelector(".wmap-continent");
 await page.waitForTimeout(700);await shot("local");
 await page.click(".wmap-continent");await page.waitForSelector(".ua-zone");
 await page.waitForTimeout(700);console.log(await page.locator(".ua-home").innerText());
 await page.locator('.ua-zone[data-key="ne"]').click();
 assert.equal(await page.locator(".ua-zone").count(),37);await page.mouse.move(0,0);await page.waitForTimeout(450);await shot("ingame");
 for(let i=0;i<6;i++){
   await page.locator("#roster button").nth(i).click();
   assert.equal(await page.locator("#loot button").count(),7);
   for(let j=0;j<7;j++){
     const b=page.locator("#loot button").nth(j);
     await b.click();assert.equal(await page.locator("#detail strong").innerText(),await b.getAttribute("aria-label"));
   }
 }
 await page.click("#boss");await page.waitForSelector("#ua-lore");await shot("boss");
 await page.click(".ua-home");await page.mouse.move(0,0);await page.waitForTimeout(350);await shot("continent");
 await page.click('.ua-zone[data-key="se"]');await page.waitForTimeout(250);await page.mouse.move(0,0);
 assert((await page.locator("aside").innerText()).includes("อันตราย"));
 await page.click('.ua-zone[data-key="e"]');await page.mouse.move(0,0);
 assert((await page.locator("aside").innerText()).includes("หัวใจผลึก"));
 assert.equal(await page.locator(".ua-zone").count(),37);
 await page.waitForTimeout(500);await shot("inspect-cave");
 await page.click('.ua-back');
 assert.equal(await page.locator(".wmap-title").innerText(),"ทุ่งใบอ่อน");
 await page.keyboard.press("Escape");await page.waitForSelector(".wmap",{state:"hidden"});
 // A separate browser context and invite. No live credentials or saves.
 const friend=await browser.newPage({viewport:{width:1280,height:720}});
 friend.setDefaultTimeout(30000);
 await friend.goto(url+"/?mute=1");
 await friend.fill("#bg-input",secondCode);await friend.click(".bg-submit");
 await friend.fill("#nm-input","AtlasPal");await friend.click(".nm-submit");
 await friend.waitForSelector(".nm-root",{state:"hidden"});
 await friend.waitForTimeout(2500);
 await friend.keyboard.down("s");await friend.waitForTimeout(800);await friend.keyboard.up("s");
 await page.bringToFront();
 await page.keyboard.press("m");await page.waitForSelector(".wmap-other");
 await page.click(".wmap-continent");await page.click('.ua-zone[data-key="ne"]');
 await page.click('.ua-zone[data-key="e"]');await page.click(".ua-back");
 await page.waitForSelector(".wmap-other");
 assert.equal(await page.locator(".wmap-other").count(),1);
 await page.waitForTimeout(500);await shot("friends");
 console.log("two separate clients on the same map and one other marker OK");
 assert.deepEqual(errs,[]);
 console.log("isolated production build: invite, name, M, atlas, monster levels, danger, back and Esc OK");
}catch(e){await shot("failure");console.log(errs);throw e}finally{await browser.close();child.kill()}
