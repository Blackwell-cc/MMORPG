// (G11.117 G11.118 แชมป์ ทีม G 1 ม.ค. 2027) ป้ายแบ่ง EXP และบัฟปาร์ตี้ เล่นจริงใน Chrome บนเซฟทิ้ง 3 ขนาดจอ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/party-bonus.mts --client http://127.0.0.1:5174 --port 2667 --out <โฟลเดอร์> [--wait]
// เรา (Lv. 20) อยู่ในเบราว์เซอร์ เพื่อนสี่คนต่อเซิร์ฟเวอร์จริงแบบไม่เปิดเบราว์เซอร์:
//   ใกล้ (Lv. 20) · ห่าง 9 (Lv. 11) · ห่าง 20 (Lv. 40) · อยู่เมือง (Lv. 20) · เข้าทีละคนเพื่อดู 3 คน 4 คน 5 คน แล้วเดินไกล และออฟไลน์
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import strict from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client } from "@colyseus/sdk";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { PARTY, PARTY_SHARE } from "@upclass/shared/data/party.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5174"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-party-bonus"))), LOCK = "D:/upclass-tmp/browser.lock", MAP = "meadow-01";
const SIZES = opt("sizes", "1366x768,393x676,844x390").split(",").map((s) => s.split("x").map(Number) as [number, number]);
if (/:5173|:2567/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของ");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team G party-bonus ${new Date().toISOString()}`);

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "party-bonus-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const rooms: any[] = [];
// มอนตีไม่เข้า: ไม่มีใครล้มกลางการทดสอบ
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); (this as any).hitPlayer = () => {}; rooms.push(this); } }) as any });
const port = Number(opt("port", "2667"));
await server.listen(port);
const db = new DatabaseSync(file, { timeout: 5000 });
async function seed(name: string, level: number, map = MAP) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=?, exp=0 WHERE player_id=?").run(level, playerId);
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  await services.save.setLastMap(playerId, map, MAP_LAYOUTS[map]!.spawn);
  return { name, key, playerId };
}
type Who = Awaited<ReturnType<typeof seed>>;
/** เพื่อนที่ต่อเซิร์ฟเวอร์จริงและรับคำเชิญเอง */
async function bot(w: Who, map = MAP) {
  const seat: any = await new Client(`ws://127.0.0.1:${port}`).joinOrCreate(map === MAP ? "field" : "town", { playerKey: w.key, name: w.name });
  seat.onMessage("*", () => {});
  seat.onMessage("partyInvites", (e: any) => { for (const i of e.invites) seat.send("partyAnswer", { requestId: randomUUID(), inviteId: i.inviteId, accept: true, rulesVersion: i.rules.version }); });
  return { ...w, seat };
}
/** ช่องเซฟในเบราว์เซอร์รับเฉพาะอักษรอังกฤษ */
const SLOT = "party-bonus";
const runtime = (id: string) => rooms.map((r) => r.runtimeByPlayerId?.(id)).find(Boolean);

let W = 1366, H = 768, TOUCH = false, label = "";
const errors: string[] = [];
let proc: ChildProcess | undefined, send!: (method: string, params?: object) => Promise<any>;
async function launch() {
  const debug = await freePort();
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, "--window-size=1366,768", "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 20_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.method === "Runtime.exceptionThrown") errors.push(`${label} ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`.slice(0, 400));
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
  });
  send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
}
const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
const shot = async (name: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${label}-${name}.jpg`), Buffer.from(data, "base64")); };
/** จุดกลางของตัวที่มองเห็นและไม่มีอะไรบัง */
const box = (css: string) => js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(css)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`);
async function press(at: { x: number; y: number }) {
  if (TOUCH) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await sleep(50); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
}
const key = async (code: string, k: string, vk: number) => { for (const type of ["keyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, code, key: k, windowsVirtualKeyCode: vk }); await sleep(40); } };
const click = async (what: string, css: string, ms = 5000) => press(await until(what, () => box(css), ms));
const size = async (w: number, h: number, touch: boolean) => {
  [W, H, TOUCH] = [w, h, touch];
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  await send("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: 5 });
  await sleep(600);
};

async function enter(p: Who) {
  await send("Page.navigate", { url: "about:blank" }); await sleep(400);
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + SLOT)},${JSON.stringify(p.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},250);}` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: SLOT, name: p.name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until(label + " เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 180_000);
  strict.equal(await js("__upclass.scene.link.state.players.get(__upclass.scene.link.sessionId).id"), p.playerId, "ตัวละครที่เตรียมไว้");
  await until(label + " หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 150_000);
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  await sleep(1000);
  for (let k = 0; k < 4; k++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(500); }
}
/** ที่ผู้เล่นเห็น: กรอบบนจอ หน้าต่าง และแถบบัฟ พร้อมตรวจว่าไม่ล้นไม่ทับ */
const look = () => js(`(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility(); }, all = (c) => [...document.querySelectorAll(c)].filter(seen), t = (e) => e?.textContent ?? "";
  const r = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, cut = (e) => e.scrollWidth > e.clientWidth + 1;
  const list = all(".pty-list")[0], strip = all(".boost-strip [data-boost]");
  return {
    hud: Object.fromEntries(all(".pty-hud-row").map((e) => [t(e.querySelector(".pty-hud-line b")), { mark: !!e.querySelector(".pty-noexp") && seen(e.querySelector(".pty-noexp")), box: r(e), at: e.querySelector(".pty-noexp") && r(e.querySelector(".pty-noexp")) }])),
    cards: Object.fromEntries(all(".pty-card").map((e) => [t(e.querySelector(".pty-line b")), t(e.querySelector(".pty-share"))])),
    bonus: all(".pty-bonus>div").map((e) => [t(e.querySelector("span>span")), t(e.querySelector("small")), e.className]),
    cuts: all(".pty-share,.pty-bonus span,.pty-bonus small,.pty-example p").filter(cut).map(t), list: list && [list.scrollHeight, list.clientHeight], boxes: all(".pty-bonus>div").map(r),
    buffs: strip.map((e) => [e.dataset.boost, t(e.querySelector("b")), r(e)]), tip: all(".boost-strip [data-boost=party] span").map((e) => [t(e), r(e)])[0], limit: document.querySelector(".bag-limit")?.textContent, screen: [innerWidth, innerHeight],
  };
})()`);
const WIN = ".pty-win:not([hidden])";
async function openParty() {
  if (TOUCH) { for (let k = 0; k < 4 && !(await box('[data-menu="party"]')); k++) { await click("ปุ่มเมนู", ".tch-menu"); await sleep(700); } }
  await click(label + " ปุ่มปาร์ตี้", '[data-menu="party"]');
  await until(label + " หน้าต่างปาร์ตี้", () => box(`${WIN} .pty-close`), 6000);
  await sleep(400);
}
const closeParty = async () => { await click("ปิด", `${WIN} .pty-close`); await sleep(400); };
/** แตะบนฉากว่าง ๆ ไม่ได้ (ตัวละครเดิน): เอาเมาส์ออกไปมุมจอแทน */
const away = async () => { if (!TOUCH) await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 3, y: 3, button: "none" }); await js("document.activeElement?.blur()"); await sleep(200); };
const inside = ([l, t, r, b]: number[], [L, T, R, B]: number[], slack = 1) => l! >= L! - slack && t! >= T! - slack && r! <= R! + slack && b! <= B! + slack;

/** เก็บทุกข้อที่ไม่ผ่านแล้วเล่นต่อ: รอบเดียวเห็นครบทุกจอ */
const problems: string[] = [];
const assert = new Proxy(strict, { get: (t: any, k) => (...a: unknown[]) => { try { t[k](...a); } catch (e) { problems.push(`${label} ${String((e as Error).message).slice(0, 500)}`); } } }) as Pick<typeof strict, "equal" | "deepEqual" | "ok" | "match">;
const rows: any[] = [];
let failed: unknown, me!: Who, mates: Awaited<ReturnType<typeof bot>>[] = [];
const NAMES = ["ใกล้", "ห่างเก้า", "ห่างยี่สิบ", "อยู่เมือง"];
const party = () => js("__upclass.party.debug().view");
/** ให้ปาร์ตี้มีเรากับเพื่อน n คนแรก */
async function withMates(n: number) {
  for (const [i, m] of mates.entries()) {
    const inParty = (await party())?.members.some((x: any) => x.playerId === m.playerId);
    if (i < n && !inParty) { await js(`__upclass.scene.party.invitePlayer(${JSON.stringify({ playerId: m.playerId, name: m.name })})`); await until(m.name + " เข้าปาร์ตี้", async () => (await party())?.members.some((x: any) => x.playerId === m.playerId), 15_000); }
    if (i >= n && inParty) { m.seat.send("partyLeave", { requestId: randomUUID() }); await until(m.name + " ออก", async () => !(await party())?.members.some((x: any) => x.playerId === m.playerId), 15_000); }
  }
  await sleep(900);
}
/** วางเพื่อนห่างจากเราเท่านี้ (หน่วยโลก) */
function stand(i: number, dx: number, dy = 0) { const a = runtime(me.playerId).state, b = runtime(mates[i]!.playerId).state; const w = MAP_LAYOUTS[MAP]! as any; b.x = a.x + dx < (w.width ?? 1e9) - 60 ? a.x + dx : a.x - dx; b.y = a.y + dy; }
/** ความจุกระเป๋าที่ตัวเกมใช้อยู่จริง */
const capacity = () => js("__upclass.scene.storage.host.bagCapacity") as Promise<number>;

/** (G11.116) ยังไม่มีปาร์ตี้: สี่ปาร์ตี้ที่เปิดรับขึ้นในรายชื่อ และเตือนเมื่อเลเวลเราห่างจากหัวหน้า */
async function openList() {
  const ask = () => ({ requestId: randomUUID() });
  await js(`__upclass.scene.link.sendParty("leave", ${JSON.stringify(ask())})`);
  for (const m of mates) m.seat.send("partyLeave", ask());
  await until(label + " ไม่มีปาร์ตี้", async () => !(await party()), 15_000);
  await sleep(600);
  for (const m of mates) { m.seat.send("partyCreate", ask()); await sleep(300); m.seat.send("partyListing", { ...ask(), listing: "open" }); }
  await sleep(600); await openParty();
  const list = () => js(`Object.fromEntries([...document.querySelectorAll(".pty-open")].map((e) => [e.querySelector(".pty-line b").textContent, e.querySelector(".pty-gap")?.textContent ?? ""]))`);
  await until(label + " รายชื่อครบ", async () => Object.keys(await list()).length === 4, 20_000);
  assert.deepEqual(await list(), { "ใกล้": "", "ห่างเก้า": "เลเวลห่าง EXP ที่แบ่งกันเหลือ 60%", "ห่างยี่สิบ": "เลเวลห่างเกินไป ไม่ได้ EXP จากกัน", "อยู่เมือง": "" }, label);
  const v = await look(); assert.deepEqual([v.bonus, v.cuts], [[], []], label + " ยังไม่มีปาร์ตี้ไม่มีแถวบัฟ");
  const wide = await js(`[...document.querySelectorAll(".pty-open")].filter((e) => e.scrollWidth > e.clientWidth + 1).length`); assert.equal(wide, 0, label + " การ์ดเปิดรับไม่ล้น");
  await shot("0-list"); await closeParty();
  for (const m of mates) m.seat.send("partyLeave", ask());
  await sleep(600);
}

async function play() {
  await openList();
  stand(0, 110); stand(1, 190, 60); stand(2, -130, 50);
  await withMates(2); await away();
  // ---- 3 คน: ยังไม่มีบัฟ
  let v = await look();
  const plain = await capacity();
  assert.deepEqual(v.buffs.filter((b: any) => b[0] === "party"), [], label + " สามคนยังไม่มีไอคอน");
  assert.deepEqual([v.hud["ใกล้"].mark, v.hud["ห่างเก้า"].mark], [false, false], label);
  await openParty(); v = await look(); await shot("1-three");
  assert.deepEqual([v.cards["ใกล้"], v.cards["ห่างเก้า"]], ["แบ่ง EXP เต็ม", "แบ่ง EXP 60% · เลเวลห่าง 9"], label);
  assert.deepEqual(v.bonus.map((b: any) => b[1]), ["ขาดอีก 1 คน", "ขาดอีก 2 คน"], label);
  assert.deepEqual(v.cuts, [], label + " ข้อความไม่ถูกตัด");
  await closeParty();
  // ---- 4 คน: น้ำหนัก +5%
  await withMates(3); await away(); v = await look();
  assert.deepEqual(v.buffs.filter((b: any) => b[0] === "party").map((b: any) => b[1]), ["4"], label);
  const four = await capacity();
  assert.ok(four > plain, `${label} กระเป๋า ${plain} → ${four}`);
  const loadedHud = v.hud["ห่างยี่สิบ"];
  if (loadedHud) { assert.equal(loadedHud.mark, true, label + " ห่าง 20 มีสัญญาณ"); assert.ok(inside(loadedHud.at, loadedHud.box), label + " สัญญาณอยู่ในแถว " + JSON.stringify(loadedHud)); }
  await shot("2-four-hud");
  await openParty(); v = await look(); await shot("3-four");
  assert.equal(v.cards["ห่างยี่สิบ"], "ไม่แบ่ง EXP · เลเวลห่าง 20", label);
  assert.deepEqual(v.bonus.map((b: any) => [b[1], b[2]]), [["ได้แล้ว", "on"], ["ขาดอีก 1 คน", ""]], label);
  await closeParty();
  // ---- 5 คน + คนละแผนที่ + ไกล
  await withMates(4); stand(0, PARTY_SHARE.reach + 150); await sleep(900); await away(); v = await look();
  assert.deepEqual(v.buffs.filter((b: any) => b[0] === "party").map((b: any) => b[1]), ["5"], label);
  for (const n of ["ใกล้", "ห่างยี่สิบ", "อยู่เมือง"]) if (v.hud[n]) assert.equal(v.hud[n].mark, true, `${label} ${n}`);
  if (v.hud["ห่างเก้า"]) assert.equal(v.hud["ห่างเก้า"].mark, false, label);
  for (const b of v.buffs) assert.ok(inside(b[2], [0, 0, ...v.screen]), `${label} ไอคอนบัฟอยู่ในจอ ${JSON.stringify(v.buffs)}`);
  await shot("4-five-hud");
  rows.push({ page: label, hud: v.hud, buffs: v.buffs, bag: [plain, four, await capacity()] });
  // คำอธิบายไอคอน: ชี้ (คอม) หรือแตะ (มือถือ)
  const at = (await box(".boost-strip [data-boost=party]"))!; assert.ok(at, label + " ไอคอนกดได้");
  if (TOUCH) await press(at); else await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at, button: "none" });
  const tip = await until(label + " คำอธิบาย", async () => (await look()).tip, 4000) as [string, number[]];
  assert.match(tip[0], /บัฟปาร์ตี้ · ออนไลน์ 5 คน\nน้ำหนักกระเป๋า \+5%\nโอกาสดรอปไอเทม \+5%/); assert.ok(inside(tip[1], [0, 0, ...v.screen]), label + " คำอธิบายอยู่ในจอ " + JSON.stringify(tip));
  await sleep(300); await shot("5-tip"); await away();
  await openParty(); v = await look(); await shot("6-five");
  assert.deepEqual([v.cards["ใกล้"], v.cards["อยู่เมือง"]], ["ไม่แบ่ง EXP · ไกลเกินไป", "ไม่แบ่ง EXP · คนละแผนที่"], label);
  assert.deepEqual(v.bonus.map((b: any) => b[1]), ["ได้แล้ว", "ได้แล้ว"], label);
  assert.deepEqual(v.cuts, [], label + " ข้อความไม่ถูกตัด");
  assert.equal(v.boxes[0][3] - v.boxes[0][1], v.boxes[1][3] - v.boxes[1][1], label + " กล่องบัฟสูงเท่ากัน");
  if (!TOUCH) assert.ok(v.list[0] <= v.list[1] + 1, `${label} ห้าคนอยู่ครบในหน้าเดียว ${v.list}`);
  rows.push({ page: label, cards: v.cards, bonus: v.bonus, list: v.list });
  // กล่องกติกา
  await js(`document.querySelector(".pty-teal").scrollIntoView({ block: "center" })`); await sleep(200);
  await click("กติกา", `${WIN} .pty-teal`); await sleep(400);
  await js(`document.querySelector(".pty-example").scrollIntoView({ block: "center" })`); await sleep(250);
  assert.match(await js(`document.querySelector(".pty-example p").textContent`), /EXP มอนที่เพื่อนตี: อยู่ใกล้กันไม่เกิน 18 ม\. และเลเวลห่างไม่ถึง 15/);
  const fits = await js(`(() => { const a = document.querySelector(".pty-sharing"), b = a.getBoundingClientRect(); return [b.top >= 0 && b.bottom <= innerHeight, a.scrollWidth <= a.clientWidth + 1]; })()`);
  assert.deepEqual(fits, [true, true], label + " กล่องกติกาไม่ล้นจอ");
  await shot("7-rules");
  await js(`document.querySelector(".pty-sharing .pty-cream").click()`); await sleep(200); await closeParty();
  // เมนูสมาชิกจากกรอบบนจอบอกเหตุผล
  const row = await box(".pty-hud-row:has(.pty-noexp)");
  if (row) { await press(row); await sleep(500); assert.match(await js(`[...document.querySelectorAll(".pty-menu-head small")].find((e) => e.checkVisibility())?.textContent ?? ""`), /ไม่แบ่ง EXP · [^]*มอนที่คุณตีเองได้ EXP ตามปกติ/); await shot("8-menu"); await js("__upclass.scene.party.closeWindow()"); }
  // เดินกลับมาใกล้: สัญญาณหาย
  stand(0, 110); await sleep(900); v = await look();
  if (v.hud["ใกล้"]) assert.equal(v.hud["ใกล้"].mark, false, label + " กลับมาใกล้แล้วสัญญาณหาย");
  console.log("เล่นจบ", label, problems.length);
}
try {
  me = await seed("เรา", 20);
  // บัฟที่กดใช้เองครบสี่อย่าง: แถวบัฟยาวที่สุดที่เกิดได้จริง
  db.exec("CREATE TABLE IF NOT EXISTS player_boosts(player_id TEXT PRIMARY KEY REFERENCES players(player_id) ON DELETE CASCADE, remaining TEXT NOT NULL, claimed INTEGER NOT NULL)");
  db.prepare("INSERT OR REPLACE INTO player_boosts(player_id,remaining,claimed) VALUES(?,?,1)").run(me.playerId, JSON.stringify({ base: 3.6e6, job: 3.6e6, drop: 3.6e6, pack: 3.6e6 }));
  const who = [await seed(NAMES[0]!, 20), await seed(NAMES[1]!, 11), await seed(NAMES[2]!, 40), await seed(NAMES[3]!, 20, TOWN_MAP_ID)];
  await launch();
  for (const [w, h] of SIZES) {
    label = `${w}x${h}`; await size(w, h, Math.min(w, h) < 500); await enter(me);
    if (!mates.length) mates = await Promise.all(who.map((x, i) => bot(x, i === 3 ? TOWN_MAP_ID : MAP)));
    await until("เพื่อนอยู่ห้องเดียวกัน", () => mates.every((m) => runtime(m.playerId)), 20_000);
    await play();
  }
  // ---- หนึ่งคนออฟไลน์: บัฟห้าคนหาย เหลือสี่คน
  await mates[3]!.seat.leave(true);
  const v = await until("บัฟลดเหลือ 4", async () => { const x = await look(); return x.buffs.some((b: any) => b[0] === "party" && b[1] === "4") && x; }, PARTY.travelGraceMs + 30_000);
  await openParty(); const last = await look(); await shot("9-offline");
  assert.deepEqual(last.bonus.map((b: any) => b[1]), ["ได้แล้ว", "รอออนไลน์อีก 1 คน"]); assert.equal(last.cards["อยู่เมือง"], "");
  rows.push({ page: label, offline: last.bonus, buffs: v.buffs });
  strict.deepEqual([...problems, ...errors], []);
  console.log("ผ่านทุกจอ", OUT);
} catch (e) { failed = e; console.error("ไม่ผ่าน", e, errors, JSON.stringify(await look().catch(() => {}))); await shot("99-failed").catch(() => {}); }
finally {
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ rows, problems, errors, failed: failed && String(failed) }, null, 1));
  // ปิดทุกอย่างโดยไม่รอเกินเวลา ล็อกเบราว์เซอร์ต้องคืนเสมอ
  const soon = (p: Promise<unknown> | undefined) => Promise.race([Promise.resolve(p).catch(() => {}), sleep(8000)]);
  await soon(send?.("Browser.close"));
  await sleep(1000); if (proc && proc.exitCode === null) proc.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await soon(server.gracefullyShutdown(false));
  db.close(); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
process.exit(failed ? 1 : 0);
