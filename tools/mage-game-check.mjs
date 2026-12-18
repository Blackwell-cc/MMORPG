// Run in the repo root after starting tools/mage-game.mjs with an empty room.
// Only keyboard and pointer input control the characters. No state injection.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(new URL("../previews/npc-motion-v71/package.json", import.meta.url))("playwright");
const browser = await chromium.launch({ headless: true, ...(existsSync(chromium.executablePath()) ? {} : { channel:"chrome" }) });
const out = "coord/screens-mage-game/";
mkdirSync(out, { recursive:true });
const errors = [];
const record = process.argv.includes("--record");
const url = "http://127.0.0.1:5318/?port=2568";
const frames = [];
const session = async mage => {
  const page = await browser.newPage({ viewport: { width:1600, height:900 } });
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", e => { if (e.type() === "error") errors.push(e.text()); });
  page.on("response", r => { if (r.status() >= 400) errors.push(r.status()+" "+r.url()); });
  await page.goto(url + (mage ? "&mage=1" : ""));
  await page.waitForFunction(() => window.__upclassGame?.scene.scenes[0]?.link?.state?.monsters?.size === 24);
  const input = page.locator(".nm-root input");
  await input.waitFor();
  await input.fill((mage ? "Aster" : "Rowan") + Math.floor(Math.random()*9000+1000));
  if (mage) {
    await page.waitForFunction(() => document.querySelector(".nm-warrior")?.src.startsWith("data:image"));
    await page.waitForTimeout(300);
    if (record) await page.screenshot({path:out+"01-register.png"});
  }
  await page.keyboard.press("Enter");
  await input.waitFor({state:"hidden"});
  await page.waitForTimeout(900);
  const active = await page.evaluate(() => {
    const s = window.__upclassGame.scene.scenes[0], l = s.link;
    return [l.status,l.state.mapId,l.state.players.get(l.sessionId).mageTrial,s.world.mage.has(l.sessionId)];
  });
  assert.deepEqual(active,["connected","meadow-01",mage,mage]);
  return page;
};
async function encode() {
  const seconds = frames.at(-1).at - frames[0].at;
  console.log(frames.length,seconds,"seconds");
  assert.ok(frames.length > 60);
  const movie = spawn("ffmpeg",["-loglevel","error","-y","-f","image2pipe","-vcodec","mjpeg","-framerate","30","-i","-","-an","-c:v","libx264","-crf","18","-pix_fmt","yuv420p","-movflags","+faststart",out+"Mage-Game.mp4"],{windowsHide:true,stdio:["pipe","ignore","inherit"]});
  const finished = once(movie,"exit");
  let i=0;
  for (let j=0;j<seconds*30;j++) {
    while (frames[i+1] && frames[i+1].at-frames[0].at <= j/30) i++;
    if (!movie.stdin.write(frames[i].jpg)) await once(movie.stdin,"drain");
  }
  movie.stdin.end();
  assert.equal((await finished)[0],0);
}
try {
  const page = await session(true);
  const inspect = () => page.evaluate(() => {
    const s = window.__upclassGame.scene.scenes[0], l = s.link, me = l.state.players.get(l.sessionId);
    const t = s.monsters.get("bun-1"), c = s.cameras.main;
    const point = (x,y) => [(x-c.worldView.x)*c.zoom,(y-c.worldView.y)*c.zoom];
    return {x:me.x,y:me.y,hp:me.hp,exp:me.exp,lock:s.mageLock,casts:s.swingLog.filter(a=>a.moveId==="mage.basic").length,
      kills:s.hitLog.filter(h=>h.killed && h.targetId==="bun-1").length,
      distance:t && Math.hypot(t.rx-me.x,t.ry-me.y),target:t && point(t.rx,t.ry-33),
      drops:[...l.state.drops.values()].map(d=>({item:d.itemTypeId,point:point(d.x,d.y)})),
      candidate:s.pickupCandidate,picked:s.pickupLog.filter(p=>p.ok).map(p=>p.itemTypeId)};
  });
  const walk = async (key,ms) => {
    await page.keyboard.down(key);
    await page.waitForTimeout(ms);
    await page.keyboard.up(key);
  };
  const snap = async name => { if(record) await page.screenshot({path:out+name+".png"}); };
  const client = await page.context().newCDPSession(page);
  if (record) {
    client.on("Page.screencastFrame",e=>{
      if (!frames.length || e.metadata.timestamp-frames.at(-1).at>1/45)
        frames.push({at:e.metadata.timestamp,jpg:Buffer.from(e.data,"base64")});
      client.send("Page.screencastFrameAck",{sessionId:e.sessionId}).catch(()=>{});
    });
    await client.send("Page.startScreencast",{format:"jpeg",quality:93,everyNthFrame:1});
  }
  let first = await inspect();
  console.log("spawn",first);
  if (first.distance > 426) {
    await walk("a",Math.min(1100,(first.distance-400)*6));
    await page.waitForTimeout(300);
    first = await inspect();
  }
  await page.mouse.move(...first.target);
  await page.waitForTimeout(300);
  await page.mouse.click(...(await inspect()).target);
  await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].mageLock==="bun-1",null,{timeout:2500});
  await walk("a",300);
  await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].world.mage.shots.size>0,null,{timeout:3500});
  await snap("02-bolt");
  await page.waitForTimeout(350);
  const approach = await inspect();
  await walk("d",850);
  await page.waitForTimeout(420);
  const moving = await inspect();
  console.log("kite",moving);
  assert.equal(moving.lock,"bun-1");
  assert.ok(approach.x < first.x-5 && moving.x > approach.x+8, "walk forward and then back from the actual turn point");
  assert.ok(moving.casts >= 2);
  await page.waitForFunction(()=>{
    const l=window.__upclassGame.scene.scenes[0].link;
    return l.state.players.get(l.sessionId).hp<100;
  },null,{timeout:10000});
  await walk("w",740);
  await page.waitForFunction(()=>{
    const s=window.__upclassGame.scene.scenes[0],l=s.link;
    return !s.mageLock && l.state.players.get(l.sessionId).exp>0;
  },null,{timeout:16000});
  await page.waitForTimeout(400);
  const result=await inspect();
  console.log("reward",result);
  assert.equal(result.kills,1);
  if (result.drops.length) {
    if(!result.candidate) await page.mouse.click(...result.drops[0].point,{button:"right"});
    await page.waitForFunction(()=>!!window.__upclassGame.scene.scenes[0].pickupCandidate,null,{timeout:3500});
    await page.keyboard.press("f");
    await page.waitForFunction(()=>window.__upclassGame.scene.scenes[0].pickupLog.some(p=>p.ok),null,{timeout:3000});
    console.log("received",(await inspect()).picked);
  }
  await page.waitForTimeout(550);
  await snap("03-reward");
  await page.waitForTimeout(950);
  if (record) {
    await client.send("Page.stopScreencast");
    await encode();
  }
  const viewer = await session(false);
  const sid = await page.evaluate(()=>window.__upclassGame.scene.scenes[0].link.sessionId);
  await viewer.waitForFunction(id=>window.__upclassGame.scene.scenes[0].world.mage.has(id),sid,{timeout:5000});
  await page.bringToFront();
  await page.keyboard.press("q");
  const actionId = await (await viewer.waitForFunction(id=>[...window.__upclassGame.scene.scenes[0].world.mage.shots.values()].find(b=>b.actorId===id)?.actionId,sid,{timeout:4500})).jsonValue();
  if(record) await viewer.screenshot({path:out+"04-pair.png"});
  await page.keyboard.press("Escape");
  const contact = await (await viewer.waitForFunction(action=>window.__upclassGame.scene.scenes[0].hitLog.find(h=>h.actionId===action && h.shown),actionId,{timeout:3500})).jsonValue();
  await page.waitForFunction(action=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>h.actionId===action),contact.actionId);
  const after = await inspect();
  await page.waitForTimeout(1400);
  assert.equal((await inspect()).lock,undefined);
  assert.equal((await inspect()).casts,after.casts);
  console.log("Warrior observed",contact.targetId,contact.damage,"Esc stopped auto fire");
  assert.deepEqual(errors,[]);
} finally {
  console.log("browser errors",errors.slice(0,5));
  await browser.close();
}
