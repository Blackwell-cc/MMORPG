// (G7.175 แชมป์ 1 ม.ค. 2027) ใบวาปกลับเมืองใน Chrome จริง: สมัครบัญชี → สร้างตัวละคร → ได้ 10 ใบ → ใช้ในทุ่ง บนเซฟทิ้ง
//   (packages/client) UPCLASS_... node ../../node_modules/vite/bin/vite.js --port 5311 --strictPort --host localhost
//   node --import tsx tools/e2e/town-scroll.mts --client http://localhost:5311 --port 2911 --size 1366x768 --out <โฟลเดอร์> [--touch] [--wait]
// เบราว์เซอร์ทีละชุดผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · ไปทุ่งด้วยการเดินออกประตูเมืองจริง
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://localhost:5311"), PORT = Number(opt("port", "2911")), LOCK = "D:/upclass-tmp/browser.lock";
const [W, H] = opt("size", "1366x768").split("x").map(Number) as [number, number];
const TOUCH = args.includes("--touch"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-town-scroll")));
if ([2567, 5173, 8080, 8096, 8097].includes(PORT)) throw new Error("ห้ามใช้พอร์ตของเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 20_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team A town-scroll ${new Date().toISOString()}`);

const RUN = String(Date.now()).slice(-6), NAME = `มือใหม่${RUN.slice(-3)}`, USER = `ts_${RUN}`, PASS = `e2e-${RUN}-pass`;
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "town-scroll-e2e-")), file = path.join(temp, "save.sqlite");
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
function row() {
  const d = db();
  try {
    const p = d.prepare("SELECT player_id AS id, coins FROM players WHERE name=?").get(NAME) as { id: string; coins: number };
    return { ...p, scrolls: Number(d.prepare("SELECT COALESCE(SUM(qty),0) AS n FROM item_stacks WHERE player_id=? AND item_type_id=?").get(p.id, ITEM.townScroll)!.n),
      stack: d.prepare("SELECT stack_id AS s FROM item_stacks WHERE player_id=? AND item_type_id=?").get(p.id, ITEM.townScroll)?.s as string };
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
const openBag = async () => { await js("__upclass.scene.hud.openBag()"); await until("กระเป๋า", () => box(".v88-slots")); await sleep(500); };
const openScroll = async () => {
  const sel = `.v88-slot[data-stack="${row().stack}"]`;
  await js(`document.querySelector(${JSON.stringify(sel)})?.scrollIntoView({ block: "center" })`); await sleep(300);
  await tap(sel); await until("กล่องใบวาป", async () => (await js("document.querySelector('.v88-pop-name')?.textContent"))?.includes("ใบวาปกลับเมือง")); await sleep(350);
};
const toField = async () => { await until("เริ่มเดินไปประตู", () => js('__upclass.autoWalk.startAutoWalk({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" })'), 30_000); await inGame("meadow-01"); };
const useLog = () => js("JSON.stringify(__upclass.potion().useLog ?? [])");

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
  assert.equal(row().scrolls, 10);
  console.log("1 สมัครใหม่ เข้าเมืองครั้งแรก มีใบวาป 10 ใบ");

  // 2. กล่องไอเทมในเมือง: ปุ่มใช้ตอบว่าอยู่ในเมืองแล้ว ใบไม่หาย
  await openBag(); await openScroll();
  const card = await js("document.querySelector('.v88-pop').innerText.replace(/\\s+/g,' ')");
  await shot("1-bag-town");
  assert.match(card, /ติดตัว/); assert.match(card, /ไม่เสียเหรียญ/);
  assert.equal(await js("document.querySelector('.v88-pop-equip').textContent"), "ใช้");
  await tap(".v88-pop-equip"); await sleep(500); await shot("2-already-in-town");
  assert.equal(row().scrolls, 10);
  console.log("2 กล่อง:", card);

  // 3. วางบนแถบลัด: คอมลากไปช่อง 6 · มือถือแตะช่อง 6 ในหน้าจัดแถบ
  if (TOUCH) { if (!(await box('[data-touch-slot="6"]'))) await openScroll(); await tap('[data-touch-slot="6"]'); await sleep(400); }
  else {
    await js("__upclass.scene.hud.closeDetail?.()");
    const from = (await box(`.v88-slot[data-stack="${row().stack}"]`))!;
    const bar = await js("(() => { const h = __upclass.scene.hud, r = h.hotbar.canvas.getBoundingClientRect(); for (let y = r.y; y < r.bottom; y += 6) for (let x = r.x; x < r.right; x += 6) if (h.itemSlotAt(x, y) === '6') return { x: x + 12, y: y + 12 }; })()");
    const mouse = (type: string, at: At, buttons: number) => send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
    await mouse("mousePressed", from, 1);
    for (let i = 1; i <= 8; i++) { await mouse("mouseMoved", { x: from.x + ((bar.x - from.x) * i) / 8, y: from.y + ((bar.y - from.y) * i) / 8 }, 1); await sleep(30); }
    await mouse("mouseReleased", bar, 0); await sleep(500);
  }
  assert.equal(await js('__upclass.potion().slots.get("6")'), ITEM.townScroll);
  await js("__upclass.scene.hud.closeAll?.()"); await key("Escape", "Escape", 27); await sleep(500);

  // 4. ไปทุ่งแล้วใช้จากกระเป๋า: กลับเมือง ไม่เสียเหรียญ เสีย 1 ใบ
  await toField();
  const before = row();
  await openBag(); await openScroll(); await shot("3-bag-field");
  await tap(".v88-pop-equip");
  await inGame(TOWN_MAP_ID);
  await shot("4-back-in-town");
  assert.equal(await box(".v88-slots"), undefined, "กระเป๋าปิดแล้ว ไม่บังจอ");
  const pos = await js("__upclass.scene.selfPos()");
  assert.deepEqual([row().scrolls, row().coins], [before.scrolls - 1, before.coins]);
  assert.ok(Math.hypot(pos.x - TOWN_01.spawn.x, pos.y - TOWN_01.spawn.y) < 120, JSON.stringify(pos));
  console.log("3 ใช้จากกระเป๋า: ถึงเมือง", pos, "เหลือ", row().scrolls, "เหรียญ", row().coins);

  // 5. จากแถบ: AUTO ล่าอยู่ เพิ่งสู้ = บอกให้รอ ใบไม่หาย AUTO ไม่หยุด → หยุดสู้ครบ 5 วินาที = กลับเมือง และ AUTO หยุด
  await toField();
  await js("__upclass.scene.auto.active || __upclass.scene.auto.press()");
  await until("AUTO ตีมอน", async () => (await js("__upclass.hits.length")) > 0, 60_000);
  const slot = async () => { if (TOUCH) { const b = await js("(() => { return __upclass.scene.touch?.debug().buttons.find((b) => b.key === '6'); })()"); assert.ok(b, "ปุ่มใบวาปบนจอมือถือ"); await press(b); } else await key("Digit6", "6", 54); };
  await slot(); await sleep(350); await shot("5-in-fight");
  assert.equal(await mapId(), "meadow-01"); assert.equal(row().scrolls, 9);
  assert.equal(await js("__upclass.scene.auto.active"), true, "ใช้ไม่สำเร็จ AUTO ไม่หยุด");
  // ตีตัวที่สู้อยู่ให้ตายก่อน (ไม่มีมอนบาดเจ็บเหลือ) แล้วหยุด AUTO รอครบ 5 วินาที แบบผู้เล่น
  const wounded = () => js("[...__upclass.scene.link.state.monsters.values()].filter((m) => m.hp > 0 && m.hp < m.maxHp).length");
  await until("มอนที่สู้อยู่ตาย", async () => (await js("__upclass.hits.length")) > 1 && (await wounded()) === 0, 90_000);
  await js("__upclass.scene.auto.active && __upclass.scene.auto.press()");
  const from = Date.now();
  await until("ครบเวลาหลังสู้แล้วกลับเมือง", async () => { await slot(); await sleep(700); return (await js("__upclass.potion().useLog.filter((u) => u.ok).length")) === 2 || (await mapId()) === TOWN_MAP_ID; }, 60_000);
  console.log("  รอหลังฆ่ามอนตัวสุดท้าย", ((Date.now() - from) / 1000).toFixed(1), "วินาที");
  await inGame(TOWN_MAP_ID);
  await shot("6-from-slot");
  assert.equal(row().scrolls, 8);
  assert.equal(await js("__upclass.scene.auto.active"), false);
  console.log("4 จากแถบลัด: เพิ่งสู้ถูกปฏิเสธ ครบเวลาแล้วกลับเมือง เหลือ", row().scrolls);

  // 6. โหลดหน้าใหม่: จำนวนเท่าเดิม ไม่ได้ซ้ำ แถบยังมีใบวาป
  await send("Page.reload"); await inGame(TOWN_MAP_ID);
  assert.equal(row().scrolls, 8);
  assert.equal(await js('__upclass.potion().slots.get("6")'), ITEM.townScroll);
  await shot("7-reload");
  assert.deepEqual(errors, []);
  console.log("ผ่านทั้งหมด ภาพอยู่ที่", OUT);
} catch (err) {
  failed = err;
  console.error("ไม่ผ่าน:", err, errors);
  await shot("fail").catch(() => {});
  await useLog().then((l) => console.log("log", String(l).slice(-600))).catch(() => {});
} finally {
  proc?.kill(); server?.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await sleep(1500);
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { console.log("ลบไม่ได้:", temp); }
  process.exit(failed ? 1 : 0);
}
