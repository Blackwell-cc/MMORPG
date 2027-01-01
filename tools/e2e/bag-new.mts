// (G7.178 แชมป์ 1 ม.ค. 2027) ป้าย NEW ในกระเป๋าใน Chrome จริง: สมัคร → ของเริ่มต้นไม่มีป้าย → AUTO เก็บของจากมอน → ป้ายขึ้น → ชี้/แตะแล้วหาย → โหลดใหม่ยังจำ → ปิดแล้วเปิดใหม่ไม่มีป้าย
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5311 --strictPort --host localhost
//   node --import tsx tools/e2e/bag-new.mts --client http://localhost:5311 --port 2911 --size 1366x768 --out <โฟลเดอร์> [--touch] [--wait]
// เบราว์เซอร์ทีละชุดผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · ไปทุ่งด้วยการเดินออกประตูเมืองจริง
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { rollMeadowQuality } from "@upclass/shared/data/meadow-quality.ts";
import { MEADOW_ATTRIBUTES } from "@upclass/shared/data/training.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://localhost:5311"), PORT = Number(opt("port", "2911")), LOCK = "D:/upclass-tmp/browser.lock";
const [W, H] = opt("size", "1366x768").split("x").map(Number) as [number, number];
const TOUCH = args.includes("--touch"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-bag-new")));
if ([2567, 5173, 8080, 8096, 8097].includes(PORT)) throw new Error("ห้ามใช้พอร์ตของเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 20_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team A bag-new ${new Date().toISOString()}`);

const RUN = String(Date.now()).slice(-6), NAME = `มือใหม่${RUN.slice(-3)}`, USER = `bn_${RUN}`, PASS = `e2e-${RUN}-pass`;
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "bag-new-e2e-")), file = path.join(temp, "save.sqlite");
const errors: string[] = [];
let server: ChildProcess | undefined, proc: ChildProcess | undefined, failed: unknown;
let send!: (method: string, params?: object) => Promise<any>;
const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result?.value; };
const shot = async (label: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 88 }); fs.writeFileSync(path.join(OUT, `${label}-${W}x${H}.jpg`), Buffer.from(data, "base64")); };
type At = { x: number; y: number };
/** จุดกลางของชิ้นแรกที่มองเห็น กดได้ และไม่มีอะไรบัง */
const box = (sel: string): Promise<(At & { text: string }) | undefined> => js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(sel)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && !e.disabled && top && (e === top || e.contains(top) || top.contains(e))) return { x, y, text: (e.textContent ?? "").trim() }; } })()`);
async function press(at: At) {
  if (TOUCH) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y }] }); await sleep(60); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
  else for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  await sleep(250);
}
async function tap(sel: string, ms = 20_000) { const b = await until(sel, () => box(sel), ms); await press(b); return b.text; }
async function fill(sel: string, text: string) { await tap(sel); await js(`document.querySelector(${JSON.stringify(sel)}).select()`); await send("Input.insertText", { text }); await sleep(120); }
async function key(code: string, k: string, vk: number) { for (const type of ["keyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, code, key: k, windowsVirtualKeyCode: vk }); await sleep(60); } }

const db = () => new DatabaseSync(file, { readOnly: true });
function held() {
  const d = db();
  try {
    const id = d.prepare("SELECT player_id AS id FROM players WHERE name=?").get(NAME)!.id as string;
    return { id, stacks: d.prepare("SELECT stack_id AS s, item_type_id AS t FROM item_stacks WHERE player_id=?").all(id) as { s: string; t: string }[] };
  } finally { d.close(); }
}
const kinds = () => new Set(held().stacks.map((x) => x.t).filter((t) => t !== ITEM.coin));
const mapId = () => js("__upclass.scene.link?.state?.mapId");
const inGame = async (map: string) => {
  const ready = async () => (await js("__upclass.view()?.status")) === "connected" && (await mapId()) === map && (await js("!!__upclass.scene.selfPos() && !__upclass.scene.arrival && !document.querySelector('#arrival')"));
  // จอโหลดเปิดหลังเข้าห้องเล็กน้อย: ต้องพร้อมสองครั้งห่างกัน
  await until("อยู่ใน " + map, async () => (await ready()) && (await sleep(1800), await ready()), 150_000);
  await sleep(700);
  for (let i = 0; i < 6; i++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(400); }
};
const bagOpen = (): Promise<boolean> => js("!!document.querySelector('.v88-slots')?.getClientRects().length");
const openBag = async () => { await js("__upclass.scene.hud.openBag()"); await until("กระเป๋า", bagOpen); await sleep(500); };
type Seen = { stack: string; item: string; fresh: boolean; text: string };
/** ทุกช่องที่มีของ · text = ข้อความบนป้ายจริง */
const slots = (): Promise<Seen[]> => js(`[...document.querySelectorAll(".v88-slot[data-stack]")].map((s) => ({ stack: s.dataset.stack, item: s.dataset.item, fresh: s.classList.contains("is-new"), text: s.querySelector(".v88-new")?.textContent ?? "" }))`);
const fresh = async () => (await slots()).filter((s) => s.fresh);
const closeBag = async () => { await js("__upclass.scene.hud.closeDetail?.()"); await js("__upclass.scene.hud.closeAll?.()"); await until("กระเป๋าปิด", async () => { if (!(await bagOpen())) return true; await key("Escape", "Escape", 27); await sleep(300); return false; }); await sleep(300); };
/** คอม = ชี้ค้าง · มือถือ = แตะ */
async function look(stack: string) {
  const at = (await box(`.v88-slot[data-stack="${stack}"]`))!;
  if (TOUCH) await press(at); else await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y, button: "none" });
  await sleep(600);
}
const toField = async () => { await until("เริ่มเดินไปประตู", () => js('__upclass.autoWalk.startAutoWalk({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" })'), 30_000); await inGame("meadow-01"); };

try {
  server = spawn(process.execPath, ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(PORT), "--save", file], {
    env: { ...process.env, UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_ACCOUNT_ORIGIN: CLIENT, UPCLASS_COMBAT_STATS: "1" }, stdio: ["ignore", fs.openSync(path.join(OUT, "server.log"), "a"), fs.openSync(path.join(OUT, "server.log"), "a")] });
  await until("เซิร์ฟเวอร์ทดสอบ", async () => (await fetch(`http://localhost:${PORT}/health`)).status < 500, 60_000);
  const debug = await freePort();
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--no-proxy-server",
    "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"));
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
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "try{localStorage.setItem('upclass.mute','1')}catch{}" });

  // 1. สมัครบัญชีและสร้างตัวละครด้วยปุ่มจริง
  await send("Page.navigate", { url: `${CLIENT}/account.html?port=${PORT}&mute=1${TOUCH ? "&touch=1" : ""}` });
  await until("หน้าบัญชี", () => js("typeof document.querySelector('#register')?.onclick === 'function'"), 120_000);
  await sleep(500);
  await until("แท็บสมัคร", async () => { if ((await js("document.querySelector('#register').getAttribute('aria-selected')")) === "true") return true; await tap("#register"); return false; });
  await fill("#username", USER); await fill("#password", PASS); await fill("#confirm", PASS);
  await tap("#submit");
  await until("หน้าเลือกตัวละคร", async () => /characters\.html/.test(await js("location.pathname")), 40_000);
  await tap(".stage-enter", 120_000);
  await until("หน้าสร้างตัวละคร", () => box(".nm-submit"), 60_000); await sleep(1200);
  await fill("#nm-input", NAME); await sleep(300);
  await tap(".nm-submit");
  await until("เข้าเกม", async () => /entry=1/.test(await js("location.search")), 60_000);
  await inGame(TOWN_MAP_ID);

  // 2. ของเริ่มต้น = เห็นแล้ว ไม่มีป้าย
  await openBag();
  assert.ok((await slots()).length > 0); assert.deepEqual(await fresh(), []);
  await shot("1-first-open"); await closeBag();
  const before = kinds();
  console.log("1 เปิดครั้งแรก ไม่มีป้าย ของ", before.size, "ชนิด");

  // 3. AUTO ล่ามอนจริงจนได้ของชนิดใหม่
  await toField();
  await js("__upclass.scene.auto.active || __upclass.scene.auto.press()");
  await until("ได้ของใหม่จากมอน", async () => { if (!(await js("__upclass.scene.auto.active"))) { await js("__upclass.scene.auto.press()"); await sleep(3000); } return [...kinds()].some((t) => !before.has(t)); }, 400_000);
  await js("__upclass.scene.auto.active && __upclass.scene.auto.press()"); await sleep(1500);
  // กลับเมืองก่อนเปิดกระเป๋า: มอนไม่ตีระหว่างดู และป้ายต้องอยู่ข้ามแมพ
  await until("กลับเมือง", async () => { if ((await mapId()) === TOWN_MAP_ID) return true; await js("__upclass.scene.potions.useItem('" + ITEM.townScroll + "')"); await sleep(1500); return false; }, 90_000);
  await inGame(TOWN_MAP_ID);
  await openBag();
  const got = await fresh(), want = held().stacks.filter((x) => x.t !== ITEM.coin && !before.has(x.t)).map((x) => x.s).sort();
  await shot("2-picked-up");
  assert.deepEqual(got.map((g) => g.stack).sort(), want); assert.ok(got.every((g) => g.text === "NEW"));
  console.log("2 เก็บจากมอน ป้ายขึ้นที่", got.map((g) => g.item));
  await look(got[0]!.stack); await shot("3-looked");
  assert.ok(!(await fresh()).some((g) => g.stack === got[0]!.stack), "ดูแล้วป้ายหาย");
  await closeBag(); await openBag(); assert.deepEqual(await fresh(), [], "ปิดแล้วเปิดใหม่ไม่มีป้าย"); await closeBag();

  // 3.5 ถอดของที่สวมไม่ใช่ของใหม่
  const worn = await js("__upclass.scene.equipped.map((e) => ({ slot: e.slot, stackId: e.stackId }))") as { slot: string; stackId: string }[];
  const shield = worn.find((w) => w.slot !== "right-hand")!; // อาวุธหลักถอดเปล่าไม่ได้
  assert.ok(shield);
  await js(`__upclass.scene.equips.requestUnequip(${JSON.stringify(shield.slot)})`);
  await until("ถอดแล้ว", () => held().stacks.some((x) => x.s === shield.stackId)).catch(async (e) => { console.log(await js("JSON.stringify(__upclass.scene.equips.log ?? [])")); throw e; }); await sleep(500);
  await openBag();
  const off = (await slots()).find((x) => x.stack === shield.stackId);
  assert.ok(off && !off.fresh, "ถอดแล้วไม่ใช่ของใหม่");
  await closeBag();
  console.log("3 ถอดอุปกรณ์ ไม่มีป้าย");

  const back = String(await js("location.href"));
  // 4. ของที่ส่งมาตอนไม่ได้เล่น (ใส่ลงเซฟทดสอบ): มีคุณภาพ ล็อก และเกินหนึ่งจอ
  await send("Page.navigate", { url: "about:blank" }); await sleep(2500);
  const own = held(), gear = Object.keys(MEADOW_ATTRIBUTES).slice(0, 6), add: string[] = [];
  {
    const d = new DatabaseSync(file);
    d.exec("PRAGMA busy_timeout=5000");
    const put = (t: string, quality: string | null, locked: number) => { const sid = crypto.randomUUID(); d.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, quality_json, locked) VALUES (?,?,?,?,?,?,?)").run(sid, own.id, t, 1, Date.now(), quality, locked); if (!locked) add.push(sid); };
    gear.forEach((t, i) => put(t, JSON.stringify(rollMeadowQuality(t, "e2e-" + RUN + i, Math.random)), i === 5 ? 1 : 0));
    const have = kinds();
    for (const t of Object.keys(ITEM_TYPES).filter((t) => t !== ITEM.coin && !gear.includes(t) && !have.has(t) && (t.startsWith("mat.") || ITEM_TYPES[t]!.maxStack === 1)).slice(0, 44)) put(t, null, 0);
    d.close();
  }
  await send("Page.navigate", { url: back });
  await inGame(TOWN_MAP_ID); await openBag();
  const all = await fresh();
  assert.deepEqual(all.map((g) => g.stack).sort(), [...add].sort());
  await shot("4-many-new");
  const top = add[0]!;
  await js(`document.querySelector('.v88-slot[data-stack="${top}"]').scrollIntoView({ block: "nearest" })`); await sleep(300);
  await look(top); await shot("5-looked-gear");
  assert.ok(!(await fresh()).some((g) => g.stack === top));

  // 5. โหลดหน้าใหม่ทั้งที่กระเป๋าเปิดอยู่: ที่ยังไม่ดูยังเป็น NEW · ปิดกระเป๋า: ที่เลื่อนไม่ถึงยังเป็น NEW
  await send("Page.reload"); await inGame(TOWN_MAP_ID); await openBag();
  assert.equal((await fresh()).length, add.length - 1);
  await closeBag(); await openBag();
  const rest = (await fresh()).length;
  assert.ok(rest > 0 && rest < add.length - 1, `เหลือ ${rest}`);
  await js("[...document.querySelectorAll('.v88-slot[data-stack]')].at(-1).scrollIntoView({ block: 'end' })"); await sleep(500); await shot("6-below-still-new");
  await closeBag(); await openBag();
  assert.ok((await fresh()).length < rest, "เลื่อนไปเห็นแล้วปิด ป้ายหาย"); await closeBag();
  console.log("4 ของมาตอนปิดเกม", add.length, "ป้าย · ดู 1 · ปิดแล้วเหลือที่ยังไม่เห็น", rest);

  console.log("5 ความจำในเครื่อง", await js("Object.keys(localStorage).filter((k) => k.startsWith('upclass.bagNew.')).map((k) => localStorage[k].length).join()"), "ตัวอักษร");
  assert.deepEqual(errors, []);
  console.log("ผ่านทั้งหมด ภาพอยู่ที่", OUT);
} catch (err) {
  failed = err;
  console.error("ไม่ผ่าน:", err, errors);
  await shot("fail").catch(() => {});
} finally {
  proc?.kill(); server?.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await sleep(1500);
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { console.log("ลบไม่ได้:", temp); }
  process.exit(failed ? 1 : 0);
}
