// เทสต์จากการเล่นจริงของเจ้าของ 23 ธ.ค. (G15.32 G7.112 G7.113 G7.114 · แชมป์) · เจ้าของไฟล์: แชมป์
//
// เปิด Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบที่เปิดห้องทดลอง Novice:
//   node --import tsx tools/e2e/test-server.mts --port 2801 --save <ไฟล์ทิ้งได้ ใหม่ทุกรอบ> --start-map town-01 --novice-lab \
//     --give top.traveler-outfit:1,top.tracker-outfit:1,potion.hp-s:3,currency.coin:300
//   cd packages/client && npx vite --port 5301 --strictPort
//   node tools/e2e/bag-hover.mjs --client http://localhost:5301 --port 2801 --out <โฟลเดอร์> [--size 1366x768]
// ตรวจ:
//   k1. (G7.112) I เปิดกระเป๋าคู่หน้าตัวละคร · I อีกครั้งปิดทั้งคู่ · C เปิดแค่หน้าตัวละคร · เปิดอยู่บานเดียว I เปิดบานที่ขาด
//       C ปิดแค่หน้าตัวละคร · ปุ่มกระเป๋าในเมนูทำแบบเดียวกับ I
//   k2. (G7.112) สองบานวางข้างกันไม่ทับกัน ไม่ทับแถบลัด อยู่ในจอ ที่ 1366×768 และ 1920×1080 · ภาพ k2-*.png
//   h1. (G7.113) ชี้ของในกระเป๋า: กล่องรายละเอียดขึ้นเอง (ยังไม่ปักหมุด) ไม่ทับช่องใต้เมาส์ ไม่รับคลิก · ออกจากช่องกล่องปิด
//       คลิกช่องที่ชี้อยู่ = ปักหมุด · คลิกซ้ำปิด
//   s1. (G7.105) Novice Lv.1 ถือดาบและโล่เริ่มต้น: ไอคอนใหม่ในช่องสวม และในกล่องตอนชี้
//   h1b.(G7.113 หัวหน้าตรวจ) มีกล่องปักหมุดอยู่: ชี้ชิ้นอื่น 150 ms ยังเป็นกล่องเดิม · ค้างเกิน 350 ms กล่องชิ้นใหม่แทนที่
//   h2. (G7.113) ชี้ช่องที่สวมอยู่ (ดาบเริ่มต้น) กล่องขึ้น บอกช่องที่สวม
//   d1. (G7.114) ดับเบิลคลิกชุดนักเดินทางในกระเป๋า: ส่ง equip 1 ครั้ง ช่องลำตัวมีชุด
//   d2. (G7.114) ดับเบิลคลิกช่องลำตัว: ส่ง unequip 1 ครั้ง ชุดกลับกระเป๋า
//   d3. (G7.114) ดับเบิลคลิกชุดนักติดตาม (Lv.5) ตอน Lv.1: ไม่ส่ง · ขึ้นข้อความเดียวกับปุ่มในกล่อง (ปุ่มกดไม่ได้)
//   h3. (G7.113) ชี้ยาในช่องลัด 3: กล่องรายละเอียดชุดเดียวกัน ท้ายกล่องบอกปุ่ม · ป้ายเล็กเดิมไม่ซ้อน · ออกแล้วปิด
//   h4. (G7.113) คลังทั้งสองฝั่ง: ชี้ของฝั่งกระเป๋า · ฝากทั้งหมด · ชี้ของฝั่งคลัง · Esc ปิดคลังแล้วกล่องปิด
//   h5. (G7.113) ร้านพริม: ชี้การ์ดในแท็บซื้อ และของในกระเป๋าข้างร้าน กล่องขึ้น
//   h6. (G7.113) ร้านบรอน: การ์ดอุปกรณ์ใช้กล่องเดิมของบรอน ไม่ซ้อนสองกล่อง
//   c1. (G15.32) ไม่มีแถบเขียว Novice · ปุ่มทดลองมีเพราะใส่ ?novicelab=1 · Lv.1 ไม่มีปุ่มเลือกอาชีพในหน้าตัวละคร
//   c2. (G15.32) ปุ่มทดลอง "ถึง Lv.10": ขึ้นประกาศให้กด C ครั้งเดียว · หน้าตัวละครมีปุ่ม "เลือกอาชีพ" · กดแล้วหน้าต่างเลือกอาชีพเปิด
//       (G18.81) ก่อนกด C คุยกับครูนาเดีย (เควสเลือกเส้นทางอาชีพ G10.65 เซิร์ฟเวอร์ล็อกเปลี่ยนอาชีพจนกว่าจะคุย)
//   c3. (G15.32) เลือกอาชีพ (--job archer|warrior|mage ไม่ใส่ = archer) ยืนยัน: เซิร์ฟเวอร์เปลี่ยนอาชีพ (หน้าโหลดใหม่ตามเดิม)
//       ปุ่มเลือกอาชีพหายไป · (G7.120) สวมชุดของอาชีพครบ 5 ชิ้น · ดาบและโล่เริ่มต้นย้ายเข้ากระเป๋า (ไอคอนขึ้น ชี้แล้วกล่องขึ้น)
//       แถบลัด: (G5.92) ไม่มีสกิลใดเลย · ยาช่อง 3 ยังอยู่ · ภาพ c3-*.png
//   c4. (G15.32) เปิดหน้าเดิมแบบไม่ใส่ ?novicelab=1: ไม่มีปุ่มทดลอง
//   c5. (G5.79 G5.92 · --job mage) Mage จาก Novice: ลงแต้มลูกไฟ I (mage541.fire.1) ในเมือง วางช่อง 1 · วาร์ปไปทุ่ง (100 เหรียญ) กด 1 ใส่มอนที่ใกล้สุดแล้วร่ายจริง
//   x9. ไม่มี error ในหน้าเว็บ
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const { npcsOnMap } = await import("@upclass/shared/data/npcs.ts");
const { ITEM_TYPES, CLASS_KITS } = await import("@upclass/shared/data/items.ts");

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2801"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const OTHER = W === 1920 ? [1366, 768] : [1920, 1080];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-bag-hover-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if ([2567, 8080, 8096, 8097].includes(GAME_PORT)) {
  console.error("ห้ามใช้พอร์ตเกมของเจ้าของ (2567) หรือเบต้า (8080 8096 8097)");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const JOB = opt("job", "archer");
if (!["archer", "warrior", "mage"].includes(JOB)) {
  console.error("--job ต้องเป็น archer warrior หรือ mage");
  process.exit(2);
}
const SWORD = "weapon.starter-sword";
const SHIELD = "offhand.starter-shield";
const OUTFIT = "top.traveler-outfit";
const TRACKER = "top.tracker-outfit";
const POTION = "potion.hp-s";
const MAGE_FIRE_1 = "mage541.fire.1";
const READY = "ถึง Lv.10 แล้ว · ไปคุยกับครูนาเดียที่ลานฝึกในเมือง แล้วเลือกอาชีพแรก";
const name = (id) => ITEM_TYPES[id]?.name ?? id;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s]`, ...a);
const results = [];
const check = (id, title, ok, detail) => {
  results.push({ id, title, ok, detail });
  log(ok ? "ผ่าน" : "ไม่ผ่าน", `· ${id}. ${title}`, detail === undefined ? "" : `· ${JSON.stringify(detail)}`);
};

function findChrome() {
  return [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].filter(Boolean).find((p) => fs.existsSync(p));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}, timeoutMs = 20_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  }
  async read(expr) {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval(`globalThis.__upclass ? (${expr}) : undefined`).catch(() => undefined);
      if (v !== undefined) return v;
      await sleep(100);
    }
    return undefined;
  }
  async press(code, key, vk, { text } = {}) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) });
    await sleep(50);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async move(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }
  async click(x, y, { count = 1, moved = false } = {}) {
    if (!moved) await this.move(x, y);
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: count });
    await sleep(40);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: count });
  }
  /** ดับเบิลคลิกแบบเมาส์จริง: คลิกที่ 1 (detail 1) แล้วคลิกที่ 2 (detail 2) ในจุดเดิม */
  async dblclick(x, y) {
    await this.click(x, y);
    await sleep(60);
    await this.click(x, y, { count: 2, moved: true });
  }
  async shot(file) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(OUT, file), Buffer.from(data, "base64"));
    return file;
  }
  async size(w, h) {
    await this.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  }
}

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน · เทสต์นี้ไม่ได้ทดสอบหน้านั้น: กดยืนยันชื่อจาก ?name= ทันที (แบบ char-window.mjs) */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${Math.max(W, OTHER[0])},${Math.max(H, OTHER[1])}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch { /* ยังไม่พร้อม */ }
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.size(W, H);
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  // (p1) รายการภาพที่โหลดในหน้า: ค่าเดิมเก็บแค่ 250 รายการ เกมโหลดเกินนั้น ภาพหน้าต่างตกหล่น
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: "performance.setResourceTimingBufferSize(20000)" });
  return { page, proc, debugPort, exited: new Promise((r) => proc.once("exit", r)) };
}

async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch { /* ปิดแล้ว */ }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
}

async function waitFor(what, fn, timeoutMs = 30_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const center = (b) => ({ x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2) });
/** กล่องอยู่ในจอทั้งหมด ห่างขอบจอ ≥ 4 px (ไม่ชนกรอบ) */
const inView = (b) => !!b && b.x >= 4 && b.y >= 4 && b.x + b.w <= W - 4 && b.y + b.h <= H - 4;
const overlap = (p, q) => !!p && !!q && p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;
const inside = (b, w, h) => !!b && b.x >= -1 && b.y >= -1 && b.x + b.w <= w + 1 && b.y + b.h <= h + 1;
const hud = (page, expr) => page.eval(`globalThis.__upclassHud ? __upclassHud.${expr} : undefined`).catch(() => undefined);
const v88 = (page) => hud(page, "v88()");
const d2 = (page) => hud(page, "d2()");
const shown = async (page) => (await v88(page))?.shown ?? { character: false, bag: false };
const sent = (page) => page.eval("({ ...(__upclass.link.sentByType ?? {}) })").catch(() => ({}));
const diff = (a, b) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => (b[k] ?? 0) !== (a[k] ?? 0)).map((k) => [k, (b[k] ?? 0) - (a[k] ?? 0)]));
const KEY_I = ["KeyI", "i", 73];
const KEY_C = ["KeyC", "c", 67];
const ESC = ["Escape", "Escape", 27];
/** กล่องลอย .itip (ร้าน คลัง ช่องลัด รางวัลเควส) */
const itip = (page) => page.eval(`(() => { const t = document.querySelector(".itip"); if (!t || t.hidden) return null; const r = t.getBoundingClientRect();
  return { name: t.querySelector(".itip-top b")?.textContent ?? "", hint: t.querySelector(".itip-hint")?.textContent ?? "", sell: t.querySelector(".itip-sell")?.textContent ?? "",
    pe: getComputedStyle(t).pointerEvents, box: { x: r.x, y: r.y, w: r.width, h: r.height } }; })()`).catch(() => null);
const rectOf = (page, sel) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 ? { x: r.x, y: r.y, w: r.width, h: r.height } : null; })()`);
const visible = (page, sel) => page.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none"; })()`).catch(() => false);
const level = (page) => page.read("(() => { const s = __upclass.scene; return s.link.state?.players.get(s.link.sessionId)?.level ?? 0; })()");
const jobId = (page) => page.read("__upclass.scene.noviceGrowth?.jobId ?? ''");
const notices = async (page) => (await hud(page, "notices()")) ?? [];
/** ไอคอนในกล่องรายละเอียด V88 (ภาพโหลดจริง) */
const popIcon = (page) => page.eval(`(() => { const p = document.querySelector(".v88-pop"); if (!p || p.hidden) return null; const box = p.querySelector(".v88-pop-ico"); const u = box?.querySelector(".ui-item");
  const i = u instanceof HTMLImageElement ? u : box?.querySelector("img"); const bg = u ? getComputedStyle(u).backgroundImage : "";
  return { icon: u?.dataset?.icon ?? null, src: i ? (i.currentSrc || i.src) : bg, loaded: i ? i.complete && i.naturalWidth > 0 : bg.startsWith("url") }; })()`).catch(() => null);

/** ปิดทุกหน้าต่าง (Esc ทีละบาน) */
async function closeAll(page) {
  for (let i = 0; i < 6; i++) {
    const s = await shown(page);
    const shop = (await d2(page))?.open;
    const store = await page.eval("__upclass.storageWindow?.()?.read?.()?.open ?? false").catch(() => false);
    if (!s.character && !s.bag && !shop && !store) return;
    await page.press(...ESC);
    await sleep(250);
  }
}

/** คลิกขวาที่ NPC ผ่านคิวของฉาก (ทางเดินจริง แบบ rightclick-town.mjs) แล้วกด E */
async function talkTo(page, npcId, opened) {
  const npc = npcsOnMap("town-01").find((n) => n.id === npcId);
  if (!npc) throw new Error(`ไม่มี NPC ${npcId}`);
  await closeAll(page);
  const before = (await page.read("__upclass.scene.clickMove.log.length")) ?? 0;
  await page.eval(`(() => { __upclass.scene.rightClick = { x: ${npc.x}, y: ${npc.y} }; return true; })()`);
  await waitFor(`เดินถึง ${npcId}`, () => page.read(`(() => { const l = __upclass.scene.clickMove.log; const r = l.length > ${before} ? l[l.length - 1] : null; return r && r.stop && !__upclass.scene.clickMove.active ? r.stop : false; })()`), 60_000, 200);
  await sleep(800);
  await page.press("KeyE", "e", 69);
  return waitFor(`${npcId} เปิดหน้าต่าง`, opened, 8_000);
}

/** ชี้ค้างที่จุด (มาจากจุดอื่น) แล้วรอกล่อง */
async function hoverAt(page, at, read, what) {
  await page.move(at.x, at.y);
  return waitFor(what, read, 3_000, 60).catch(() => null);
}

const SLOT = String(Date.now()).slice(-6);
const URLQ = { mute: "1", slot: `bh${SLOT}`, name: `Bag${SLOT.slice(-4)}`, port: String(GAME_PORT) };
const br = await launch();
const page = br.page;

async function enter(query) {
  await page.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams(query)}` });
  await waitFor("เข้าเกม", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.players.some((p) => p.self);
  }, 120_000, 300);
  await waitFor("ผ่านหน้าตั้งชื่อ", async () => (await page.read("__upclass.naming?.()?.open === true ? 0 : 1")) === 1, 20_000);
  await waitFor("จอโหลดหมู่บ้านหาย", async () => ((await page.eval("!document.querySelector(\"#arrival\")")) ? true : undefined), 180_000, 300);
  await waitFor("หน้าต่าง V88 พร้อม", async () => !!(await v88(page)), 20_000);
  await page.eval("(() => { document.body.focus(); return true; })()");
  await page.move(Math.round(W * 0.5), Math.round(H * 0.45));
  await sleep(1200);
}

try {
  log("หน้าเว็บ", CLIENT, "เกม พอร์ต", GAME_PORT, "ขนาด", `${W}x${H}`, "ภาพ", OUT);
  await enter({ ...URLQ, novicelab: "1" });

  // ---------- p1 (G7.115) ภาพหน้าตัวละครโหลดครบก่อนเปิดครั้งแรก (ช่องว่าง 7 ช่อง ดาบโล่ที่สวม และ glade ตอนว่างหลังจอแรกปิด) ----------
  {
    const s0 = await shown(page);
    const want = ["empty-head", "empty-body", "empty-legs", "empty-right-hand", "empty-left-hand", "empty-accessory-1", "empty-accessory-2", "starter-sword", "starter-shield", "glade"];
    const loaded = () => page.eval(`performance.getEntriesByType("resource").filter((e) => e.responseEnd > 0).map((e) => e.name)`).catch(() => []);
    const got = await waitFor("ภาพหน้าตัวละครโหลดครบ", async () => { const n = await loaded(); return want.every((w) => n.some((x) => x.includes("/" + w + ".png"))) ? n : undefined; }, 10_000).catch(() => null);
    const names = got ?? (await loaded());
    const missing = want.filter((w) => !names.some((x) => x.includes("/" + w + ".png")));
    const s1 = await shown(page);
    check("p1", "ก่อนเปิดหน้าตัวละครครั้งแรก: ภาพช่องว่าง 7 ช่อง ไอคอนดาบโล่ที่สวม และพื้นหลัง glade โหลดเสร็จแล้ว", !s0.character && !s0.bag && !s1.character && !s1.bag && missing.length === 0, { missing });
  }

  // ---------- c1 (G15.32) ก่อนถึง Lv.10 ----------
  {
    const old = await page.eval("!!document.querySelector('.novice-panel')");
    const lab = await visible(page, ".novice-lab");
    await page.press(...KEY_C);
    await waitFor("หน้าตัวละคร", async () => (await shown(page)).character, 5_000).catch(() => undefined);
    const r = await v88(page);
    // (G7.115) เปิดครั้งแรก: ไอคอนในมือขึ้นทันที · คำแนะนำใต้ตัวละครบอกดับเบิลคลิก บรรทัดเดียวไม่ล้น
    const first = ["right-hand", "left-hand"].map((id) => r?.character?.equip?.find((e) => e.id === id)).map((e) => e && { item: e.itemTypeId, loaded: e.iconLoaded });
    const tip = await page.eval(`(() => { const t = document.querySelector(".v88-tip"); if (!t) return null; const sp = [...t.querySelectorAll(":scope > span")].pop(); const a = t.getBoundingClientRect(), b = sp.getBoundingClientRect();
      return { text: sp.textContent, fits: t.scrollWidth <= t.clientWidth + 1 && b.right <= a.right + 1, lines: Math.round(b.height / parseFloat(getComputedStyle(sp).lineHeight || "24")), spare: Math.round(a.right - b.right) }; })()`).catch(() => null);
    check("p2", "เปิดหน้าตัวละครครั้งแรก: ไอคอนดาบโล่ในมือโหลดแล้วทันที", first.every((h) => h && h.loaded), first);
    check("t1", "คำแนะนำใต้ตัวละคร: ดับเบิลคลิกสวมและถอด บรรทัดเดียว ไม่ล้นกล่อง", !!tip && /ดับเบิลคลิก/.test(tip.text) && tip.fits, tip);
    const lv = await level(page);
    await page.shot("c1-lv1-character.png");
    check("c1", "ไม่มีแถบเขียว Novice · ปุ่มทดลองขึ้นเพราะใส่ ?novicelab=1 · Lv.1 ไม่มีปุ่มเลือกอาชีพ", !old && lab && lv < 10 && !r?.character?.classButton && (await jobId(page)) === "novice",
      { oldPanel: old, lab, level: lv, classButton: r?.character?.classButton ?? null, job: await jobId(page) });
    await closeAll(page);
  }

  // ---------- s1 (G7.105) ดาบและโล่เริ่มต้น: ไอคอนในช่องสวมและในกล่องตอนชี้ ----------
  {
    await page.press(...KEY_C);
    await waitFor("หน้าตัวละคร", async () => (await shown(page)).character, 5_000).catch(() => undefined);
    await sleep(600);
    const r = await v88(page);
    const hands = ["right-hand", "left-hand"].map((id) => r.character.equip.find((e) => e.id === id));
    const pc = r.panels.character;
    const off = { x: Math.round(pc.x + pc.w / 2), y: Math.round(pc.y + 14) };
    const peeks = [];
    for (const h of hands) {
      if (!h?.itemTypeId) {
        peeks.push(null);
        continue;
      }
      await page.move(off.x, off.y);
      await sleep(200);
      const p = await hoverAt(page, center(h.box), async () => { const x = await v88(page); return x?.popup?.peek ? x.popup : undefined; }, "กล่องดาบ/โล่");
      peeks.push(p && { name: p.name, slot: p.equippedSlot, icon: await popIcon(page) });
      await page.shot(`s1-${h.id}-hover.png`);
    }
    await page.move(off.x, off.y);
    const ok = hands[0]?.itemTypeId === SWORD && hands[1]?.itemTypeId === SHIELD &&
      hands.every((h) => h.iconLoaded && /starter-(sword|shield)/.test(h.iconSrc ?? "")) &&
      peeks.every((p, i) => p && p.name === name(hands[i].itemTypeId) && p.icon?.loaded && /starter-(sword|shield)/.test(p.icon.src));
    check("s1", "Novice Lv.1 ถือดาบและโล่เริ่มต้น: ไอคอนใหม่ (ภาพโหลด) ในช่องสวม · ชี้แล้วกล่องขึ้นพร้อมไอคอนเดียวกัน", ok,
      { hands: hands.map((h) => h && { id: h.id, item: h.itemTypeId, icon: h.iconSrc, loaded: h.iconLoaded }), peeks });
    await closeAll(page);
  }

  // ---------- k1 (G7.112) ปุ่มลัด ----------
  {
    const steps = [];
    const step = async (what, act) => {
      await act();
      await sleep(350);
      const s = await shown(page);
      steps.push([what, s.character, s.bag]);
      return s;
    };
    const s0 = await shown(page);
    const a = await step("I", () => page.press(...KEY_I));
    const b = await step("I", () => page.press(...KEY_I));
    const c = await step("C", () => page.press(...KEY_C));
    const d = await step("I (มีหน้าตัวละครอยู่)", () => page.press(...KEY_I));
    const e = await step("C (ปิดแค่หน้าตัวละคร)", () => page.press(...KEY_C));
    const f = await step("I (มีกระเป๋าอยู่)", () => page.press(...KEY_I));
    const btn = ((await hud(page, "menuButtons()")) ?? []).find((m) => m.action === "bag");
    const g = await step("ปุ่มกระเป๋า (ครบสองบาน)", () => page.click(center(btn.box).x, center(btn.box).y));
    const h = await step("ปุ่มกระเป๋า", () => page.click(center(btn.box).x, center(btn.box).y));
    const both = (s) => s.character && s.bag;
    const none = (s) => !s.character && !s.bag;
    check("k1", "I เปิดสองบาน · I ซ้ำปิดสองบาน · C แค่หน้าตัวละคร · บานเดียวอยู่ I เปิดบานที่ขาด · ปุ่มกระเป๋าแบบเดียวกัน",
      none(s0) && both(a) && none(b) && c.character && !c.bag && both(d) && !e.character && e.bag && both(f) && none(g) && both(h), steps);
  }

  // ---------- k2 (G7.112) สองบานข้างกันที่สองขนาดจอ ----------
  {
    const out = [];
    for (const [w, h] of [[W, H], OTHER]) {
      await page.size(w, h);
      await sleep(900);
      const r = await v88(page);
      const p = r?.panels ?? {};
      const hotbar = (await hud(page, "blocks()"))?.hotbar;
      out.push({ size: `${w}x${h}`, character: p.character, bag: p.bag, hotbar,
        ok: inside(p.character, w, h) && inside(p.bag, w, h) && !overlap(p.character, p.bag) && p.character.x < p.bag.x && !!hotbar && !overlap(p.character, hotbar) && !overlap(p.bag, hotbar) });
      await page.shot(`k2-both-${w}x${h}.png`);
    }
    await page.size(W, H);
    await sleep(900);
    check("k2", "หน้าตัวละครซ้าย กระเป๋าขวา ไม่ทับกัน ไม่ทับแถบลัด อยู่ในจอทั้ง 1366×768 และ 1920×1080", out.every((o) => o.ok), out);
  }

  // ---------- h1 (G7.113) ชี้ของในกระเป๋า ----------
  const bagSlot = async (type) => (await v88(page))?.slots?.find((s) => s.itemTypeId === type && s.visible);
  const offBag = async () => {
    const p = (await v88(page))?.panels?.bag;
    return { x: Math.round(p.x + p.w / 2), y: Math.round(p.y + 14) };
  };
  {
    const slot = await waitFor("ชุดนักเดินทางในกระเป๋า (--give top.traveler-outfit:1)", () => bagSlot(OUTFIT), 8_000);
    const away = await offBag();
    await page.move(away.x, away.y);
    await sleep(200);
    const peek = await hoverAt(page, center(slot.box), async () => { const r = await v88(page); return r?.popup?.peek ? r.popup : undefined; }, "กล่องตอนชี้");
    const pe = await page.eval("getComputedStyle(document.querySelector('.v88-pop')).pointerEvents");
    await page.shot("h1-bag-hover.png");
    await page.move(away.x, away.y);
    await sleep(300);
    const gone = await v88(page);
    // คลิกปักหมุด: ชี้ก่อนให้กล่องขึ้น แล้วคลิกช่องเดิม
    await hoverAt(page, center(slot.box), async () => (await v88(page))?.popup?.peek, "กล่องตอนชี้ (รอบสอง)");
    await page.click(center(slot.box).x, center(slot.box).y, { moved: true });
    await sleep(250);
    const pinned = await v88(page);
    // (G7.115) ปุ่มล่างสุด (สวมใส่) เว้นถึงขอบล่างกล่อง ≥ 33 หน่วยผัง (กรอบเข้ม ~21 + ช่องว่าง ~13 เท่าด้านบน)
    const gap = await page.eval(`(() => { const p = document.querySelector(".v88-pop"), b = document.querySelector(".v88-pop-equip"); if (!p || !b || b.hidden) return null;
      const r = p.getBoundingClientRect(), q = b.getBoundingClientRect(); const k = r.width / 360; return { px: Math.round(r.bottom - q.bottom), layout: Math.round((r.bottom - q.bottom) / k) }; })()`).catch(() => null);
    await page.shot("g1-card-bottom-gap.png");
    check("g1", "กล่องรายละเอียด: ปุ่มสวมใส่เว้นถึงขอบล่าง ≥ 33 หน่วยผัง ไม่ชนกรอบเข้ม", !!gap && gap.layout >= 33, gap);
    await page.move(away.x, away.y);
    await sleep(300);
    const stays = await v88(page);
    await page.click(center(slot.box).x, center(slot.box).y);
    await sleep(250);
    const closed = await v88(page);
    check("h1", "ชี้ของในกระเป๋า: กล่องขึ้นเอง ไม่ทับช่อง ไม่รับคลิก · ออกแล้วปิด · คลิก = ปักหมุด (ออกแล้วยังอยู่) · คลิกซ้ำปิด",
      !!peek && peek.name === name(OUTFIT) && !peek.open && !overlap(peek.box, slot.box) && inView(peek.box) && pe === "none" && !gone.popup.peek && !gone.popup.open &&
        pinned.popup.open && !pinned.popup.peek && stays.popup.open && !closed.popup.open && !closed.popup.peek,
      { peek: peek && { name: peek.name, box: peek.box }, slot: slot.box, pointerEvents: pe, afterLeave: gone.popup.open || gone.popup.peek, pinned: pinned.popup.open, stays: stays.popup.open, closed: !closed.popup.open });
  }

  // ---------- h1b (G7.113 หัวหน้าตรวจ) กล่องปักหมุดถูกแทนที่หลังชี้ค้าง 350 ms ----------
  {
    const detail = {};
    let ok = false;
    try {
      const away = await offBag();
      // ปักหมุดชิ้นหนึ่ง แล้วชี้อีกชิ้นที่กล่องไม่บัง
      let pinType = OUTFIT;
      let hoverType = TRACKER;
      for (let attempt = 0; attempt < 2; attempt++) {
        await page.move(away.x, away.y);
        await sleep(150);
        const a = await bagSlot(pinType);
        await page.click(center(a.box).x, center(a.box).y);
        const pinned = await waitFor("กล่องปักหมุด", async () => { const r = await v88(page); return r?.popup?.open && r.popup.name === name(pinType) ? r : undefined; }, 3_000);
        const b = await bagSlot(hoverType);
        if (!overlap(pinned.popup.box, b.box)) break;
        await page.press(...ESC);
        await sleep(250);
        [pinType, hoverType] = [hoverType, pinType];
      }
      const b = await bagSlot(hoverType);
      await page.move(center(b.box).x, center(b.box).y);
      await sleep(150);
      const early = (await v88(page)).popup;
      await sleep(450);
      const late = (await v88(page)).popup;
      await page.shot("h1b-pinned-replaced.png");
      await page.move(away.x, away.y);
      await sleep(300);
      const after = (await v88(page)).popup;
      detail.pinned = name(pinType);
      detail.at150 = { name: early.name, open: early.open, peek: early.peek };
      detail.at600 = { name: late.name, open: late.open, peek: late.peek };
      detail.leave = { open: after.open, peek: after.peek };
      ok = early.open && early.name === name(pinType) && late.peek && late.name === name(hoverType) && !after.open && !after.peek;
    } catch (err) {
      detail.error = String(err?.message ?? err);
    }
    check("h1b", "มีกล่องปักหมุดอยู่: ชี้ชิ้นอื่น 150 ms ยังเป็นกล่องเดิม · ค้างเกิน 350 ms กล่องชิ้นใหม่แทนที่ · ออกแล้วปิด", ok, detail);
  }

  // ---------- h7 (G7.113 หัวหน้าขอ) ลากยาจากกระเป๋าลงแถบลัด: ตอนกล่องเปิดอยู่ และหลังกล่องปิด · ระหว่างลากไม่มีกล่อง ----------
  {
    const detail = {};
    let ok = false;
    try {
      await closeAll(page);
      await page.press(...KEY_I);
      await waitFor("กระเป๋าเปิด", async () => (await shown(page)).bag, 5_000);
      const away = await offBag();
      const barSlot = async (key) => ((await hud(page, "slots()")) ?? []).find((x) => x.key === key);
      const drag = async (target, cardOpen, file) => {
        const from = await waitFor("ยาในกระเป๋า", () => bagSlot(POTION), 5_000);
        const over = await bagSlot(OUTFIT);
        const to = await barSlot(target);
        const a = center(from.box), c = center(to.box);
        await page.move(away.x, away.y);
        await sleep(200);
        let before = false;
        if (cardOpen) before = !!(await hoverAt(page, a, async () => (await v88(page))?.popup?.peek, "กล่องยาก่อนลาก"));
        else {
          // ชี้แล้วออกจนกล่องปิด แล้วกลับมาที่ช่องเดิมทันที (ไม่รอให้กล่องขึ้นใหม่)
          await hoverAt(page, a, async () => (await v88(page))?.popup?.peek, "กล่องยา");
          await page.move(away.x, away.y);
          await sleep(300);
          before = !(await v88(page))?.popup?.peek;
          await page.move(a.x, a.y);
          await sleep(30);
        }
        await page.send("Input.dispatchMouseEvent", { type: "mousePressed", x: a.x, y: a.y, button: "left", buttons: 1, clickCount: 1 });
        // ผ่านช่องชุดก่อน (ค้าง 600 ms เกินเวลาขึ้นกล่อง) แล้วไปช่องลัด
        const path = over ? [center(over.box), c] : [c];
        let p = a;
        const during = [];
        for (const q of path) {
          for (let i = 1; i <= 8; i++) {
            await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: Math.round(p.x + ((q.x - p.x) * i) / 8), y: Math.round(p.y + ((q.y - p.y) * i) / 8), button: "left", buttons: 1 });
            await sleep(40);
          }
          await sleep(600);
          const mid = await v88(page);
          during.push({ peek: !!mid?.popup?.peek, pinned: !!mid?.popup?.open, itip: !!(await itip(page)), ghost: await visible(page, ".hotbar-drag-ghost") });
          p = q;
        }
        if (file) await page.shot(file);
        await page.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: c.x, y: c.y, button: "left", buttons: 0, clickCount: 1 });
        await sleep(500);
        const after = await v88(page);
        const landed = (await barSlot(target))?.item?.itemTypeId ?? null;
        const r = { cardOpen, before, during, after: { peek: !!after?.popup?.peek, pinned: !!after?.popup?.open, itip: !!(await itip(page)), ghost: await visible(page, ".hotbar-drag-ghost") }, landed };
        r.ok = r.before && during.every((d) => !d.peek && !d.pinned && !d.itip && d.ghost) && !r.after.peek && !r.after.pinned && !r.after.itip && !r.after.ghost && landed === POTION;
        return r;
      };
      detail.withCard = await drag("7", true, "h7-drag-with-card.png");
      detail.afterClose = await drag("6", false, "h7-drag-after-close.png");
      ok = detail.withCard.ok && detail.afterClose.ok;
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("h7-fail.png").catch(() => undefined);
    }
    check("h7", "ลากยาจากกระเป๋าลงช่องลัด 7 ตอนกล่องเปิดอยู่ และลงช่อง 6 หลังกล่องปิด: ระหว่างลากผ่านช่องอื่นไม่มีกล่อง มีภาพตามเมาส์ · ปล่อยแล้วยาอยู่ในช่อง ไม่มีกล่องค้าง", ok, detail);
    await closeAll(page);
    await page.press(...KEY_I);
    await waitFor("สองบานอีกครั้ง", async () => { const x = await shown(page); return x.character && x.bag; }, 5_000).catch(() => undefined);
  }

  // ---------- h2 (G7.113) ชี้ช่องที่สวมอยู่ ----------
  {
    const r = await v88(page);
    const worn = r.character.equip.find((e) => e.itemTypeId);
    const away = await offBag();
    await page.move(away.x, away.y);
    await sleep(200);
    const peek = worn ? await hoverAt(page, center(worn.box), async () => { const x = await v88(page); return x?.popup?.peek ? x.popup : undefined; }, "กล่องช่องที่สวม") : null;
    await page.shot("h2-worn-hover.png");
    await page.move(away.x, away.y);
    await sleep(300);
    const gone = await v88(page);
    check("h2", "ชี้ช่องที่สวมอยู่: กล่องของชิ้นนั้นขึ้นเอง (บอกช่อง) ไม่ทับช่อง อยู่ในจอ · ออกแล้วปิด", !!worn && !!peek && peek.equippedSlot === worn.id && !overlap(peek.box, worn.box) && inView(peek.box) && peek.name === name(worn.itemTypeId) && !gone.popup.peek,
      { worn: worn && { id: worn.id, item: worn.itemTypeId, box: worn.box }, peek: peek && { name: peek.name, slot: peek.equippedSlot, box: peek.box } });
  }

  // ---------- d1 d2 (G7.114) ดับเบิลคลิกสวม / ถอด ----------
  const body = async () => (await v88(page))?.character?.equip?.find((e) => e.id === "body");
  {
    const slot = await bagSlot(OUTFIT);
    const s0 = await sent(page);
    await page.dblclick(center(slot.box).x, center(slot.box).y);
    const worn = await waitFor("ช่องลำตัวมีชุดนักเดินทาง", async () => ((await body())?.itemTypeId === OUTFIT ? true : undefined), 6_000).catch(() => false);
    await sleep(500);
    const d = diff(s0, await sent(page));
    await page.shot("d1-dblclick-wear.png");
    check("d1", "ดับเบิลคลิกชุดในกระเป๋า: ส่ง equip 1 ครั้ง (ไม่ส่ง unequip) · ช่องลำตัวมีชุด", worn && d.equip === 1 && !d.unequip, { worn, sent: d });
  }
  {
    await closeAll(page);
    await page.press(...KEY_I);
    await waitFor("สองบาน", async () => { const s = await shown(page); return s.bag && s.character; }, 5_000);
    const b = await body();
    const s0 = await sent(page);
    await page.dblclick(center(b.box).x, center(b.box).y);
    const back = await waitFor("ชุดกลับกระเป๋า", async () => ((await body())?.itemTypeId !== OUTFIT && (await bagSlot(OUTFIT)) ? true : undefined), 6_000).catch(() => false);
    await sleep(500);
    const d = diff(s0, await sent(page));
    check("d2", "ดับเบิลคลิกช่องลำตัว: ส่ง unequip 1 ครั้ง · ชุดกลับกระเป๋า", back && d.unequip === 1 && !d.equip, { back, sent: d });
  }

  // ---------- d3 (G7.114) ของที่สวมไม่ได้ ----------
  {
    await closeAll(page);
    await page.press(...KEY_I);
    await waitFor("สองบาน", async () => { const s = await shown(page); return s.bag && s.character; }, 5_000);
    const slot = await waitFor("ชุดนักติดตามในกระเป๋า (--give top.tracker-outfit:1)", () => bagSlot(TRACKER), 5_000);
    // ป้ายแจ้งเตือนบนจอเก็บแค่ไม่กี่อันล่าสุด: นับจำนวนไม่ได้ ต้องรอข้อความ Lv.5 ที่ยังไม่มีก่อนดับเบิลคลิก
    const before = await notices(page);
    const s0 = await sent(page);
    await page.dblclick(center(slot.box).x, center(slot.box).y);
    const nAfter = (await waitFor("ข้อความเลเวลไม่ถึง", async () => { const n = await notices(page); return n.some((t) => /Lv\. 5/.test(t) && !before.includes(t)) ? n : undefined; }, 3_000).catch(() => null)) ?? (await notices(page));
    await sleep(300);
    const d = diff(s0, await sent(page));
    const r = await v88(page);
    await page.shot("d3-dblclick-blocked.png");
    const note = r.popup.equip.note;
    check("d3", "ดับเบิลคลิกของ Lv.5 ตอน Lv.1: ไม่ส่ง · ขึ้นข้อความเดียวกับปุ่มในกล่อง (ปุ่มกดไม่ได้)",
      !d.equip && !d.unequip && !before.includes(note) && nAfter.includes(note) && /Lv\. 5/.test(note) && r.popup.open && r.popup.equip.disabled,
      { sent: d, notices: nAfter.filter((t) => !before.includes(t)), buttonNote: note, disabled: r.popup.equip.disabled });
    await closeAll(page);
  }

  // ---------- h3 (G7.113) ยาในช่องลัด ----------
  {
    await page.eval(`(() => { __upclass.potion().slots.assign("3", ${JSON.stringify(POTION)}); return true; })()`);
    const slot = await waitFor("ยาในช่อง 3", async () => ((await hud(page, "slots()")) ?? []).find((s) => s.key === "3" && s.item?.itemTypeId === POTION), 5_000);
    await page.move(Math.round(W * 0.5), Math.round(H * 0.3));
    await sleep(200);
    const tip = await hoverAt(page, center(slot.box), () => itip(page), "กล่องยาในช่องลัด");
    const potionLore = tip ? await page.eval("document.querySelector('.itip .icb-lore')?.textContent ?? ''") : "";
    const small = await visible(page, ".ahud-tip");
    const bar = (await hud(page, "blocks()"))?.hotbar;
    await page.shot("h3-hotbar-hover.png");
    await page.move(Math.round(W * 0.5), Math.round(H * 0.3));
    await sleep(300);
    const gone = await itip(page);
    check("l1", "(G7.115) กล่องยา: บอกฟื้นเท่าไรและใช้ซ้ำได้ทุกกี่วินาที ไม่ใช่ ยังไม่มีคำอธิบาย", /^ฟื้น HP 40 · ใช้ซ้ำได้ทุก 2\.5 วินาที$/.test(potionLore), { lore: potionLore });
    check("h3", "ชี้ยาในช่องลัด 3: กล่องรายละเอียดชุดเดียวกัน (ชื่อ ราคาขาย ปุ่มที่กด) อยู่เหนือแถบลัด ไม่รับคลิก · ป้ายเล็กไม่ซ้อน · ออกแล้วปิด",
      !!tip && tip.name === name(POTION) && /กด 3/.test(tip.hint) && tip.pe === "none" && !overlap(tip.box, slot.box) && inView(tip.box) && !!bar && !overlap(tip.box, bar) && !small && !gone,
      { tip: tip && { name: tip.name, hint: tip.hint, sell: tip.sell, box: tip.box }, hotbar: bar, smallTip: small, afterLeave: !!gone });
  }

  // ---------- h5 (G7.113) ร้านพริม ----------
  {
    const detail = {};
    let ok = false;
    try {
      const open = await talkTo(page, "potion-seller", async () => { const x = await d2(page); return x?.shopOpen ? x : undefined; });
      const buy = open.tabs?.buy;
      if (buy) await page.click(center(buy.box).x, center(buy.box).y);
      const shop = await waitFor("การ์ดในแท็บซื้อ", async () => { const x = await d2(page); return x?.cards?.length ? x : undefined; }, 5_000);
      const card = shop.cards[0];
      const head = shop.panels.shopHead;
      await page.move(center(head).x, center(head).y);
      await sleep(200);
      const t1 = await hoverAt(page, center(card.box), () => itip(page), "กล่องการ์ดร้าน");
      await page.shot("h5-prim-card-hover.png");
      detail.card = { key: card.key, tip: t1?.name };
      await page.move(center(head).x, center(head).y);
      await sleep(250);
      detail.leave = !(await itip(page));
      const bagSlot2 = shop.bag?.[0];
      let t2 = null;
      if (bagSlot2) {
        t2 = await hoverAt(page, center(bagSlot2.box), () => itip(page), "กล่องกระเป๋าข้างร้าน");
        await page.shot("h5-prim-bag-hover.png");
      }
      detail.bag = bagSlot2 ? t2?.name ?? null : "กระเป๋าว่าง (ฝากคลังหมดแล้ว)";
      await closeAll(page);
      detail.closedTip = !(await itip(page));
      ok = !!t1 && t1.name === name(card.key) && detail.leave && (!bagSlot2 || !!t2) && detail.closedTip;
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("h5-fail.png").catch(() => undefined);
    }
    check("h5", "ร้านพริม: ชี้การ์ดแท็บซื้อและของในกระเป๋าข้างร้าน กล่องขึ้น · ออกแล้วปิด · ปิดร้านแล้วกล่องปิด", ok, detail);
  }

  // ---------- h6 (G7.113) ร้านบรอน: กล่องเดิมของบรอน ไม่ซ้อน ----------
  {
    const detail = {};
    let ok = false;
    try {
      const open = await talkTo(page, "smith", async () => { const x = await d2(page); return x?.shopOpen ? x : undefined; });
      const buy = open.tabs?.buy;
      if (buy) await page.click(center(buy.box).x, center(buy.box).y);
      const shop = await waitFor("การ์ดบรอน", async () => { const x = await d2(page); return x?.cards?.length ? x : undefined; }, 5_000);
      const card = shop.cards[0];
      const head = shop.panels.shopHead;
      await page.move(center(head).x, center(head).y);
      await sleep(200);
      await page.move(center(card.box).x, center(card.box).y);
      await sleep(500);
      // (G7.113) ร้านบรอนใช้กล่องลอยเดียวกับร้านอื่น (กล่องเก่าของร้านถูกเอาออกแล้ว G7.126)
      const boxes = await page.eval("[...document.querySelectorAll('.itip')].filter((e) => !e.hidden && e.getBoundingClientRect().width > 0).length");
      const tip = await itip(page);
      await page.shot("h6-bron-card-hover.png");
      detail.card = card.key;
      detail.boxes = boxes;
      detail.itip = tip?.name ?? null;
      await closeAll(page);
      ok = boxes === 1 && !!tip?.name;
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("h6-fail.png").catch(() => undefined);
    }
    check("h6", "ร้านบรอน: การ์ดอุปกรณ์ขึ้นกล่องรายละเอียดกล่องเดียว", ok, detail);
  }

  // ---------- h4 (G7.113) คลังทั้งสองฝั่ง ----------
  {
    const detail = {};
    let ok = false;
    try {
      await talkTo(page, "storage-clerk", async () => ((await page.eval("__upclass.storageWindow().read()").catch(() => undefined))?.open ? true : undefined));
      await sleep(500);
      const bagSide = await rectOf(page, ".sta-bag .sta-grid [data-stack]");
      const away = await rectOf(page, ".sta-bag .sta-actions");
      await page.move(center(away).x, center(away).y - 40);
      await sleep(200);
      const t1 = await hoverAt(page, center(bagSide), () => itip(page), "กล่องฝั่งกระเป๋า");
      await page.shot("h4-storage-bag-side.png");
      detail.bagSide = t1 && t1.name;
      await page.move(center(away).x, center(away).y - 40);
      await sleep(250);
      detail.leave1 = !(await itip(page));
      // ฝากทั้งหมด (กล่องยืนยัน) แล้วชี้ฝั่งคลัง
      const dep = await rectOf(page, ".sta-bag .sta-actions .sta-gold");
      await page.click(center(dep).x, center(dep).y);
      const yes = await waitFor("กล่องยืนยันฝาก", () => rectOf(page, ".sta-confirm-card .sta-gold"), 3_000);
      await page.click(center(yes).x, center(yes).y);
      const stored = await waitFor("ของเข้าคลัง", () => rectOf(page, ".sta-storage .sta-grid [data-slot]"), 15_000);
      await waitFor("ฝากเสร็จ", async () => { const r = await page.eval("__upclass.storageWindow().read()"); return r && !r.busy && !r.confirmOpen ? true : undefined; }, 30_000);
      await sleep(400);
      await page.move(center(away).x, center(away).y - 40);
      await sleep(200);
      const t2 = await hoverAt(page, center(stored), () => itip(page), "กล่องฝั่งคลัง");
      await page.shot("h4-storage-store-side.png");
      detail.storeSide = t2 && t2.name;
      await page.press(...ESC);
      await sleep(400);
      detail.closedTip = !(await itip(page));
      ok = !!t1 && !!t1.name && t1.pe === "none" && detail.leave1 && !!t2 && !!t2.name && detail.closedTip;
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("h4-fail.png").catch(() => undefined);
    }
    check("h4", "คลัง: ชี้ของฝั่งกระเป๋าและฝั่งคลัง กล่องขึ้น · ออกแล้วปิด · ปิดคลังแล้วกล่องปิด", ok, detail);
  }

  // ---------- h8 (G7.113 หัวหน้าขอ) ชี้ของรางวัลเควสในหน้ารับเควส (คุยมีนาที่กิลด์) ----------
  {
    const detail = {};
    let ok = false;
    try {
      const offerTiles = () => page.eval(`[...document.querySelectorAll(".qo-rewards .qo-tile")].slice(3).map((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, text: e.textContent }; }).filter((t) => t.w > 0)`).catch(() => []);
      await talkTo(page, "guild-clerk", async () => ((await visible(page, ".tdlg")) || (await offerTiles()).length ? true : undefined));
      // กด E ทีละบรรทัดจนหน้ารับเควสขึ้น (หยุดทันทีที่ขึ้น: E ตอนหน้ารับเควสเปิด = รับเควส)
      // ผู้เล่นใหม่: คุยครั้งแรกจบขั้น "คุยกับมีนา" · คุยอีกครั้ง (ยืนข้างมีนา กด E) = หน้ารับเควสล่าครั้งแรก มีรางวัลยา 2 ชนิด
      let tiles = await offerTiles();
      let talks = 1;
      for (let i = 0; i < 30 && !tiles.length; i++) {
        if (!(await visible(page, ".tdlg"))) {
          if (talks >= 3) break;
          talks += 1;
          await sleep(800);
        }
        await page.press("KeyE", "e", 69);
        await sleep(450);
        tiles = await offerTiles();
      }
      detail.talks = talks;
      if (!tiles.length) {
        // ผู้เล่น Lv.1 ในเซิร์ฟเวอร์ทดสอบยังไม่มีเควสที่มีของรางวัล (เควสหลักปลดหลังเส้นทางกิลด์ขั้น 3): ปิดบทสนทนา
        // แล้วเปิดหน้ารับเควสตัวจริงของเกม (โมดูลเดียวกับที่เกมใช้) ด้วยข้อมูลเควสล่าครั้งแรก (ยาแดง 10 ยาฟ้า 10)
        for (let i = 0; i < 3 && (await visible(page, ".tdlg")); i++) { await page.press(...ESC); await sleep(300); }
        detail.direct = true;
        await page.eval(`(async () => { const m = await import("/src/ui/quest-offer.ts"); const o = await import("/src/logic/quest-offer.ts");
          const host = document.querySelector("canvas")?.parentElement ?? document.body; const d = m.openQuestOffer(host, o.FIRST_HUNT, () => {}, () => d.remove()); return true; })()`);
        tiles = await waitFor("ช่องรางวัลที่เป็นของ (เปิดตรง)", async () => { const t = await offerTiles(); return t.length ? t : undefined; }, 5_000);
      }
      const head = await rectOf(page, ".qo-head");
      const off = head ? center(head) : { x: Math.round(W * 0.5), y: 40 };
      await page.move(off.x, off.y);
      await sleep(200);
      const tip = await hoverAt(page, center(tiles[0]), () => itip(page), "กล่องของรางวัล");
      const lore = tip ? await page.eval("document.querySelector('.itip .icb-lore')?.textContent ?? ''") : "";
      await page.shot("h8-quest-reward-hover.png");
      await page.move(off.x, off.y);
      await sleep(300);
      detail.inDialog = tip ? await page.eval("!!document.querySelector('dialog.quest-offer .itip')") : false;
      const gone = await itip(page);
      detail.rewards = tiles.map((t) => t.text);
      detail.tip = tip && { name: tip.name, lore, box: tip.box, covers: overlap(tip.box, tiles[0]), inView: inView(tip.box) };
      detail.afterLeave = !!gone;
      ok = !!tip && tiles[0].text.includes(tip.name) && !detail.tip.covers && detail.tip.inView && tip.pe === "none" && detail.inDialog && !gone && !!lore && !/ยังไม่มีคำอธิบาย/.test(lore);
      // ไม่รับเควส: กด "ไว้ก่อน"
      const later = await rectOf(page, ".qo-later");
      if (later) await page.click(center(later).x, center(later).y);
      await sleep(400);
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("h8-fail.png").catch(() => undefined);
    } finally {
      await page.eval("document.querySelectorAll('dialog.quest-offer').forEach((d) => d.remove()), true").catch(() => undefined);
      for (let i = 0; i < 3 && ((await visible(page, ".tdlg")) || (await visible(page, ".qo-rewards")) || (await visible(page, ".tboard"))); i++) {
        await page.press(...ESC);
        await sleep(300);
      }
      detail.closed = !(await visible(page, ".tdlg")) && !(await visible(page, ".qo-rewards"));
    }
    check("h8", "คุยมีนา หน้ารับเควส: ชี้ของรางวัล กล่องรายละเอียดขึ้น (มีคำอธิบาย) ไม่ทับช่อง อยู่ในจอ ไม่รับคลิก · ออกแล้วปิด · กดไว้ก่อน ไม่รับเควส", ok && detail.closed, detail);
  }

  // ---------- c2 c3 (G15.32) ถึง Lv.10 · เลือกอาชีพ ----------
  {
    const detail = {};
    let ok2 = false;
    let ok3 = false;
    try {
      await closeAll(page);
      const n0 = (await notices(page)).length;
      const to10 = await rectOf(page, '.novice-lab [data-novice="to10"]');
      await page.click(center(to10).x, center(to10).y);
      await waitFor("Lv.10", async () => ((await level(page)) >= 10 ? true : undefined), 10_000);
      await sleep(600);
      const said = (await notices(page)).slice(n0);
      detail.notices = said;
      // (G18.81 แชมป์ 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพ (G10.65): ปุ่มเลือกอาชีพพาไปหาครูนาเดียจนกว่าจะคุยกับครู
      // คุยด้วยคลิกขวา + E แบบคนเล่น แล้วรอเซิร์ฟเวอร์บอกว่าคุยแล้ว (ปุ่มดูเส้นทางอาชีพขึ้นในหน้าคุย)
      await talkTo(page, "trainer", () => page.read("__upclass.scene.classPath?.talked === true ? true : null"));
      detail.trainer = await page.eval("document.querySelector('.tdlg')?.textContent?.includes('ดูเส้นทางอาชีพ') ?? false").catch(() => false);
      for (let i = 0; i < 3 && (await visible(page, ".tdlg")); i++) {
        await page.press(...ESC);
        await sleep(300);
      }
      await page.press(...KEY_C);
      const r = await waitFor("ปุ่มเลือกอาชีพในหน้าตัวละคร", async () => { const x = await v88(page); return x?.shown?.character && x.character?.classButton ? x : undefined; }, 5_000);
      await page.shot("c2-class-button.png");
      await page.click(center(r.character.classButton).x, center(r.character.classButton).y);
      await waitFor("หน้าต่างเลือกอาชีพ", () => visible(page, ".ccw"), 5_000);
      const pick = await rectOf(page, `.ccw [data-novice-job="${JOB}"]`);
      await page.click(center(pick).x, center(pick).y);
      await sleep(250);
      detail.preview = await page.eval("document.querySelector('.ccw-info')?.textContent ?? ''");
      await page.shot("c2-class-window.png");
      ok2 = said.filter((t) => t === READY).length === 1 && !!r.character.classButton && { warrior: /STR \+5/, mage: /INT \+5/, archer: /DEX \+5/ }[JOB].test(detail.preview);
      const choose = await rectOf(page, '.ccw [data-novice="choose"]');
      await page.click(center(choose).x, center(choose).y);
      // สำเร็จแล้วหน้าโหลดใหม่ (ฉากเดิม changeJobResult → location.reload)
      await waitFor(`อาชีพ ${JOB}`, async () => ((await jobId(page)) === JOB ? true : undefined), 30_000, 300);
      await waitFor("จอโหลดหมู่บ้านหาย", async () => ((await page.eval("!document.querySelector(\"#arrival\")").catch(() => false)) ? true : undefined), 180_000, 300);
      await waitFor("หน้าต่าง V88 พร้อม", async () => !!(await v88(page)), 20_000);
      await sleep(800);
      await page.press(...KEY_I);
      await waitFor("สองบาน", async () => { const s = await shown(page); return s.character && s.bag; }, 5_000).catch(() => undefined);
      await sleep(800);
      const after = await v88(page);
      const hands = Object.fromEntries(["right-hand", "left-hand"].map((id) => [id, after.character.equip.find((e) => e.id === id)?.itemTypeId ?? null]));
      const inBag = [SWORD, SHIELD].map((t) => after.slots.find((x) => x.itemTypeId === t));
      const bar = Object.fromEntries(((await hud(page, "slots()")) ?? []).filter((x) => x.kind === "slot").map((x) => [x.key, x.skill?.skillId ?? x.item?.itemTypeId ?? null]));
      detail.after = { job: await jobId(page), classButton: after?.character?.classButton ?? null, window: await visible(page, ".ccw"), hands,
        bag: inBag.map((x) => x && { item: x.itemTypeId, icon: x.iconSrc, loaded: x.iconLoaded }), hotbar: bar };
      await page.shot(`c3-after-${JOB}.png`);
      // (G7.120) ชี้ดาบเริ่มต้นในกระเป๋า (ทุกอาชีพได้ชุดใหม่ ของเดิมย้ายเข้ากระเป๋า): กล่องพร้อมไอคอนใหม่
      const target = inBag[0];
      const away = await offBag();
      await page.move(away.x, away.y);
      await sleep(200);
      const peek = target ? await hoverAt(page, center(target.box), async () => { const x = await v88(page); return x?.popup?.peek ? x.popup : undefined; }, "กล่องดาบเริ่มต้น") : null;
      detail.after.swordCard = peek && { name: peek.name, icon: await popIcon(page) };
      await page.shot(`c3-starter-sword-card-${JOB}.png`);
      // (G7.120) สวมชุดของอาชีพครบ 4 ชิ้น (CLASS_KITS ตารางเดียวกับเซิร์ฟเวอร์) หมวกของอาชีพอยู่ในกระเป๋า · ดาบและโล่เริ่มต้นอยู่ในกระเป๋า
      const worn = Object.fromEntries(after.character.equip.map((e) => [e.id, e.itemTypeId ?? null]));
      detail.after.worn = worn;
      const gearOk = CLASS_KITS[JOB].every(([slot, item]) => worn[slot] === item) && inBag.every((x) => x && x.iconLoaded && /starter-(sword|shield)/.test(x.iconSrc ?? ""));
      // (G5.92) หลังเปลี่ยนอาชีพ แถบลัดไม่มีสกิลใดเลย (ผู้เล่นเรียนและวางเอง) · ยาอยู่ที่เดิม
      const barOk = Object.values(bar).every((v) => !/^(warrior|archer|mage541|novice)\./.test(String(v ?? ""))) && bar["3"] === POTION;
      const cardOk = !!peek && peek.name === name(SWORD) && !!detail.after.swordCard.icon?.loaded && /starter-sword/.test(detail.after.swordCard.icon.src);
      ok3 = detail.after.job === JOB && !detail.after.classButton && !detail.after.window && gearOk && barOk && cardOk;
      await closeAll(page);
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("c2-fail.png").catch(() => undefined);
    }
    check("c2", "ถึง Lv.10: ประกาศให้กด C ครั้งเดียว · ปุ่มเลือกอาชีพในหน้าตัวละคร · หน้าต่างเลือกอาชีพมีโบนัสก่อนยืนยัน", ok2, detail);
    check("c3", `ยืนยัน ${JOB}: เซิร์ฟเวอร์เปลี่ยนอาชีพ · ปุ่มเลือกอาชีพหายไป หน้าต่างไม่ค้าง · ดาบโล่เริ่มต้นถูกที่ ไอคอนขึ้น · แถบลัดถูกอาชีพ ยาช่อง 3 อยู่`, ok3, detail.after ?? detail.error);
  }

  // ---------- c4 (G15.32) ไม่ใส่ ?novicelab=1 ----------
  {
    await enter(URLQ);
    const lab = await page.eval("!!document.querySelector('.novice-lab')");
    const old = await page.eval("!!document.querySelector('.novice-panel')");
    check("c4", "เปิดหน้าเดิมแบบไม่ใส่ ?novicelab=1: ไม่มีปุ่มทดลอง ไม่มีแถบเขียว", !lab && !old, { lab, old });
  }

  // ---------- c5 (G5.79) Mage กด 1 ร่ายลูกไฟ I ในทุ่ง (ในเมืองช่องโจมตีใช้ไม่ได้) ----------
  if (JOB === "mage") {
    const detail = {};
    let ok = false;
    try {
      // (G5.92) ในเมือง: ลงแต้มลูกไฟ I แล้ววางช่อง 1 เอง
      const fire = () => page.eval(`__upclass.hotbar.ranks()?.["${MAGE_FIRE_1}"]`);
      await waitFor("รู้ระดับสกิล", async () => ((await fire()) != null ? true : undefined), 15_000);
      if (!((await fire()) > 0)) await page.eval(`__upclass.growth().requestLearn({ "${MAGE_FIRE_1}": 1 })`);
      await waitFor("เรียนลูกไฟ I ในเมือง", async () => ((await fire()) > 0 ? true : undefined), 15_000);
      await page.eval(`__upclass.hotbar.place("1", "${MAGE_FIRE_1}")`);
      await sleep(300);
      const bar = Object.fromEntries(((await hud(page, "slots()")) ?? []).filter((x) => x.kind === "slot").map((x) => [x.key, x.skill?.skillId ?? x.item?.itemTypeId ?? null]));
      detail.key1 = bar["1"];
      await page.eval("(__upclass.scene.requestWarp('meadow-01'), true)");
      await waitFor("ถึงทุ่ง", async () => ((await page.read("__upclass.scene.mapId")) === "meadow-01" ? true : undefined), 60_000, 300);
      await waitFor("จอโหลดแมพหาย", async () => ((await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false)) ? true : undefined), 120_000, 300);
      await sleep(1500);
      const mob = await page.eval(`(() => { const sc = __upclass.scene, st = sc.link.state, me = __upclass.predicted(); if (!st || !me) return null;
        const cam = sc.cameras.main, cv = sc.game.canvas, r = cv.getBoundingClientRect(), k = r.width / cv.width; let best = null;
        st.monsters.forEach((m, id) => { if (m.hp <= 0 || m.mode === "dead") return;
          const x = r.left + (m.x - cam.worldView.x) * cam.zoom * k, y = r.top + (m.y - cam.worldView.y) * cam.zoom * k;
          if (x < 40 || y < 40 || x > innerWidth - 40 || y > innerHeight - 40) return; const d = Math.hypot(m.x - me.x, m.y - me.y);
          if (!best || d < best.d) best = { id, typeId: m.typeId, x: Math.round(x), y: Math.round(y), d: Math.round(d) }; }); return best; })()`);
      detail.target = mob;
      // ท่าของเราที่เกมเล่นภาพ (ไม่ได้กดตีปกติในรอบนี้ ท่าใหม่จึงมาจากปุ่ม 1) · เก็บชื่อท่าไว้ดู
      const cast = () => page.eval("(__upclass.swings ?? []).filter((w) => w.own).length");
      const sent0 = await page.eval("({ ...(__upclass.link.sentByType ?? {}) })");
      const before = await cast();
      if (mob) await page.move(mob.x, mob.y);
      await sleep(200);
      await page.press("Digit1", "1", 49);
      detail.casts = await waitFor("ลูกไฟ I ออก", async () => { const n = await cast(); return n > before ? n - before : undefined; }, 6_000, 150).catch(() => 0);
      detail.moves = await page.eval("(__upclass.swings ?? []).filter((w) => w.own).slice(-3).map((w) => w.moveId)");
      const sent1 = await page.eval("({ ...(__upclass.link.sentByType ?? {}) })");
      detail.sent = Object.fromEntries(Object.keys(sent1).filter((k) => sent1[k] !== sent0[k]).map((k) => [k, sent1[k] - (sent0[k] ?? 0)]));
      detail.notices = await page.eval("[...document.querySelectorAll('.hud-notice, .notice')].map((n) => n.textContent).slice(-3)").catch(() => []);
      await sleep(600);
      await page.shot("c5-mage-fire.png");
      ok = detail.key1 === MAGE_FIRE_1 && detail.casts > 0 && !detail.moves.some((m) => String(m ?? "").startsWith("warrior."));
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("c5-fail.png").catch(() => undefined);
    }
    check("c5", "(G5.79 G5.92) Mage จาก Novice: ลงแต้มลูกไฟ I ในเมืองและวางช่อง 1 · กด 1 ในทุ่งแล้วร่ายจริง", ok, detail);
  }

  check("x9", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, { errors: page.errors.slice(0, 5) });
} catch (err) {
  await page.shot("fail.png").catch(() => undefined);
  check("x", "หยุดกลางคัน", false, String(err?.message ?? err));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ผ่าน ${pass}/${results.length} · ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
