// (G7.162 แชมป์ ทีม G 31 ธ.ค. 2026) แบ่งของตอนฝาก ถอน และแลก ใน Chrome จริงบนเซฟทิ้ง: ยา 100 ขวด ใส่ 37 แบ่งครึ่ง ถอนกลับ จำนวนในเซฟต้องตรงทุกครั้ง
// พิมพ์เลขในกล่องแล้วปุ่มลัดเกมไม่ทำงาน · Shift จริงไม่ทำให้ตัวละครพุ่ง · Esc ปิดกล่องอย่างเดียว · หน้าแลกของป้อนรายการจำลอง (ดูหน้าตาและข้อความที่จะส่ง)
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/storage-split.mts --client http://127.0.0.1:5174 --out <โฟลเดอร์> [--size 390x844] [--touch] [--wait]
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น ลบเมื่อจบ
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5174"), TOUCH = args.includes("--touch");
const [W, H] = opt("size", TOUCH ? "844x390" : "1366x768").split("x").map(Number) as [number, number];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-storage-split"))), LOCK = "D:/upclass-tmp/browser.lock";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 8000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team G storage-split ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "storage-split-e2e-")), file = path.join(temp, "save.sqlite");
setNoviceMode(true);
const services = createDurableServices(file);
const server = createServer(services);
const port = await freePort();
await server.listen(port);
const key = randomUUID(), name = `Split${W}`, { playerId } = await services.save.loadOrCreatePlayer(key, name);
const db = new DatabaseSync(file);
db.prepare("UPDATE players SET level=20, job_id='warrior', job_level=15 WHERE player_id=?").run(playerId);
db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
const POTION = ITEM.hpPotionS, JELLY = ITEM.slimeJelly;
const BAG: [string, string, number][] = [["potion", POTION, 100], ["jelly", JELLY, 99], ["sword", ITEM.starterSword, 1]];
for (const [id, type, qty] of BAG) db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, 1)").run(id, playerId, type, qty);
await services.save.setLastMap(playerId, TOWN_MAP_ID);
const sum = (table: string, type: string) => Number(db.prepare(`SELECT COALESCE(SUM(qty),0) AS n FROM ${table} WHERE player_id=? AND item_type_id=?`).get(playerId, type)!.n);
/** [ในกระเป๋า, ในคลัง] จากไฟล์เซฟ */
const split = (type = POTION) => [sum("item_stacks", type), sum("storage_stacks", type)];

const errors: string[] = [];
let proc: ChildProcess | undefined, send!: (method: string, params?: object) => Promise<any>;
async function launch() {
  const debug = await freePort();
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, `--window-size=${W},${H}`, "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 20_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
  });
  send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: TOUCH });
  if (TOUCH) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
}
const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
const shot = async (label: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 }); fs.writeFileSync(path.join(OUT, `${label}-${W}x${H}.jpg`), Buffer.from(data, "base64")); };
type At = { x: number; y: number };
/** จุดกลางของชิ้นแรกที่มองเห็นและไม่มีอะไรบัง */
const box = (sel: string, i = 0): Promise<At | undefined> => js(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e) return; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && top && (e.contains(top) || top.contains(e))) return { x, y }; })()`);
const mouse = (type: string, at: At, buttons = 0, button = "left", modifiers = 0) => send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : button, buttons, modifiers, clickCount: type === "mouseMoved" ? 0 : 1 });
const touch = (type: string, at?: At) => send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
async function press(at: At, button = "left", modifiers = 0) {
  if (TOUCH) { await touch("touchStart", at); await sleep(50); await touch("touchEnd"); }
  else { await mouse("mouseMoved", at); await mouse("mousePressed", at, button === "left" ? 1 : 2, button, modifiers); await mouse("mouseReleased", at, 0, button, modifiers); }
  await sleep(250);
}
const VK: Record<string, number> = { Enter: 13, Escape: 27, Shift: 16 };
const key1 = async (type: "keyDown" | "keyUp", k: string) => send("Input.dispatchKeyEvent", { type, key: k, code: /\d/.test(k) ? "Digit" + k : k === "Shift" ? "ShiftLeft" : k, windowsVirtualKeyCode: VK[k] ?? k.charCodeAt(0), ...(type === "keyDown" && k.length === 1 ? { text: k } : {}), modifiers: k === "Shift" && type === "keyDown" ? 8 : 0 });
const tap = async (k: string) => { await key1("keyDown", k); await sleep(30); await key1("keyUp", k); await sleep(80); };
async function open() {
  await send("Page.navigate", { url: "about:blank" }); await sleep(300);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 150_000);
  await until("หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 120_000);
  await sleep(1200);
  for (let i = 0; i < 4; i++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(400); }
}
const win = () => js("__upclass.storageWindow().read()") as Promise<any>;
const at = (b: any): At => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const icon = (side: "bag" | "storage", type: string) => until(`${type} ใน ${side}`, async () => {
  const i = await js(side === "bag" ? `[...document.querySelectorAll(".sta-bag .sta-slot")].findIndex((n) => (n.dataset.key ?? "").split("|")[3] === ${JSON.stringify(type)})` : `[...document.querySelectorAll(".sta-storage .sta-slot")].findIndex((n) => (n.dataset.key ?? "").split("|")[3] === ${JSON.stringify(type)})`);
  return i >= 0 ? box(`.sta-${side} .sta-slot`, i) : undefined;
});
const tool = (name: string) => until("ปุ่ม " + name, () => js(`(() => { const b = [...document.querySelectorAll(".sta-amount,.mvbox:not([hidden]) button")].find((n) => (n.firstChild?.textContent ?? "") === ${JSON.stringify(name)}); if (!b) return; const r = b.getBoundingClientRect(); return r.width && { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`) as Promise<At>);
const amounts = async (what: string, want: [number, number], type = POTION) => {
  await until(`${what}: ${want}`, () => String(split(type)) === String(want) && js("!__upclass.storageWindow().read().busy")).catch(() => { throw new Error(`${what}: ได้ ${split(type)} ต้องเป็น ${want}`); });
  await sleep(650); // พ้นช่วงกันดับเบิลคลิก
  console.log(what, "กระเป๋า/คลัง", ...split(type));
};
const opened = () => until("กล่องใส่จำนวน", async () => { const r = (await win()).box; return r.open && r; });
const inside = (r: any) => assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H, "อยู่ในจอ " + JSON.stringify(r));
/** พิมพ์แทนตัวเลขเดิม */
async function type(text: string) {
  if (TOUCH) { await press(at((await win()).box.input)); await js("document.activeElement.select()"); await send("Input.insertText", { text }); await sleep(120); }
  else for (const c of text) await tap(c);
}
/** เปิดกล่อง: คอม = คลิกขวา · มือถือ = เลือกปุ่มใส่จำนวนแล้วแตะ */
async function ask(side: "bag" | "storage", type = POTION, ctrl = false) {
  if (TOUCH) await press(await tool("ใส่จำนวน"));
  if (ctrl) await press(await icon(side, type), "left", 2); else await press(await icon(side, type), "right");
  return opened();
}
async function half(side: "bag" | "storage") {
  if (TOUCH) { await press(await tool("ครึ่งกอง")); return press(await icon(side, POTION)); }
  await key1("keyDown", "Shift"); await sleep(120);
  await press(await icon(side, POTION), "left", 8);
  await key1("keyUp", "Shift");
}
async function whole(side: "bag" | "storage") {
  if (TOUCH) await press(await tool("ทั้งกอง"));
  await press(await icon(side, POTION));
}
let failed: unknown;
try {
  await launch();
  await open();
  const clerk = NPC_BY_ID.get(STORAGE_NPC_ID)!;
  await js(`__upclass.scene.mapClick = { x: ${clerk.x}, y: ${clerk.y + 80} }`);
  await until("ถึงเจ้าหน้าที่คลัง", () => js(`(() => { const p = __upclass.predicted(); return Math.hypot(p.x - ${clerk.x}, p.y - ${clerk.y + 80}) < 40; })()`), 60_000);
  await sleep(400);
  await js("__upclass.openStorage()");
  await until("หน้าต่างคลัง", async () => (await win()).open); await sleep(700);
  const stand = await js("(() => { const p = __upclass.predicted(); return [p.x, p.y]; })()");
  await js("globalThis.__heard = []; addEventListener('keydown', (e) => __heard.push(e.key))");
  await shot("1-open");
  for (const name of ["ทั้งกอง", "ครึ่งกอง", "ใส่จำนวน"]) { const p = await tool(name); assert.ok(p.x > 0 && p.x < W && p.y > 0 && p.y < H, name + " อยู่ในจอ"); }
  // 1. ใส่ 37
  let r = await ask("bag");
  assert.deepEqual([r.title, r.qty, r.warn], ["ฝากกี่ชิ้น", "100", "มี 100 ชิ้น"]);
  inside(r.box); inside(r.go);
  assert.equal(await js("new Set([...document.querySelectorAll('.mvbox .v88-discard-qty>*')].map((n) => Math.round(n.getBoundingClientRect().top))).size"), 1, "ปุ่มจำนวนอยู่แถวเดียว");
  await type("37");
  assert.equal((await win()).box.qty, "37");
  assert.deepEqual(await js("__heard"), [], "ปุ่มลัดของเกมไม่ได้ยินเลขที่พิมพ์");
  await shot("2-amount");
  if (TOUCH) await press(at((await win()).box.go)); else await tap("Enter");
  await amounts("1 ฝาก 37", [63, 37]);
  // 2. ครึ่งกอง (Shift จริง) ตัวละครไม่พุ่ง หน้าต่างไม่ปิด
  await half("bag");
  await amounts("2 ฝากครึ่งของ 63", [31, 69]);
  const now = await js("(() => { const p = __upclass.predicted(); return [p.x, p.y]; })()");
  assert.ok(Math.hypot(now[0] - stand[0], now[1] - stand[1]) < 3, "ไม่พุ่ง " + stand + " → " + now);
  // 3. ถอนใส่จำนวน: เกินที่มี = บีบลงและบอกเหตุ · ปุ่มครึ่งและ −
  await ask("storage", POTION, !TOUCH);
  await type("999");
  r = (await win()).box;
  assert.deepEqual([r.title, r.qty, r.warn], ["ถอนกี่ชิ้น", "69", "มีแค่ 69 ชิ้น"]);
  await shot("3-too-many");
  await press(await tool("ครึ่ง")); await press(await tool("−"));
  assert.equal((await win()).box.qty, "34");
  await press(at((await win()).box.go));
  await amounts("3 ถอน 34", [65, 35]);
  await half("storage");
  await amounts("4 ถอนครึ่งของ 35", [83, 17]);
  // 4. Esc / ยกเลิก ปิดกล่องอย่างเดียว ของไม่ย้าย
  await ask("bag");
  if (TOUCH) await press(at((await win()).box.cancel)); else await tap("Escape");
  await sleep(700);
  assert.deepEqual([(await win()).box.open, (await win()).open, split()], [false, true, [83, 17]]);
  // 5. ทั้งกอง ไปและกลับ
  await whole("bag"); await amounts("5 ฝากทั้งกอง", [0, 100]);
  await whole("storage"); await amounts("6 ถอนทั้งกอง", [100, 0]);
  // 6. ของชิ้นเดียวไม่ถาม
  if (TOUCH) await press(await tool("ใส่จำนวน"));
  await press(await icon("bag", ITEM.starterSword), "right");
  await amounts("7 ดาบเล่มเดียวย้ายเลย", [0, 1], ITEM.starterSword);
  assert.equal((await win()).box.open, false);
  await shot("4-after");
  if (!TOUCH) { await js("__heard.length = 0"); await tap("9"); assert.deepEqual(await js("__heard"), ["9"], "กล่องปิดแล้วเกมได้ยินปุ่ม"); await tap("Escape"); } else await js("__upclass.scene.closeStorage()");
  await until("คลังปิด", async () => !(await win()).open);
  // 7. หน้าแลกของ: รายการจำลอง จับข้อความที่จะส่ง
  await js(`(() => { const l = __upclass.link; globalThis.__sent = []; l.sendInteraction = (m) => { __sent.push(m); return true; };
    globalThis.__trade = (offer, revision) => { const now = __upclass.serverNow(); l.emitter.emit("playerInteraction", { kind: "trade", phase: "trade", id: "t", revision, me: 0, names: [${JSON.stringify(name)}, "Mira"], wallet: 1200, bag: [{ itemTypeId: ${JSON.stringify(POTION)}, qty: 100 }, { itemTypeId: ${JSON.stringify(JELLY)}, qty: 41 }], offers: [offer, []], coins: [0, 0], confirmed: [false, false], levels: [20, 20], now, end: now + 60000 }); };
    __trade([], 1); })()`);
  await sleep(900); await shot("5-trade");
  const cell = (t: string) => until("ของในหน้าแลก", () => box(`.peer-bag [data-item="${t}"]`));
  const lines = () => js("JSON.stringify(__sent.at(-1)?.lines.map((l) => l.itemTypeId + 'x' + l.qty) ?? [])");
  if (TOUCH) { await press(await cell(JELLY)); assert.equal(await lines(), JSON.stringify([JELLY + "x41"])); }
  else {
    await key1("keyDown", "Shift"); await press(await cell(JELLY), "left", 8); await key1("keyUp", "Shift");
    assert.equal(await lines(), JSON.stringify([JELLY + "x21"]));
    await js(`__trade([{ itemTypeId: ${JSON.stringify(JELLY)}, qty: 21 }], 2)`); await sleep(200);
    await press(await cell(POTION), "right");
    const f = await until("กล่องของหน้าแลก", () => box(".mvbox:not([hidden]) input"));
    assert.ok(f); await tap("3"); await tap("7"); await shot("6-trade-amount"); await tap("Enter");
    assert.equal(await lines(), JSON.stringify([JELLY + "x21", POTION + "x37"]));
    await press(await cell(POTION), "right"); await tap("Escape"); await sleep(200);
    assert.equal(await js("!!document.querySelector('.mvbox:not([hidden])') + ',' + __upclass.scene.social.trading + ',' + __sent.at(-1).action"), "false,true,offer", "Esc ปิดกล่องอย่างเดียว ไม่ยกเลิกการแลก");
    const moved = await js("(() => { const p = __upclass.predicted(); return [p.x, p.y]; })()");
    assert.ok(Math.hypot(moved[0] - stand[0], moved[1] - stand[1]) < 3, "กด Shift ในหน้าแลกไม่พุ่ง");
  }
  console.log("8 หน้าแลกของส่งจำนวนตรง");
  assert.deepEqual(errors, []);
  console.log("ผ่านทั้งหมด", `${W}x${H}`);
} catch (err) { failed = err; console.error("ไม่ผ่าน:", err, errors); await shot("fail").catch(() => {}); }
finally {
  await send?.("Browser.close").catch(() => {});
  await sleep(700); proc?.kill(); db.close();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await server.gracefullyShutdown(false).catch(() => {});
  await services.save.close();
  await sleep(500); fs.rmSync(temp, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 });
}
process.exit(failed ? 1 : 0);
