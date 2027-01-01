// (G12.35 แชมป์ ทีม E 31 ธ.ค. 2026) ปาร์ตี้เปิด AUTO สู้บอสทุ่งใน Chrome จริง บนเซฟทิ้ง
//   (packages/client) VITE_UPCLASS_CLERIC=1 node ../../node_modules/vite/bin/vite.js --port 5301 --strictPort --host 127.0.0.1
//   UPCLASS_HOLLOWWOOD=1 UPCLASS_WEST_FIELDS=1 UPCLASS_COMBAT_STATS=1 UPCLASS_NEAR_MONSTERS=1 UPCLASS_AREA_EVENTS=1 UPCLASS_COMPACT_STATE=1 UPCLASS_OWNER_FIELDS=1 \
//     node --import tsx tools/e2e/boss-party.mts --boss oak --party warrior:1366x768,archer:1366x768,cleric:1366x768 --out <โฟลเดอร์>
// --boss oak|guardian|boar|lotus|glasswing     --party อาชีพ:ขนาดจอ (จอแคบหรือเตี้ยกว่า 500 = มือถือสัมผัส)     --level N (ไม่ใส่ = เลเวลของบอส)
// --hunt วินาที  ล่าปกติก่อนบอสมา (ใช้เทียบความลื่น)     --max วินาที  สู้นานสุด
// --untick อาชีพ  คนนี้เอาติ๊กบอสออก     --still  ทุกคนยืนกลางลานตอนบอสเกิด     --look  ตั้งหน้าตาที่เลือกไว้ต่างกันทุกคน
// --town อาชีพ  ล้มกลางไฟต์แล้วกดกลับเมือง     --here อาชีพ  ล้มแล้วลุกตรงนั้น     --drop อาชีพ  เน็ตหลุดสั้น ๆ     --reload อาชีพ  โหลดหน้าใหม่กลางไฟต์
// --with อาชีพ,อาชีพ  เพื่อนยืนข้างบอสแบบไม่เปิดเบราว์เซอร์ (ดูชุดหลายอาชีพในจอเดียว)     --safe  มอนตีไม่เข้า
// --buffs  (G5.209) ไม่สู้บอส: ดูว่าโล่ พร และปีกถึงเพื่อนในปาร์ตี้บนจอจริง ทั้งกดเองและ AUTO (ต้องมี cleric กับ archer)
// --pass อาชีพ  คนนอกไฟต์เดินจากประตูที่ใกล้บอสที่สุด ทะลุตัวบอส ไปกลับตลอดไฟต์ (ต้องไม่โดนบอสตีเลย) · --stroll  หน้าแรกเดินผ่านบอสที่ยังไม่มีใครตีก่อน แล้วค่อยเปิด AUTO
// report.json: stalls = เซิร์ฟเวอร์ทดสอบค้างเกิน 0.6 วินาที (คอมไม่ว่าง) ถ้ามีมาก ตัวเลขรอบนั้นใช้ไม่ได้
// บอสมาตามทางของเกม: มอนตัวแรกที่ล้มหลังช่วงล่าเรียกบอส (โอกาสถูกตั้งเป็น 100%) แล้วรอ 60 วินาทีพร้อมประกาศ
// เบราว์เซอร์ทีละรอบผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client } from "@colyseus/sdk";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { BOAR_FIELD, DEW_FIELD, GUARDIAN_FIELD, OAK_FIELD, WASP_FIELD } from "@upclass/shared/data/field-bosses.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { layoutForMap } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { SKILL_TREE_REFUND, growthLedger } from "../../packages/server/src/growth/room-growth.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { calendarFor, dewdropFor, glasswingFor } from "../../packages/server/src/rooms/oakheart.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";
import { buildFor } from "../../packages/server/test/rooms/auto-player.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback = "") => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1]! : fallback; };
const has = (name: string) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://127.0.0.1:5301"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-boss-party"))), LOCK = "D:/upclass-tmp/browser.lock";
const BOSS = { oak: OAK_FIELD, guardian: GUARDIAN_FIELD, boar: BOAR_FIELD, lotus: DEW_FIELD, glasswing: WASP_FIELD }[opt("boss", "oak")]!;
const LEVEL = Number(opt("level", String(BOSS.type.level))), HUNT = Number(opt("hunt", "25")) * 1000, MAX = Number(opt("max", "420")) * 1000, AFTER = Number(opt("after", "12")) * 1000;
const PARTY = opt("party", "warrior:1366x768,archer:1366x768,cleric:1366x768").split(",").map((p) => { const [job, size = "1366x768"] = p.split(":"); const [w, h] = size.split("x").map(Number) as [number, number]; return { job: job as NoviceClass, w, h, touch: Math.min(w, h) < 500 }; });
const LOOKS = ["F02:4:1", "M03:6:3", "F05:2:0", "M02:8:2", "F01:5:4"], ID = BOSS.type.typeId, HOME = BOSS.homes[0]!;
if (/:5173|:2567/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของ");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000, every = 200): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
const T0 = Date.now(), say = (...m: unknown[]) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}]`, ...m);
fs.mkdirSync(OUT, { recursive: true });

// ---------- เซิร์ฟเวอร์ ----------
applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "boss-party-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } onDispose(...a: unknown[]) { rooms.splice(rooms.indexOf(this), 1); return super.onDispose?.(...a); } }) as any });
const port = Number(opt("port")) || (await freePort());
await server.listen(port);
const db = new DatabaseSync(file, { timeout: 5000 });
const world = compileCollision(MAP_LAYOUTS[BOSS.mapId]!);
const free = (p: { x: number; y: number }) => p.x > 60 && p.y > 60 && p.x < world.width - 60 && p.y < world.height - 60 && !isBlocked(world, p.x, p.y, PLAYER.bodyRadius + 8);
function spot(r: number, turn: number) { for (let i = 0; i < 48; i++) { const a = turn + (i * Math.PI) / 24, p = { x: Math.round(HOME.x + r * Math.cos(a)), y: Math.round(HOME.y + r * Math.sin(a)) }; if (free(p)) return p; } return HOME; }
const BAG: [string, number][] = [[ITEM.hpPotionM, 90], [ITEM.mpPotionM, 90], ["revive.dawn-drop", 10]];
async function seed(i: number, job = PARTY[i]!.job) {
  const name = `Boss${job.slice(0, 5)}${String(Date.now()).slice(-4)}${i}`, key = randomUUID();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name), b = buildFor(job, LEVEL), n = (k: string) => b.stats[k] ?? 0, now = Date.now();
  // Job ของคนที่ล่ามาถึงเลเวลนี้: ใช้แต้มสกิลเท่าที่ชุดสร้างลงไว้
  const jobLevel = Math.min(50, 1 + Object.values(b.skills).reduce((s, v) => s + v, 0));
  db.prepare("UPDATE players SET level=?, exp=0, job_id=?, job_level=?, job_exp=0, str_added=?, agi_added=?, dex_added=?, vit_added=?, int_added=? WHERE player_id=?").run(b.level, job, jobLevel, n("str"), n("agi"), n("dex"), n("vit"), n("int"), playerId);
  await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
  for (const [id, rank] of Object.entries(b.skills)) db.prepare("INSERT INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)").run(playerId, id, rank, now);
  db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  for (const [slot, item] of b.gear) db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,locked,created_at,equipped_at) VALUES(?,?,?,?,0,?,?)").run(playerId, slot, `${key}-${slot}`, item, now, now);
  for (const [item, qty] of BAG) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(randomUUID(), playerId, item, qty, now);
  for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  if (has("look")) {
    db.prepare("UPDATE players SET name_chosen=1, name_key=? WHERE player_id=?").run(playerNameKey(name), playerId);
    db.prepare("INSERT OR REPLACE INTO player_appearance(player_id,look) VALUES(?,?)").run(playerId, LOOKS[i % LOOKS.length]!);
  }
  await services.save.setLastMap(playerId, BOSS.mapId, has("still") ? spot(120, i) : spot(330, Math.PI / 2 + i * 0.7));
  return { key, name, playerId, job, gear: b.gear };
}
const runtime = (id: string) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])].map((rt: any) => ({ room: r, rt }))).filter((x) => x.rt.playerId === id).at(-1);
const field = () => rooms.find((r) => r.fieldLayout?.id === BOSS.mapId && r.runtimes?.size);
const bossOf = () => field()?.monsterBrains.get(ID);

// จดรางวัลที่ห้องให้จริง
const paid: { who: string; rewardId: string; exp: number; job: number }[] = [], dropped: { who: string; items: string[] }[] = [], casts: { t: number; move: string }[] = [], bossHits: Record<string, number> = {};
let safe = true; // ระหว่างรอคนอื่นเข้าเกม มอนตีไม่เข้า (ล้มนาน 30 วินาทีเกมส่งกลับเมือง)
let castSeen: ((move: string, windupMs: number) => void) | undefined;
function listen(room: any) {
  if (room.__bp) return;
  room.__bp = true;
  const pay = room.grantKillExp.bind(room), act = room.broadcastAction.bind(room), hit = room.hitPlayer.bind(room);
  room.grantKillExp = (rt: any, m: string, rewardId: string, exp: number, job: number, lv: number) => { if (/^(oak|guardian|boar|queen|dewdrop|glasswing):/.test(rewardId)) paid.push({ who: rt.playerId, rewardId, exp, job }); return pay(rt, m, rewardId, exp, job, lv); };
  room.broadcastAction = (e: any) => { if (e.actorId === ID) { casts.push({ t: Date.now() - T0, move: e.moveId }); castSeen?.(e.moveId, e.resolvesAt - e.startedAt); } return act(e); };
  room.hitPlayer = (...a: any[]) => { if (safe) return; if (a[6]?.def?.typeId === ID) bossHits[a[1].playerId] = (bossHits[a[1].playerId] ?? 0) + 1; return hit(...a); };
}
const spawnDrops = services.loot.spawnDrops.bind(services.loot);
services.loot.spawnDrops = (d: any) => { if (d.monsterId === ID) dropped.push({ who: d.topDamagePlayerId, items: d.drops.map((x: any) => `${x.itemTypeId}×${x.qty}`) }); return spawnDrops(d); };

// ---------- เบราว์เซอร์ ----------
const BAR_UP = { oak: 266, guardian: 297, boar: 296 }[opt("boss", "oak")]!;
/** ในหน้าเกม: เวลาทำงานต่อเฟรม ข้อความบนจอ เหตุที่ AUTO หยุด และตัวอย่างสถานะ 4 ครั้งต่อวินาที */
const PROBE = `(() => {
  const bp = globalThis.__bp = { f: [], s: [], n: [], stops: [], w: 0, at: 0, tg: {} };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => raf((t) => { const s = performance.now(); if (t !== bp.at) { if (bp.at) bp.f.push([Math.round(t), +(t - bp.at).toFixed(1), +bp.w.toFixed(1)]); bp.at = t; bp.w = 0; } try { cb(t); } finally { bp.w += performance.now() - s; } });
  setInterval(() => { try {
    const n = globalThis.__upclass?.naming?.(); if (n?.flow.phase === "editing") n.submit();
    const sc = globalThis.__upclass?.scene; if (!sc?.auto) return;
    if (!sc.auto.__bp) { sc.auto.__bp = 1; const stop = sc.auto.stop.bind(sc.auto); sc.auto.stop = (why) => { if (sc.auto.active) bp.stops.push([Math.round(performance.now()), why]); return stop(why); }; }
    if (!sc.hud.__bp) { sc.hud.__bp = 1; const say = sc.hud.notice.bind(sc.hud); sc.hud.notice = (m, k) => { bp.n.push([Math.round(performance.now()), String(m)]); return say(m, k); }; }
    const st = sc.link.state, me = st?.players?.get(sc.link.sessionId), b = st?.monsters?.get(${JSON.stringify(ID)});
    for (const [id, t] of sc.telegraphs ?? []) bp.tg[id] = (bp.tg[id] ?? 0) + 1;
    bp.s.push({ t: Math.round(performance.now()), st: sc.link.status, on: sc.auto.active, hp: me?.hp, max: me?.maxHp, x: me && Math.round(me.x), y: me && Math.round(me.y), b: b && [Math.round(b.x), Math.round(b.y), b.hp, b.maxHp, b.shield, b.mode], atk: sc.link.sentByType?.attack ?? 0, pn: document.querySelector('.mpanel:not([hidden]) .mp-name')?.textContent ?? '', bar: b && (() => { const c = sc.cameras.main; return [Math.round((b.x - c.worldView.x) * c.zoom), Math.round((b.y - (b.stunUntil > sc.serverNow ? -52 : ${BAR_UP}) - c.worldView.y) * c.zoom)]; })() });
  } catch {} }, 250);
})()`;
interface Page { i: number; label: string; who: Awaited<ReturnType<typeof seed>>; w: number; h: number; touch: boolean; proc: ChildProcess; errors: string[]; send(m: string, p?: object): Promise<any>; js(e: string): Promise<any>; shot(n: string): Promise<void>; tap(at: { x: number; y: number }): Promise<void>; box(css: string): Promise<{ x: number; y: number } | undefined> }
async function launch(i: number, who: Page["who"]): Promise<Page> {
  const { w, h, touch, job } = PARTY[i]!, debug = await freePort(), errors: string[] = [];
  const proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "p" + i)}`, `--window-size=${w},${h}`, "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 25_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => { const msg = JSON.parse(String(m.data)); if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 400)); if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); } });
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const n = ++id; waiting.set(n, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  const label = `${job}-${w}x${h}`;
  const page: Page = { i, label, who, w, h, touch, proc, errors, send, js,
    shot: async (n) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 82 }); fs.writeFileSync(path.join(OUT, `${n}-${label}.jpg`), Buffer.from(data, "base64")); },
    box: (css) => js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(css)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`),
    tap: async (at) => {
      if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await sleep(60); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
    } };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + who.name)},${JSON.stringify(who.key)});` + PROBE });
  return page;
}
async function open(p: Page) {
  await p.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.who.name, name: p.who.name, port: String(port), ...(p.touch ? { touch: "1" } : {}) })}` });
  await until(p.label + " เข้าเกม", () => p.js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 180_000);
  await until(p.label + " หน้าโหลดปิด", () => p.js("!__upclass.scene.arrival"), 150_000);
  await sleep(800);
  for (let k = 0; k < 4; k++) { const b = await p.box(".un-window .un-go"); if (!b) break; await p.tap(b); await sleep(500); }
}
/** เปิด AUTO แบบผู้เล่น: คอมกด Z มือถือแตะปุ่ม AUTO */
async function autoOn(p: Page) {
  if (await p.js("__upclass.scene.auto.active")) return true;
  if (p.touch) { const b = await p.box("[data-touch=auto]"); if (b) await p.tap(b); else say(p.label, "ไม่พบปุ่ม AUTO"); }
  else for (const type of ["keyDown", "keyUp"]) { await p.send("Input.dispatchKeyEvent", { type, code: "KeyZ", key: "z", windowsVirtualKeyCode: 90 }); await sleep(50); }
  await sleep(500);
  return p.js("__upclass.scene.auto.active");
}
const partyId = (p: Page) => p.js("__upclass.scene.party.partyId()");
async function makeParty(pages: Page[]) {
  const [head, ...rest] = pages;
  for (const q of rest) {
    await head!.js(`__upclass.scene.link.sendParty("invite", { requestId: __upclass.scene.newRequestId(), targetName: ${JSON.stringify(q.who.name)} })`);
    const inv = await until("คำเชิญถึง " + q.label, () => q.js("(() => { const l = __upclass.party.debug().invites; const v = Array.isArray(l) ? l[0] : l?.invites?.[0]; return v && { inviteId: v.inviteId, rulesVersion: v.rules.version }; })()"), 10_000);
    await q.js(`__upclass.scene.link.sendParty("answer", { requestId: __upclass.scene.newRequestId(), ...${JSON.stringify({ ...inv, accept: true })} })`);
    await until(q.label + " เข้าปาร์ตี้", () => partyId(q), 10_000);
  }
}
const pct = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))]! : 0; };
const now = (p: Page) => p.js("performance.now()") as Promise<number>;
async function frames(p: Page, from: number, to: number) {
  const rows = (await p.js(`__bp.f.filter((r) => r[0] >= ${from} && r[0] <= ${to})`)) as number[][], gap = rows.map((r) => r[1]!), work = rows.map((r) => r[2]!), total = gap.reduce((a, b) => a + b, 0);
  return { fps: +((1000 * rows.length) / Math.max(1, total)).toFixed(1), gap50: pct(gap, 0.5), gap95: pct(gap, 0.95), gapMax: Math.max(0, ...gap), over50: gap.filter((g) => g > 50).length, work50: pct(work, 0.5), work95: pct(work, 0.95), sec: +(total / 1000).toFixed(0) };
}

const report: any = { boss: ID, level: LEVEL, party: PARTY, problems: [] as string[] };
const pages: Page[] = [];
const downs: Record<string, number> = {}, isDown: Record<string, boolean> = {}, busy = new Set<string>(), events: string[] = [];
let tending: ReturnType<typeof setInterval> | undefined;
// เซิร์ฟเวอร์ค้างไหม: จังหวะของโปรแกรมที่หายไปเกิน 0.6 วินาที และเวลาในห้องที่ตามหลังเวลาจริง
const stalls: [number, number][] = [], lag: [number, number][] = [];
{
  let beat = Date.now(), room0: { r: any; wall: number; now: number } | undefined;
  setInterval(() => {
    const t = Date.now(); if (t - beat > 600) stalls.push([t - T0, t - beat]); beat = t;
    const r = field() as any; if (!r) return;
    if (room0?.r !== r) room0 = { r, wall: t, now: r.now };
    const behind = Math.round(t - room0!.wall - (r.now - room0!.now)); if (Math.abs(behind - (lag.at(-1)?.[1] ?? 0)) > 400) lag.push([t - T0, behind]);
  }, 200).unref();
}
/** ใครล้ม กดลุกตรงนี้แบบผู้เล่น ดูว่า AUTO กลับมาเองไหม แล้วเปิดใหม่ */
function tend() {
  for (const p of pages) {
    const s = runtime(p.who.playerId)?.rt.state; if (!s) continue;
    if (s.hp <= 0 && !isDown[p.label]) { isDown[p.label] = true; downs[p.label] = (downs[p.label] ?? 0) + 1; }
    else if (s.hp > 0) isDown[p.label] = false;
    // ล้มเองกลางไฟต์: กดลุกตรงนี้แบบผู้เล่น แล้วดูว่า AUTO กลับมาเองไหม
    if (s.hp <= 0 && !busy.has(p.label)) { busy.add(p.label); void (async () => { const b = await until("ปุ่มลุกตรงนี้", () => p.box(".frevive-btn.frevive-here:not([disabled])"), 25_000); await p.tap(b); await until("ลุก", () => (runtime(p.who.playerId)?.rt.state.hp ?? 0) > 0, 15_000); await sleep(2500); events.push(`${p.label} ลุกแล้ว AUTO=${await p.js("__upclass.scene.auto.active")}`); await autoOn(p); })().catch((e) => events.push(`${p.label} ลุกไม่ได้: ${e.message}`)).then(() => busy.delete(p.label)); }
  }
}
/** (G5.209) กดสกิลจากช่องบนแถบแบบผู้เล่น แล้วดูว่าใครได้โล่ พร และปีก */
async function partyBuffs(room: any) {
  safe = true;
  const by = (job: string) => pages.find((p) => p.who.job === job)!, cleric = by("cleric"), archer = by("archer"), rt = (p: Page) => runtime(p.who.playerId)!.rt;
  const other = pages.find((p) => p !== cleric && p !== archer) ?? archer;
  const base = rt(cleric).state, seen: any = (report.buffs = {});
  pages.forEach((p, i) => { const q = rt(p).state; q.x = base.x + i * 70; q.y = base.y + (i % 2) * 40; });
  await sleep(1500);
  const cast = async (p: Page, id: string) => {
    const key = await p.js(`Object.entries(__upclass.hotbar.slots()).find(([, s]) => s.id === ${JSON.stringify(id)})?.[0]`);
    if (!key) throw new Error(`${p.label} ไม่มี ${id} บนแถบ`);
    rt(p).growth.mp = rt(p).growth.maxMp;
    await p.send("Page.bringToFront");
    for (const type of ["keyDown", "keyUp"]) { await p.send("Input.dispatchKeyEvent", { type, code: "Digit" + key, key, windowsVirtualKeyCode: 48 + Number(key) }); await sleep(60); }
  };
  const shielded = () => pages.filter((p) => room.wards.has(rt(p))).map((p) => p.who.job).sort();
  // 1. ทุกคนเลือดเท่าเดิม กดโล่ครั้งเดียว ไม่เลือกเพื่อน
  seen.chooser = await cleric.js("[...document.querySelectorAll('.cleric-recipient option')].map((o) => o.textContent.replace(/Boss\\w+/, 'เพื่อน'))");
  await cast(cleric, "cleric.shield");
  await until("โล่ครบทุกคน", () => shielded().length === pages.length, 8000, 50);
  await sleep(500);
  for (const p of pages) await p.shot("1-shield");
  seen.shield = Object.fromEntries(pages.map((p) => [p.who.job, room.wards.get(rt(p))?.hp]));
  // 2. เพื่อนเจ็บ กดพรโดยไม่เลือกใคร
  const hurt = rt(other).state; hurt.hp = Math.ceil(hurt.maxHp * 0.3); const low = hurt.hp;
  await cast(cleric, "cleric.blessing");
  await until("เพื่อนได้ฮีล", () => hurt.hp > low + 50, 8000, 50);
  await sleep(250); await other.shot("2-blessing"); await cleric.shot("2-blessing");
  seen.blessing = { who: other.who.job, from: low, to: hurt.hp };
  // 3. ปีกของ Archer
  await cast(archer, "archer.wing");
  await until("ปีกถึงทุกคน", () => pages.every((p) => rt(p).state.wingUntil > room.now), 8000, 50);
  await sleep(1200);
  for (const p of pages) await p.shot("3-wing");
  seen.wing = Object.fromEntries(pages.map((p) => [p.who.job, rt(p).state.wingRank]));
  seen.wingIcon = Object.fromEntries(await Promise.all(pages.map(async (p) => [p.who.job, await p.js("[...document.querySelectorAll('[aria-label],[title]')].map((e) => (e.getAttribute('aria-label') || '') + ' ' + (e.title || '')).find((t) => t.includes('ปีกหนุนศร')) ?? ''")])));
  // 4. AUTO ของ Cleric ใส่โล่ให้ทั้งปาร์ตี้เอง
  await until("โล่เดิมหมด", () => room.wards.size === 0, 15_000);
  await autoOn(cleric);
  const mana = setInterval(() => { rt(cleric).growth.mp = rt(cleric).growth.maxMp; pages.forEach((p) => { if (p !== cleric) { const q = rt(p).state; q.x = rt(cleric).state.x + 60; q.y = rt(cleric).state.y + 30; } }); }, 100);
  try { await until("AUTO ใส่โล่ให้เพื่อน", () => shielded().length === pages.length, 60_000, 50); } finally { clearInterval(mana); }
  await sleep(300); await cleric.shot("4-auto"); await other.shot("4-auto");
  seen.auto = shielded();
  report.errors = Object.fromEntries(pages.map((p) => [p.label, p.errors]));
  say("บัฟปาร์ตี้", JSON.stringify(seen));
}
const DONE = new Error("จบแล้ว");
let failed: unknown, locked = false;
try {
  const who = [];
  for (let i = 0; i < PARTY.length; i++) who.push(await seed(i));
  report.gear = Object.fromEntries(who.map((w) => [w.job, w.gear.map(([s, id]) => `${s}:${id}`)]));
  await until("เบราว์เซอร์ว่าง", () => { try { fs.mkdirSync(LOCK); return (locked = true); } catch { return false; } }, 45 * 60_000, 1000);
  fs.writeFileSync(path.join(LOCK, "who"), `team E boss-party ${opt("boss", "oak")} ${new Date().toISOString()}`);
  const mini = ID === DEW_FIELD.type.typeId ? dewdropFor(services) : ID === WASP_FIELD.type.typeId ? glasswingFor(services) : undefined;
  if (mini) mini.data.next = Date.now() * 2; // (G6.173) บอสรองเกิดเองเมื่อถึงเวลา: รอช่วงล่าปกติก่อน
  for (let i = 0; i < PARTY.length; i++) pages.push(await launch(i, who[i]!));
  for (const p of pages) { await open(p); say(p.label, "เข้าเกม", await p.js("__upclass.scene.mapId")); if (field()) listen(field()); }
  const room = await until("ห้อง", field);
  listen(room);
  const cal = (mini as any) ?? calendarFor(services, ID === GUARDIAN_FIELD.type.typeId, false, ID === BOAR_FIELD.type.typeId) as any;
  const defeat = cal.defeat.bind(cal);
  cal.defeat = () => false; // ช่วงล่าปกติยังไม่มีบอส
  // เพื่อนร่วมภาพแบบไม่เปิดเบราว์เซอร์: ยืนข้างบอสให้จอแรกเห็นชุดและอาวุธ
  for (const [k, job] of (opt("with") ? opt("with").split(",") : []).entries()) {
    const w = await seed(PARTY.length + k, job as NoviceClass);
    const seat = await new Client(`ws://127.0.0.1:${port}`).joinById(room.roomId, { playerKey: w.key, name: w.name });
    seat.onMessage("*", () => {}); say(job, "ยืนด้วย", room.roomId);
  }
  // (G6.176) คนเดินผ่าน: เดินเร็วเท่าผู้เล่นจริง ไม่ตีและไม่รักษาใคร · เก็บว่าเข้าใกล้บอสแค่ไหนและเลือดที่หายจากบอส
  const gate = (layoutForMap(BOSS.mapId)!.links ?? []).filter((l) => l.to).sort((a, b) => Math.hypot(a.x - HOME.x, a.y - HOME.y) - Math.hypot(b.x - HOME.x, b.y - HOME.y))[0];
  let walker: Awaited<ReturnType<typeof seed>> | undefined;
  if (opt("pass") && gate) {
    walker = await seed(PARTY.length + 7, opt("pass") as NoviceClass);
    const seat = await new Client(`ws://127.0.0.1:${port}`).joinById(room.roomId, { playerKey: walker.key, name: walker.name });
    seat.onMessage("*", () => {});
    const pass: any = (report.pass = { job: walker.job, gate: [gate.x, gate.y], laps: 0, nearest: 9999, inReach: 0, hitsByBoss: 0 });
    let way = 1, at = 0;
    const far = { x: 2 * HOME.x - gate.x, y: 2 * HOME.y - gate.y }, len = Math.hypot(far.x - gate.x, far.y - gate.y);
    setInterval(() => {
      const s = runtime(walker!.playerId)?.rt.state, b = bossOf()?.state; if (!s || !b) return;
      at += (way * PLAYER.walkSpeed * 0.1) / len; if (at > 1 || at < 0.12) { way = -way; at = Math.min(1, Math.max(0.12, at)); pass.laps++; }
      const p = { x: gate.x + (far.x - gate.x) * at, y: gate.y + (far.y - gate.y) * at }; if (free(p)) { s.x = p.x; s.y = p.y; }
      s.hp = s.maxHp; const d = Math.round(Math.hypot(s.x - b.x, s.y - b.y)); pass.nearest = Math.min(pass.nearest, d); if (d < 250) pass.inReach++;
      pass.hitsByBoss = bossHits[walker!.playerId] ?? 0;
    }, 100).unref();
    say("คนเดินผ่าน", JSON.stringify(pass));
  }
  // เซฟทดสอบเขียนสกิลลงตรง ๆ: วางบนแถบและติ๊ก AUTO แบบที่เกมทำให้ตอนกดเรียน
  for (const p of pages) {
    const actives = [...CLASS_SKILLS[p.who.job].book.values()].filter((d) => d.kind !== "passive").map((d) => d.id);
    await p.js(`(() => { const r = __upclass.hotbar.ranks() ?? {}, on = () => __upclass.hotbar.slots(), ids = ${JSON.stringify(actives)}.filter((id) => (r[id] ?? 0) > 0); for (const id of ids) { if (Object.values(on()).some((e) => e?.id === id)) continue; const key = ["1","2","3","4","5","6","9","0"].find((k) => !on()[k]); if (key) __upclass.hotbar.place(key, id); } __upclass.scene.auto.learned(ids); })()`);
  }
  if (pages.length > 1) { await makeParty(pages); say("ปาร์ตี้", await Promise.all(pages.map(partyId))); }
  report.skills = Object.fromEntries(await Promise.all(pages.map(async (p) => [p.who.job, await p.js("({ bar: Object.values(__upclass.hotbar.slots()).map((s) => s.id), targets: __upclass.scene.auto.config.targets })")])));
  if (has("buffs")) { await partyBuffs(room); throw DONE; }
  const untick = pages.find((p) => p.who.job === opt("untick"));
  if (untick) {
    // เอาติ๊กบอสออกในหน้าตั้งค่า AUTO จริง
    await untick.js("__upclass.scene.auto.openSettings()"); await sleep(900); await untick.shot("0-auto-window");
    report.untick = await untick.js(`(() => { const hit = document.querySelector(".au-boss"); hit?.click(); return { found: hit?.textContent, now: __upclass.scene.auto.config.targets }; })()`);
    await sleep(500); await untick.shot("0-auto-unticked");
    await untick.js("document.querySelector('.au-close')?.click()"); await sleep(400);
    say("เอาติ๊กบอสออก", JSON.stringify(report.untick));
  }
  await sleep(4000);
  if (has("stroll") && gate) {
    // ไม่เปิด AUTO ไม่ตี: เดินจากหน้าประตูผ่านตัวบอสไปอีกฝั่งแล้วกลับ ด้วยการเดินจริงของหน้าเกม
    const p = pages[0]!, s = () => runtime(p.who.playerId)!.rt.state, d = Math.hypot(HOME.x - gate.x, HOME.y - gate.y), from = { x: gate.x + ((HOME.x - gate.x) * 160) / d, y: gate.y + ((HOME.y - gate.y) * 160) / d };
    safe = false; cal.data.next = 0;
    const b = (await until("บอสรองเกิด", bossOf, 75_000, 50)) as any, st: any = (report.stroll = { from, hp: s().hp, nearest: 9999 });
    for (const to of [from, HOME, { x: 2 * HOME.x - from.x, y: 2 * HOME.y - from.y }, HOME, from]) {
      await p.js(`__upclass.scene.navigateMainQuest({ id: "stroll", mapId: ${JSON.stringify(BOSS.mapId)}, x: ${to.x}, y: ${to.y}, label: "stroll" })`);
      let was = "", same = 0;
      for (const end = Date.now() + 15_000; Date.now() < end && same < 8; await sleep(100)) { const k = `${Math.round(s().x)},${Math.round(s().y)}`; same = k === was ? same + 1 : 0; was = k; st.nearest = Math.min(st.nearest, Math.round(Math.hypot(s().x - b.state.x, s().y - b.state.y))); }
      (st.stops ??= []).push(was); if (to === HOME && !st.shot) { st.shot = true; await p.shot("0-stroll"); }
    }
    st.hits = bossHits[p.who.playerId] ?? 0; st.bossHp = [b.state.hp, b.state.maxHp]; st.mode = b.state.mode; st.casts = casts.length; say("เดินผ่าน", JSON.stringify(st));
  }
  for (const p of pages) if (!has("still")) say(p.label, "AUTO", await autoOn(p));
  // 1. ล่าปกติ · ใครล้มกดลุกตรงนี้แบบผู้เล่น แล้วเปิด AUTO ใหม่
  safe = has("safe");
  tending = setInterval(tend, 100);
  const hunt = await Promise.all(pages.map(now));
  await sleep(HUNT);
  for (const p of pages) await p.shot("1-hunt");
  report.hunt = Object.fromEntries(await Promise.all(pages.map(async (p, i) => [p.label, await frames(p, hunt[i]!, await now(p))])));
  say("ล่าปกติ", JSON.stringify(report.hunt));
  // 2. มอนตัวถัดไปที่ล้มเรียกบอส
  cal.data.next = 0;
  cal.defeat = (t: number, r: string) => defeat(t, r, () => 0);
  if (has("still")) cal.defeat(room.now, room.roomId);
  await until("บอสถูกเรียก", () => cal.data.visit, 60_000, 50);
  say("ประกาศบอส รอ 60 วินาที"); await sleep(1200);
  for (const p of pages) await p.shot("2-warning");
  const boss = await until("บอสเกิด", bossOf, 75_000, 50) as any;
  await sleep(700); for (const p of pages) await p.shot("3-spawn");
  say("บอสเกิด", JSON.stringify([boss.state.x, boss.state.y, boss.state.hp]), "คนอยู่ห่าง", JSON.stringify(pages.map((p) => { const s = runtime(p.who.playerId)?.rt.state; return s && Math.round(Math.hypot(s.x - boss.state.x, s.y - boss.state.y)); })));
  if (has("still")) { await sleep(6000); for (const p of pages) say(p.label, "AUTO", await autoOn(p)); }
  const before = Object.fromEntries(who.map((w) => { const s = runtime(w.playerId)!.rt.state; return [w.playerId, { level: s.level, exp: s.exp }]; }));
  // 3. สู้
  const fight = await Promise.all(pages.map(now)), t0 = Date.now(), shotMoves = new Set<string>();
  let photo: Promise<unknown> = Promise.resolve();
  castSeen = (move, windup) => { if (shotMoves.has(move)) return; shotMoves.add(move); photo = photo.then(() => sleep(Math.max(60, windup * 0.45))).then(() => Promise.all(pages.map((p) => p.shot("4-" + move).catch(() => {})))); };
  const at = (job: string) => pages.find((p) => p.who.job === job);
  const todo: [number, string, () => Promise<void>][] = [];
  const fell = (p: Page) => { const r = runtime(p.who.playerId)!; const sid = [...r.room.runtimes].find(([, x]: any) => x === r.rt)![0]; for (let n = 0; n < 40 && r.rt.state.hp > 0; n++) r.room.hitPlayer(sid, r.rt, { actionId: "test-fall" + n, move: { moveId: "test" }, startedAt: 0, resolvesAt: 0 }, 1e6, bossOf()?.state ?? r.rt.state, undefined, undefined); };
  for (const [name, i] of [["town", 0], ["here", 0]] as const) { const p = at(opt(name)); if (p) todo.push([14_000 + i, `${p.label} ล้ม → ${name}`, async () => {
    fell(p); await sleep(1500); await p.shot("5-fell");
    const b = await until("ปุ่มฟื้น " + name, () => p.box(".frevive-btn.frevive-" + name + ":not([disabled])"), 20_000);
    await p.tap(b); await until("ลุกแล้ว", () => (runtime(p.who.playerId)?.rt.state.hp ?? 0) > 0, 40_000); await sleep(name === "town" ? 6000 : 1500); await p.shot("5-up");
    events.push(`${p.label} หลังกด ${name}: ` + JSON.stringify(await p.js("({ map: __upclass.scene.mapId, status: __upclass.scene.link.status, auto: __upclass.scene.auto.active, arrival: !!__upclass.scene.arrival, frames: __bp.f.length })")));
  }]); }
  { const p = at(opt("drop")); if (p) todo.push([24_000, `${p.label} เน็ตหลุด`, async () => { await p.js("__upclass.drop()"); await sleep(5000); await p.shot("5-dropped"); events.push(`${p.label} หลังหลุด 5 วินาที: ` + JSON.stringify(await p.js("({ status: __upclass.scene.link.status, auto: __upclass.scene.auto.active, stops: __bp.stops })"))); }]); }
  { const p = at(opt("reload")); if (p) todo.push([34_000, `${p.label} โหลดหน้าใหม่`, async () => { const s = Date.now(); await p.js("void setTimeout(() => location.reload(), 0)"); await sleep(1500); await until("กลับเข้าเกม", () => p.js("globalThis.__upclass?.view()?.status === 'connected' && !__upclass.scene.arrival"), 120_000); fight[p.i] = 0; events.push(`${p.label} กลับเข้าใน ${((Date.now() - s) / 1000).toFixed(1)} วินาที AUTO ${await p.js("__upclass.scene.auto.active")} ปาร์ตี้ ${await partyId(p)}`); await sleep(5000); await p.shot("5-reloaded"); await autoOn(p); }]); }
  let lastSay = 0, photo2 = false;
  for (const k of Object.keys(downs)) { report.huntDowns = { ...report.huntDowns, [k]: downs[k] }; delete downs[k]; } for (const [, n] of todo) busy.add(n.split(" ")[0]!);
  const share: any = { damage: {}, heal: {} };
  while (Date.now() - t0 < MAX && boss.alive && bossOf() === boss) {
    const el = Date.now() - t0;
    while (todo[0] && el >= todo[0][0]) { const [, n, run] = todo.shift()!; events.push(`${(el / 1000).toFixed(0)}s ${n}`); say(n); void run().catch((e) => events.push(`ไม่ผ่าน ${n}: ${e.message}`)).then(() => busy.delete(n.split(" ")[0]!)); }
    share.damage = Object.fromEntries(who.map((w) => [w.job, boss.damageBy.get(w.playerId) ?? 0])); share.heal = Object.fromEntries(who.map((w) => [w.job, boss.healedBy.get(w.playerId) ?? 0]));
    if (el > 20_000 && !photo2) { photo2 = true; photo = photo.then(() => Promise.all(pages.map((p) => p.shot("4-fight")))); }
    if (el - lastSay > 20_000) { lastSay = el; say(`บอส HP ${Math.round((100 * boss.state.hp) / boss.state.maxHp)}% ดาเมจ ${JSON.stringify(share.damage)} ฟื้นเพื่อน ${JSON.stringify(share.heal)}`); }
    await sleep(100);
  }
  report.fightSec = +((Date.now() - t0) / 1000).toFixed(1); report.killed = !boss.alive; report.share = share; report.events = events; report.downs = downs; report.bossMaxHp = boss.state.maxHp;
  say(boss.alive ? "บอสยังไม่ล้ม" : "บอสล้ม", report.fightSec, "วินาที"); await sleep(450);
  for (const p of pages) await p.shot("6-down");
  report.fight = Object.fromEntries(await Promise.all(pages.map(async (p) => [p.label, await frames(p, fight[p.i]!, await now(p))])));
  // 4. หลังบอส
  // ของส่วนตัวเข้ากระเป๋าเมื่อไร (วินาทีหลังบอสล้ม) · ไม่มีเวลา = ยังอยู่บนพื้นเมื่อจบ
  const down = Date.now(), want = Object.fromEntries(who.map((w) => [w.playerId, dropped.filter((d) => d.who === w.playerId).flatMap((d) => d.items.map((x) => x.split("×")[0]!))]));
  report.lootSec = Object.fromEntries(who.map((w) => [w.job, {}]));
  while (Date.now() - down < AFTER) {
    for (const w of who) { const bag = (await services.save.getInventory(w.playerId)) as any[]; for (const it of want[w.playerId]!) if (report.lootSec[w.job][it] === undefined && bag.some((x) => x.itemTypeId === it)) report.lootSec[w.job][it] = +((Date.now() - down) / 1000).toFixed(1); }
    await sleep(500);
  }
  report.lootLeft = Object.fromEntries(who.map((w) => [w.job, want[w.playerId]!.filter((it: string) => report.lootSec[w.job][it] === undefined)]));
  await photo;
  for (const p of pages) await p.shot("7-after");
  const moves: Record<string, number> = {}; for (const c of casts) moves[c.move] = (moves[c.move] ?? 0) + 1;
  report.moves = moves;
  report.stalls = stalls; report.roomLag = lag;
  report.people = Object.fromEntries(await Promise.all(pages.map(async (p, i) => {
    const s = runtime(p.who.playerId)?.rt.state, was = before[p.who.playerId]!, mine = paid.filter((r) => r.who === p.who.playerId);
    const rows = db.prepare("SELECT reward_id, exp_gained FROM applied_rewards WHERE player_id=? AND (reward_id LIKE 'oak:%' OR reward_id LIKE 'guardian:%' OR reward_id LIKE 'boar:%' OR reward_id LIKE 'dewdrop:%' OR reward_id LIKE 'glasswing:%')").all(p.who.playerId);
    const bag = (await services.save.getInventory(p.who.playerId)) as any[];
    const samples = ((await p.js("__bp.s")) as any[]).filter((r) => r.t >= fight[i]!), stops = await p.js("__bp.stops"), said = ((await p.js("__bp.n")) as [number, string][]).map((r) => r[1]);
    let still = 0, worst = 0; for (let k = 1; k < samples.length; k++) { const a = samples[k - 1], b = samples[k]; still = b.hp > 0 && a.b && a.x === b.x && a.y === b.y && a.atk === b.atk ? still + (b.t - a.t) : 0; worst = Math.max(worst, still); }
    return [p.label, { paidCalls: mine.length, rewardRows: rows.length, exp: rows.map((r: any) => r.exp_gained), drops: dropped.filter((d) => d.who === p.who.playerId).map((d) => d.items.join(" ")), before: was, after: s && { level: s.level, exp: s.exp }, gotItems: BOSS.loot.filter((l) => bag.some((x) => x.itemTypeId === l.id)).map((l) => l.id),
      bossHits: bossHits[p.who.playerId] ?? 0, autoOn: await p.js("__upclass.scene.auto.active"), autoShare: +(samples.filter((r) => r.on).length / Math.max(1, samples.length)).toFixed(2), longestStillMs: worst, minHpPct: Math.min(100, ...samples.filter((r) => r.max).map((r) => Math.round((100 * r.hp) / r.max))), telegraphs: Object.keys(await p.js("__bp.tg")).length, stops, said: [...new Set(said)].slice(-14), errors: p.errors }];
  })));
  report.canvas = Object.fromEntries(await Promise.all(pages.map(async (p) => [p.label, await p.js("[__upclass.scene.scale.width, __upclass.scene.scale.height, document.querySelector('.mpanel')?.getBoundingClientRect().toJSON()]")])));
  fs.writeFileSync(path.join(OUT, "samples.json"), JSON.stringify(Object.fromEntries(await Promise.all(pages.map(async (p) => [p.label, await p.js("__bp.s")])))));
} catch (e) { if (e !== DONE) { failed = e; console.error("ไม่ผ่าน", e); for (const p of pages) { console.error(p.label, p.errors); await Promise.race([p.shot("99-failed").catch(() => {}), sleep(4000)]); } } }
finally {
  clearInterval(tending);
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
  const soon = (p: Promise<unknown> | undefined) => Promise.race([Promise.resolve(p).catch(() => {}), sleep(8000)]);
  await Promise.all(pages.map((p) => soon(p.send("Browser.close"))));
  await sleep(1000); for (const p of pages) if (p.proc.exitCode === null) p.proc.kill();
  if (locked) fs.rmSync(LOCK, { recursive: true, force: true });
  db.close();
  await soon(server.gracefullyShutdown(false)); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
console.log(JSON.stringify(report, null, 1));
process.exit(failed ? 1 : 0);
