import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {resolve,dirname,sep} from "node:path";
import {writeFileSync} from "node:fs";
import assert from "node:assert/strict";
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,"../..");
const {chromium}=createRequire(resolve(process.env.PLAYWRIGHT_DIR || resolve(here,"../npc-motion-v71"),"package.json"))("playwright");
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
try{
  const page=await browser.newPage({viewport:{width:1536,height:982}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("requestfailed",r=>errors.push(r.url()));
  if(process.argv.includes("--minimap")){
    await page.route("https://preview.test/**",async route=>{
      const file=resolve(root,"."+decodeURIComponent(new URL(route.request().url()).pathname));
      assert(file.startsWith(root+sep));await route.fulfill({path:file});
    });
    await page.goto("https://preview.test/previews/village-gates-live/index.html");
  }else await page.goto(new URL("./index.html",import.meta.url).href);
  await page.waitForFunction(()=>window.gateReview?.gates.length===4);
  await page.evaluate(()=>document.fonts.ready);
  const snap=async name=>{
    if(!process.argv.includes("--capture"))return;
    await page.mouse.move(-1,-1);
    await page.waitForTimeout(170);
    await page.locator("main").screenshot({path:resolve(here,name),quality:94});
  };
  if(process.argv.includes("--minimap")){
    const url=await page.evaluate(()=>gateReview.minimap());
    assert(url.startsWith("data:image/webp"));
    writeFileSync(resolve(root,"art/final/village-gates-live/town-01.webp"),Buffer.from(url.split(",")[1],"base64"));
  }
  await snap('four.jpg');await page.click('#map');await page.waitForTimeout(140);await snap('map.jpg');for(const [i,name] of ["north","east","south","west"].entries()){await page.locator('.gates button').nth(i).click();await page.waitForTimeout(140);await snap(name+'.jpg')}

for(const [width,height] of [[1366,768],[390,844],[820,980],[320,660],[1536,982]]){
 await page.setViewportSize({width,height});
 await page.locator("#lv").evaluate(e=>{e.value="3";e.dispatchEvent(new Event("input"))});await page.click("#four");await page.waitForTimeout(135);
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
 if(width===390)await snap("mobile.jpg");
 if(width===1366)await snap("laptop.jpg");
 for(let i=0;i<4;i++){
   await page.locator(".gates button").nth(i).click();
   assert.equal(await page.evaluate(()=>gateReview.state().index),i);
   assert.equal(await page.evaluate(()=>gateReview.state().mode),"walk");
   await page.locator('#lv').evaluate((e,i)=>{e.value=String([3,9,6,2][i]);e.dispatchEvent(new Event('input'))},i);
   if(i===1)assert.match(await page.locator(".gates button").nth(1).getAttribute('aria-label'),/เหมาะสม/);
 }
 console.log('width',width,'ok');
}
await page.locator('#lv').evaluate(e=>{e.value='3';e.dispatchEvent(new Event('input'))});
await page.locator("#center").click();await page.keyboard.down('w');await page.waitForTimeout(300);await page.keyboard.up("w");
assert(await page.evaluate(()=>gateReview.player.y<2280));
await page.keyboard.press('m');assert.equal(await page.evaluate(()=>gateReview.state().mode),"map");
await page.click("#collide");assert(await page.evaluate(()=>gateReview.state().showEdges));await page.click("#collide");
await page.locator(".gates button").nth(2).click();await page.click('#auto');await page.waitForFunction(()=>!gateReview.state().walking,undefined,{timeout:30000});
assert(await page.evaluate(()=>Math.abs(gateReview.player.y-4010)<1));
assert.match(await page.locator("#here").textContent(),/ยังไม่เปิด/);
console.log("walk and lock OK");
await page.locator(".gates button").nth(3).click();
await page.keyboard.down("a");
await page.waitForFunction(()=>gateReview.player.x<480,undefined,{timeout:10000});
await page.keyboard.up("a");
assert(await page.evaluate(()=>gateReview.player.y===1810));
assert.match(await page.locator("#here").textContent(),/บันไดป่า/);
await page.keyboard.down("a");
await page.waitForFunction(()=>gateReview.player.x<230,undefined,{timeout:10000});
await page.keyboard.up("a");
assert(await page.evaluate(()=>gateReview.player.y===1810));
await snap("west-walk.jpg");
console.log("west: keyboard through ring onto stairs OK");
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
