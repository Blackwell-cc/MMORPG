// npm run playtest, then node tools/check-shared-mage.cjs (Playwright + Chrome).
// Creates two fresh local playtest characters in one browser. No game state injection.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const root = "http://localhost:5173/";
const output = process.env.G58_OUTPUT;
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
  if (job === "mage") await snapshot(p, "picker");
  await p.locator("#enter").click();
  await p.waitForURL(root + (job === "mage" ? "?mage=1" : "?play=warrior"));
  const input = p.locator(".nm-root input");
  await input.fill((job === "mage" ? "Mira" : "Aster") + suffix);
  await p.keyboard.press("Enter");
  await input.waitFor({state:"hidden"});
  await p.waitForFunction(() => {
    const s = window.__upclassGame?.scene.scenes[0], l = s?.link;
    return l?.status === "connected" && l.state?.players.get(l.sessionId) && s.self;
  });
  const state = await p.evaluate(() => {
    const s = window.__upclassGame.scene.scenes[0], l = s.link;
    return {id:l.sessionId, room:l.room.roomId, map:l.state.mapId, mage:l.state.players.get(l.sessionId).mageTrial};
  });
  console.log(job, state);
  assert.equal(state.mage, job === "mage");
  assert.equal(state.map, "meadow-01");
  return {p,...state};
}
async function run() {
  const browser = await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]});
  const ctx = await browser.newContext({viewport:{width:1280,height:720},locale:"th-TH"});
  try {
    const w = await enter(ctx, "warrior");
    const m = await enter(ctx, "mage");
    assert.ok(w.room && w.room === m.room && w.id !== m.id);
    for (const {p} of [w,m]) await p.waitForFunction(([war,mage]) => {
      const s = window.__upclassGame.scene.scenes[0], players = s.link.state.players;
      return players.get(war)?.mageTrial === false && players.get(mage)?.mageTrial === true &&
        s.world.mage.has(mage) && !s.world.mage.has(war);
    }, [w.id,m.id]);
    await m.p.keyboard.down("a");
    await m.p.waitForTimeout(610);
    await m.p.keyboard.up("a");
    await m.p.waitForTimeout(550);
    await snapshot(w.p,"warrior");
    await m.p.keyboard.press("q");
    await m.p.waitForFunction(() => window.__upclassGame.scene.scenes[0].world.mage.shots.size > 0);
    await snapshot(m.p,"mage");
    const hit = await m.p.waitForFunction(id => {
      const s = window.__upclassGame.scene.scenes[0];
      return s.hitLog.find(h => s.swingLog.some(a=>a.actionId === h.actionId && a.actorId === id && a.moveId === "mage.basic"));
    },m.id);
    const {actionId,targetId,hpAfter} = await hit.jsonValue();
    await w.p.waitForFunction(([id,t,hp]) => window.__upclassGame.scene.scenes[0].hitLog.some(h =>
      h.actionId === id && h.targetId === t && h.hpAfter === hp), [actionId,targetId,hpAfter]);
    console.log("Same Mage hit on both clients", targetId, hpAfter);
    await m.p.keyboard.press("Escape");
    await m.p.reload();
    await m.p.waitForFunction(([name,war]) => {
      const s = window.__upclassGame?.scene.scenes[0], l = s?.link, me = l?.state?.players?.get(l.sessionId);
      return me?.mageTrial && me.name === name && l.state.players.has(war) && !document.querySelector(".nm-root input")?.offsetWidth;
    }, ["Mira" + suffix,w.id]);
    assert.deepEqual(errors, []);
    console.log("Reload preserved Mage and Warrior");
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
