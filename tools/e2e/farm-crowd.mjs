// (G6.78 · แชมป์ 23 ธ.ค.) แมพฟาร์มในเบราว์เซอร์: มอนชุดฟาร์ม (farm-crowd.ts) วางถูกที่ ภาพหน้าจอ เฟรมเรต และเกิดใหม่ 4 วินาที
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) · ไม่ใช้บัญชี (ลิงก์ ?slot= ตรง) · เซฟทิ้งได้ · แมพละ 1 รอบ:
//   <สวิตช์แมพแบบออนไลน์> node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --start-map caravan-camp-01 \
//     --bron-level-10-for ฟาร์ม --give potion.hp-m:20
//   (สวิตช์แมพแบบออนไลน์ ทั้ง Vite และเซิร์ฟเวอร์: UPCLASS_HOLLOWWOOD UPCLASS_WEST_FIELDS UPCLASS_CARAVAN_CAMP UPCLASS_WINDMILL
//    UPCLASS_AMBER_BRIDGE UPCLASS_CRYSTAL_CAVERN = 1 · coord/amber-root-live.md)
//   node tools/e2e/farm-crowd.mjs --client http://localhost:5231 --port 2735 --map caravan-camp-01 --out <โฟลเดอร์> [--http-errors]
// ตรวจ:
//   f1. เข้าแมพที่สั่ง จอโหลดหาย
//   f2. มอนทุกตัวที่ยังไม่ตาย จุดกลางตัวไม่อยู่ในของชน (ต้นไม้ หน้าผา ของประกอบ) ตามผังชนของเกม · ตรวจ 3 ครั้ง (ตอนเข้า ข้างฝูง ขอบแมพ)
//   f3. เดินไปข้างฝูงที่แน่นที่สุด ภาพ f3-crowd · เฟรมเรต 3 วินาที
//   f4. เดินไปใกล้ขอบแมพที่ใกล้สุด ภาพ f4-edge · เฟรมเรต 3 วินาที
//   f5. ตีมอนเลเวลต่ำสุดที่ใกล้สุดจนตาย: กลับมาภายใน 3.5–6.5 วินาที (เกิดใหม่ 4 วินาที) และไม่โผล่ทับผู้เล่น (ห่างอย่างน้อย 80 px)
//   f9. ไม่มี error ในหน้าเว็บ · f9h (--http-errors) ไม่มีไฟล์หาย
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5231").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2735"));
const MAP = opt("map", "caravan-camp-01");
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-farm-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097];
if (FORBIDDEN.includes(GAME_PORT) || FORBIDDEN.includes(Number(new URL(CLIENT).port))) {
  console.error(`ห้ามใช้พอร์ต ${FORBIDDEN.join(" ")}`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });
const HTTP_ERRORS = args.includes("--http-errors");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..").replace(/\\/g, "/");
const RUN = String(Date.now()).slice(-5);
const NAME = `ฟาร์ม${RUN}`;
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

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    /** (G18.72 --http-errors) คำขอที่ตอบ ≥ 400 หรือล้ม · ทั้งหน้าและ worker */
    this.http = [];
    this.requests = new Map();
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (HTTP_ERRORS) this.watchHttp(msg);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}, timeoutMs = 20_000, sessionId = undefined) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify(sessionId ? { id: i, method, params, sessionId } : { id: i, method, params }));
    });
  }
  /** (G18.72) บันทึกคำขอที่ตอบ ≥ 400 หรือล้ม · worker (ตัวโหลดภาพแผนที่) ต่อผ่าน Target.setAutoAttach แบบ flatten */
  watchHttp(msg) {
    const where = msg.sessionId ? "worker" : "page";
    const key = `${msg.sessionId ?? ""}|${msg.params?.requestId}`;
    if (msg.method === "Target.attachedToTarget" && /worker/.test(msg.params.targetInfo.type)) {
      this.send("Network.enable", {}, 20_000, msg.params.sessionId).catch(() => {});
    } else if (msg.method === "Network.requestWillBeSent") {
      this.requests.set(key, msg.params.request.url);
    } else if (msg.method === "Network.responseReceived" && msg.params.response.status >= 400) {
      this.http.push({ at: Math.round((Date.now() - T0) / 1000), where, status: msg.params.response.status, url: msg.params.response.url });
    } else if (msg.method === "Network.loadingFailed" && !msg.params.canceled) {
      this.http.push({ at: Math.round((Date.now() - T0) / 1000), where, status: msg.params.errorText, url: this.requests.get(key) ?? "?" });
    }
    if (msg.method === "Network.loadingFinished" || msg.method === "Network.loadingFailed") this.requests.delete(key);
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
    const file = path.join(OUT, `${name}-${SIZE}.png`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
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
  async key(code, key, vk) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(40);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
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
  if (HTTP_ERRORS) {
    await page.send("Network.enable");
    await page.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
  }
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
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

const me = (page) => page.read("__upclass.predicted() ?? false");
/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน · สคริปต์นี้ไม่ได้ทดสอบหน้านั้น: กดยืนยันชื่อจาก ?name= ทันที (แบบ bag-hover.mjs) */
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;
async function walk(page, x, y, timeoutMs = 40_000) {
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return "no-route";
  const rec = await waitFor(`เดินถึง (${Math.round(x)}, ${Math.round(y)})`, () =>
    page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 150).catch(() => ({ stop: "timeout" }));
  await sleep(200);
  return rec.stop;
}
const screenOf = (page, x, y) =>
  page.eval(`(() => { const sc = __upclass.scene; const cam = sc.cameras.main; const cv = sc.game.canvas; const r = cv.getBoundingClientRect(); const k = r.width / cv.width;
    return { x: r.left + (${x} - cam.worldView.x) * cam.zoom * k, y: r.top + (${y} - cam.worldView.y) * cam.zoom * k }; })()`);
const monster = (page, id) => page.read(`(() => { const m = __upclass.scene.link.state.monsters.get(${JSON.stringify(id)});
  return m ? { x: Math.round(m.x), y: Math.round(m.y), hp: m.hp, mode: m.mode } : false; })()`);
/** มอนที่ยังไม่ตายทุกตัว และตัวที่จุดกลางอยู่ในของชนตามผังชนของเกม (Vite dev: โหลดโมดูลผังชนของหน้าเว็บ) */
const placement = (page) => page.eval(`(async () => {
  const mc = await import("/src/logic/map-collision.ts");
  const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const st = __upclass.scene.link.state; const id = __upclass.scene.mapId; const layout = mc.layoutFor(id);
  const world = mc.collisionFor(id, { width: layout?.width ?? 1, height: layout?.height ?? 1 });
  const alive = []; st.monsters.forEach((m, k) => { if (m.hp > 0 && m.mode !== "dead") alive.push({ id: k, x: Math.round(m.x), y: Math.round(m.y), typeId: m.typeId, level: m.level }); });
  const blocked = alive.filter((m) => col.isBlocked(world, m.x, m.y, 6));
  return { map: id, width: layout?.width, height: layout?.height, alive: alive.length, blocked, mons: alive }; })()`);
const fps = (page) => page.eval(`new Promise((res) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else res(Math.round(n / ((performance.now() - t0) / 1000))); }; requestAnimationFrame(tick); })`);
const walkable = (page, x, y) => page.eval(`(async () => { const mc = await import("/src/logic/map-collision.ts"); const col = await import("/@fs/${ROOT}/packages/shared/src/rules/collision.ts");
  const id = __upclass.scene.mapId; const l = mc.layoutFor(id); return !col.isBlocked(mc.collisionFor(id, { width: l.width, height: l.height }), ${x}, ${y}, 24); })()`);

/** ตีมอนตัวนี้จนตาย: เดินเข้าใกล้ แล้วกดเมาส์ซ้ายค้างที่ตัวมัน (ตามตัวที่ขยับ) · คืนเวลาที่ตาย (ms ของเครื่องนี้) */
async function killOne(page, id, limitMs = 70_000) {
  let pressed = false;
  const end = Date.now() + limitMs;
  try {
    while (Date.now() < end) {
      const m = await monster(page, id);
      if (!m || m.hp <= 0 || m.mode === "dead") return Date.now();
      const mine = await me(page);
      if (mine && Math.hypot(m.x - mine.x, m.y - mine.y) > 110) {
        if (pressed) await page.mouse("mouseReleased", 0, 0), (pressed = false);
        await walk(page, m.x - 45, m.y + 10, 10_000);
        continue;
      }
      const at = await screenOf(page, m.x, m.y);
      if (!pressed) {
        await page.mouse("mouseMoved", at.x, at.y);
        await page.mouse("mousePressed", at.x, at.y, 1);
        pressed = true;
      } else await page.mouse("mouseMoved", at.x, at.y, 1);
      await sleep(120);
    }
  } finally {
    if (pressed) await page.mouse("mouseReleased", W / 2, H / 2).catch(() => {});
  }
  return 0;
}

const br = await launch();
const page = br.page;
const blockedSeen = [];
try {
  log(`farm-crowd.mjs · ${MAP} · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ชื่อ ${NAME} · ผลที่ ${OUT}`);
  // f1
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  await page.send("Page.navigate", { url: `${CLIENT}/?slot=farm${RUN}&name=${encodeURIComponent(NAME)}&mute=1&port=${GAME_PORT}` });
  const entered = await waitFor("เข้าแมพ", async () => {
    const v = await page.read("(() => { const sc = __upclass?.scene; return sc && sc.link.status === 'connected' && sc.mapId && __upclass.predicted() ? { map: sc.mapId } : false; })()");
    const clear = await page.eval('document.querySelector(".map-cover:not([hidden])") === null && !document.querySelector("#arrival")').catch(() => false);
    return v && clear ? v : undefined;
  }, 240_000, 500).catch((e) => ({ error: e.message }));
  await sleep(2500);
  await page.shot("f1-enter");
  check("f1", `เข้าแมพ ${MAP} จอโหลดหาย`, entered.map === MAP, entered);
  if (entered.map !== MAP) throw new Error("ไม่ได้อยู่ในแมพที่สั่ง");

  // f2 (ครั้งที่ 1)
  let p0 = await placement(page);
  blockedSeen.push(...p0.blocked.map((b) => ({ at: "enter", ...b })));
  log(`มอน ${p0.alive} ตัว · ขนาดแมพ ${p0.width}×${p0.height} · อยู่ในของชน ${p0.blocked.length}`);

  // f3 ข้างฝูงที่แน่นที่สุด
  {
    const start = await me(page);
    const dense = p0.mons.map((m) => ({ ...m, n: p0.mons.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) < 500).length })).sort((a, b) => b.n - a.n)[0];
    // ยืนห่างกลางฝูง 320 px ทางฝั่งที่เดินมา (จุดที่เดินได้)
    let stand = null;
    for (const r of [320, 400, 480, 240]) {
      const dx = start.x - dense.x, dy = start.y - dense.y, k = Math.hypot(dx, dy) || 1;
      const p = { x: Math.round(dense.x + (dx / k) * r), y: Math.round(dense.y + (dy / k) * r) };
      if (await walkable(page, p.x, p.y)) { stand = p; break; }
    }
    const stop = stand ? await walk(page, stand.x, stand.y, 60_000) : "no-spot";
    await sleep(1500);
    const rate = await fps(page);
    await page.shot("f3-crowd");
    const p = await placement(page);
    blockedSeen.push(...p.blocked.map((b) => ({ at: "crowd", ...b })));
    const near = p.mons.filter((m) => Math.hypot(m.x - dense.x, m.y - dense.y) < 600).length;
    check("f3", "ข้างฝูงที่แน่นที่สุด: ภาพ f3-crowd · เฟรมเรต", stop !== "no-route" && rate > 0, { crowd: { x: dense.x, y: dense.y, n: dense.n }, stand, stop, fps: rate, monstersWithin600: near, me: await me(page).then((m) => m && { x: Math.round(m.x), y: Math.round(m.y) }) });
  }

  // f4 ใกล้ขอบแมพที่ใกล้สุด
  {
    const m0 = await me(page);
    // ขอบแมพมักเป็นต้นไม้หรือหน้าผา: ไล่จากขอบเข้ามาทีละ 80 px (ถึง 900) หาจุดที่เดินได้จุดแรก ใกล้ขอบที่สุด
    const sides = [{ side: "left", d: m0.x }, { side: "right", d: p0.width - m0.x }, { side: "top", d: m0.y }, { side: "bottom", d: p0.height - m0.y }].sort((a, b) => a.d - b.d);
    let pick = null;
    for (const { side } of sides) {
      for (let inset = 120; inset <= 900 && !pick; inset += 80) {
        for (const off of [0, 160, -160, 320, -320, 480, -480]) {
          const p = side === "left" ? { x: inset, y: Math.round(m0.y + off) } : side === "right" ? { x: p0.width - inset, y: Math.round(m0.y + off) }
            : side === "top" ? { x: Math.round(m0.x + off), y: inset } : { x: Math.round(m0.x + off), y: p0.height - inset };
          if (await walkable(page, p.x, p.y)) { pick = { ...p, side, inset }; break; }
        }
      }
      if (pick) break;
    }
    const stop = pick ? await walk(page, pick.x, pick.y, 60_000) : "no-spot";
    await sleep(1500);
    const rate = await fps(page);
    await page.shot("f4-edge");
    const p = await placement(page);
    blockedSeen.push(...p.blocked.map((b) => ({ at: "edge", ...b })));
    const at = await me(page);
    check("f4", "ใกล้ขอบแมพ: ภาพ f4-edge · เฟรมเรต", !!pick && stop !== "no-route" && rate > 0, { pick, stop, fps: rate, me: at && { x: Math.round(at.x), y: Math.round(at.y) } });
  }
  check("f2", "มอนไม่อยู่ในต้นไม้ หน้าผา หรือของประกอบ (จุดกลางตัวไม่อยู่ในของชน ตรวจ 3 ครั้ง)", blockedSeen.length === 0, { alive: p0.alive, blocked: blockedSeen.slice(0, 8) });

  // f5 เกิดใหม่
  {
    const mine = await me(page);
    const st = await placement(page);
    const low = Math.min(...st.mons.map((m) => m.level ?? 99));
    const target = st.mons.filter((m) => (m.level ?? 99) === low).sort((a, b) => Math.hypot(a.x - mine.x, a.y - mine.y) - Math.hypot(b.x - mine.x, b.y - mine.y))[0];
    const detail = { target };
    let ok = false;
    try {
      const deadAt = await killOne(page, target.id);
      if (!deadAt) throw new Error("ฆ่าไม่ได้ภายใน 70 วินาที");
      const back = await waitFor("เกิดใหม่", async () => {
        const m = await monster(page, target.id);
        return m && m.hp > 0 && m.mode !== "dead" ? m : undefined;
      }, 20_000, 100);
      const after = Date.now() - deadAt;
      const p = await me(page);
      detail.respawnMs = after;
      detail.at = { x: back.x, y: back.y };
      detail.fromPlayer = p ? Math.round(Math.hypot(back.x - p.x, back.y - p.y)) : null;
      detail.playerHp = await page.read("(() => { const l = __upclass.scene.link; return l.state.players.get(l.sessionId)?.hp; })()");
      await sleep(500);
      await page.shot("f5-respawn");
      ok = after >= 3500 && after <= 6500 && (detail.fromPlayer ?? 0) >= 80;
    } catch (err) {
      detail.error = String(err?.message ?? err);
      await page.shot("f5-fail");
    }
    check("f5", "ฆ่าแล้วเกิดใหม่ราว 4 วินาที (3.5–6.5) ไม่โผล่ทับผู้เล่น (≥ 80 px)", ok, detail);
  }

  check("f9", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
  if (HTTP_ERRORS) {
    const origin = new URL(CLIENT).origin;
    const files = page.http.filter((h) => { try { return new URL(h.url).origin === origin; } catch { return false; } });
    fs.writeFileSync(path.join(OUT, "http-errors.json"), JSON.stringify({ files, other: page.http.filter((h) => !files.includes(h)) }, null, 2));
    check("f9h", "ไม่มีไฟล์หาย", files.length === 0, files.length ? files.slice(0, 5).map((h) => `${h.status} ${h.where} ${h.url}`).join(" | ") : "ไม่มี");
  }
} catch (err) {
  await page.shot("fail").catch(() => undefined);
  check("fx", "สคริปต์หยุดกลางทาง", false, String(err?.message ?? err));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
