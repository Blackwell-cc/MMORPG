// (G18.82 · แชมป์ 25 ธ.ค. 2026) ตรวจสิ่งที่ผู้เล่นเห็นได้ เมื่อเกมเปิดกระเป๋าและหน้าต่างสกิลใต้จอโหลดแรก (?winwarm)
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบที่เปิดบัญชีและ Novice เหมือนออนไลน์:
//   UPCLASS_ACCOUNTS=1 UPCLASS_NOVICE_ENTRY=1 UPCLASS_ACCOUNT_ORIGIN=http://localhost:<พอร์ต vite> \
//     node --import tsx tools/e2e/test-server.mts --port <พอร์ต> --save <ไฟล์ทิ้งได้>
//   node tools/e2e/window-warm-check.mjs --client http://localhost:<vite> --port <พอร์ต> --winwarm under|thin|0 --size 1366x768 --out <โฟลเดอร์>
// บัญชีสร้างใหม่ทุกรอบในเซฟทดสอบ (ไม่แสดงรหัสผ่าน) · สมัคร สร้าง Novice เข้าเมืองด้วยปุ่มจริงแบบ new-player.mjs
// ตรวจ:
//   w1. ไม่มีหน้าต่างให้เห็นระหว่างเข้าเกม: ทุกเฟรมที่หน้าต่างเปิดอยู่ก่อนผู้เล่นกด จอโหลดต้องอยู่และทึบ ≥ 0.99
//       ภาพจอตอนกระเป๋า/หน้าต่างสกิลเปิดใต้จอโหลด และตอนจอโหลดหาย +0 +0.3 +1 วินาที (ไว้ดูด้วยตา)
//   w2. ไม่มีเสียงเปิด/ปิดหน้าต่างก่อนผู้เล่นกด (นับจากตัวเล่นเสียงของฉาก)
//   w3. จอโหลดหายแล้วกด W A S D และเลข 1 ได้ทันทีโดยไม่คลิกก่อน (ไม่มีช่องค้นหาหรือหน้าต่างค้างโฟกัส · ตัวละครเดิน)
//   w4. บทสอน Novice ยังเริ่มขั้น 1/7 · ป้ายแต้ม (สเตตัส/สกิล) ยังตรงกับแต้มที่มี
//   w5. เปิดกระเป๋า (I) และหน้าต่างสกิล (K) ครั้งแรกจริง: ของในกระเป๋าตรงกับของจริง ตัวเลขตัวละครและแต้มสกิลตรงกับครั้งที่สอง
//   w6. ตัวเตรียมทำครบ (เปิดจริง กระเป๋า สกิล แผนที่ ปาร์ตี้ · รอบ 2 · กรอบมอน แถบลัด · G18.80 รอบ 4–5) หรือปิดไว้ (--winwarm 0) · ไม่มี error ในหน้าเว็บ
// ผล: <out>/window-warm-check.json · ภาพ <out>/*.png · ออก 1 ถ้ามีข้อไม่ผ่าน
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
const CLIENT = opt("client", "http://localhost:5231").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2736"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const MODE = opt("winwarm", "under");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-window-warm-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")} (เกมของเจ้าของและเบต้า)`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const RUN = String(Date.now()).slice(-6);
const USER = `ww_${RUN}`;
const PASS = `e2e-${RUN}-${Math.random().toString(36).slice(2, 8)}`;
const NAME = `ทดลอง${RUN.slice(-3)}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
}

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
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

/**
 * ก่อนสคริปต์เกม: ใส่ ?winwarm และ ?mute=1 ในลิงก์เกม (หน้าสร้างตัวละครพาไปเอง) แล้วดูทุกเฟรม
 * __wwc.bad = เฟรมที่หน้าต่างเปิดให้เห็นก่อนผู้เล่นกด (ไม่มีจอโหลด หรือจอโหลดโปร่งกว่า 0.99)
 */
const WATCH = `(() => {
  if (location.pathname !== "/" || globalThis.__wwc) return;
  const q = new URLSearchParams(location.search);
  if (!q.has("entry")) return;
  q.set("mute", "1");
  if (${JSON.stringify(MODE)} !== "under") q.set("winwarm", ${JSON.stringify(MODE)}); else q.delete("winwarm");
  history.replaceState(null, "", "/?" + q);
  const w = (globalThis.__wwc = { real: false, frames: 0, coverFrames: 0, openUnder: 0, minOpacity: 1, bad: [], sounds: [], coverGoneAt: 0, phases: [], hotbarUnder: 0, afterGone: 0, ringsLate: undefined });
  let lastPhase = "";
  const tick = () => {
    w.frames++;
    const cover = document.querySelector("#arrival");
    const sc = globalThis.__upclass?.scene;
    if (sc && !w.hooked) {
      const play = sc.uiSound?.bind(sc);
      if (play) { sc.uiSound = (k) => { w.sounds.push({ k, t: Math.round(performance.now()), real: w.real, cover: !!document.querySelector("#arrival") }); return play(k); }; w.hooked = true; }
    }
    let open = false;
    try { open = !!sc?.hud?.windowOpen?.() || !!sc?.worldMap?.isOpen || !!sc?.party?.windowOpen || (sc?.panelWarm >= 0 && !!sc?.monsterPanel?.read?.().shown) || sc?.hotbarWarm >= 0; } catch {}
    const v88 = document.querySelector(".d2.v88");
    const domOpen = !!v88 && !v88.hidden && [...v88.querySelectorAll(".d2-panel")].some((p) => !p.hidden);
    const ph = globalThis.__upclassFirstUse?.win?.phase;
    const pk = ph ? ph.kind + ":" + (ph.action ?? "") : "";
    if (pk !== lastPhase) { w.phases.push([pk, Math.round(performance.now()), !!cover]); lastPhase = pk; }
    if (cover) {
      w.coverFrames++;
      try { w.hotbarUnder = globalThis.__upclassHud?.hotbarDraws?.().partial ?? 0; } catch {}
      const op = Number(getComputedStyle(cover).opacity);
      if (open || domOpen) { w.openUnder++; w.minOpacity = Math.min(w.minOpacity, op); }
      if ((open || domOpen) && op < 0.99 && w.bad.length < 20) w.bad.push({ t: Math.round(performance.now()), why: "จอโหลดโปร่ง " + op });
    } else if (sc) {
      if (!w.coverGoneAt) w.coverGoneAt = Math.round(performance.now());
      // (G18.80 รอบ 5) 10 เฟรมหลังจอโหลดหาย: ไม่มีวงคูลดาวน์ปลอมค้างบนแถบลัด (ผู้เล่นยังไม่ได้กดอะไร)
      if (++w.afterGone === 10) try { w.ringsLate = globalThis.__upclassHud.slots().filter((x) => x.face?.active).map((x) => x.key); } catch { w.ringsLate = null; }
      if ((open || domOpen) && !w.real && w.bad.length < 20) w.bad.push({ t: Math.round(performance.now()), why: "หน้าต่างเปิดหลังจอโหลดหาย" });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})()`;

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
  async shot(name) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(OUT, `${name}-${MODE}-${SIZE}.png`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return path.basename(file);
  }
  async mouse(type, x, y, buttons = 0) {
    await this.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
  }
  async click(x, y) {
    await this.mouse("mouseMoved", x, y);
    await this.mouse("mousePressed", x, y, 1);
    await sleep(40);
    await this.mouse("mouseReleased", x, y);
  }
  keyDown(code, key, vk) {
    return this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
  }
  keyUp(code, key, vk) {
    return this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
  async key(code, key, vk) {
    await this.keyDown(code, key, vk);
    await sleep(40);
    await this.keyUp(code, key, vk);
  }
  type(text) {
    return this.send("Input.insertText", { text });
  }
  path() {
    return this.eval("location.pathname + location.search").catch(() => "");
  }
}

async function launch() {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL_FLAGS,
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
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: WATCH });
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
    const v = await fn().catch(() => undefined);
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}
const boxOf = (page, selector) =>
  page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || e.hidden || e.closest('[hidden]')) return null; const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, text: (e.textContent ?? '').trim(), disabled: !!e.disabled } : null; })()`).catch(() => null);
async function clickEl(page, selector, what = selector, timeoutMs = 10_000) {
  const b = await waitFor(`${what} ขึ้นและกดได้`, async () => {
    const x = await boxOf(page, selector);
    return x && !x.disabled ? x : undefined;
  }, timeoutMs);
  await page.click(b.x, b.y);
  return b.text;
}
async function fill(page, selector, text) {
  await clickEl(page, selector);
  await page.eval(`document.querySelector(${JSON.stringify(selector)}).select()`);
  await page.type(text);
}
const untilPath = (page, what, re, timeoutMs = 30_000) => waitFor(what, async () => (re.test(await page.path()) ? await page.path() : undefined), timeoutMs, 200);

async function register(page) {
  await page.send("Page.navigate", { url: `${CLIENT}/account.html?port=${GAME_PORT}` });
  await waitFor("หน้าบัญชีพร้อม", () => boxOf(page, "#submit"), 30_000);
  await waitFor("สคริปต์หน้าบัญชีผูกปุ่ม", () => page.eval("typeof document.querySelector('#register').onclick === 'function'"), 90_000);
  await sleep(300);
  await waitFor("แท็บสมัคร", async () => {
    if ((await page.eval("document.querySelector('#register').getAttribute('aria-selected')")) === "true") return true;
    await clickEl(page, "#register");
    await sleep(300);
    return undefined;
  }, 15_000, 300);
  await fill(page, "#username", USER);
  await fill(page, "#password", PASS);
  await fill(page, "#confirm", PASS);
  await clickEl(page, "#submit");
  await untilPath(page, "หน้าเลือกตัวละคร", /^\/characters\.html/, 30_000);
  await waitFor("ช่องตัวละครบนแท่น", () => page.eval("document.querySelectorAll('.stage-slot').length"), 90_000);
  await sleep(800);
  await clickEl(page, ".stage-enter", "ปุ่มสร้างตัวละคร");
  await waitFor("หน้าสร้างตัวละคร", () => boxOf(page, ".nm-submit"), 15_000);
  await sleep(1500);
  await fill(page, "#nm-input", NAME);
  await sleep(400);
  await clickEl(page, ".nm-submit", "ปุ่มเริ่มผจญภัย");
  return untilPath(page, "เข้าเกม", /^\/\?.*entry=1/, 30_000);
}

const KEYS = { M: ["KeyM", "m", 77], P: ["KeyP", "p", 80], W: ["KeyW", "w", 87], A: ["KeyA", "a", 65], S: ["KeyS", "s", 83], D: ["KeyD", "d", 68], ONE: ["Digit1", "1", 49], I: ["KeyI", "i", 73], K: ["KeyK", "k", 75], ESC: ["Escape", "Escape", 27] };
const pos = (page) => page.read("(() => { const p = __upclass.predicted(); return p ? { x: Math.round(p.x), y: Math.round(p.y) } : false; })()");
const tut = (page) =>
  page.read("(() => { const r = __upclass.tutorial()?.read(); const e = r?.event; return e ? { step: e.step, i: e.stepIndex, n: e.totalSteps, mark: r.mark ?? '' } : false; })()");
/** ของจริง (ฉาก) เทียบกับช่องในกระเป๋า: ชนิดและจำนวนรวม */
const truthBag = (page) =>
  page.eval("(() => { const m = {}; for (const s of __upclass.scene.bag.values()) m[s.itemTypeId] = (m[s.itemTypeId] ?? 0) + s.qty; return m; })()");
const shownBag = (page) =>
  page.eval(`(() => { const r = globalThis.__upclassHud?.v88?.(); if (!r) return null; const m = {};
    for (const s of r.slots) { const n = Number(String(s.qty).replace(/[^0-9]/g, "")) || 1; m[s.itemTypeId] = (m[s.itemTypeId] ?? 0) + n; }
    const ch = document.querySelector(".d2.v88 .v88-character");
    return { items: m, slots: r.slots.length, wallet: r.wallet, capacity: r.capacity, shown: r.shown, character: ch ? ch.innerText.replace(/\\s+/g, " ").trim().slice(0, 600) : "" }; })()`);
const shownSkills = (page) =>
  page.eval("(() => { const r = globalThis.__upclassHud?.skills?.(); return r ? { points: r.points ?? '', title: r.title ?? '', lines: JSON.stringify(r.lines ?? []), open: r.open } : null; })()");
const growth = (page) => page.eval("(() => { const g = __upclass.scene.noviceGrowth ?? __upclass.growth?.(); return g ? { statPoints: g.statPoints, skillPoints: g.skillPoints, jobId: g.jobId } : null; })()");
const anyOpen = (page) => page.eval("!!__upclass.scene.hud?.windowOpen?.()");
const sameItems = (a, b) => JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort());

const br = await launch();
const page = br.page;
const shots = [];
let exitCode = 0;
try {
  log(`window-warm-check.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · winwarm=${MODE} · ผลที่ ${OUT}`);
  const to = await register(page);
  log(`เข้าเกม ${to.replace(/slot=[^&]*/, "slot=…")}`);
  // ระหว่างจอโหลด: ภาพจอตอนหน้าต่างเปิดอยู่ใต้จอโหลด (ครั้งละหน้าต่าง)
  const taken = new Set();
  await waitFor("จอโหลดหาย", async () => {
    const s = await page.eval("(() => { const w = globalThis.__wwc; const ph = globalThis.__upclassFirstUse?.win?.phase; return { cover: !!document.querySelector('#arrival'), game: !!globalThis.__upclass?.scene, ph: ph ? ph.kind + ':' + (ph.action ?? '') : '' }; })()").catch(() => null);
    if (!s) return undefined;
    if (s.cover && s.ph.startsWith("open:") && !taken.has(s.ph)) {
      taken.add(s.ph);
      shots.push(await page.shot(`under-${s.ph.slice(5)}`));
    }
    return s.game && !s.cover ? true : undefined;
  }, 120_000, 60);
  for (const [ms, name] of [[0, "gone-0"], [300, "gone-300"], [700, "gone-1000"]]) {
    await sleep(ms);
    shots.push(await page.shot(name));
  }
  await sleep(1200);

  // w3 โฟกัสและปุ่ม (ไม่คลิกก่อน)
  const focus = await page.eval("(() => { const e = document.activeElement; if (!e || e === document.body) return { tag: 'body' }; return { tag: e.tagName.toLowerCase(), cls: String(e.className).slice(0, 60), input: e.matches('input,textarea,select,[contenteditable],[contenteditable=true]'), inWindow: !!e.closest('[role=dialog]') }; })()");
  const moves = {};
  for (const k of ["W", "D", "S", "A"]) {
    const a = await pos(page);
    await page.keyDown(...KEYS[k]);
    await sleep(350);
    const down = await page.eval(`!!__upclass.scene.keys?.${k}?.isDown`);
    await sleep(250);
    await page.keyUp(...KEYS[k]);
    await sleep(250);
    const b = await pos(page);
    moves[k] = { down, moved: a && b ? Math.round(Math.hypot(b.x - a.x, b.y - a.y)) : null };
  }
  await page.keyDown(...KEYS.ONE);
  await sleep(150);
  const oneDown = await page.eval("!!__upclass.scene.keys?.ONE?.isDown");
  await page.keyUp(...KEYS.ONE);
  const walked = Object.values(moves).filter((m) => m.down && m.moved > 4).length;
  check("w3", "จอโหลดหายแล้วกด W A S D และเลข 1 ได้ทันที (ไม่คลิกก่อน · ไม่มีช่องหรือหน้าต่างค้างโฟกัส)",
    !focus.input && !focus.inWindow && Object.values(moves).every((m) => m.down) && walked >= 3 && oneDown, { focus, moves, oneDown });

  // w4 บทสอนและป้ายแต้ม
  const t = await waitFor("บทสอน", () => tut(page), 15_000).catch(() => false);
  const g = await growth(page);
  const badges = await page.eval("globalThis.__upclassHud?.badges?.() ?? null").catch(() => null);
  const want = (n) => (n && n > 0 ? String(n) : "");
  const badgeText = badges ? JSON.stringify(badges) : "";
  check("w4", "บทสอน Novice เริ่มขั้น 1/7 · ป้ายแต้มยังตรงกับแต้มที่มี",
    t?.step === "join-guild" && t.i === 0 && t.n === 7 && (!g?.statPoints || badgeText.includes(want(g.statPoints))),
    { tutorial: t, growth: g, badges });

  // w5 เปิดจริงครั้งแรก เทียบของจริงและครั้งที่สอง
  await page.eval("globalThis.__wwc.real = true");
  const truth = await truthBag(page);
  await page.key(...KEYS.I);
  await waitFor("กระเป๋าเปิด", () => anyOpen(page), 5000).catch(() => undefined);
  await sleep(1200);
  const bag1 = await shownBag(page);
  shots.push(await page.shot("real-I-1"));
  await page.key(...KEYS.I);
  await sleep(900);
  const closedI = !(await anyOpen(page));
  await page.key(...KEYS.I);
  await sleep(1200);
  const bag2 = await shownBag(page);
  await page.key(...KEYS.I);
  await sleep(900);
  await page.key(...KEYS.K);
  await waitFor("หน้าต่างสกิลเปิด", () => anyOpen(page), 5000).catch(() => undefined);
  await sleep(1200);
  const sk1 = await shownSkills(page);
  shots.push(await page.shot("real-K-1"));
  await page.key(...KEYS.K);
  await sleep(900);
  await page.key(...KEYS.K);
  await sleep(1200);
  const sk2 = await shownSkills(page);
  await page.key(...KEYS.K);
  await sleep(600);
  // (รอบ 2) แผนที่และปาร์ตี้: เปิดจริงครั้งแรกได้ แสดงแมพที่อยู่ ปิดด้วย Esc ได้
  const mp = {};
  for (const [k, expr] of [["M", "!!__upclass.scene.worldMap?.isOpen"], ["P", "!!__upclass.scene.party?.windowOpen"]]) {
    await page.key(...KEYS[k]);
    await sleep(1000);
    const on = await page.eval(expr);
    if (k === "M") shots.push(await page.shot("real-M-1"));
    await page.key(...KEYS.ESC);
    await sleep(700);
    mp[k] = { opened: on, closed: !(await page.eval(expr)) };
  }
  check("w5", "เปิดกระเป๋าและหน้าต่างสกิลครั้งแรกจริง: ของตรงกับของจริง ตัวละครและแต้มสกิลตรงกับครั้งที่สอง",
    !!bag1 && sameItems(bag1.items, truth) && bag1.character === bag2?.character && bag1.wallet === bag2?.wallet && closedI &&
      !!sk1 && sk1.points === sk2?.points && sk1.lines === sk2?.lines && mp.M.opened && mp.M.closed && mp.P.opened && mp.P.closed,
    { truth, bag1, bagSame: bag1?.character === bag2?.character, skills1: sk1, skillsSame: sk1?.points === sk2?.points && sk1?.lines === sk2?.lines, mapParty: mp });

  // w1 w2 w6
  const w = await page.eval("globalThis.__wwc");
  const fu = await page.eval("(() => { const f = globalThis.__upclassFirstUse; return f ? { log: f.win?.log ?? null, stopped: f.win?.stopped ?? null, done: f.win?.done ?? null, stat: { done: f.stat.done, worst: f.stat.worstMs, worstKey: f.stat.worstKey } } : null; })()");
  check("w1", "ไม่มีหน้าต่างให้เห็นระหว่างเข้าเกม (เปิดใต้จอโหลดที่ทึบเท่านั้น)", w.bad.length === 0,
    { bad: w.bad, framesOpenUnderCover: w.openUnder, minCoverOpacity: w.minOpacity, coverFrames: w.coverFrames, phases: w.phases, shots });
  const early = w.sounds.filter((s) => !s.real && (s.k === "uiOpen" || s.k === "uiClose"));
  check("w2", "ไม่มีเสียงเปิด/ปิดหน้าต่างก่อนผู้เล่นกด · กดจริงมีเสียง", early.length === 0 && w.sounds.some((s) => s.real && s.k === "uiOpen"),
    { early, real: w.sounds.filter((s) => s.real).map((s) => s.k) });
  const opened = (fu?.log ?? []).filter((l) => l.opened).map((l) => l.action);
  const warmOk = MODE === "0" ? opened.length === 0 : ["bag", "skills", "map", "party", "panel", "hotbar"].every((a) => opened.includes(a)) && fu?.stopped === "" &&
    w.hotbarUnder > 0 && Array.isArray(w.ringsLate) && w.ringsLate.length === 0;
  check("w6", `ตัวเตรียม (${MODE}) ${MODE === "0" ? "ไม่เปิดหน้าต่าง" : "เปิดครบ กระเป๋า สกิล แผนที่ ปาร์ตี้ กรอบมอน แถบลัดวาดเฉพาะช่อง (ไม่มีวงค้างหลังจอโหลด)"} · ไม่มี error ในหน้าเว็บ`, warmOk && page.errors.length === 0, { warm: fu, hotbarUnder: w.hotbarUnder, ringsLate: w.ringsLate, errors: page.errors.slice(0, 5) });
} catch (err) {
  await page.shot("fail").catch(() => undefined);
  check("run", "รันจบ", false, String(err?.stack ?? err).slice(0, 500));
} finally {
  const failed = results.filter((r) => !r.ok);
  fs.writeFileSync(path.join(OUT, "window-warm-check.json"), JSON.stringify({ mode: MODE, size: SIZE, results }, null, 2));
  log(`สรุป: ผ่าน ${results.length - failed.length}/${results.length}${failed.length ? ` · ไม่ผ่าน ${failed.map((r) => r.id).join(" ")}` : ""}`);
  exitCode = failed.length ? 1 : 0;
  await closeChrome(br);
  fs.rmSync(path.join(OUT, "profile"), { recursive: true, force: true });
}
process.exit(exitCode);
