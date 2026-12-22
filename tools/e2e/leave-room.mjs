// (G18.30 G18.11 แชมป์ 22 ธ.ค.) เข้า-ออกเกมให้สะอาด · ใช้กับ tools/e2e/test-server.mts --start-map town-01
//   node tools/e2e/leave-room.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์>
// 1. ผู้เล่น 2 คนในเมือง ก ไปหน้าอื่น (pagehide) → ข ไม่เห็น ก ภายในไม่กี่วินาที (เดิมยืนค้าง 30–90 วินาที)
// 2. ข รีโหลด → กลับมาตัวเดิม (รหัสห้องเดิม) แมพเดิม ที่เดิม HP เดิม
// 3. ข เดินเข้าประตูเมืองโดยกด W ค้าง แล้วกด D ใหม่ระหว่างจอเปลี่ยนแมพยังบัง → ถึงทุ่งแล้วไม่ไหล
// Chrome ไม่มีหน้าจอ 2 ตัว (โปรไฟล์ทิ้งได้คนละตัว = ผู้เล่นคนละคน) คุยผ่าน DevTools · เสียงปิด (--mute-audio และ ?mute=1)
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const opt = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5231");
const PORT = Number(opt("port", "2735"));
const OUT = path.resolve(opt("out", "leave-room-out"));
const BOOT_MS = Number(opt("boot-timeout", "300")) * 1000;
const [W, H] = opt("size", "1366x768").split("x").map(Number);
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s] ${s}`);
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${name} · ${detail}`);
};
const RUN = String(Date.now()).slice(-5);
const gameUrl = (name) => `${CLIENT}/?${new URLSearchParams({ name, mute: "1", port: String(PORT) })}`;
const AUTO_NAME_JS = `setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150);`;

function findChrome() {
  return [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].find((p) => p && fs.existsSync(p));
}
const freePort = () =>
  new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

class Page {
  constructor(label, ws) {
    Object.assign(this, { label, ws, id: 0, pending: new Map(), errors: [] });
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 30_000);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${this.label}: ${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${this.label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result?.value;
  }
  key(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };
    return this.send("Input.dispatchKeyEvent", { type, code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] });
  }
  async rightClick(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", buttons: 2, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", buttons: 0, clickCount: 1 });
  }
  async waitFor(what, expr, ms = BOOT_MS) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await this.eval(expr).catch(() => false)) return true;
      await sleep(150);
    }
    throw new Error(`${this.label}: รอไม่ครบเวลา: ${what}`);
  }
  async shot(name) {
    const r = await this.send("Page.captureScreenshot", { format: "jpeg", quality: 80 }).catch(() => undefined);
    if (r) fs.writeFileSync(path.join(OUT, `${name}-${this.label}.jpg`), Buffer.from(r.data, "base64"));
  }
}

const chromes = [];
async function launch(label) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", "--no-proxy-server", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, `profile-${label}`)}`,
    `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  chromes.push(proc);
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => undefined);
  }
  if (!target) throw new Error(`เปิด Chrome ${label} ไม่ได้`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => (ws.addEventListener("open", res, { once: true }), ws.addEventListener("error", rej, { once: true })));
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  return page;
}

const READY = `globalThis.__upclass?.scene?.link?.status === "connected" && !document.querySelector("#arrival")`;
const ME = `(() => { const sc = globalThis.__upclass?.scene; const link = sc?.link; const sid = link?.sessionId; const st = link?.state;
  const p = sid ? st?.players?.get(sid) : undefined; const pr = globalThis.__upclass?.predicted?.();
  return { sid, status: link?.status, map: st?.mapId, hp: p?.hp, x: pr ? Math.round(pr.x) : undefined, y: pr ? Math.round(pr.y) : undefined, others: sc ? [...sc.others.keys()] : [] }; })()`;
const me = (page) => page.eval(ME);

async function enter(label, name) {
  const page = await launch(label);
  const t = Date.now();
  await page.send("Page.navigate", { url: gameUrl(name) });
  await page.waitFor("เข้าเกม", READY);
  log(`${label} เข้าเกมใน ${((Date.now() - t) / 1000).toFixed(1)} วินาที`);
  return page;
}

try {
  const A = await enter("a", `ออกก${RUN}`);
  const B = await enter("b", `ออกข${RUN}`);
  const a0 = await me(A);
  await B.waitFor("ข เห็น ก", `globalThis.__upclass.scene.others.has(${JSON.stringify(a0.sid)})`, 15_000).catch(() => undefined);
  const sawA = (await me(B)).others.includes(a0.sid);
  await B.shot("1-before");

  // 1. ก ไปหน้าอื่น: pagehide → closingPage · ข ต้องไม่เห็น ก ภายในไม่กี่วินาที
  const left = Date.now();
  await A.send("Page.navigate", { url: "about:blank" });
  let goneMs = -1;
  while (Date.now() - left < 20_000) {
    if (!(await me(B)).others.includes(a0.sid)) {
      goneMs = Date.now() - left;
      break;
    }
    await sleep(100);
  }
  await B.shot("1-after");
  check("1. ก ปิดหน้า ข เห็นตัวหายเร็ว", sawA && goneMs >= 0 && goneMs <= 3_000, `ข เห็น ก ก่อนออก ${sawA} · หายใน ${goneMs} ms (ต้อง ≤ 3000 · เดิม 30–90 วินาที)`);

  // 2. ข รีโหลด: ตัวเดิม แมพเดิม ที่เดิม HP เดิม
  await B.key("keyDown", "KeyD");
  await sleep(600);
  await B.key("keyUp", "KeyD");
  await sleep(700);
  const b0 = await me(B);
  const reloadAt = Date.now();
  await B.send("Page.reload");
  await sleep(500);
  await B.waitFor("กลับเข้าเกมหลังรีโหลด", READY);
  await sleep(500);
  const b1 = await me(B);
  const off = Math.hypot(b1.x - b0.x, b1.y - b0.y);
  check("2. ข รีโหลดกลับมาที่เดิม", b1.sid === b0.sid && b1.map === b0.map && b1.hp === b0.hp && off <= 8,
    `รหัสห้อง ${b0.sid === b1.sid ? "เดิม" : "ใหม่"} · แมพ ${b0.map}→${b1.map} · HP ${b0.hp}→${b1.hp} · (${b0.x},${b0.y})→(${b1.x},${b1.y}) ห่าง ${off.toFixed(0)} px · ใช้ ${((Date.now() - reloadAt) / 1000).toFixed(1)} วินาที`);

  // 3. คลิกขวาเดินไปใต้ประตูทุ่ง (6060,550) แล้วกด W ค้างเข้าประตู · ได้ตั๋วแล้วปล่อย W กด D ค้างขณะจอยังบัง
  const below = { x: 6060, y: 700 };
  const walkStart = Date.now();
  for (let i = 0; i < 60; i++) {
    const p = await me(B);
    if (p.map !== "town-01" || Math.hypot(p.x - below.x, p.y - below.y) < 40) break;
    const s = await B.eval(`globalThis.__upclass.screenOf(${below.x}, ${below.y})`);
    await B.rightClick(Math.max(80, Math.min(W - 80, s.x)), Math.max(80, Math.min(H - 80, s.y)));
    await sleep(800);
  }
  const atGate = await me(B);
  log(`ข อยู่ที่ (${atGate.x},${atGate.y}) แมพ ${atGate.map} หลังเดิน ${((Date.now() - walkStart) / 1000).toFixed(1)} วินาที`);
  const before = await B.eval("globalThis.__upclass.scene.transferLog.length");
  await B.key("keyDown", "KeyW");
  await B.waitFor("ได้ตั๋วย้ายแมพ", `globalThis.__upclass.scene.transferLog.length > ${before}`, 15_000).catch(() => undefined);
  await B.key("keyUp", "KeyW");
  await B.key("keyDown", "KeyD");
  const underCard = await B.eval("!!globalThis.__upclass.town.transferScreen()?.shown");
  await B.waitFor("ถึงทุ่ง", "globalThis.__upclass.scene.transferLog.at(-1)?.arrivedAt !== undefined", 20_000).catch(() => undefined);
  await B.waitFor("จอเปลี่ยนแมพหาย", "!globalThis.__upclass.town.transferScreen()?.shown", 5_000).catch(() => undefined);
  const arrived = await me(B);
  await sleep(1_000);
  const held = await me(B);
  await B.key("keyUp", "KeyD");
  const slid = Math.hypot(held.x - arrived.x, held.y - arrived.y);
  await sleep(200);
  await B.key("keyDown", "KeyD");
  await sleep(500);
  await B.key("keyUp", "KeyD");
  const fresh = await me(B);
  const moved = Math.hypot(fresh.x - held.x, fresh.y - held.y);
  await B.shot("3-meadow");
  check("3. กด D ใหม่ระหว่างจอเปลี่ยนแมพ ถึงทุ่งแล้วไม่ไหล", arrived.map === "meadow-01" && underCard && slid <= 2 && moved > 20,
    `แมพ ${arrived.map} · กด D ตอนจอยังบัง ${underCard} · ค้าง D 1 วินาทีหลังจอหาย ขยับ ${slid.toFixed(0)} px (ต้อง ≤ 2) · ปล่อยแล้วกด D ใหม่เดิน ${moved.toFixed(0)} px`);

  const errors = [...A.errors, ...B.errors];
  check("4. ไม่มี error ในหน้าเกม", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "ไม่มี");
} catch (err) {
  check("สคริปต์ทำงานจบ", false, err.message);
} finally {
  for (const p of chromes) {
    try {
      if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(p.pid), "/T", "/F"], { stdio: "ignore" });
      else p.kill("SIGKILL");
    } catch {}
  }
  const pass = results.filter((r) => r.ok).length;
  log(`สรุป ผ่าน ${pass}/${results.length}`);
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
  process.exitCode = pass === 4 && results.length === 4 ? 0 : 1;
}
