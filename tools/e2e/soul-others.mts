// (G5.249 แชมป์ 2 ม.ค. 2027) สองหน้าต่างจริง: คนข้าง ๆ เห็นทหารและท่าของ Soul Binder · เจ้าของเดินเร็วขึ้นโดยไม่ถูกดึงกลับ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5291 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/soul-others.mts [--client http://127.0.0.1:5291] [--out <folder>]
// เซฟชั่วคราวในเครื่อง เงียบเสมอ ถือล็อกเบราว์เซอร์กลาง
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { growthLedger, SKILL_TREE_REFUND } from "../../packages/server/src/growth/room-growth.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { order } from "../../packages/server/src/rooms/soul/index.mjs";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5291"), MAP = opt("map", "meadow-01"), LOCK = "D:/upclass-tmp/browser.lock";
if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await sleep(1000);
writeFileSync(join(LOCK, "who"), `soul-others ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const temp = mkdtempSync(join(tmpdir(), "soul-others-")), file = join(temp, "save.sqlite"), out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, JSON.stringify(more)); };

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const services = createDurableServices(file) as any, rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } }) as any });
const port = await freePort();
await server.listen(port, "127.0.0.1");
const db = new DatabaseSync(file, { timeout: 5000 }), now = Date.now(), LEVEL = 40;
async function seed(name: string, job: string, x: number, y: number) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  await services.save.applyKillReward({ playerId, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, LEVEL - 1).reduce((a, b) => a + b, 0), newLevel: LEVEL, newExp: 0 });
  if (!(await services.save.changeFirstClass({ playerId, jobId: job, level: LEVEL } as never)).ok) throw new Error("เปลี่ยนอาชีพไม่ได้");
  db.prepare("UPDATE players SET name_chosen=1, name_key=?, job_level=40 WHERE player_id=?").run(playerNameKey(name), playerId);
  await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
  db.prepare("DELETE FROM skill_ranks WHERE player_id=?").run(playerId);
  for (const s of (CLASS_SKILLS as any)[job].book.values()) db.prepare("INSERT INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)").run(playerId, s.id, Math.min(5, s.maxRank), now);
  for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  await services.save.setLastMap(playerId, MAP, { x, y });
  return { key, name, playerId };
}
const { MAP_LAYOUTS } = await import("@upclass/shared/data/maps.ts"), spawn = (MAP_LAYOUTS as any)[MAP].spawn;
const binder = await seed("SoulOne", "soul-binder", spawn.x, spawn.y), friend = await seed("WatcherTwo", "warrior", spawn.x + 130, spawn.y + 40);

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const live = (id: string) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])].map((rt: any) => ({ room: r, rt }))).filter((x) => x.rt.playerId === id).at(-1)!;
const errors: string[] = [];
async function open(p: { key: string; name: string }) {
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  page.setDefaultTimeout(40_000);
  page.on("pageerror", (e: Error) => errors.push(p.name + ": " + e.message));
  await page.addInitScript({ content: `globalThis.__name=(f)=>f;localStorage.setItem(${JSON.stringify("upclass.playerKey." + p.name)},${JSON.stringify(p.key)});` });
  await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.name, name: p.name, port: String(port) })}`, { timeout: 120_000 });
  await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.scene.arrival", undefined, { timeout: 90_000 });
  await sleep(2500);
  for (let i = 0; i < 4 && await page.locator(".un-window .un-go").count(); i++) { await page.locator(".un-window .un-go").first().click(); await sleep(500); }
  return page;
}
try {
  const a = await open(binder), b = await open(friend);
  const x = live(binder.playerId), y = live(friend.playerId);
  check("both stand in the same room", x.room === y.room);
  const keep = setInterval(() => { for (const p of [x, y]) p.rt.state.hp = p.rt.state.maxHp; }, 100);
  const shot = (page: any, what: string) => page.screenshot({ path: join(out, what + ".png") });
  await shot(b, "1-before");
  const cast = async (id: string, wait: number) => {
    const o = order(x.rt) as any;
    Object.assign(o, { souls: 9, ready: {} }); x.rt.growth.mp = 9999; x.rt.actionEndsAt = 0;
    const why = await a.evaluate(`__upclass.scene.link.sendAttack({requestId:crypto.randomUUID(),kind:"skill",skillId:"${id}",aimX:${Math.round(x.rt.state.x + 90)},aimY:${Math.round(x.rt.state.y)}})`);
    await sleep(wait);
    return why;
  };
  await cast("soul.keeper", 900);
  check("the soldier stands in the room", (order(x.rt) as any).units.length === 1);
  await shot(a, "2-owner-soldier"); await shot(b, "2-friend-soldier");
  await cast("soul.ward", 600); await shot(b, "3-friend-channel");
  await sleep(1200); await shot(b, "4-friend-ward");
  // วัฏจักร: เดินเร็วขึ้นและหน้าจอทายตรงกับห้อง
  const walk = async (cycle: boolean) => {
    const o = order(x.rt) as any, t = x.room.now as number;
    o.cycle = cycle ? { at: t, until: t + 4000, rank: 5 } : null; o.next = 0;
    await sleep(300);
    const from = { x: x.rt.state.x, y: x.rt.state.y }, start = Date.now(); let worst = 0;
    const key = cycle ? "a" : "d";
    await a.keyboard.down(key);
    while (Date.now() - start < 1500) { const e = await a.evaluate("Math.abs(__upclass.scene.lastReconcile?.errPx??0)") as number; worst = Math.max(worst, e); await sleep(40); }
    await a.keyboard.up(key); await sleep(300);
    return { px: Math.round(Math.hypot(x.rt.state.x - from.x, x.rt.state.y - from.y)), worst: Math.round(worst * 10) / 10 };
  };
  const plain = await walk(false), fast = await walk(true);
  check("Cycle walks further", fast.px > plain.px * 1.04, { plain, fast });
  check("the owner's page is not pulled back", fast.worst <= Math.max(12, plain.worst * 2), { plain: plain.worst, fast: fast.worst });
  // (G6.231) เพื่อนเห็นทุกท่า และเห็นมอนรุมโครงกระดูกแทนเรา: มอน 3 ตัวรอบทหาร เจ้าของยืนห่าง
  const pack = [...x.room.monsterBrains.values()].filter((m: any) => !m.def.boss).slice(0, 3) as any[], me = x.rt.state;
  for (const m of pack) m.state.maxHp = m.state.hp = 1_000_000;
  const hold = setInterval(() => pack.forEach((m) => { m.state.hp = m.state.maxHp; }), 60);
  const gather = (d: number) => pack.forEach((m, i) => { m.home = { x: me.x + d + 30, y: me.y }; Object.assign(m.state, { x: me.x + d + 34 * i, y: me.y - 36 + 36 * i, stunUntil: 0 }); });
  for (const id of ["grasp", "crescent", "hook", "seeker", "rend", "recall", "edge"]) {
    gather(150);
    for (const m of pack) m.state.stunUntil = x.room.now + 3000;
    await cast("soul." + id, id === "edge" ? 1500 : id === "rend" ? 700 : 380);
    const o = order(x.rt) as any;
    check(id + " was cast", id === "edge" ? !!o.edge : o.events.some((e: any) => e.id === id));
    await shot(b, "5-friend-" + id);
    await sleep(1600);
  }
  // เจ้าของตีก่อน มอนจึงเล็งเจ้าของ แล้วทหารเข้าไปฟัน
  (order(x.rt) as any).units = [];
  gather(170);
  for (const m of pack) m.damageBy.set(binder.playerId, 1);
  let onUs = 0, onBone = 0;
  const strike = x.room.hitPlayer.bind(x.room); x.room.hitPlayer = (...all: any[]) => { if (all[0] === x.rt.sessionId) onUs++; return strike(...all); };
  await cast("soul.keeper", 300);
  const unit = (order(x.rt) as any).units[0], full = unit.hp, at = { x: me.x, y: me.y };
  for (let i = 0; i < 60; i++) {
    await sleep(100);
    if (Math.min(...pack.map((m) => Math.hypot(m.state.x - me.x, m.state.y - me.y))) < 110) onUs = Math.max(0, onUs);
    onBone = Math.max(onBone, full - unit.hp); if (unit.hp < 20) unit.hp = 20;
    if (i === 25) { await shot(a, "6-owner-pack-on-soldier"); await shot(b, "6-friend-pack-on-soldier"); }
  }
  check("the pack fights the bone soldier, not its owner", onBone > 0 && onUs <= 1, { onBone, onUs, full, moved: Math.round(Math.hypot(me.x - at.x, me.y - at.y)) });
  clearInterval(hold);
  clearInterval(keep);
  check("no page errors", errors.length === 0, errors.slice(0, 4));
} catch (e) { failed++; console.log("FAIL", String(e).slice(0, 500)); }
await browser.close();
console.log("pictures", out, failed ? `SOUL_OTHERS_FAILED ${failed}` : "SOUL_OTHERS_OK");
process.exit(failed ? 1 : 0);
