// (G6.228 แชมป์ 2 ม.ค. 2027) ธารน้ำแข็งมงกุฎขาวในเบราว์เซอร์จริง: Warrior ยืนข้างมอนทั้ง 6 ชนิด เปิดกระเป๋าและแผนที่
//   ตั้งสวิตช์ UPCLASS_WINTERSTORM_PASS=1 UPCLASS_WHITECROWN_GLACIER=1 (with chain switches) ทั้งตอนเปิด vite และตอนรันไฟล์นี้
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5292 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/whitecrown-look.mts [--client http://127.0.0.1:5292] [--job warrior] [--out <folder>]
// Throwaway save, muted. Waits for D:/upclass-tmp/browser.lock and gives it back.
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { matchMaker } from "@colyseus/core";
import { WHITECROWN_GEAR } from "@upclass/shared/data/whitecrown-gear.ts";
import { rollAccessoryQuality, rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5292"), JOB = opt("job", "warrior"), LOCK = "D:/upclass-tmp/browser.lock", MAP = "whitecrown-glacier-01";
if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await sleep(1000);
writeFileSync(join(LOCK, "who"), `lead whitecrown-look ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true); // อาชีพจริงของตัวละคร (ไม่เปิด = ทุกคนเป็น Warrior)
const temp = mkdtempSync(join(tmpdir(), "whitecrown-look-")), out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
const services = createDurableServices(join(temp, "save.sqlite")) as any;
const port = await freePort(), server = createServer(services);
await server.listen(port);

const key = randomUUID(), name = "White" + JOB.slice(0, 4);
const { playerId } = await services.save.loadOrCreatePlayer(key, name);
await services.save.applyKillReward({ playerId, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, 49).reduce((a, b) => a + b, 0), newLevel: 50, newExp: 0 });
if (!(await services.save.changeFirstClass({ playerId, jobId: JOB, level: 50 })).ok) throw new Error("เปลี่ยนอาชีพไม่ได้");
for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
for (const id of [...WHITECROWN_GEAR.map((g) => g.id), "acc-whitecrown", "wc-loot-1", "wc-loot-7", "wc-loot-13"] as string[]) {
  const quality = rollForestQuality(id, randomUUID(), () => 0.95) ?? rollAccessoryQuality(id, randomUUID(), () => 0.95);
  const [drop] = services.loot.spawnDrops({ monsterId: randomUUID(), x: 1, y: 1, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId: id, qty: 1, x: 1, y: 1, ...(quality ? { quality } : {}) }] });
  const got = await services.loot.pickup({ requestId: randomUUID(), playerId, playerX: 1, playerY: 1, dropId: drop.dropId, now: 1 });
  if (quality) console.log(id, (await services.equipment.answer({ requestId: randomUUID(), playerId, kind: "equip", level: 50, role: JOB, stackId: got.stack.stackId, dead: false })).ok ? "worn" : "not for " + JOB);
}
await services.save.setLastMap(playerId, MAP, { x: 6279, y: 6269 });

const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--disable-gpu"] });
let failed = 0;
try {
  const [W, H] = opt("size", "1366x768").split("x").map(Number) as [number, number], phone = W < 900;
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) })).newPage();
  page.setDefaultTimeout(35_000);
  page.on("pageerror", (e: Error) => { failed++; console.log("FAIL page error", e.message); });
  page.on("response", (r: any) => { if (r.status() >= 400 && !/account-api|\/beta$/.test(r.url())) { // เซิร์ฟเวอร์ทดลองไม่มีระบบบัญชี
    failed++; console.log("FAIL", r.status(), r.url()); } });
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.addInitScript(({ slot, key }: any) => localStorage.setItem("upclass.playerKey." + slot, key), { slot: name, key });
  await page.addInitScript(() => setInterval(() => { const naming = (window as any).__upclass?.naming?.(); if (naming?.flow.phase === "editing") naming.submit(); }, 180));
  await page.goto(`${CLIENT}/?port=${port}&slot=${name}&name=${name}&mute=1`, { timeout: 120_000 });
  await page.waitForFunction(() => { const u = (window as any).__upclass; return u?.view?.().status === "connected" && u.view().players.some((x: any) => x.self) && !u.naming?.()?.open; }, null, { timeout: 120_000 });
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({ state: "hidden", timeout: 90_000 });
  const notice = page.locator(".un-window .un-go");
  for (let i = 0; i < 4 && await notice.isVisible(); i++) { await notice.click(); await sleep(400); }
  const shot = (n: string) => page.screenshot({ path: join(out, `${JOB}-${n}.jpg`), type: "jpeg", quality: 88 });
  const rooms = await matchMaker.query({});
  const room = rooms.map((r) => matchMaker.getLocalRoomById(r.roomId) as any).find((r) => [...(r?.runtimes?.values?.() ?? [])].some((rt: any) => rt.playerId === playerId));
  const rt = [...room.runtimes.values()].find((x: any) => x.playerId === playerId) as any;
  const map = await page.evaluate(() => (window as any).__upclass.scene.mapId); console.log("map", map, "monsters", room.state.monsters.size); if(map!==MAP || room.state.monsters.size!==336)throw Error("Wrong map or population");
  const alive = setInterval(() => { rt.state.hp = rt.state.maxHp; }, 100);
  await shot(`0-entry-${W}`);
  if (phone) {
    await page.evaluate(() => { (document.querySelector(".tch-menu") as HTMLElement | null)?.click(); });
    await sleep(900); await shot(`menu-${W}`);
    console.log("discord in menu", await page.locator("[data-discord]").count());
    throw new Error("phone done");
  }
  const brains = [...room.state.monsters.keys()].map((id: string) => room.monster(id));
  for (const kind of ["wc-shard", "wc-crescent", "wc-cascade", "wc-bastion", "wc-reaper", "wc-crown"]) {
    const m = brains.find((b: any) => b.def.codexKey === kind && b.alive);
    rt.state.x = m.state.x + 110; rt.state.y = m.state.y + 20;
    await sleep(2500);
    await shot(kind);
    for (let i = 0; i < 160 && !m.attack; i++) await sleep(25);
    await sleep(250);
    await shot(kind + "-windup");
    m.die(room.now + 1e9);
  }
  clearInterval(alive);
  rt.state.x = 6279; rt.state.y = 6269; await sleep(2500);
  await page.keyboard.press("KeyI"); await sleep(1800); await shot("bag");
  await page.keyboard.press("Escape"); await sleep(500);
  await page.keyboard.press("KeyM"); await sleep(2500); await shot("atlas");
} catch (e) { failed++; console.log("FAIL", String(e).slice(0, 500)); }
await browser.close();
await server.gracefullyShutdown(false).catch(() => {});
console.log(failed ? `${failed} FAIL` : "ok", out);
process.exit(failed ? 1 : 0);
