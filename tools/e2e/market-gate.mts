// (G14.10 แชมป์ ทีม H 31 ธ.ค. 2026) ด่านหน้าตลาดโลกใน Chrome จริงบนเซฟทิ้ง: Lv 29 ลงขายไม่ได้และเห็นเหตุผล · Lv 30 ลงขายได้ · Lv 1 ซื้อได้ · ค้นหา เปลี่ยนหน้า และเปลี่ยนตัวกรองรัวแล้วไม่ค้าง ตัวเลือกไม่หาย
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5313 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/market-gate.mts --client http://127.0.0.1:5313 --out <โฟลเดอร์> [--size 390x844 --touch] [--wait]
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MARKET_DEFAULT_FILTER, MARKET_PAGE_SIZE } from "@upclass/shared/market.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), TOUCH = args.includes("--touch");
const [W, H] = opt("size", TOUCH ? "844x390" : "1366x768").split("x").map(Number) as [number, number];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-market-gate"))), LOCK = "D:/upclass-tmp/browser.lock";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 8000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team H market-gate ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "market-gate-e2e-")), file = path.join(temp, "save.sqlite");
setNoviceMode(true);
const services = createDurableServices(file);
const server = createServer(services);
const port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=3000");
async function person(name: string, level: number, coins: number) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=?, coins=? WHERE player_id=?").run(level, coins, playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  await services.save.setLastMap(playerId, TOWN_MAP_ID);
  return { key, name, playerId };
}
type Person = Awaited<ReturnType<typeof person>>;
const give = (who: Person, id: string, type: string, qty: number) => db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, 1)").run(id, who.playerId, type, qty);
const listings = (who: Person) => db.prepare("SELECT item_type, remaining FROM market_listings WHERE seller_id=? AND status='active'").all(who.playerId).map((r) => ({ ...r }));
// ร้านอื่น 24 ร้าน 120 รายการ (ดาบ Lv. 1 72 เมือก 48): 7 หน้า หน้าละ 20
const SHOPS = 24;
for (let i = 0; i < SHOPS; i++) {
  const shop = await person(`Shop${i}`, 30, 0);
  for (let k = 0; k < 5; k++) { give(shop, `shop-${i}-${k}`, k % 2 ? ITEM.slimeJelly : ITEM.travelerSword, 1); services.market!.act(shop.playerId, { action: "sell", requestId: `l${k}`, stackId: `shop-${i}-${k}`, qty: 1, unitPrice: 100 + i * 5 + k, filter: MARKET_DEFAULT_FILTER }); }
}
const young = await person(`Young${W}`, 29, 500), seller = await person(`Seller${W}`, 30, 500), buyer = await person(`Buyer${W}`, 1, 500);
give(young, "young-potion", ITEM.hpPotionM, 12); give(seller, "seller-potion", ITEM.hpPotionM, 12);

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
const mouse = (type: string, at: At, buttons = 0) => send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
const touch = (type: string, at?: At) => send("Input.dispatchTouchEvent", { type, touchPoints: at ? [at] : [] });
async function press(at: At) {
  if (TOUCH) { await touch("touchStart", at); await sleep(50); await touch("touchEnd"); }
  else { await mouse("mouseMoved", at); await mouse("mousePressed", at, 1); await mouse("mouseReleased", at); }
  await sleep(250);
}
/** เลื่อนให้เห็นก่อนแล้วกดจริง */
async function tap(sel: string, i = 0) {
  await until(sel, () => js(`(() => { const e = document.querySelectorAll(${JSON.stringify(sel)})[${i}]; if (!e || e.disabled) return; e.scrollIntoView({ block: "center" }); return true; })()`));
  await sleep(120);
  await press(await until("กด " + sel, () => box(sel, i)));
}
const says = () => js("[...document.querySelectorAll('.ahud-notice')].map((n) => n.textContent)") as Promise<string[]>;
/** ข้อความอยู่ชั้นบนสุดของเบราว์เซอร์ และอยู่ในจอทั้งกล่อง */
const onTop = () => js("(() => { const n = document.querySelector('.ahud-notice'), r = n?.getBoundingClientRect(); return !!r && !!n.closest('.ahud-top')?.matches(':popover-open') && r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()");
const status = () => js("document.querySelector('.wm-status')?.textContent") as Promise<string>;

const quit = async () => { if (!proc) return; await send("Browser.close").catch(() => {}); await sleep(900); proc.kill(); };
async function enter(who: Person) {
  await quit();
  await launch();
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + who.name)},${JSON.stringify(who.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: who.name, name: who.name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 150_000);
  await until("หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 120_000);
  await sleep(1200);
  for (let i = 0; i < 4; i++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(400); }
  await js("__upclass.scene.hud.market.open()");
  await until("ตลาดเปิด", () => js("!!document.querySelector('dialog.world-market[open] .wm-list')"));
}
async function sell(price: string) {
  await tap(".wm-tabs button", 1);
  await tap('.wm-bag-slot[data-item-id="' + ITEM.hpPotionM + '"]');
  await tap('.world-market input[aria-label="ราคาต่อชิ้น"]');
  await send("Input.insertText", { text: price });
  await tap(".wm-submit");
}

let failed: unknown;
try {
  await enter(young);
  await sell("20");
  await until("เห็นเหตุผล", async () => (await says()).some((x) => x.includes("ลงขายได้ตั้งแต่ Lv 30 ขึ้นไป")));
  assert.ok(await onTop(), "ข้อความอยู่เหนือหน้าต่างตลาด");
  await shot("1-lv29");
  assert.deepEqual([listings(young), await status()], [[], "ยังทำรายการไม่ได้ในตอนนี้"]);
  await tap(".wm-close");
  await sleep(300);
  assert.equal(await js("document.querySelector('.ahud-top').hasAttribute('popover')"), false, "ปิดตลาดแล้วข้อความกลับชั้นเดิม");
  await shot("1b-closed");
  console.log("1 Lv 29 ลงขายไม่ได้ เห็นเหตุผลเหนือหน้าต่าง");

  await enter(seller);
  await sell("20");
  await until("ลงขายแล้ว", () => listings(seller).length === 1);
  await until("บอกผล", async () => (await status()) === "ลงขายสำเร็จ");
  await shot("2-lv30");
  console.log("2 Lv 30 ลงขายได้");

  await enter(buyer);
  // พิมพ์จริงแล้วกด Enter: ผลมาแล้วช่องค้นหายังรับตัวพิมพ์ต่อไหม (บอกไว้ ไม่ตัดสิน หน้าต่างเป็นงานของ Codex)
  await tap(".wm-search input");
  await send("Input.insertText", { text: "ดาบ" });
  for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" && { text: "\r" }) });
  await until("ผลค้นหา", async () => (await js("document.querySelector('.wm-pages').textContent")).startsWith("72 "));
  console.log("  หลังค้นหาด้วย Enter ตัวชี้อยู่ที่", await js("document.activeElement?.tagName"));
  // ค้นหาเร็ว: พิมพ์แล้วกดค้นหา 10 คำใน 1 วินาที หน้าต่างต้องจบที่คำสุดท้าย
  const words = ["d", "da", "ยา", "ดาบ", "เมือก", "x", "ยา", "ดา", "เม", "ยา"];
  for (const w of words) { await js(`(() => { const q = document.querySelector('.wm-search input'); q.value = ${JSON.stringify(w)}; q.form.requestSubmit(); })()`); await sleep(90); }
  const from = Date.now();
  await until("ผลของคำสุดท้าย", () => js("document.querySelector('.wm-search input').value === 'ยา' && document.querySelectorAll('.wm-list article').length === 1"), 3000);
  const settled = Date.now() - from;
  await js("(() => { const q = document.querySelector('.wm-search input'); q.value = ''; q.form.requestSubmit(); })()");
  await until("กลับมาทั้งหมด", () => js("document.querySelectorAll('.wm-list article').length === " + MARKET_PAGE_SIZE));
  // กดหน้าถัดไปครั้งแรกด้วยเมาส์หรือนิ้วจริง แล้วกดรัวที่ตัวปุ่ม (มือถือ: หน้าสุดท้ายสั้นกว่า ปุ่มขยับขึ้น นิ้วที่กดจุดเดิมไปโดน "เปิดจดหมาย")
  const scroll = () => js("document.querySelector('dialog.world-market').scrollTop") as Promise<number>;
  await js("document.querySelector('.wm-pages').scrollIntoView({ block: 'center' })");
  const top = await scroll();
  await press(await until("ปุ่มหน้าถัดไป", () => box(".wm-pages button", 1)));
  await until("หน้า 2", async () => (await js("document.querySelector('.wm-page-number').textContent")).startsWith("2 "), 2000);
  console.log("  เลื่อนอยู่ที่", Math.round(top), "หลังเปลี่ยนหน้าอยู่ที่", Math.round(await scroll()));
  for (let i = 0; i < 8; i++) { await js("document.querySelectorAll('.wm-pages button')[1].click()"); await sleep(120); }
  await until("ถึงหน้าหลัง ๆ", async () => Number((await js("document.querySelector('.wm-page-number').textContent")).split("/")[0]) >= 4, 3000);
  await shot("3-pages");
  console.log(`3 ค้นหา 10 ครั้งรวดจบที่คำสุดท้ายใน ${settled} ms · เปลี่ยนหน้ารัวถึงหน้า ${await js("document.querySelector('.wm-page-number').textContent")}`);

  // เปลี่ยนตัวกรองรัว ๆ แบบคำตอบกลับช้า 200 ms: ทุกตัวเลือกต้องอยู่ครบ ช่องที่เลือกแล้วต้องไม่ดีดกลับเป็นค่าเก่า
  await js("(() => { const h = __upclass.scene.hud, show = h.setMarket.bind(h); h.setMarket = (state, send) => setTimeout(() => show(state, send), 200); })()");
  const shown = "({ category: document.querySelector('.wm-categories .active span')?.textContent, sort: document.querySelector('[aria-label=\"เรียงราคา\"]').value, tier: document.querySelector('[aria-label=Tier]').value, min: document.querySelector('[aria-label=\"เลเวลต่ำสุด\"]').value, max: document.querySelector('[aria-label=\"เลเวลสูงสุด\"]').value })";
  const fast = (steps: Array<[at: number, label: string, value: string]>) => js(`new Promise((done) => {
    const chosen = {}, back = [];
    const look = () => { const now = ${shown}; for (const k in chosen) if (now[k] !== chosen[k]) back.push(k + ": " + chosen[k] + " → " + now[k]); };
    const watch = setInterval(look, 10);
    for (const [at, k, v] of ${JSON.stringify(steps)}) setTimeout(() => {
      if (k === "category") [...document.querySelectorAll(".wm-categories button")].find((b) => b.textContent === v).click();
      else { const e = document.querySelector({ sort: '[aria-label="เรียงราคา"]', tier: "[aria-label=Tier]", min: '[aria-label="เลเวลต่ำสุด"]', max: '[aria-label="เลเวลสูงสุด"]' }[k]); e.value = v; e.dispatchEvent(new Event("change")); }
      if (k !== "category") chosen[k] = v; // หมวดเปลี่ยนสีเมื่อคำตอบมา ไม่ใช่ตอนกด
    }, at);
    setTimeout(() => { clearInterval(watch); done({ last: ${shown}, back: [...new Set(back)], total: document.querySelector(".wm-pages span").textContent, first: document.querySelector(".wm-list .wm-money")?.textContent }); }, ${steps.at(-1)![0] + 1500});
  })`) as Promise<{ last: Record<string, string>; back: string[]; total: string; first: string }>;
  await js("(() => { const q = document.querySelector('.wm-search input'); q.value = ''; q.form.requestSubmit(); })()"); await sleep(1500);
  const four = await fast([[0, "tier", "common"], [100, "category", "อาวุธ"], [250, "min", "1"], [400, "sort", "price-desc"]]);
  console.log("  สี่ตัวกรองใน 0.4 วินาที", JSON.stringify(four));
  await shot("3b-filters");
  const many = await fast([[0, "sort", "new"], [90, "min", "0"], [180, "category", "วัตถุดิบ"], [270, "tier", "all"], [360, "sort", "price"], [450, "max", "50"], [540, "tier", "common"], [630, "category", "ทั้งหมด"], [720, "max", "0"], [810, "sort", "new"], [900, "sort", "price-desc"]]);
  console.log("  สิบเอ็ดครั้งใน 0.9 วินาที", JSON.stringify(many));
  const wrong = [
    ...(JSON.stringify(four.last) === JSON.stringify({ category: "อาวุธ", sort: "price-desc", tier: "common", min: "1", max: "0" }) && four.total === "72 รายการ" && four.first === String(100 + (SHOPS - 1) * 5 + 4) ? [] : ["สี่ตัวกรอง"]),
    ...(JSON.stringify(many.last) === JSON.stringify({ category: "ทั้งหมด", sort: "price-desc", tier: "common", min: "0", max: "0" }) && many.total === "121 รายการ" ? [] : ["สิบเอ็ดครั้ง"]),
    ...four.back, ...many.back,
  ];
  assert.deepEqual(wrong, [], "ตัวกรองที่เลือกหายหรือดีดกลับ");
  console.log("3ข เปลี่ยนตัวกรองรัว ๆ ได้ครบ ไม่ดีดกลับ");

  await js("(() => { const q = document.querySelector('.wm-search input'); q.value = 'ยา'; q.form.requestSubmit(); })()");
  await until("เจอยาของคนขาย", () => js("document.querySelectorAll('.wm-list article').length === 1"));
  await tap(".wm-list article .wm-gold");
  await tap(".wm-purchase .wm-gold");
  await until("ได้ของ", () => db.prepare("SELECT 1 FROM item_stacks WHERE player_id=? AND item_type_id=?").get(buyer.playerId, ITEM.hpPotionM));
  await until("บอกผล", async () => (await status()) === "ซื้อไอเทมสำเร็จ");
  assert.equal(services.mailbox!.summary(seller.playerId).pending, 1);
  await shot("4-lv1-buy");
  console.log("4 Lv 1 ซื้อได้ ผู้ขายได้จดหมาย");
  assert.deepEqual(errors, []);
} catch (err) {
  failed = err;
  await shot("x-failed").catch(() => {});
  console.error(await says().catch(() => []), errors);
} finally {
  await quit();
  db.close();
  await Promise.race([server.gracefullyShutdown(false), sleep(4000)]).catch(() => {});
  await services.save.close().catch(() => {});
  await sleep(500);
  fs.rmSync(LOCK, { recursive: true, force: true });
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* Chrome ยังปิดไม่เสร็จ */ }
}
if (failed) { console.error(failed); process.exit(1); }
process.exit(0);
