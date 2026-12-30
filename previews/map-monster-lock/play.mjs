import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { LIVE_MAPS, switchesFor } from "../../tools/test-live-maps.mts";
import { atlasMapIds } from "../../packages/client/src/ui/atlas.ts";

const output = "previews/map-monster-lock";
const { chromium } = createRequire(path.resolve(process.env.PLAYWRIGHT_DIR, "package.json"))("playwright");
const env = { ...process.env, ...switchesFor(LIVE_MAPS) };
const save = path.join(fs.mkdtempSync(path.join(tmpdir(), "upclass-authored-")), "test.sqlite");
const port = 29987, vitePort = 29988, base = "http://127.0.0.1:";
for (const p of [port, vitePort]) assert(!(await fetch(base+p).catch(()=>null)), "occupied "+p);
const launch = args => {
  const child = spawn(process.execPath, args, {env, stdio:"ignore"});
  return child;
};
async function ready(url) {
  for(let i=0;i<160;i++){
    const response=await fetch(url).catch(()=>null);
    if(response&&(response.ok||url.endsWith("/health")))return;
    await new Promise(r=>setTimeout(r,250));
  }
  throw Error("not ready "+url);
}
const server=launch(["--import","tsx","tools/e2e/test-server.mts","--port",String(port),"--save",save,"--start-map","town-01"]);
const vite=launch(["node_modules/vite/bin/vite.js","--config","packages/client/vite.config.ts","--host","127.0.0.1","--port",String(vitePort),"packages/client"]);
let browser;
try {
  await ready(base+port+"/health");await ready(base+vitePort);
  const denied=await fetch(base+port+"/matchmake/joinOrCreate/dawnsteam-gorge",{method:"POST",headers:{"content-type":"application/json"},body:"{}"});
  const deniedBody=await denied.text();console.log("closed matchmake",denied.status,deniedBody.slice(0,200));assert(denied.status>=400,"closed room must reject matchmaking");
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH??"C:/Program Files/Google/Chrome/Application/chrome.exe",args:["--mute-audio"]});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(base+vitePort+"/?mute=1&port="+port+"&map=town-01&name=MapLockTester&slot=maplock",{waitUntil:"domcontentloaded"});
  await page.locator(".nm-submit").waitFor({state:"visible",timeout:60000});await page.locator(".nm-submit").click();
  await page.waitForFunction(()=>window.__upclass?.scene?.link?.state?.mapId==="town-01"&&window.__upclass?.predicted(),null,{timeout:90000});
  await page.locator("#arrival").waitFor({state:"hidden",timeout:90000});
  await page.locator(".map-cover").waitFor({state:"hidden",timeout:90000});
  await page.keyboard.press("m");
  await page.locator(".wmap-continent").waitFor({state:"visible"});
  await page.locator(".wmap-continent").click();
  let opened=0,locked=0;
  for(const [key,id] of Object.entries(atlasMapIds)){
    const zone=page.locator('svg .ua-zone[data-key="'+key+'"]');
    const label=await zone.getAttribute("aria-label");
    if(LIVE_MAPS.includes(id)){assert(!label.includes("ยังไม่เปิด"),id);opened++;}
    else {assert(label.includes("ยังไม่เปิด"),id);locked++;}
  }
  const zone=page.locator('svg .ua-zone[data-key="n-01"]');
  await zone.click();
  await page.locator(".u-atlas aside .ua-tag").waitFor({state:"visible"});
  assert.match(await page.locator(".u-atlas aside").innerText(),/ยังเดินทางเข้าเขตนี้ไม่ได้/);
  assert.equal(await page.locator(".u-atlas aside .ua-walk-go,.u-atlas aside .ua-warp-go").count(),0);
  await zone.click({button:"right"});
  assert(await page.locator(".u-atlas aside").isVisible());
  assert.equal(await page.evaluate(()=>window.__upclass.scene.link.state.mapId),"town-01");
  await page.screenshot({path:output+"/world-map.jpg",quality:94});
  assert.deepEqual(errors,[]);
  fs.writeFileSync(output+"/verification.json",JSON.stringify({opened,locked,closedRoomHttp:denied.status,lockedCard:true,rightClickBlocked:true},null,2)+"\n");
  console.log("Browser:", opened, "open,",locked,"locked; matchmaking",denied.status);
} finally { await browser?.close();server.kill();vite.kill(); }
