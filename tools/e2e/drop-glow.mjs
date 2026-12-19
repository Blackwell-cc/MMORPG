// (แชมป์ G7.74 · 19 ธ.ค. 2026) แสงของตกตามเกรด (G7.44): ตรวจภาพในเบราว์เซอร์จริง 1 หน้าต่าง เงียบ เซฟทิ้งได้ · ใช้เฉพาะ vite dev (ต้องมี __upclass)
// วางของตก 4 เกรด (ธรรมดา เขียว ฟ้า ม่วง) ข้างตัวผู้เล่นด้วยตัววาดของเกม (__upclass.scene.world.createDrop) ฝั่งไคลเอนต์อย่างเดียว ไม่ผ่านเซิร์ฟเวอร์
// g1 ระหว่างตก (0.3 วิ) · g2 ลำแสงพุ่ง (0.75 วิ) · g3 วางนิ่ง (3 วิ): เก็บภาพเต็มจอและภาพตัดรายเกรด
// g4 ลดเอฟเฟกต์ (prefers-reduced-motion จำลองด้วย CDP): ลำแสงนิ่งที่ความสูงพัก ไม่มีประกาย
// g5 ของตก 60 ชิ้น (ทุกเกรด) เทียบ 60 ชิ้นธรรมดา: เวลาต่อเฟรม (ค่าเฉลี่ย p95) ในเบราว์เซอร์แบบไม่มีจอ
// x  ไม่มี error ในหน้าเว็บ
//
//   node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้>
//   vite dev ที่พอร์ตของตัวเอง แล้ว node tools/e2e/drop-glow.mjs --client http://localhost:5231 --port 2735 --size 1366x768 --out <โฟลเดอร์>
// Chrome เปิดแบบ --mute-audio และที่อยู่เกมมี mute=1 เสมอ (กติกาเจ้าของ)
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";


const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2801"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const BOOT_MS = Number(opt("boot-timeout", "150")) * 1000;
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"], auto: [] }[GL] ?? [];
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-drop-glow-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `แสงก-${RUN}` };
if (GAME_PORT === 2567 || /:5173$/.test(CLIENT)) {
  console.error("พอร์ต 2567/5173 เป็นของเจ้าของ ใช้พอร์ตทดสอบอื่น");
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ]
    .filter(Boolean)
    .find((p) => fs.existsSync(p));
}

/** vite บน Windows ฟังเฉพาะ [::1] (localhost แบบ IPv6) · เซิร์ฟเวอร์เกมฟังทุกที่อยู่ จึงลองทั้งสองแบบ */
async function portOpen(port) {
  return (await portOpenAt(port, "127.0.0.1")) || (await portOpenAt(port, "::1"));
}

function portOpenAt(port, host) {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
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

// ---------- Chrome + DevTools protocol (แบบเดียวกับ two-players.mjs ย่อเหลือที่ใช้) ----------
class Page {
  constructor(label, ws) {
    this.label = label;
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

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 20_000);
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

  async view() {
    for (let i = 0; i < 5; i++) {
      const v = await this.eval("globalThis.__upclass ? globalThis.__upclass.view() : undefined").catch(() => undefined);
      if (v) return v;
      await sleep(100);
    }
    return undefined;
  }

  party() {
    return this.eval("globalThis.__upclass?.party?.debug() ?? null").catch(() => null);
  }

  keyEvent(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, Escape: 27 };
    const key = code === "Escape" ? "Escape" : code.slice(3).toLowerCase();
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  async key(code, ms = 80) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  async click(x, y, button = "left") {
    const buttons = button === "left" ? 1 : 2;
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button, buttons, clickCount: 1 });
    await sleep(40);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button, buttons: 0, clickCount: 1 });
  }

  /** จุดกลางของปุ่มที่มองเห็น (selector + ข้อความที่มี) · ไม่พบ = undefined */
  where(selector, text) {
    return this.eval(`(() => {
      const want = ${JSON.stringify(text ?? "")};
      for (const el of document.querySelectorAll(${JSON.stringify(selector)})) {
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2 || el.closest("[hidden]")) continue;
        if (want && !(el.textContent || el.getAttribute("aria-label") || "").includes(want)) continue;
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      return null;
    })()`);
  }

  /** กดปุ่มจริงด้วยเมาส์ · รอปุ่มขึ้นจอสูงสุด timeoutMs */
  async press(selector, text, timeoutMs = 6_000) {
    const p = await waitFor(`${this.label} ปุ่ม ${selector} ${text ?? ""}`, () => this.where(selector, text), timeoutMs, 150);
    await this.click(p.x, p.y);
    return p;
  }

  async type(text) {
    await this.send("Input.insertText", { text });
  }

  async shot(name) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      shots.push(file);
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

async function launch(label, chrome) {
  const debugPort = await freePort();
  const profile = path.join(OUT, `profile-${label}`);
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${profile}`,
      `--window-size=${W},${H}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--hide-scrollbars",
      ...GL_FLAGS,
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch {
      /* ยังไม่พร้อม */
    }
  }
  if (!target) throw new Error(`เปิด Chrome (${label}) ไม่ได้`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  return { page, proc, exited: new Promise((resolve) => proc.once("exit", resolve)) };
}

/**
 * (G1.2 ตั้งชื่อตอนเข้าเกมครั้งแรก อยู่ใน main ตั้งแต่ 56ac56c) ตัวละครใหม่ทุกตัวเจอหน้าตั้งชื่อคลุมเกม
 * เทสต์นี้ไม่ได้ทดสอบหน้านั้น (ดู tools/e2e/name-first-login.mjs): กดยืนยันชื่อที่เติมไว้ (ชื่อจาก ?name=) ทันทีที่หน้าขึ้น แบบ town.mjs
 * ชื่อซ้ำ (ไม่ควรเกิด ชื่อมีเลขรอบ) = เติมเลขท้ายแล้วกดใหม่ · เซิร์ฟเวอร์ที่ยังไม่มี G1.2 ไม่ส่ง หน้าไม่ขึ้น ตัวนี้ไม่ทำอะไร
 */
const AUTO_NAME_JS = `(() => { globalThis.__e2eAutoNamed = 0; setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); globalThis.__e2eAutoNamed += 1; } catch {} }, 150); })()`;

function gameUrl(label, map) {
  const q = new URLSearchParams({ slot: `glow-${label}-${RUN}`, name: NAMES[label], mute: "1", port: String(GAME_PORT) });
  if (map) q.set("map", map);
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 200) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

async function open(page, map) {
  await page.send("Page.navigate", { url: gameUrl(page.label, map) });
  await waitFor(`${page.label} หน้าเว็บโหลดเสร็จ`, () => page.eval("!!globalThis.__upclass?.link").catch(() => false), BOOT_MS, 300);
  await waitFor(`${page.label} เข้าห้อง`, async () => {
    const v = await page.view();
    return v?.status === "connected" && v.players.some((p) => p.self) && (!map || v.mapId === map);
  }, 45_000, 300);
  // หน้าตั้งชื่อ (G1.2) ปิดแล้ว: ไม่มีหน้า (hidden) หรือตั้งเสร็จ (done) · ระหว่างนั้นหน้าคลุมเกม กดอะไรไม่ได้
  await waitFor(`${page.label} ผ่านหน้าตั้งชื่อ`, async () => {
    const phase = await page.eval("globalThis.__upclass?.naming?.()?.flow.phase ?? 'hidden'").catch(() => "hidden");
    return phase === "hidden" || phase === "done";
  }, 20_000, 200);
}


const me = (v) => v?.players.find((p) => p.self);
const results = [];
const shots = [];
const numbers = {};
function record(no, name, pass, detail) {
  results.push({ no, name, pass: !!pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} · ${no}. ${name} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
}
async function check(no, name, fn) {
  try {
    const r = await fn();
    record(no, name, r.pass, r.detail);
  } catch (err) {
    record(no, name, false, `ผิดพลาด: ${err.message}`);
  }
}

// ธรรมดา เขียว ฟ้า ม่วง (เกรดจาก shared/data/items.ts G7.45)
const GRADES = [
  ["common", "herb.hibiscus"],
  ["uncommon", "meadow.dew"],
  ["rare", "meadow.clover"],
  ["epic", "ring.amber"],
];

/** วางของตกด้วยตัววาดของเกม (ไม่ผ่านเซิร์ฟเวอร์) เป็นแถวใต้ตัวผู้เล่น · คืนตำแหน่งบนจอ */
const spawnJs = (items, tag, cols = items.length, gap = 150) => `(() => {
  const s = __upclass.scene, w = s.world, cam = s.cameras.main;
  const self = __upclass.view().players.find((p) => p.self);
  const items = ${JSON.stringify(items)};
  globalThis.__glowDrops = globalThis.__glowDrops || [];
  return items.map((itemTypeId, i) => {
    const c = i % ${cols}, r = Math.floor(i / ${cols});
    const x = self.x + (c - (${cols} - 1) / 2) * ${gap}, y = self.y + 130 + r * 70;
    const id = "${tag}-" + i;
    const sp = w.createDrop({ id, itemTypeId, qty: 1 });
    sp.setPosition(x, y);
    globalThis.__glowDrops.push(sp);
    return { id, itemTypeId, tier: w.drops.get(id)?.tier, screen: { x: (x - cam.worldView.x) * cam.zoom, y: (y - cam.worldView.y) * cam.zoom }, zoom: cam.zoom };
  });
})()`;
const CLEAR_JS = `(() => { for (const sp of globalThis.__glowDrops || []) sp.destroy(); globalThis.__glowDrops = []; return __upclass.scene.world.drops.size; })()`;
const ageJs = (id) => `(() => { const d = __upclass.scene.world.drops.get(${JSON.stringify(id)}); return d ? Math.round((performance.now() / 1000 - d.bornAt) * 100) / 100 : null; })()`;
/** เวลาต่อเฟรมจาก requestAnimationFrame ช่วงหนึ่ง */
const frameJs = (ms) => `new Promise((done) => {
  const t = []; let last = performance.now(); const end = last + ${ms};
  const step = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(step); else {
    t.shift(); const s = [...t].sort((a, b) => a - b); const avg = t.reduce((a, b) => a + b, 0) / t.length;
    done({ frames: t.length, avgMs: Math.round(avg * 100) / 100, p95Ms: Math.round(s[Math.floor(s.length * 0.95)] * 100) / 100, maxMs: Math.round(s[s.length - 1] * 100) / 100 });
  } };
  requestAnimationFrame(step);
})`;

async function crops(page, spots, name) {
  const files = [];
  for (const [i, s] of spots.entries()) {
    try {
      const clip = { x: Math.max(0, s.screen.x - 95), y: Math.max(0, s.screen.y - 300), width: 190, height: 360, scale: 1 };
      const r = await page.send("Page.captureScreenshot", { format: "png", clip });
      const file = path.join(OUT, `${name}-${i}-${GRADES[i % GRADES.length][0]}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      files.push(file);
    } catch (err) {
      log(`ตัดภาพ ${name} ${i} ไม่ได้: ${err.message}`);
    }
  }
  return files;
}

async function phaseShots(page, tag, waits) {
  const spots = await page.eval(spawnJs(GRADES.map((g) => g[1]), tag));
  const out = { tiers: spots.map((s) => s.tier) };
  const t0 = Date.now();
  for (const [label, at] of waits) {
    const wait = at - (Date.now() - t0);
    if (wait > 0) await sleep(wait);
    out[label] = await page.eval(ageJs(spots[3].id));
    await page.shot(`${tag}-${label}`);
    await crops(page, spots, `${tag}-${label}`);
  }
  return { spots, out };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome");
    process.exit(2);
  }
  const clientPort = Number(new URL(CLIENT).port || 80);
  if (!(await portOpen(GAME_PORT)) || !(await portOpen(clientPort))) {
    console.error(`ไม่มีเซิร์ฟเวอร์ทดสอบที่ ${GAME_PORT} หรือหน้าเว็บที่ ${CLIENT}`);
    process.exit(2);
  }
  log(`client ${CLIENT} game port ${GAME_PORT} out ${OUT}`);
  const browsers = [];
  try {
    browsers.push(await launch("a", chrome));
    const a = browsers[0].page;
    await open(a);
    await sleep(4000);

    await check("g1-3", "ของตก 4 เกรดข้างตัว: ระดับแสง 0 1 2 3 · ภาพระหว่างตก ลำแสงพุ่ง และวางนิ่ง", async () => {
      const { spots, out } = await phaseShots(a, "glow", [["falling", 250], ["burst", 760], ["rest", 3200]]);
      numbers.normal = out;
      return { pass: JSON.stringify(out.tiers) === "[0,1,2,3]" && out.falling < 0.58 && out.burst >= 0.58 && out.rest > 2, detail: { ...out, zoom: spots[0].zoom } };
    });

    await check("g4", "ลดเอฟเฟกต์ (prefers-reduced-motion): ลำแสงนิ่ง ไม่มีประกาย · โค้ดอ่านค่าทุกเฟรม", async () => {
      await a.eval(CLEAR_JS);
      await a.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      const reduced = await a.eval(`matchMedia("(prefers-reduced-motion: reduce)").matches`);
      const { out } = await phaseShots(a, "calm", [["burst", 760], ["rest", 3200]]);
      await a.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
      numbers.calm = out;
      return { pass: reduced === true && JSON.stringify(out.tiers) === "[0,1,2,3]", detail: { reduced, ...out } };
    });

    await check("g5", "ของตก 60 ชิ้น: เวลาต่อเฟรมทุกเกรด เทียบธรรมดาล้วน (ไม่ช้าลงเกิน 20% หรือ 2 ms)", async () => {
      await a.eval(CLEAR_JS);
      await sleep(500);
      const none = await a.eval(frameJs(3000));
      await a.eval(spawnJs(Array.from({ length: 60 }, () => "herb.hibiscus"), "perf-c", 12, 70));
      await sleep(1500);
      const common = await a.eval(frameJs(4000));
      await a.eval(CLEAR_JS);
      await a.eval(spawnJs(Array.from({ length: 60 }, (_, i) => GRADES[i % 4][1]), "perf-m", 12, 70));
      await sleep(1500);
      const mixed = await a.eval(frameJs(4000));
      await a.shot("perf-60-mixed");
      await a.eval(CLEAR_JS);
      numbers.perf = { none, common, mixed };
      const ok = mixed.avgMs <= Math.max(common.avgMs * 1.2, common.avgMs + 2);
      return { pass: ok, detail: numbers.perf };
    });

    const errors = browsers.flatMap((x) => x.page.errors.map((e) => `${x.page.label}: ${e}`)).filter((e) => !/favicon|net::ERR_ABORTED/.test(e));
    record("x", "ไม่มีข้อผิดพลาดในหน้าเว็บ", errors.length === 0, errors.length ? errors.slice(0, 5).join(" | ") : "ไม่มี");
  } finally {
    for (const x of browsers) {
      try {
        x.proc.kill();
      } catch {
        /* ปิดแล้ว */
      }
    }
    await Promise.race([Promise.all(browsers.map((x) => x.exited)), sleep(8000)]);
    const passed = results.filter((r) => r.pass).length;
    log(`สรุป ${passed}/${results.length} ผ่าน · ${OUT}`);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ size: `${W}x${H}`, results, numbers, shots }, null, 2));
    try {
      fs.rmSync(path.join(OUT, "profile-a"), { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
    } catch (err) {
      log(`ลบโปรไฟล์ไม่ได้ (${err.code})`);
    }
    process.exitCode = passed === results.length && results.length > 0 ? 0 : 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 2;
});
