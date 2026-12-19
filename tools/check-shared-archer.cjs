// node --import tsx tools/archer-playtest.mts, then node tools/check-shared-archer.cjs (Playwright + Chrome).
// Creates three fresh local playtest characters in one browser. No game state injection.
const { chromium } = require("node:module").createRequire(require.resolve("../previews/npc-motion-v71/package.json"))("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const root = "http://127.0.0.1:5330/";
const output = process.env.G531_OUTPUT;
const suffix = String(1000 + Math.floor(Math.random() * 9000));
const errors = [];
async function snapshot(p, name) {
  if (output) {
    fs.mkdirSync(output, {recursive: true});
    await p.screenshot({path: output + "/" + name + ".png"});
  }
}
async function enter(ctx, job) {
  const p = await ctx.newPage();
  p.on("pageerror", e => errors.push(e.message));
  p.setDefaultTimeout(20000);
  await p.goto(root);
  await p.locator("[data-card=" + job + "]").click();
  if (job === "archer") {
    await p.waitForTimeout(250);
    await snapshot(p, "picker");
  }
  await p.locator("#enter").click();
  await p.waitForURL(url => url.searchParams.get("port") === "2576" &&
    (job==="warrior" ? url.searchParams.get("play")==="warrior" : url.searchParams.get(job)==="1"));
  const input = p.locator(".nm-root input");
  await input.fill((job === "mage" ? "Mira" : job === "archer" ? "Fern" : "Aster") + suffix);
  await p.keyboard.press("Enter");
  await input.waitFor({state:"hidden"});
  await p.waitForFunction(() => {
    const s = window.__upclassGame?.scene.scenes[0], l = s?.link;
    return l?.status === "connected" && l.state?.players.get(l.sessionId) && s.self;
  });
  const state = await p.evaluate(() => {
    const s = window.__upclassGame.scene.scenes[0], l = s.link;
    return {id:l.sessionId, room:l.room.roomId, map:l.state.mapId, archer:l.state.players.get(l.sessionId).archerTrial, mage:l.state.players.get(l.sessionId).mageTrial};
  });
  console.log(job, state);
  assert.equal(state.archer,job==="archer");
  assert.equal(state.mage, job === "mage");
  assert.equal(state.map, "meadow-01");
  return {p,...state};
}
async function run() {
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  const ctx = await browser.newContext({viewport:{width:1280,height:720},locale:"th-TH"});
  try {
    async function walk(p,key) {
      await p.keyboard.down(key);
      await p.waitForTimeout(1050);
      await p.keyboard.up(key);
      await p.waitForTimeout(220);
    }
    const w = await enter(ctx,"warrior");
    await walk(w.p,"a");
    const m = await enter(ctx,"mage");
    await walk(m.p,"d");
    const a = await enter(ctx,"archer");
    assert.ok(w.room && w.room===m.room && w.room===a.room);
    assert.equal(new Set([w.id,m.id,a.id]).size,3);
    for(const {p} of [w,m,a]) await p.waitForFunction(([w,m,a])=>{
      const s=window.__upclassGame.scene.scenes[0], players=s.link.state.players;
      return players.has(w) && players.get(m)?.mageTrial && players.get(a)?.archerTrial &&
        s.world.archer.has(a) && !!s.world.archer.textures?.tailor && s.world.mage.has(m) && !s.world.archer.has(w) && !s.world.archer.has(m);
    },[w.id,m.id,a.id]);
    await a.p.waitForTimeout(2350);
    const position = () => a.p.evaluate(()=>{
      const l=window.__upclassGame.scene.scenes[0].link;
      return l.state.players.get(l.sessionId).y;
    });
    const startY = await position();
    await snapshot(a.p,"shared");
    await a.p.keyboard.press("q");
    await a.p.keyboard.down("s");
    const flight = await a.p.waitForFunction(capture=>{
      const game=window.__upclassGame, scene=game.scene.scenes[0];
      if (!scene.world.archer.shots.size) return false;
      return capture ? scene.world.canvas.toDataURL("image/png") : true;
    },!!output);
    await a.p.keyboard.up("s");
    if (output) fs.writeFileSync(output+"/flight.png",Buffer.from((await flight.jsonValue()).split(",")[1],"base64"));
    await snapshot(a.p,"shot");
    assert.ok((await position()) > startY + 10, "Archer moves while shooting");
    const hit = await a.p.waitForFunction(id=>{
      const s=window.__upclassGame.scene.scenes[0];
      return s.hitLog.find(h=>s.swingLog.some(act=>act.actorId===id && act.actionId===h.actionId && act.moveId==="archer.volley"));
    },a.id);
    const {actionId,targetId,hpAfter}=await hit.jsonValue();
    for(const {p} of [w,m]) await p.waitForFunction(([id,t,hp])=>window.__upclassGame.scene.scenes[0].hitLog.some(h=>
      h.actionId===id && h.targetId===t && h.hpAfter===hp),[actionId,targetId,hpAfter]);
    console.log("Same Archer hit in all three tabs",targetId,hpAfter);
    await a.p.keyboard.press("Escape");
    await a.p.waitForFunction(()=>!window.__upclassGame.scene.scenes[0].rangedLock);
    const clickPoint = await a.p.evaluate(id => {
      const s=window.__upclassGame.scene.scenes[0], c=s.cameras.main, t=s.monsters.get(id);
      return [(t.rx-c.worldView.x)*c.zoom,(t.ry-33-c.worldView.y)*c.zoom];
    },targetId);
    await a.p.mouse.click(...clickPoint);
    await a.p.waitForFunction(id=>window.__upclassGame.scene.scenes[0].rangedLock===id,targetId);
    await a.p.waitForFunction(id=>{
      const s=window.__upclassGame.scene.scenes[0], l=s.link;
      return !s.rangedLock && s.hitLog.some(h=>h.targetId===id && h.killed) && l.state.players.get(l.sessionId).exp>0;
    },targetId);
    const xp=await a.p.evaluate(()=>{
      const l=window.__upclassGame.scene.scenes[0].link;
      return l.state.players.get(l.sessionId).exp;
    });
    console.log("Click relocked, killed and gained EXP",xp);
    await a.p.waitForTimeout(350);
    await snapshot(a.p,"reward");
    await a.p.reload();
    await a.p.waitForFunction(([name,war,mage,xp])=>{
      const s=window.__upclassGame?.scene.scenes[0],l=s?.link,me=l?.state?.players?.get(l.sessionId);
      return me?.archerTrial && me.exp===xp && me.name===name && l.state.players.has(war) && l.state.players.has(mage) && !document.querySelector(".nm-root input")?.offsetWidth;
    },["Fern"+suffix,w.id,m.id,xp]);
    assert.deepEqual(errors,[]);
    console.log("Reload preserved Archer, Mage and Warrior");
  } catch (e) {
    console.error(errors);
    for (const [i,p] of ctx.pages().entries()) await snapshot(p, "failure-" + i).catch(()=>{});
    throw e;
  } finally {
    for (const p of ctx.pages()) {
      await p.evaluate(() => window.__upclassGame?.scene.scenes[0]?.link?.room?.leave(true)).catch(() => {});
    }
    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
