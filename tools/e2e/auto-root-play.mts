// (G12.42 G6.186 แชมป์ 1 ม.ค. 2027) เล่นใน Chrome จริงบนเซฟทิ้ง เงียบเสมอ ทีละหน้าต่าง
//   (packages/client) UPCLASS_MOON_MIRROR=1 UPCLASS_THUNDER_PLATEAU=1 node ../../node_modules/vite/bin/vite.js --port 5231 --strictPort --host 127.0.0.1
// --mode tap   มือถือ: แตะรอบพิณครวญจันทร์ 48 จุด เทียบว่าจุดที่ไม่มีมอนเดินถึงไหม และจุดที่มีมอนเข้าไปตีไหม
//   UPCLASS_...=1 (สวิตช์ชุดเดียวกัน) node --import tsx tools/e2e/auto-root-play.mts --mode boss --run assassin:1366x768 --out <โฟลเดอร์>
// --mode boss  เปิด AUTO ใกล้บอสทุ่งจนล้ม 2 ครั้ง ดูข้อความ ดูว่าล่ามอนต่อ แล้วคลิกบอสเพื่อกลับไปตี · --stay = ลุกตรงนั้นข้างบอส (G12.43 ต้องเดินออกจากลานเอง)
// --mode root  คลิกเดินและนำทางในแมพแอ่งจันทร์และที่ราบสายฟ้าระหว่างโดนตรึง หนีบ ดึง ผลัก · --old = ห้องไม่บอกเวลาตรึง (เทียบก่อนแก้) · --lag 80 = เน็ตหน่วง
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fingerGrow, monsterUnder } from "../../packages/client/src/logic/click-attack.ts";
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked, nearestFree } from "@upclass/shared/rules/collision.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback = "") => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5231"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-class-power"))), LOCK = "D:/upclass-tmp/browser.lock";
const RUNS = opt("run", "assassin:1366x768").split(",").map((p) => { const [job, size = "1366x768"] = p.split(":"); const [w, h] = size.split("x").map(Number) as [number, number]; return { job: job!, w, h, touch: Math.min(w, h) < 500 }; });
if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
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
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "class-power-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } onDispose(...a: unknown[]) { rooms.splice(rooms.indexOf(this), 1); return super.onDispose?.(...a); } }) as any });
const port = Number(opt("port")) || (await freePort());
await server.listen(port);
if (Number(opt("lag"))) (server as any).simulateLatency(Number(opt("lag"))); // หน่วงเน็ตจำลอง (ms ไปกลับ)
const db = new DatabaseSync(file, { timeout: 5000 });
/** ทุกตัวที่ล้มตามที่ห้องแจ้งระบบเควสจริง */
const kills: { who: string; typeId: string; level: number; mapId: string; t: number }[] = [];
if (services.mainQuest) { const kill = services.mainQuest.kill.bind(services.mainQuest); services.mainQuest.kill = (who: string, e: any) => { kills.push({ who, typeId: e.typeId, level: e.level, mapId: e.mapId, t: Date.now() }); return kill(who, e); }; }
async function seed(job: string, level: number) {
  const name = `Pow${job.slice(0, 5)}${String(Date.now()).slice(-4)}`, key = randomUUID(), now = Date.now();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  await services.save.applyKillReward({ playerId, rewardId: "starting-level", expGained: EXP_TO_NEXT.slice(0, level).reduce((a: number, b: number) => a + b, 0), newLevel: level, newExp: 0 });
  if (!(await services.save.changeFirstClass({ playerId, jobId: job, level })).ok) throw new Error("เปลี่ยนอาชีพไม่ได้");
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  db.prepare("UPDATE players SET coins=100, name_chosen=1, name_key=? WHERE player_id=?").run(playerNameKey(name), playerId);
  db.prepare("INSERT OR REPLACE INTO player_appearance(player_id,look) VALUES(?,?)").run(playerId, { warrior: "M03:6:3", mage: "F02:4:1", archer: "F05:2:0", assassin: "M02:8:2", cleric: "F01:5:4" }[job]!);
  for (const type of [ITEM.hpPotionS, ITEM.mpPotionS, ITEM.dawnDrop]) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(randomUUID(), playerId, type, 10, now);
  await services.save.setLastMap(playerId, "meadow-01", MAP_LAYOUTS["meadow-01"]!.spawn);
  return { key, name, playerId, job };
}
const live = (id: string) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])].map((rt: any) => ({ room: r, rt }))).filter((x) => x.rt.playerId === id).at(-1);
// ---------- เบราว์เซอร์ ----------
/** ข้อความแจ้งทุกข้อความบนจอ (ฟังจากหน้าเว็บ ไม่พลาดข้อความตอนเพิ่งเข้าแมพ) */
const PROBE = `(() => { const n = globalThis.__cp = { notices: [] };
  const look = (node) => { const box = node.nodeType === 1 ? node : node.parentElement; if (box?.closest?.(".ahud-notices")) { const t = (node.textContent || "").trim(); const now = Date.now(); if (t && !n.notices.some((x) => x[1] === t && now - x[0] < 1500)) n.notices.push([now, t]); } };
  const go = () => new MutationObserver((l) => { for (const m of l) for (const a of m.addedNodes) look(a); }).observe(document.documentElement, { childList: true, subtree: true });
  document.documentElement ? go() : addEventListener("DOMContentLoaded", go); })()`;
interface Page { w: number; h: number; touch: boolean; proc: ChildProcess; errors: string[]; label: string; send(m: string, p?: object): Promise<any>; js(e: string): Promise<any>; shot(n: string): Promise<void>; tap(at: { x: number; y: number }): Promise<void>; key(code: string, key: string, vk: number): Promise<void>; box(css: string): Promise<{ x: number; y: number } | undefined>; close(): Promise<void> }
async function launch(run: (typeof RUNS)[number], store: Record<string, string>): Promise<Page> {
  const { w, h, touch, job } = run, debug = await freePort(), errors: string[] = [], profile = fs.mkdtempSync(path.join(temp, "p-"));
  const proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`, "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 25_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => { const msg = JSON.parse(String(m.data)); if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 400)); if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); } });
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const n = ++id, timer = setTimeout(() => (waiting.delete(n), reject(new Error(method + " ไม่ตอบ"))), 30_000); waiting.set(n, (m) => (clearTimeout(timer), m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  const label = `${job}-${w}x${h}`;
  const page: Page = { w, h, touch, proc, errors, label, send, js,
    shot: async (n) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 }); fs.writeFileSync(path.join(OUT, `${label}-${n}.jpg`), Buffer.from(data, "base64")); },
    box: (css) => js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(css)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`),
    tap: async (at) => {
      const { x, y } = at;
      if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(60); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
    },
    key: async (code, key, vk) => { for (const type of ["keyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: vk }); await sleep(40); } },
    close: async () => { await Promise.race([send("Browser.close").catch(() => {}), sleep(5000)]); await sleep(800); if (proc.exitCode === null) proc.kill(); } };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const set = Object.entries(store).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join("");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null"){${set}}` + PROBE });
  return page;
}
async function open(p: Page, who: { name: string }) {
  await p.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: who.name, name: who.name, port: String(port), ...(p.touch ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => p.js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos()"), 90_000);
  await until("หน้าโหลดปิด", () => p.js("!__upclass.scene.arrival"), 150_000);
  await sleep(1200);
  for (let k = 0; k < 4; k++) { const b = await p.box(".un-window .un-go"); if (!b) break; await p.tap(b); await sleep(500); }
}
const notices = async (p: Page) => ((await p.js("__cp.notices")) as [number, string][]).map((n) => n[1]);

const MODE = opt("mode", "root"), OLD = args.includes("--old"), STAY = args.includes("--stay");
const room = (id: string) => live(id)!.room, me = (id: string) => live(id)!.rt;
const alive = (r: any, prefix: string) => [...r.monsterBrains.values()].filter((m: any) => m.def.typeId.startsWith(prefix) && m.state.hp > 0);
/** ย้ายตัวในห้องทดลอง (หน้าเกมตามตำแหน่งห้องเอง) */
const put = async (p: Page, id: string, x: number, y: number) => { const s = me(id).state; s.x = x; s.y = y; await until("หน้าเกมตามมา", () => p.js(`(() => { const q = __upclass.scene.selfPos(); return Math.hypot(q.x - ${x}, q.y - ${y}) < 90; })()`), 10_000, 50); };
const screen = (p: Page, x: number, y: number) => p.js(`(() => { const c = __upclass.scene.cameras.main, q = document.querySelector("#game canvas").getBoundingClientRect(), v = c.worldView, k = q.width / v.width; return { x: q.x + (${x} - v.x) * k, y: q.y + (${y} - v.y) * k }; })()`) as Promise<{ x: number; y: number }>;
const chat = (p: Page) => p.js(`__upclass.scene.hud.chat.log.visible("system", 200).map((l) => l.text).filter((t) => t.includes("AUTO จะเว้น"))`) as Promise<string[]>;
/** เปิดแท็บระบบของแชทให้เห็นในภาพ (มือถือแตะไอคอนแชทก่อน) */
const systemTab = async (p: Page) => { const i = p.touch ? await p.box("[data-touch=chat]") : undefined; if (i) { await p.tap(i); await sleep(500); } await p.js(`document.querySelector("[data-tab=system]")?.click()`); await sleep(400); };

async function boss(run: (typeof RUNS)[number]) {
  const who = await seed(run.job, 10), r: any = { job: run.job, falls: [], lines: [], after: [] };
  const p = await launch(run, { ["upclass.playerKey." + who.name]: who.key });
  const z = async () => { if (p.touch) { const b = await p.box("[data-touch=auto]"); if (b) await p.tap(b); } else await p.key("KeyZ", "z", 90); };
  const st = () => p.js(`(() => { const s = __upclass.scene; return { auto: s.auto.active, alive: s.selfPose.kind === "alive", target: s.link.state.monsters.get(s.auto.lastTarget ?? "")?.typeId }; })()`);
  try {
    await open(p, who);
    const b = await until("บอสในทุ่ง", () => [...room(who.playerId).monsterBrains.values()].find((m: any) => m.def.typeId === opt("boss", "") || (!opt("boss") && FIELD_BOSSES.some((f) => f.type.typeId === m.def.typeId))) as any, 20_000);
    r.boss = b.def.typeId; r.bossLevel = b.def.level;
    const hits: any[] = [], send = room(who.playerId).sendPlayerHit.bind(room(who.playerId));
    room(who.playerId).sendPlayerHit = (sid: string, rt: any, from: any, by: any, hit: any) => { if (rt.playerId === who.playerId && hit.targetId === sid) hits.push({ t: Date.now(), by: by?.def.typeId, killed: !!hit.killed }); return send(sid, rt, from, by, hit); };
    await put(p, who.playerId, b.state.x - 420, b.state.y);
    const t0 = Date.now(); let down = false, over = 0, since = 0, said = 0;
    for (const end = t0 + 8 * 60_000; Date.now() < end; await sleep(250)) {
      const s = await st();
      if (!over) b.state.hp = b.state.maxHp; // ไม่ให้ปราบได้ก่อนล้มครบ 2 ครั้ง (ปราบ = เริ่มนับใหม่)
      if (!s.alive && !down) { down = true; r.falls.push({ t: Math.round((Date.now() - t0) / 1000), by: hits.at(-1)?.by, lines: (await chat(p)).length, state: await p.js("(() => { const a = __upclass.scene.auto, f = a.bossFalls; return { falls: [...f.falls], until: [...f.until], last: f.last, fellAt: Math.round(a.fellAt), now: Math.round(performance.now()) }; })()") }); if (r.falls.length === 2) await p.shot("fall-2"); }
      if (!s.alive) { const go = await p.box(".frevive-btn.frevive-here:not([disabled])"); if (go) await p.tap(go); await sleep(500); continue; }
      if (down) { down = false; await sleep(600); if ((await chat(p)).length && !over) { r.lines = await chat(p); await systemTab(p); await p.shot("message"); if (!STAY) { const spot = (d: number) => nearestFree(collisionOf("meadow-01"), b.home.x - d, b.home.y, 20); let q = spot(1500); await put(p, who.playerId, q.x, q.y); await until("บอสสงบ (ไม่มีใครอยู่ในลาน)", () => b.damageBy.size === 0 && b.state.hp === b.state.maxHp, 60_000); q = spot(600); await put(p, who.playerId, q.x, q.y); } over = Date.now(); since = b.state.hp; if (p.touch) await p.js(`document.querySelector(".chat-close, [data-chat-close]")?.click()`); } if (r.falls.length >= 2 && !over) { r.noMessage = true; break; } }
      if (Date.now() - said > 10_000) { said = Date.now(); const q = me(who.playerId).state; say(JSON.stringify({ falls: r.falls.length, lv: q.level, hp: q.hp, at: [Math.round(q.x), Math.round(q.y)], far: Math.round(Math.hypot(q.x - b.state.x, q.y - b.state.y)), boss: [b.state.hp, b.state.mode], kills: kills.filter((k) => k.who === who.playerId).slice(-3).map((k) => k.typeId), auto: s.auto, doing: await p.js("JSON.stringify(__upclass.scene.auto.order ?? __upclass.scene.auto.status ?? '').slice(0, 120)") })); }
      if (!(await st()).auto) { await z(); await sleep(500); continue; }
      if (over && b.state.hp < b.state.maxHp && !r.woke) { const q = me(who.playerId).state; r.woke = { t: Math.round((Date.now() - over) / 1000), hp: b.state.hp, mode: b.state.mode, at: [Math.round(q.x - b.state.x), Math.round(q.y - b.state.y)], firstBossHit: Math.round(((hits.find((h) => h.t > over && h.by === r.boss)?.t ?? 0) - over) / 1000), near: alive(room(who.playerId), "").filter((m: any) => Math.hypot(m.state.x - q.x, m.state.y - q.y) < 200).map((m: any) => m.def.typeId + ":" + Math.round(Math.hypot(m.state.x - q.x, m.state.y - q.y)) + ":" + m.state.hp), threat: await p.js(`__upclass.scene.auto.threats.has(${JSON.stringify(b.id)}, performance.now())`) }; await p.shot("woke"); }
      if (over) { const q = me(who.playerId).state, d = Math.round(Math.hypot(q.x - b.home.x, q.y - b.home.y)); if (d >= 800 && !r.outAt) { r.outAt = +((Date.now() - over) / 1000).toFixed(1); r.outHp = q.hp; await p.shot("out"); } if (r.outAt) r.nearest = Math.min(r.nearest ?? 9999, d); }
      if (over && Date.now() - over > 120_000) break;
    }
    if (over) {
      const mine = kills.filter((k) => k.who === who.playerId && k.t > over);
      r.after = { kills: mine.length, types: [...new Set(mine.map((k) => k.typeId))], bossHp: [since, b.state.hp, b.state.maxHp], bossHitsUs: hits.filter((h) => h.t > over && h.by === r.boss).length, falls: r.falls.length - 2, auto: (await st()).auto, lines: (await chat(p)).length };
      await p.shot("after-2-minutes");
      // คลิกหรือแตะบอสเอง = กลับมาตี
      me(who.playerId).state.hp = me(who.playerId).state.maxHp;
      await put(p, who.playerId, b.state.x - 230, b.state.y); await sleep(700);
      r.skipsBefore = await p.js(`__upclass.scene.auto.bossFalls.skips(${JSON.stringify(r.boss)}, performance.now())`);
      for (let k = 0; k < 6 && (await p.js(`__upclass.scene.auto.bossFalls.skips(${JSON.stringify(r.boss)}, performance.now())`)); k++) { await p.tap(await screen(p, b.state.x, b.state.y - 20)); await sleep(300); r.clicks = k + 1; }
      r.skipsAfter = await p.js(`__upclass.scene.auto.bossFalls.skips(${JSON.stringify(r.boss)}, performance.now())`);
      const hp = b.state.hp; if (!(await st()).auto) await z();
      r.fightsAgain = await until("ตีบอสอีก", () => b.state.hp < hp || b.state.hp <= 0, 25_000).then(() => true, () => false);
    }
    r.ok = r.lines.length === 1 && r.after.lines <= 1 && r.after.auto && r.after.kills > 0 && r.skipsBefore && !r.skipsAfter && r.fightsAgain;
  } catch (e) { r.error = (e as Error).message; await p.shot("99-failed").catch(() => {}); }
  r.errors = p.errors; await p.close(); return r;
}

/** บันทึกทุกเฟรมในหน้าเกม: ตัวบนจอ ตัวของห้อง และการเดินตามคลิก */
const REC = `(() => { const s = __upclass.scene, rec = globalThis.__rec = []; let on = true; globalThis.__stop = () => { on = false; return rec; };
  const step = () => { if (!on) return; const q = s.selfPos(), me = s.link.state.players.get(s.link.sessionId); rec.push([Math.round(performance.now()), +q.x.toFixed(1), +q.y.toFixed(1), me.x, me.y, s.feetUntil > s.serverNow + s.link.rttMs() / 2 ? 1 : 0, s.clickMove.active ? 1 : 0, s.questNav.active ? 1 : 0]); requestAnimationFrame(step); }; step(); })()`;
async function root(run: (typeof RUNS)[number]) {
  const out: any = { size: `${run.w}x${run.h}`, old: OLD, cases: [] };
  for (const [mapId, keys] of [["moon-mirror-01", ["mm-moon-lotus", "mm-light-maw", "mm-moon-harp"]], ["thunder-plateau-01", ["tp-jaw", "tp-coil"]]] as const) {
    const who = await seed(run.job, 45), at = MAP_LAYOUTS[mapId]!.spawn;
    await services.save.setLastMap(who.playerId, mapId, { x: at.x, y: at.y });
    const p = await launch(run, { ["upclass.playerKey." + who.name]: who.key });
    try {
      await open(p, who);
      const R = room(who.playerId), hits: any[] = [], send = R.sendPlayerHit.bind(R);
      if (R.state.mapId && R.state.mapId !== mapId) throw new Error("ผิดแมพ " + R.state.mapId);
      R.sendPlayerHit = (sid: string, rt: any, from: any, by: any, hit: any) => { if (rt.playerId === who.playerId) hits.push({ t: Date.now(), by: by?.def.typeId, feet: hit.feetUntil && Math.round(hit.feetUntil - R.now) }); if (OLD) delete hit.feetUntil; return send(sid, rt, from, by, hit); };
      const fill = setInterval(() => { const x = live(who.playerId)?.rt.state; if (x && x.hp > 0) x.hp = x.maxHp; }, 100);
      await sleep(1500); await p.shot(mapId);
      for (const key of keys) for (const how of ["click", "nav"] as const) {
        const c: any = { map: mapId, key, how, tries: 0 };
        // เดินผ่านข้างมอน: ตั้งตัวห่างแล้วคลิกอีกฝั่ง ลองซ้ำจนโดนท่า
        for (; c.tries < 10 && !c.hit; ) {
          c.tries++;
          const near = alive(R, "hollow." + key + ".").filter((m: any) => m.state.x > 500 && m.state.y > 400)[(c.tries * 3) % Math.max(1, alive(R, "hollow." + key + ".").length - 1)] ?? alive(R, "hollow." + key + ".")[0];
          if (!near) { c.error = "ไม่มีมอน"; break; }
          const gap = p.touch ? 120 : 220, from = { x: near.state.x - gap, y: near.state.y + 12 }, to = { x: near.state.x + gap, y: near.state.y + 12 };
          if (isBlocked(collisionOf(mapId), from.x, from.y, 16) || isBlocked(collisionOf(mapId), to.x, to.y, 16)) continue;
          await put(p, who.playerId, from.x, from.y); await sleep(500);
          const n0 = (await notices(p)).length, h0 = hits.length; await p.js(REC);
          const t0 = Date.now();
          if (how === "click") { const q = await screen(p, to.x, to.y); if (p.touch) await p.tap(q); else for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: q.x, y: q.y, button: type === "mouseMoved" ? "none" : "right", clickCount: type === "mouseMoved" ? 0 : 1 }); }
          else await p.js(`__upclass.scene.navigateMainQuest({ id: "e2e", mapId: ${JSON.stringify(mapId)}, x: ${to.x}, y: ${to.y}, label: "e2e" })`);
          let shot = false;
          for (const end = Date.now() + 9000; Date.now() < end; await sleep(60)) {
            if (!shot && hits.slice(h0).some((h) => h.by?.includes(key) && (h.feet || !key.match(/lotus|jaw/)))) { shot = true; await p.shot(`${key}-${how}`); }
            if (Date.now() - t0 > 700 && !(await p.js("__upclass.scene.clickMove.active || __upclass.scene.questNav.active"))) break;
          }
          const rec = (await p.js("__stop()")) as number[][], q = rec.at(-1)!;
          const got = hits.slice(h0).filter((h) => h.by?.includes(key));
          if (!got.length) continue;
          c.hit = got.length; c.feet = got.map((h) => h.feet).filter(Boolean);
          c.sec = +((Date.now() - t0) / 1000).toFixed(1);
          c.left = Math.round(Math.hypot(q[1]! - to.x, q[2]! - to.y));
          // ล้ำ: ตัวบนจอห่างตัวของห้องมากสุด · ถอยหลัง: ก้าวเดียวที่ตัวบนจอถอยมากสุดตามทิศเดิน
          c.ahead = Math.round(Math.max(...rec.map((f) => Math.hypot(f[1]! - f[3]!, f[2]! - f[4]!))));
          c.back = +Math.max(0, ...rec.slice(1).map((f, i) => rec[i]![1]! - f[1]!)).toFixed(1);
          const held = rec.filter((f) => f[5]); c.heldMs = held.length ? held.at(-1)![0]! - held[0]![0]! : 0; c.movedHeld = held.length ? +Math.hypot(held.at(-1)![1]! - held[0]![1]!, held.at(-1)![2]! - held[0]![2]!).toFixed(1) : 0;
          c.notices = (await notices(p)).slice(n0);
          c.lastStop = await p.js("__upclass.scene.clickMove.lastStop");
        }
        say(p.label, JSON.stringify(c)); out.cases.push(c);
      }
      clearInterval(fill);
    } catch (e) { out.error = (e as Error).message; await p.shot("99-" + mapId).catch(() => {}); say("ไม่ผ่าน", out.error); }
    out.errors = [...(out.errors ?? []), ...p.errors]; await p.close();
  }
  out.ok = !out.error && out.cases.every((c: any) => c.hit && !c.notices.some((n: string) => n.includes("กีดขวาง")) && c.left < 40);
  return out;
}
/** แตะทีละจุดรอบมอน: จุดว่างต้องเดินถึง จุดที่นิ้วโดนมอนต้องเข้าไปตี ไม่ใช่เดิน */
async function tap(run: (typeof RUNS)[number]) {
  const mapId = "moon-mirror-01", who = await seed(run.job, 45), at = MAP_LAYOUTS[mapId]!.spawn, out: any = { size: `${run.w}x${run.h}`, taps: [] };
  await services.save.setLastMap(who.playerId, mapId, { x: at.x, y: at.y });
  const p = await launch(run, { ["upclass.playerKey." + who.name]: who.key });
  const fill = setInterval(() => { const x = live(who.playerId)?.rt.state; if (x && x.hp > 0) x.hp = x.maxHp; }, 100);
  try {
    await open(p, who); await sleep(1000);
    // เกมอ่านการแตะเป็นอะไร: ล็อกมอน (leftClick) หรือเดิน (rightClick)
    await p.js(`(() => { const s = __upclass.scene, old = s.tapScene.bind(s); s.tapScene = (x, y) => { const at = s.worldAt(x, y), mobs = [...s.targetCandidates()].map((c) => ({ id: c.id, x: c.x, y: c.y, alive: c.alive })), zoom = s.cameras.main.zoom; s.leftClick = s.rightClick = undefined; old(x, y); globalThis.__tap = { read: s.leftClick ? "ตี" : s.rightClick ? "เดิน" : "อื่น", at, mobs, zoom }; }; })()`);
    const harps = alive(room(who.playerId), "hollow.mm-moon-harp.").filter((m: any) => !isBlocked(collisionOf(mapId), m.state.x - 120, m.state.y + 12, 16));
    for (let i = 0; i < 48; i++) {
      const m = harps[(i * 5) % harps.length], a = (i % 8) * Math.PI / 4, d = 60 + 30 * (i % 3), to = { x: m.state.x + d * Math.cos(a), y: m.state.y + d * Math.sin(a) };
      if (isBlocked(collisionOf(mapId), to.x, to.y, 20)) continue;
      await put(p, who.playerId, m.state.x - 120, m.state.y + 12); await sleep(500);
      const q = await screen(p, to.x, to.y), ui = await p.js(`document.elementFromPoint(${q.x}, ${q.y})?.tagName`);
      if (ui !== "CANVAS") continue; // ปุ่มบนจอทับอยู่
      await p.js("globalThis.__tap = undefined"); await p.tap(q); await sleep(120);
      const t = await p.js("globalThis.__tap"); if (!t) continue;
      const read = t.read, on = monsterUnder(t.at, t.mobs, fingerGrow(t.zoom)), to2 = t.at;
      const walk = await p.js("__upclass.scene.clickMove.active"), goal = await p.js("__upclass.scene.clickMove.goal");
      for (const end = Date.now() + 5000; walk && Date.now() < end && (await p.js("__upclass.scene.clickMove.active")); ) await sleep(60);
      const me2 = await p.js("__upclass.scene.selfPos()"), r = { on: on ? "มอน" : "ว่าง", read, walk, goal: goal ? Math.round(Math.hypot(goal.x - to2.x, goal.y - to2.y)) : 0, left: Math.round(Math.hypot(me2.x - to2.x, me2.y - to2.y)), stop: await p.js("__upclass.scene.clickMove.lastStop") };
      out.taps.push(r); say(JSON.stringify(r));
    }
  } catch (e) { out.error = (e as Error).message; }
  clearInterval(fill); out.errors = p.errors; await p.close();
  const bare = out.taps.filter((t: any) => t.on === "ว่าง"); out.bare = [bare.filter((t: any) => t.read === "เดิน" && t.left < t.goal + 25).length, bare.length];
  out.ok = !out.error && bare.length > 0 && out.bare[0] === out.bare[1]; return out;
}
const worlds = new Map<string, any>();
const collisionOf = (id: string) => worlds.get(id) ?? (worlds.set(id, compileCollision(MAP_LAYOUTS[id]!)), worlds.get(id));

const report: any = { runs: [] };
let locked = false;
try {
  await until("เบราว์เซอร์ว่าง", () => { try { fs.mkdirSync(LOCK); return (locked = true); } catch { return false; } }, 45 * 60_000, 1000);
  fs.writeFileSync(path.join(LOCK, "who"), `team D auto-root-play ${new Date().toISOString()}`);
  say("ได้เบราว์เซอร์แล้ว");

  for (const run of RUNS) { const r = await (MODE === "boss" ? boss(run) : MODE === "tap" ? tap(run) : root(run)); say(JSON.stringify(r)); report.runs.push(r); }
} catch (e) { report.error = (e as Error).stack; console.error(e); }
finally {
  fs.writeFileSync(path.join(OUT, `report-${Date.now()}.json`), JSON.stringify(report, null, 1));
  if (locked) fs.rmSync(LOCK, { recursive: true, force: true });
  db.close();
  const soon = (q: Promise<unknown>) => Promise.race([q.catch(() => {}), sleep(8000)]);
  await soon(server.gracefullyShutdown(false)); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}

process.exit(report.error || report.runs.some((r: any) => !r.ok) ? 1 : 0);
