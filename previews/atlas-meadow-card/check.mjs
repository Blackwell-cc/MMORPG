import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR??"previews/npc-motion-v71","package.json"))("playwright");
const dir=fileURLToPath(new URL(".",import.meta.url));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
try{
 for(const [width,height,hasTouch] of [[1600,960,false],[1366,768,false],[390,844,true]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch});
  p.setDefaultTimeout(60000);
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("request",r=>{if(r.url().startsWith("http"))errors.push("network")});
  await p.goto(pathToFileURL(dir+"index.html").href);
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(el=>el.decode()))});
  const hasSheet=await p.evaluate(async()=>{const css=getComputedStyle(document.querySelector(".portrait")).backgroundImage;if(!css.startsWith("url("))return false; const pic=new Image();pic.src=css.slice(5,-2);await pic.decode();return pic.width===1536&&pic.height===1024});assert(hasSheet,"portrait sheet missing");
  const el=s=>p.locator(s);
  const pick=async s=>hasTouch?el(s).tap():el(s).click();
  const shot=async k=>{await p.mouse.move(0,0);await p.waitForTimeout(180);await p.screenshot({path:dir+k+".jpg",fullPage:true,quality:94})};
  if(width===1600){await shot("world");console.log("World shot ready");}
  if(width===1366)await shot("laptop");
  if(hasTouch)await shot("phone");
  assert.equal(await el("#roster button").count(),6);
  for(let i=0;i<6;i++){
   await pick('[data-m="'+i+'"]');
   assert.equal(await el("#loot button").count(),7);
   if(width===1600){
    await p.evaluate(async()=>{await Promise.all([...document.querySelectorAll("#loot img")].map(el=>el.decode()))});
    for(let j=0;j<7;j++){
      await pick('[data-d="'+j+'"]');
      assert.equal(await el("#detail strong").innerText(),await el('[data-d="'+j+'"]').getAttribute("aria-label"));
    }
   }
  }
  if(width===1600){
   await p.mouse.move(0,0);
   await el("aside").screenshot({path:dir+"goblin.png"});
  }
  await pick("#boss");assert(await el("dialog").isVisible());
  if(width===1600)await el("dialog").screenshot({path:dir+"proposal.png"});
  if(hasTouch)await pick("#dismiss");else await p.keyboard.press("Escape");
  assert(!await el("dialog").isVisible());
  await pick("#far");await pick("#near");await pick('[data-m="0"]');await pick('[data-d="5"]');
  await pick("summary");assert(await el("dl").isVisible());
  const over=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.querySelector("aside").scrollWidth-document.querySelector("aside").clientWidth]);
  assert(over.every(x=>x<=1));assert.deepEqual(errors,[]);
  console.log("PASS",width,height,over);await p.close();
 }
}finally{await browser.close()}
