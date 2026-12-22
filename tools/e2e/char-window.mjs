// เทสต์หน้าตัวละคร: ปุ่ม C · ดูผลแต้มก่อนกด + · ค่าจากอุปกรณ์ (G15.30 G4.22 G7.77 · แชมป์ ทีม G 19 ธ.ค.) · เจ้าของไฟล์: แชมป์
//
// เปิด Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบ:
//   สวิตช์ค่าพลังเปิด:  UPCLASS_COMBAT_STATS=1 node --import tsx tools/e2e/test-server.mts --port 2801 --save <ไฟล์ทิ้งได้> --give top.traveler-outfit:1
//                       node tools/e2e/char-window.mjs --client http://localhost:5301 --port 2801 --combat on --out <โฟลเดอร์>
//   สวิตช์ปิด: เซิร์ฟเวอร์ตั้ง UPCLASS_COMBAT_STATS=0 (ค่าเดียวกับออนไลน์) แล้วใส่ --combat off
//   (G7.104 แชมป์ 22 ธ.ค.) เดิมเขียนว่า "ไม่ตั้ง": ตอนนี้เซิร์ฟเวอร์ทดสอบอ่านสวิตช์แบบ index.ts ไม่ตั้ง = ผลอุปกรณ์เปิด (npm run dev) ซึ่งไม่ใช่โหมดปิด
// ตรวจ (ตัวละครใหม่ Lv 1 มีแต้มสเตตัส 5):
//   c1. กด C (ปุ่มจริง KeyC ส่งตัวอักษรไทย "แ" แบบแป้นไทย) เปิดหน้าตัวละคร ไม่เปิดกระเป๋า · รูปโปรไฟล์บอกปุ่ม C
//   c2. ชี้ + ของ STR (ยังไม่กด): on = พลังโจมตีขึ้น " +1" แถวเดียว แถว STR ขึ้น " +1" แบบจาง คำแนะนำ "STR +1 → พลังโจมตี +1"
//       off = ไม่มีแถวพลังต่อสู้ไหนเปลี่ยน ไม่มีคำแนะนำ · ภาพ c2-preview-str.png
//   c3. ชี้ + ของ VIT: on = HP สูงสุด +2 · ไม่มีพลังโจมตี · off = ไม่มี · ภาพ c3-preview-vit.png
//   c4. กด + STR จริง: แต้มที่จัดไว้ยังแสดงผล (พลังโจมตี +1 ไม่จาง) · คืนแต้มแล้วหาย · ไม่ส่งอะไรไปเซิร์ฟเวอร์
//   c5. (G7.9 แชมป์ ทีม G 23 ธ.ค.) อุปกรณ์มีผลต่อการต่อสู้แล้ว (เดิม: "ยังไม่มีค่าพลัง ไม่มี (+N)")
//       ยังไม่สวม = ไม่มีส่วน "(+N)" · on: เปิดกระเป๋าจากเมนู คลิกชุดนักเดินทาง (Lv.1 DEF +3 HP +5) กด "สวมใส่" →
//       ช่องลำตัวมีของ แถวพลังป้องกัน "(+3)" HP สูงสุด "(+5)" และค่าจากเซิร์ฟเวอร์ขึ้นเท่ากัน · คลิกช่องลำตัว กด "ถอด" → ส่วนหาย ค่ากลับเดิม
//       ต้องรันเซิร์ฟเวอร์ทดสอบด้วย --give top.traveler-outfit:1 · off = ตรวจแค่ยังไม่สวมไม่มี (+N) · ภาพ c5-worn.png
//   c6. พิมพ์ในช่องแชท: กด C ไม่ปิดหน้าต่าง (ตัวอักษรเข้าช่องแชท) · กด C ค้าง (repeat) ไม่สลับ
//   c7. กด C อีกครั้งปิดหน้าตัวละคร · ภาพ c7-closed.png
//   c8. ไม่มี error ในหน้าเว็บ
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5173").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2567"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-char-window-${Date.now()}`)));
const COMBAT = opt("combat", "on");
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if (GAME_PORT === 2567 || GAME_PORT === 8080) {
  console.error("ห้ามใช้พอร์ต 2567 (เกมของเจ้าของ) หรือ 8080 (เบต้า)");
  process.exit(2);
}
if (COMBAT !== "on" && COMBAT !== "off") {
  console.error("--combat ต้องเป็น on หรือ off (ตรงกับ UPCLASS_COMBAT_STATS ของเซิร์ฟเวอร์ทดสอบ)");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s]`, ...a);
const results = [];
const check = (id, name, ok, detail) => {
  results.push({ id, ok });
  log(ok ? "ผ่าน" : "ไม่ผ่าน", `· ${id}. ${name}`, detail === undefined ? "" : `· ${JSON.stringify(detail)}`);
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
  /** ปุ่มจริงผ่าน CDP: code = ปุ่มบนแป้น · key/text = ตัวอักษรที่แป้นพิมพ์ตอนนั้นให้ (แป้นไทย KeyC = "แ") */
  async press(code, key, vk, { text, repeat = false } = {}) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk, autoRepeat: repeat, ...(text ? { text } : {}) });
    await sleep(50);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async move(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }
  async click(x, y) {
    await this.move(x, y);
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(40);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, name);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
  }
}

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน · เทสต์นี้ไม่ได้ทดสอบหน้านั้น: กดยืนยันชื่อจาก ?name= ทันที (แบบเดียวกับ auto-keeps.mjs) */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`,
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
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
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
const hud = (page, expr) => page.eval(`globalThis.__upclassHud ? __upclassHud.${expr} : undefined`).catch(() => undefined);
const v88 = (page) => hud(page, "v88()");
const KEY_C = ["KeyC", "แ", 67];
const shown = async (page) => (await v88(page))?.shown ?? { character: false, bag: false };
/** แถวพลังต่อสู้ที่มีส่วนเปลี่ยน (gain ไม่ว่าง) */
const changed = (combat) => Object.fromEntries(Object.entries(combat ?? {}).filter(([, c]) => c.gain).map(([id, c]) => [id, c.gain.trim()]));
/** ภาพของหน้าต่าง (img และพื้นหลัง CSS) โหลดครบก่อนถ่ายภาพ · เปิดครั้งแรกหลังเปิดเว็บเย็นอาจยังไม่ขึ้น (ไม่เกิน 10 วินาที) */
const artReady = (page) => page.eval(`(async () => {
  const root = document.querySelector(".d2.v88");
  if (!root) return false;
  const urls = new Set();
  for (const el of root.querySelectorAll("*")) for (const m of getComputedStyle(el).backgroundImage.matchAll(/url\\("?([^")]+)"?\\)/g)) urls.add(m[1]);
  const wait = [...urls].map((u) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = u; }));
  for (const i of root.querySelectorAll("img")) if (!i.complete) wait.push(new Promise((r) => { i.onload = i.onerror = r; }));
  await Promise.race([Promise.all(wait), new Promise((r) => setTimeout(r, 10000))]);
  return urls.size;
})()`);
const gearParts = (st) => [...Object.values(st?.combat ?? {}).map((c) => c.gear), ...(st?.rows ?? []).map((r) => r.gear)].filter(Boolean);

const SLOT = String(Date.now()).slice(-6);
const br = await launch();
const page = br.page;
try {
  log("หน้าเว็บ", CLIENT, "เกม พอร์ต", GAME_PORT, "สวิตช์ค่าพลัง", COMBAT, "ภาพ", OUT);
  const q = new URLSearchParams({ mute: "1", slot: `cw${SLOT}`, name: `Char${SLOT.slice(-4)}`, port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  await waitFor("เข้าเกม", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.players.some((p) => p.self);
  }, 90_000, 300);
  await waitFor("ผ่านหน้าตั้งชื่อ", async () => (await page.read("__upclass.naming?.()?.open === true ? 0 : 1")) === 1, 20_000);
  // (G7.9 แชมป์ ทีม G 23 ธ.ค.) จอโหลดหมู่บ้าน #arrival รับแป้นทั้งหมดไว้จนปิด (ui/loading.ts) และปิดหลังผู้เล่นมีในห้องแล้ว
  //   เดิมกด C ทันทีที่มีตัวผู้เล่น ถ้าจอโหลดยังอยู่ C ไม่ถึงเกม (c1 ไม่ผ่านตั้งแต่จอโหลดรอภาพครบ G9.52/G18.57) · รอให้จอหายก่อนเหมือน town.mjs (G18.58)
  await waitFor("จอโหลดหมู่บ้านหาย", async () => ((await page.eval("!document.querySelector(\"#arrival\")")) ? true : undefined), 120_000, 300);
  // แต้มสเตตัสจากเซิร์ฟเวอร์มาถึงแล้ว (ตัวละครใหม่ Lv 1 มี 5 แต้ม)
  await waitFor("ข้อมูลเติบโต", async () => {
    const r = await v88(page);
    return r && (await page.eval(`(() => { document.body.focus(); return true; })()`));
  }, 10_000);
  await page.move(Math.round(W * 0.6), Math.round(H * 0.4));
  await sleep(1200);

  // c1 กด C เปิดหน้าตัวละคร
  const before = await shown(page);
  await page.press(...KEY_C);
  const open = await waitFor("หน้าตัวละครเปิดด้วย C", async () => ((await shown(page)).character ? await v88(page) : undefined), 5_000).catch(() => undefined);
  const portrait = await page.eval(`(() => { const p = document.querySelector(".ahud-hit.ahud-portrait"); return p ? { title: p.title, keys: p.getAttribute("aria-keyshortcuts") } : null; })()`);
  await waitFor("ค่าสเตตัสจากเซิร์ฟเวอร์", async () => /\d/.test((await v88(page))?.character?.stat?.left ?? ""), 10_000).catch(() => undefined);
  log("ภาพในหน้าต่างพร้อม", await artReady(page).catch(() => "?"));
  await sleep(300);
  const r1 = await v88(page);
  check("c1", "กด C (แป้นไทย) เปิดหน้าตัวละคร ไม่เปิดกระเป๋า · รูปโปรไฟล์บอกปุ่ม C", !before.character && !!open && open.shown.bag === false &&
    portrait?.keys === "C" && /\(C\)/.test(portrait?.title ?? "") && /5/.test(r1?.character?.stat?.left ?? ""),
    { before, after: open?.shown, portrait, left: r1?.character?.stat?.left });

  // c2 ชี้ + STR ยังไม่กด
  const rows = r1.character.stat.rows;
  const str = rows.find((r) => r.id === "str");
  const vit = rows.find((r) => r.id === "vit");
  await page.move(center(str.plus.box).x, center(str.plus.box).y);
  await sleep(250);
  const r2 = await v88(page);
  const st2 = r2.character.stat;
  const s2 = st2.rows.find((r) => r.id === "str");
  const c2 = changed(st2.combat);
  const c2ok = COMBAT === "on"
    ? JSON.stringify(c2) === JSON.stringify({ "stat-atk": "+1" }) && st2.combat["stat-atk"].preview && s2.gain.trim() === "+1" && s2.gainPreview &&
      s2.plusTitle === "STR +1 → พลังโจมตี +1" && st2.hover === "str" && st2.plan.str === 0
    : Object.keys(c2).length === 0 && s2.plusTitle === "" && st2.plan.str === 0;
  log("ภาพ", await page.shot("c2-preview-str.png"));
  check("c2", COMBAT === "on" ? "ชี้ + STR: พลังโจมตี +1 แถวเดียว (จาง) · คำแนะนำ STR +1 → พลังโจมตี +1" : "สวิตช์ปิด: ชี้ + STR ไม่มีแถวไหนเปลี่ยน ไม่มีคำแนะนำ", c2ok,
    { changed: c2, strGain: s2.gain, strPreview: s2.gainPreview, title: s2.plusTitle, hover: st2.hover, plan: st2.plan });

  // c3 ชี้ + VIT
  await page.move(center(vit.plus.box).x, center(vit.plus.box).y);
  await sleep(250);
  const st3 = (await v88(page)).character.stat;
  const c3 = changed(st3.combat);
  const v3 = st3.rows.find((r) => r.id === "vit");
  const c3ok = COMBAT === "on"
    ? c3["stat-maxhp"] === "+2" && !c3["stat-atk"] && !c3["stat-matk"] && (c3["stat-def"] === undefined || c3["stat-def"] === "+1") &&
      /^VIT \+1 → .*HP สูงสุด \+2/.test(v3.plusTitle) && st3.rows.find((r) => r.id === "str").gain === ""
    : Object.keys(c3).length === 0 && v3.plusTitle === "";
  log("ภาพ", await page.shot("c3-preview-vit.png"));
  check("c3", COMBAT === "on" ? "ชี้ + VIT: HP สูงสุด +2 · ไม่มีพลังโจมตี · STR ไม่ค้าง" : "สวิตช์ปิด: ชี้ + VIT ไม่มีอะไรเปลี่ยน", c3ok, { changed: c3, title: v3.plusTitle });

  // c4 กด + STR จริง: แต้มที่จัดไว้ยังแสดงผล · คืนแต้มแล้วหาย
  await page.click(center(str.plus.box).x, center(str.plus.box).y);
  await sleep(250);
  const st4 = (await v88(page)).character.stat;
  const c4 = changed(st4.combat);
  const planOk = st4.plan.str === 1 && st4.rows.find((r) => r.id === "str").gain.trim() === "+1";
  const after4 = COMBAT === "on" ? JSON.stringify(c4) === JSON.stringify({ "stat-atk": "+1" }) && !st4.combat["stat-atk"].preview : Object.keys(c4).length === 0;
  await page.move(Math.round(W * 0.6), Math.round(H * 0.4));
  await page.click(center(st4.reset.box).x, center(st4.reset.box).y);
  await sleep(250);
  const st4b = (await v88(page)).character.stat;
  check("c4", "กด + แล้ว: แต้มที่จัดไว้ยังแสดงผลเต็ม (ไม่จาง) · คืนแต้มแล้วทุกแถวว่าง · ยังไม่ส่ง", planOk && after4 && Object.keys(changed(st4b.combat)).length === 0 && st4b.plan.str === 0 && !st4b.pending,
    { plan: st4.plan, changed: c4, afterReset: changed(st4b.combat), pending: st4b.pending });

  // c5 (G7.9) ค่าจากอุปกรณ์: ยังไม่สวม = ไม่มี (+N) · on: สวมชุดนักเดินทางจากกระเป๋า → (+N) และค่าจากเซิร์ฟเวอร์ขึ้นเท่ากัน · ถอด → กลับเดิม
  const parts = gearParts(st4b);
  if (COMBAT === "off") {
    check("c5", "สวิตช์ปิด: ยังไม่สวมอุปกรณ์ ไม่มีส่วน (+N)", parts.length === 0, { parts });
  } else {
    const OUTFIT = "top.traveler-outfit";
    const num = (s) => Number(String(s ?? "").replace(/[^\d.-]/g, ""));
    const stackOf = (r, type) => r?.slots?.find((x) => x.itemTypeId === type);
    const bodyOf = (r) => r?.character?.equip?.find((e) => e.id === "body");
    const wait88 = (what, test, ms = 5_000) => waitFor(what, async () => {
      const r = await v88(page);
      return r && test(r) ? r : undefined;
    }, ms);
    const detail = { parts };
    let ok5 = false;
    try {
      const bagBtn = ((await hud(page, "menuButtons()")) ?? []).find((b) => b.action === "bag");
      if (!bagBtn) throw new Error("ไม่พบปุ่มกระเป๋าในเมนู");
      await page.click(center(bagBtn.box).x, center(bagBtn.box).y);
      let r = await wait88("กระเป๋ามีชุดนักเดินทาง (--give top.traveler-outfit:1)", (x) => x.shown?.bag && x.shown?.character && !!stackOf(x, OUTFIT));
      const before = r.character.stat.combat;
      const from = stackOf(r, OUTFIT);
      await page.click(center(from.box).x, center(from.box).y);
      const pop = await wait88("ปุ่มสวมใส่", (x) => x.popup?.open && x.popup.equip?.shown);
      detail.wearButton = { text: pop.popup.equip.text, disabled: pop.popup.equip.disabled };
      await page.click(center(pop.popup.equip.box).x, center(pop.popup.equip.box).y);
      r = await wait88("ช่องลำตัวมีชุด", (x) => bodyOf(x)?.itemTypeId === OUTFIT && !stackOf(x, OUTFIT));
      // ค่าจากเซิร์ฟเวอร์มาหลังยืนยันสวม: รอให้ส่วน (+N) และค่าแถวเปลี่ยน
      r = await wait88("ค่าพลังหลังสวม", (x) => x.character.stat.combat["stat-def"].gear !== "" && num(x.character.stat.combat["stat-def"].value) !== num(before["stat-def"].value), 5_000).catch(() => r);
      await sleep(300);
      r = await v88(page);
      const worn = r.character.stat.combat;
      log("ภาพ", await page.shot("c5-worn.png"));
      detail.worn = { def: [before["stat-def"].value, worn["stat-def"].value, worn["stat-def"].gear], hp: [before["stat-maxhp"].value, worn["stat-maxhp"].value, worn["stat-maxhp"].gear] };
      const wornOk = worn["stat-def"].gear === "(+3)" && worn["stat-maxhp"].gear === "(+5)" &&
        num(worn["stat-def"].value) - num(before["stat-def"].value) === 3 && num(worn["stat-maxhp"].value) - num(before["stat-maxhp"].value) === 5;
      // ถอด: คลิกช่องลำตัว → ปุ่มถอด
      const body = bodyOf(r);
      await page.click(center(body.box).x, center(body.box).y);
      const popOff = await wait88("ปุ่มถอด", (x) => x.popup?.open && x.popup.equippedSlot === "body" && x.popup.equip?.shown);
      detail.offButton = popOff.popup.equip.text;
      await page.click(center(popOff.popup.equip.box).x, center(popOff.popup.equip.box).y);
      r = await wait88("ชุดกลับกระเป๋า", (x) => !bodyOf(x)?.itemTypeId && !!stackOf(x, OUTFIT));
      r = await wait88("ค่าพลังกลับเดิม", (x) => num(x.character.stat.combat["stat-def"].value) === num(before["stat-def"].value), 5_000).catch(() => r);
      const off = r.character.stat.combat;
      detail.off = { def: off["stat-def"].value, hp: off["stat-maxhp"].value, parts: gearParts(r.character.stat) };
      ok5 = parts.length === 0 && detail.wearButton.text === "สวมใส่" && !detail.wearButton.disabled && wornOk && detail.offButton === "ถอด" &&
        gearParts(r.character.stat).length === 0 && off["stat-def"].value === before["stat-def"].value && off["stat-maxhp"].value === before["stat-maxhp"].value;
    } catch (err) {
      detail.error = String(err?.message ?? err);
    }
    // ปิดกระเป๋า (Esc ปิดทีละหน้าต่าง) แล้วให้หน้าตัวละครเปิดอยู่สำหรับ c6
    for (let i = 0; i < 3 && ((await shown(page)).bag || (await v88(page))?.popup?.open); i++) {
      await page.press("Escape", "Escape", 27);
      await sleep(250);
    }
    if (!(await shown(page)).character) {
      await page.press(...KEY_C);
      await waitFor("หน้าตัวละครเปิดอีกครั้ง", async () => (await shown(page)).character, 5_000).catch(() => undefined);
    }
    check("c5", "สวมชุดนักเดินทางจากกระเป๋า: พลังป้องกัน (+3) HP สูงสุด (+5) ค่าจากเซิร์ฟเวอร์ขึ้นเท่ากัน · ถอดแล้วกลับเดิม", ok5, detail);
  }

  // c6 พิมพ์ในช่องแชท / กดค้าง: C ไม่สลับหน้าต่าง
  const focused = await page.eval(`(() => { const i = document.querySelector("input.chat-a-input"); if (!i) return false; i.focus(); return document.activeElement === i; })()`);
  await page.press("KeyC", "c", 67, { text: "c" });
  await sleep(200);
  const typed = await page.eval(`document.querySelector("input.chat-a-input")?.value ?? ""`);
  const s6 = await shown(page);
  await page.eval(`(() => { const i = document.querySelector("input.chat-a-input"); if (i) { i.value = ""; i.blur(); } document.body.focus(); return true; })()`);
  await page.press(...KEY_C, { repeat: true });
  await sleep(200);
  const s6b = await shown(page);
  check("c6", "พิมพ์ C ในช่องแชทไม่ปิดหน้าต่าง · C ที่กดค้าง (repeat) ไม่สลับ", focused && typed.includes("c") && s6.character && s6b.character, { focused, typed, inChat: s6, repeat: s6b });

  // c7 กด C อีกครั้งปิด
  await page.press(...KEY_C);
  const closed = await waitFor("หน้าตัวละครปิดด้วย C", async () => ((await shown(page)).character ? undefined : true), 5_000).catch(() => false);
  const r7 = await v88(page);
  log("ภาพ", await page.shot("c7-closed.png"));
  // เปิดใหม่ตอนเมาส์ไม่ได้ชี้ +: ไม่ค้างผลดูก่อนกด
  await page.press(...KEY_C);
  await waitFor("เปิดอีกครั้ง", async () => (await shown(page)).character, 5_000).catch(() => undefined);
  const st7 = (await v88(page))?.character?.stat;
  await page.press(...KEY_C);
  await sleep(200);
  check("c7", "กด C อีกครั้งปิดหน้าตัวละคร · เปิดใหม่ไม่ค้างผลดูก่อนกด", closed === true && r7?.open === false && st7?.hover === null && Object.keys(changed(st7?.combat)).length === 0,
    { closed, open: r7?.open, reopenHover: st7?.hover });

  check("c8", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, { errors: page.errors.slice(0, 5) });
} catch (err) {
  await page.shot("fail.png").catch(() => undefined);
  check("x", "หยุดกลางคัน", false, String(err?.message ?? err));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  log(`สรุป ผ่าน ${pass}/${results.length} · ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
