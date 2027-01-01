// (G7.14 แชมป์ 1 ม.ค. 2027) แหวนอำพันเป็นเครื่องประดับใน Chrome จริง: สมัคร → Lv.1 ยังใส่ไม่ได้ → Lv.20 ใส่ด้วยปุ่มจริง ค่าขึ้น → เทียบกับแหวนบอส → ถอด
// เปิด Vite ของเราก่อน (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/amber-ring.mts --client http://127.0.0.1:5290 --port 2903 --size 1366x768 --out <โฟลเดอร์> [--touch] [--wait]
// เบราว์เซอร์ทีละชุดผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟชั่วคราว
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://localhost:5311"), PORT = Number(opt("port", "2911")), LOCK = "D:/upclass-tmp/browser.lock";
const [W, H] = opt("size", "1366x768").split("x").map(Number) as [number, number];
const TOUCH = args.includes("--touch"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-amber-ring")));
if ([2567, 5173, 8080, 8096, 8097].includes(PORT)) throw new Error("ห้ามใช้พอร์ตของเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 20_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `lead amber-ring ${new Date().toISOString()}`);

const RUN = String(Date.now()).slice(-6), NAME = `มือใหม่${RUN.slice(-3)}`, USER = `ar_${RUN}`, PASS = `e2e-${RUN}-pass`;
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "amber-ring-e2e-")), file = path.join(temp, "save.sqlite");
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
const closeBag = async () => { await js("__upclass.scene.hud.closeDetail?.()"); await js("__upclass.scene.hud.closeAll?.()"); await until("กระเป๋าปิด", async () => { if (!(await bagOpen())) return true; await key("Escape", "Escape", 27); await sleep(300); return false; }); await sleep(300); };
/** คอม = ชี้ค้าง · มือถือ = แตะ */
async function look(stack: string) {
  const at = (await box(`.v88-slot[data-stack="${stack}"]`))!;
  if (TOUCH) await press(at); else await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y, button: "none" });
  await sleep(600);
}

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

  // 2. ใส่แหวน 2 วงกับแหวนบอสลงเซฟทดสอบ: Lv.1 ก่อน
  const back = String(await js("location.href"));
  const ringA = crypto.randomUUID(), ringB = crypto.randomUUID(), boss = crypto.randomUUID();
  const offline = async (fn: (d: DatabaseSync, id: string) => void, wait = 2500) => {
    await send("Page.navigate", { url: "about:blank" }); await sleep(wait);
    const { id } = held(), d = new DatabaseSync(file); d.exec("PRAGMA busy_timeout=5000"); fn(d, id); d.close();
    await send("Page.navigate", { url: back }); await inGame(TOWN_MAP_ID);
  };
  await offline((d, id) => { for (const [sid, t] of [[ringA, ITEM.amberRing], [ringB, ITEM.amberRing], [boss, "oakheart-sovereign-ring"]] as const) d.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, quality_json, locked) VALUES (?,?,?,?,?,?,?)").run(sid, id, t, 1, Date.now(), null, 0); });
  const stats = () => js("(() => { const g = __upclass.scene.lastGrowth; return { maxHp: g.combat.maxHp, maxMp: g.maxMp, vit: g.stats.vit, luk: g.stats.luk }; })()");
  const show = (stack: string) => js(`document.querySelector('.v88-slot[data-stack="${stack}"]')?.scrollIntoView({ block: "nearest" })`);
  const popup = (): Promise<string> => js("(() => { const p = [...document.querySelectorAll('.v88-pop')].find((e) => e.getClientRects().length); return p ? p.innerText.replace(/\\s+/g, ' ') : ''; })()");
  const compare = (): Promise<string> => js("(() => { const p = [...document.querySelectorAll('.cmp, .cmp-box, .cmp-touch, [class^=cmp]')].find((e) => e.getClientRects().length); return p ? p.innerText.replace(/\\s+/g, ' ') : ''; })()");
  const openItem = async (stack: string) => { await show(stack); await sleep(300); await press((await box(`.v88-slot[data-stack="${stack}"]`))!); await until("กล่องไอเทม", async () => (await popup()) || (await compare())); await sleep(400); };
  const worn = () => js("__upclass.scene.equipped.find((e) => e.slot === 'accessory-1')?.stackId ?? ''") as Promise<string>;

  await openBag(); await openItem(ringA);
  const low = (await popup()) + " | " + (await compare());
  await shot("1-level-1");
  console.log("1 Lv.1", low);
  assert.deepEqual(await js("[...document.querySelectorAll('.v88-slot img, .v88-pop img')].filter((i) => i.complete && !i.naturalWidth && i.getClientRects().length).map((i) => i.src)"), [], "ไอคอนขึ้นครบ");
  assert.match(low, /แหวนอำพัน/); assert.match(low, /เครื่องประดับ/); assert.match(low, /VIT/); assert.match(low, /LUK/);
  if (await box(".v88-pop-equip")) { await js("document.querySelector('.v88-pop-equip').click()"); await sleep(900); }
  assert.equal(await worn(), "", "Lv.1 ยังสวมไม่ได้"); await closeBag();

  // 3. Lv.20: สวมด้วยปุ่มจริง
  await offline((d, id) => { d.prepare("UPDATE players SET level=20 WHERE player_id=?").run(id); }, 34_000); // รอพ้นช่วงต่อใหม่ ไม่งั้นห้องเซฟเลเวลเดิมทับ
  const before = await stats();
  assert.ok(!(await js("[...document.querySelectorAll('img')].some((i) => i.complete && !i.naturalWidth && i.getClientRects().length)")), "ไม่มีภาพเสีย");
  await openBag(); await openItem(ringA); await shot("2-level-20");
  await tap(".v88-pop-equip"); await until("สวมแล้ว", async () => (await worn()) === ringA); await sleep(900);
  const after = await stats();
  await shot("3-worn");
  console.log("2 ก่อน", before, "หลัง", after);
  assert.ok(after.maxHp >= before.maxHp + 25, "HP สูงสุดขึ้น"); assert.ok(after.maxMp >= before.maxMp + 15, "MP สูงสุดขึ้น");
  assert.deepEqual([after.vit - before.vit, after.luk - before.luk], [2, 2]);

  // 4. เทียบกับแหวนบอส
  await show(boss); await sleep(300); await look(boss); await sleep(500); await shot("4-compare-boss");
  console.log("3 เทียบ", ((await compare()) || (await popup())).slice(0, 400));
  await js("__upclass.scene.hud.closeDetail?.()"); await sleep(300);

  // 5. ช่องที่สวมในกระเป๋า แล้วถอด · โหลดหน้าใหม่ยังสวมอยู่
  await closeBag(); await send("Page.reload"); await inGame(TOWN_MAP_ID); assert.equal(await worn(), ringA, "เข้าใหม่ยังสวมอยู่");
  await js("__upclass.scene.equips.requestUnequip('accessory-1')"); await until("ถอดแล้ว", async () => !(await worn())); await sleep(900);
  assert.deepEqual(await stats(), before, "ถอดแล้วค่ากลับเท่าเดิม");
  await openBag(); await shot("5-taken-off");
  const off = (await slots()).filter((x) => x.item === ITEM.amberRing); assert.equal(off.length, 2);
  assert.deepEqual(errors, []);
  console.log("ผ่านทั้งหมด", `${W}x${H}`);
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
