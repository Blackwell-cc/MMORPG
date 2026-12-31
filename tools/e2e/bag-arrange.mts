// (G7.159–G7.161 แชมป์ 31 ธ.ค. 2026) จัดกระเป๋าและทิ้งของใน Chrome จริงบนเซฟทิ้ง: ลากย้าย สลับ กรองอยู่ลากไม่ได้ จัดอัตโนมัติ โหลดหน้าใหม่ยังอยู่ ลากยาไปแถบลัด ทิ้งบางส่วน ทิ้งของมีค่าถามสองครั้ง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/bag-arrange.mts --client http://127.0.0.1:5312 --out <โฟลเดอร์> [--size 390x844] [--touch] [--wait]
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), TOUCH = args.includes("--touch");
const [W, H] = opt("size", TOUCH ? "844x390" : "1366x768").split("x").map(Number) as [number, number];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-bag-arrange"))), LOCK = "D:/upclass-tmp/browser.lock";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 8000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team C bag-arrange ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "bag-arrange-e2e-")), file = path.join(temp, "save.sqlite");
setNoviceMode(true);
const services = createDurableServices(file);
const server = createServer(services);
const port = await freePort();
await server.listen(port);
const key = randomUUID(), name = `Bag${W}`, { playerId } = await services.save.loadOrCreatePlayer(key, name);
const db = new DatabaseSync(file);
db.prepare("UPDATE players SET level=20, job_id='warrior', job_level=15 WHERE player_id=?").run(playerId);
db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
const BAG: [string, string, number, number?][] = [["jelly", ITEM.slimeJelly, 40], ["potion", ITEM.hpPotionS, 12], ["sword", ITEM.starterSword, 1, 3], ["leaf", ITEM.youngLeaf, 7], ["cap", ITEM.leatherCap, 1], ["mana", ITEM.mpPotionS, 5]];
for (const [id, type, qty, forge] of BAG) {
  db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, 1)").run(id, playerId, type, qty);
  if (forge) db.prepare("INSERT INTO forge_levels (stack_id, level) VALUES (?, ?)").run(id, forge);
}
await services.save.setLastMap(playerId, TOWN_MAP_ID);
const owned = (id: string) => Number(db.prepare("SELECT qty FROM item_stacks WHERE stack_id=?").get(id)?.qty ?? 0);
const saved = () => services.save.bag.cells(playerId);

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
/** ลากแบบผู้เล่น · hold = นิ้วค้างก่อนลาก (มือถือ) */
async function drag(a: At, b: At, label?: string, hold = 420) {
  const steps = 8, at = (i: number) => ({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps });
  if (TOUCH) { await touch("touchStart", a); await sleep(hold); } else { await mouse("mouseMoved", a); await mouse("mousePressed", a, 1); }
  for (let i = 1; i <= steps; i++) { await (TOUCH ? touch("touchMove", at(i)) : mouse("mouseMoved", at(i), 1)); await sleep(30); }
  if (label) { await sleep(150); await shot(label); }
  await (TOUCH ? touch("touchEnd") : mouse("mouseReleased", b));
  await sleep(450);
}
const slot = (id: string) => until("ช่องของ " + id, () => box(`.v88-slot[data-stack="${id}"]`));
const cell = (i: number) => until("ช่องที่ " + i, () => box(".v88-slot", i));
/** ช่องว่างไกลสุดที่เห็นอยู่ */
const freeCell = async () => { for (let i = (await js("document.querySelectorAll('.v88-slot').length")) - 1; i >= 0; i--) if (!(await js(`document.querySelectorAll(".v88-slot")[${i}].dataset.stack`)) && ((await box(".v88-slot", i))?.y ?? H) < H - 60) return i; throw new Error("ไม่มีช่องว่างที่มองเห็น"); };
const cellOf = (id: string) => js(`[...document.querySelectorAll(".v88-slot")].findIndex((s) => s.dataset.stack === ${JSON.stringify(id)})`) as Promise<number>;
const box88 = () => js("__upclass.scene.hud.v88.read().discard") as Promise<any>;
const at = (b: any): At => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
async function open() {
  await send("Page.navigate", { url: "about:blank" }); await sleep(300);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 150_000);
  await until("หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 120_000);
  await sleep(1200);
  for (let i = 0; i < 4; i++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(400); }
  await js("__upclass.scene.hud.openBag()"); await sleep(900);
}
let failed: unknown;
try {
  await launch();
  await open();
  // 1. ย้ายไปช่องว่าง และสลับ
  await shot("1-bag");
  const from = await cellOf("jelly"), spot = await freeCell();
  await drag(await slot("jelly"), await cell(spot), "2-dragging");
  assert.equal(await cellOf("jelly"), spot);
  await until("เซิร์ฟเวอร์จำช่อง", () => saved().get("jelly") === spot);
  const cap = await cellOf("cap");
  await drag(await slot("jelly"), await slot("cap"));
  assert.deepEqual([await cellOf("jelly"), await cellOf("cap")], [cap, spot]);
  assert.ok(from !== spot && !(await js(`document.querySelectorAll(".v88-slot")[${from}].dataset.stack`)), "ช่องเดิมว่างอยู่");
  console.log("1 ย้ายไปช่องว่างและสลับได้ ช่องว่างยังว่าง");
  if (TOUCH) {
    const before = JSON.stringify([...saved()]);
    await drag(await slot("jelly"), await cell(from), undefined, 60);
    assert.equal(JSON.stringify([...saved()]), before);
    console.log("1ข ปัดเร็วไม่หยิบของ");
    // กดค้างแล้วปล่อยที่เดิม = เปิดรายละเอียด
    const j = await slot("jelly"); await touch("touchStart", j); await sleep(450); await touch("touchEnd"); await sleep(400);
    assert.ok(await js("!!document.querySelector('.v88-pop:not([hidden])')"), "กดค้างแล้วปล่อย = เปิดกล่องไอเทม");
    await js("__upclass.scene.hud.v88.closeDetail()"); await sleep(200);
    // ปัดขึ้นบนช่องของ = เลื่อนรายการ ของไม่ย้าย (จอนอนมีรายการล้นจอ)
    const top = () => js("(() => { for (let n = document.querySelector('.v88-slots'); n; n = n.parentElement) if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n.scrollTop; return -1; })()") as Promise<number>;
    await js("(() => { for (let n = document.querySelector('.v88-slots'); n; n = n.parentElement) n.scrollTop = 0; })()"); await sleep(200);
    if ((await top()) === 0) {
      const s = (await box(".v88-slot", 1))!;
      await drag(s, { x: s.x, y: s.y - 90 }, undefined, 30); await sleep(400);
      assert.ok((await top()) > 0, "ปัดแล้วรายการเลื่อน");
      assert.equal(JSON.stringify([...saved()]), before);
      console.log("1ค ปัดขึ้นเลื่อนรายการได้", await top());
    } else console.log("1ค รายการไม่ล้นจอ ไม่ต้องเลื่อน");
  }
  // 2. กรองอยู่: ลากไม่ได้
  const kept = JSON.stringify([...saved()]);
  await js(`document.querySelectorAll(".v88-cat")[0].parentElement && __upclass.scene.hud.v88.ui.cats.drop.click()`); await sleep(300);
  await drag(await slot("jelly"), await cell(1)); await shot("3-filter");
  assert.equal(JSON.stringify([...saved()]), kept);
  await js("__upclass.scene.hud.v88.ui.cats.all.click()"); await sleep(300);
  console.log("2 กรองอยู่ลากไม่ได้:", await js("__upclass.scene.hud.v88.ui.hint.textContent"));
  // 3. โหลดหน้าใหม่ยังเหมือนเดิม แล้วจัดอัตโนมัติ
  await open();
  assert.equal(await cellOf("cap"), spot);
  await press(await until("ปุ่มจัดอัตโนมัติ", () => box(".v88-arrange"))); await sleep(400);
  const order = await js(`[...document.querySelectorAll(".v88-slot")].map((s) => s.dataset.stack ?? "").join(",").replace(/,+$/, "")`);
  await shot("4-arranged");
  await press((await box(".v88-arrange"))!);
  assert.equal(await js(`[...document.querySelectorAll(".v88-slot")].map((s) => s.dataset.stack ?? "").join(",").replace(/,+$/, "")`), order);
  assert.ok(order.split(",").every(Boolean) && order.split(",").length === saved().size, "ไม่มีช่องว่าง");
  console.log("3 โหลดใหม่ยังอยู่ จัดอัตโนมัติ:", order);
  // 4. ลากยาไปแถบลัดยังได้ (คอม: แถบไม่ถูกบัง)
  if (!TOUCH) {
    const bar = await js("(() => { const h = __upclass.scene.hud, r = h.hotbar.canvas.getBoundingClientRect(); for (let y = r.y; y < r.bottom; y += 6) for (let x = r.x; x < r.right; x += 6) if (h.itemSlotAt(x, y) === '7') return { x: x + 12, y: y + 12 }; })()");
    await drag(await slot("potion"), bar);
    assert.match(String(await js("JSON.stringify(__upclass.scene.hud.potions ?? '') + JSON.stringify(localStorage)")), /potion\.hp-s/);
    assert.equal((await box88()).open, false);
    assert.equal(owned("potion"), 12);
    console.log("4 ลากยาไปแถบลัดได้ ไม่ถามทิ้ง");
  }
  // 5. ทิ้งบางส่วน
  if (TOUCH) { await press(await slot("jelly")); await sleep(500); await shot("5-item-box"); await press(await until("ปุ่มทิ้ง", () => box(".v88-pop-discard:not([hidden])"))); }
  else {
    await press(await slot("leaf")); await sleep(400); await shot("5-item-box"); await js("__upclass.scene.hud.v88.closeDetail()");
    const free = await js(`(() => { for (let y = 120; y < innerHeight - 200; y += 20) for (let x = innerWidth - 60; x > 40; x -= 30) { const t = document.elementFromPoint(x, y); if (t instanceof HTMLCanvasElement && !t.closest(".ahud")) return { x, y }; } })()`);
    assert.ok(free, "มีพื้นที่นอกหน้าต่าง");
    await drag(await slot("jelly"), free);
  }
  let d = await until("กล่องทิ้งของ", async () => { const r = await box88(); return r.open && r; });
  assert.equal(d.qty, "40", "วัสดุเริ่มที่ทั้งหมด");
  await shot("6-discard");
  assert.ok(d.box.x >= 0 && d.box.y >= 0 && d.box.x + d.box.w <= W && d.box.y + d.box.h <= H, "กล่องอยู่ในจอ " + JSON.stringify(d.box));
  await js(`(() => { const i = document.querySelector(".v88-discard input"); i.value = "15"; i.dispatchEvent(new Event("change")); })()`);
  await press(at(d.go));
  await until("เหลือ 25", () => owned("jelly") === 25);
  await sleep(500); await shot("7-after");
  console.log("5 ทิ้ง 15 จาก 40 เหลือ", owned("jelly"));
  // 6. ของตีบวก: ถามสองครั้ง กดไม่ทิ้งแล้วของยังอยู่
  const ask = async () => { await press(await slot("sword")); await sleep(500); await press(await until("ปุ่มทิ้ง", () => box(".v88-pop-discard:not([hidden])"))); d = await until("กล่องทิ้งของ", async () => { const r = await box88(); return r.open && r; }); await press(at(d.go)); await sleep(700); d = await box88(); assert.equal(d.asking, true); };
  await ask(); await shot("8-sure");
  assert.equal(owned("sword"), 1);
  await press(at(d.cancel)); assert.equal((await box88()).open, false); assert.equal(owned("sword"), 1);
  await ask(); await press(at(d.go));
  await until("ดาบหายไป", () => owned("sword") === 0);
  console.log("6 ของตีบวกถามสองครั้ง กดไม่ทิ้งแล้วยังอยู่");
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
