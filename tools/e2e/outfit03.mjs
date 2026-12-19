// (แชมป์ G7.59 · 19 ธ.ค. 2026) ชุด 03: ภาพย่อ + ชั้นบนตัวโหลดเมื่อมีคนสวม · ตรวจในเบราว์เซอร์จริง 2 หน้าต่าง เงียบ เซฟทิ้งได้
// o1 เปิดเกมคนใหม่ (ก และ ข ยังไม่มีชุด): ไม่โหลดไฟล์ใด ๆ ใน /art/outfit03/ · วัดไบต์ที่ดาวน์โหลดและภาพที่ถอดรหัส (MiB) ตอนเปิด
// o2 ก ล่ามอนจนดรอป เก็บ 3 ชิ้นเข้ากระเป๋า (เซิร์ฟเวอร์ทดสอบ --outfit-drops) · ไอคอนบนพื้นเป็นภาพย่อ
// o3 ก สวมจากกระเป๋า: เซิร์ฟเวอร์บันทึก 3 ช่อง · ชั้นบนตัวโหลดตอนนี้ · ตัวในแผนที่และรูปมุมจอใส่ชุด (เก็บรูปไว้เทียบ)
// o4 ข เดินไปหา ก: เห็น ก ใส่ชุด (บิตชุดจากตัววาด) และโหลดชั้นบนตัวเมื่อเห็นคนสวม
// o5 ก รีโหลด: ยังสวมครบ ไม่ซ้ำในกระเป๋า รูปมุมจอใส่ชุด
// --tracker (ตรวจ G7.72 ของ Codex · ต้องเปิดเซิร์ฟเวอร์ด้วย --give weapon.tracker-sword:1,offhand.tracker-shield:1,weapon.traveler-sword:1):
// t1 ก สวมดาบและโล่พรานป่า: บิต 256/512 ของ ก ทั้งในจอ ก และจอ ข · ภาพพรานป่าไม่โหลดตอนเปิดเกม
// t2 ก สลับเป็นดาบนักเดินทาง: บิตดาบพรานป่าหาย (ทั้งสองจอ) โล่ยังอยู่ · t3 ก รีโหลด: การสลับยังอยู่ ชุด 03 ยังอยู่ ข ยังเห็นถูก
// x  ไม่มี error ในหน้าเว็บ
//
//   <สวิตช์ปิดหมด> node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --outfit-drops
//   หน้าเว็บ: vite dev หรือ vite build + vite preview (แบบเบต้า) ที่พอร์ตของตัวเอง
//   node tools/e2e/outfit03.mjs --client http://localhost:5231 --port 2735 --size 1366x768 --out <โฟลเดอร์>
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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-outfit03-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `ชุดก-${RUN}`, b: `ชุดข-${RUN}` };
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
const AUTO_NAME_JS = `(() => { try { performance.setResourceTimingBufferSize(20000); } catch {} globalThis.__e2eAutoNamed = 0; setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); globalThis.__e2eAutoNamed += 1; } catch {} }, 150); })()`;

function gameUrl(label, map) {
  const q = new URLSearchParams({ slot: `outfit-${label}-${RUN}`, name: NAMES[label], mute: "1", port: String(GAME_PORT) });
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
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- ผลและหลักฐาน ----------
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

const OUTFIT = ["hat.leather-cap", "top.traveler-outfit", "bottom.traveler-pants"];
const LAYERS = ["oakBand", "travelBody", "travelLegs", "travelAtlas"];
const OUTFIT_BITS = 16 | 32 | 64;
const resources = (page) => page.eval(`performance.getEntriesByType("resource").map((r) => r.name)`).catch(() => []);
const layersFetched = (urls) => LAYERS.filter((n) => urls.some((u) => u.includes(`/art/outfit03/${n}.png`)));
const outfitFetched = (urls) => urls.filter((u) => u.includes("/art/outfit03/")).map((u) => u.slice(u.indexOf("/art/outfit03/") + 14));
const bag = (page) => page.eval("__upclass.town.bagStacks()").catch(() => []);
const equipped = (page) => page.eval("__upclass.equipped().map((e) => ({ ...e }))").catch(() => []);
const rigs = (page) => page.eval("__upclass.scene.world.rigDebug?.() ?? []").catch(() => []);
const portrait = (page) => page.eval("(() => { const p = __upclass.scene.hud?.stats?.outfitPortrait; return p?.canvas ? p.canvas.toDataURL('image/png') : null; })()").catch(() => null);
function savePng(name, dataUrl) {
  if (!dataUrl) return undefined;
  const file = path.join(OUT, `${name}.png`);
  fs.writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64"));
  shots.push(file);
  return file;
}

/** ไบต์ที่ดาวน์โหลด (Resource Timing) และขนาดภาพหลังถอดรหัส (กว้าง × สูง × 4) ของทุกภาพที่หน้านี้โหลด */
const MEASURE_JS = `(async () => {
  const rs = performance.getEntriesByType("resource");
  const nav = performance.getEntriesByType("navigation")[0];
  const img = rs.filter((r) => /[.](png|webp|jpe?g|avif)([?#]|$)/i.test(r.name));
  let px = 0, o3 = 0;
  const dims = [];
  for (const r of img) {
    try {
      const bm = await createImageBitmap(await (await fetch(r.name, { cache: "force-cache" })).blob());
      const n = bm.width * bm.height * 4;
      px += n;
      if (r.name.includes("/art/outfit03/")) o3 += n;
      dims.push([r.name.replace(location.origin, ""), bm.width, bm.height]);
      bm.close();
    } catch {}
  }
  const sum = (list, k) => list.reduce((s, r) => s + (r[k] || 0), 0);
  const MiB = (n) => Math.round((n / 1048576) * 100) / 100;
  return {
    requests: rs.length + 1,
    transferMiB: MiB(sum(rs, "transferSize") + (nav?.transferSize || 0)),
    imageRequests: img.length,
    imageMiB: MiB(sum(img, "encodedBodySize")),
    decodedImageMiB: MiB(px),
    outfit03DecodedMiB: MiB(o3),
    outfit03: rs.filter((r) => r.name.includes("/art/outfit03/")).map((r) => r.name.replace(location.origin, "")),
    largest: dims.sort((a, b) => b[1] * b[2] - a[1] * a[2]).slice(0, 6).map(([u, w, h]) => u + " " + w + "x" + h),
  };
})()`;

/** ก ฆ่ามอนหนึ่งตัวด้วยคลิกขวาเดินไปหาแล้วคลิกซ้ายตี (ย่อจาก party.mjs) */
async function killOne(page, timeoutMs = 60_000) {
  const end = Date.now() + timeoutMs;
  const hits0 = await page.eval("__upclass.hits.length");
  while (Date.now() < end) {
    const v = await page.view();
    const self = me(v);
    if (!self?.drawn || v.pose?.kind !== "alive") {
      await sleep(400);
      continue;
    }
    const m = v.monsters.filter((x) => x.mode !== "dead" && x.hp > 0 && x.drawn && x.screen).sort((p, q) => dist(p.drawn, self.drawn) - dist(q.drawn, self.drawn))[0];
    if (!m) {
      await sleep(500);
      continue;
    }
    if (dist(m.drawn, self.drawn) > 80) {
      await page.click(m.screen.x, m.screen.y - 10, "right");
      await sleep(900);
      continue;
    }
    for (let i = 0; i < 4; i++) {
      const vv = await page.view();
      const mm = vv?.monsters.find((x) => x.key === m.key);
      if (!mm?.screen) break;
      await page.click(mm.screen.x, mm.screen.y - 10);
      await sleep(260);
    }
    const kill = (await page.eval(`__upclass.hits.slice(${hits0})`)).find((h) => h.killed);
    if (kill) return kill;
  }
  return undefined;
}

/** เดินทับของชุด 03 ที่ตกอยู่ (เก็บด้วยการเดินทับ) */
async function collect(page, ms = 8_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await page.view();
    const self = me(v);
    const d = (v?.drops ?? []).filter((x) => OUTFIT.includes(x.itemTypeId) && x.screen).sort((p, q) => dist(p, self ?? p) - dist(q, self ?? q))[0];
    if (!d) return;
    await page.click(d.screen.x, d.screen.y, "right");
    await sleep(900);
  }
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
    if (args.includes("--measure-only")) {
      // ไฟล์ที่ build จริง (vite preview) ไม่มี __upclass: เปิดหน้าเกมคนใหม่ รอ 25 วินาที แล้ววัดจากเบราว์เซอร์อย่างเดียว
      browsers.push(await launch("a", chrome));
      const a = browsers[0].page;
      await a.send("Page.navigate", { url: gameUrl("a") });
      await waitFor("หน้าเว็บโหลดเสร็จ", () => a.eval("document.readyState === 'complete'").catch(() => false), BOOT_MS, 300);
      await sleep(25_000);
      numbers.boot = await a.eval(MEASURE_JS);
      await a.shot("m-boot");
      record("m", "วัดตอนเปิดเกม (ไฟล์ build จริง)", true, numbers.boot);
      return;
    }
    for (const label of ["a", "b"]) browsers.push(await launch(label, chrome));
    const [a, b] = browsers.map((x) => x.page);

    await check("o1", "คนใหม่ไม่มีชุด 03: เปิดเกมไม่โหลดไฟล์ใน /art/outfit03/ (วัดไบต์และภาพที่ถอดรหัสตอนเปิด)", async () => {
      await Promise.all([open(a), open(b)]);
      await sleep(8_000);
      const [ma, mb] = [await a.eval(MEASURE_JS), await b.eval(MEASURE_JS)];
      numbers.boot = ma;
      numbers.trackerAtBoot = [...(await resources(a)), ...(await resources(b))].filter((u) => /tracker-(sword|shield)[.]png/.test(u));
      await a.shot("o1-boot");
      const items = (await bag(a)).filter((s) => OUTFIT.includes(s.itemTypeId));
      return { pass: ma.outfit03.length === 0 && mb.outfit03.length === 0 && items.length === 0, detail: { a: ma, bOutfit03: mb.outfit03 } };
    });

    await check("o2", "ก ล่าจนดรอป แล้วเดินเก็บชุด 03 ครบ 3 ชิ้น (เซิร์ฟเวอร์) · ข ยังไม่โหลดชั้นบนตัว", async () => {
      const end = Date.now() + 300_000;
      let have = [];
      let kills = 0;
      while (Date.now() < end) {
        have = (await bag(a)).filter((s) => OUTFIT.includes(s.itemTypeId)).map((s) => s.itemTypeId);
        if (OUTFIT.every((t) => have.includes(t))) break;
        if (await killOne(a)) kills++;
        await sleep(600);
        await collect(a);
      }
      await a.shot("o2-picked");
      const urls = await resources(a);
      const icons = outfitFetched(urls).filter((f) => !LAYERS.some((n) => f.startsWith(n)));
      const iconDims = await a.eval(`Promise.all(${JSON.stringify(icons)}.map(async (f) => { const bm = await createImageBitmap(await (await fetch("/art/outfit03/" + f, { cache: "force-cache" })).blob()); const r = f + " " + bm.width + "x" + bm.height; bm.close(); return r; }))`).catch(() => []);
      const bLayers = layersFetched(await resources(b));
      return { pass: OUTFIT.every((t) => have.includes(t)) && bLayers.length === 0, detail: { kills, have, groundIcons: iconDims, aLayersBeforeEquip: layersFetched(urls), bLayers } };
    });

    await check("o3", "ก สวมจากกระเป๋า: เซิร์ฟเวอร์บันทึก 3 ช่อง · ชั้นบนตัวโหลดตอนนี้ · ตัวในแผนที่และรูปมุมจอใส่ชุด", async () => {
      const stacks = (await bag(a)).filter((s) => OUTFIT.includes(s.itemTypeId));
      const seen = new Set();
      for (const s of stacks) {
        if (seen.has(s.itemTypeId)) continue;
        seen.add(s.itemTypeId);
        await a.eval(`__upclass.link.sendEquip({ requestId: "o3-${RUN}-${s.itemTypeId}", stackId: ${JSON.stringify(s.stackId)} })`);
        await sleep(400);
      }
      const worn = await waitFor("สวมครบ 3 ช่อง", async () => {
        const e = await equipped(a);
        return OUTFIT.every((t) => e.some((x) => x.itemTypeId === t)) ? e : undefined;
      }, 10_000).catch(() => []);
      const drawn = await waitFor("ตัววาดใส่ชุดและรูปมุมจอพร้อม", async () => {
        const r = (await rigs(a)).find((x) => x.isSelf);
        const pic = await portrait(a);
        return r && (r.bits & OUTFIT_BITS) === OUTFIT_BITS && layersFetched(await resources(a)).length === 4 && pic ? { bits: r.bits, pic } : undefined;
      }, 20_000).catch(() => undefined);
      await sleep(800);
      await a.shot("o3-world-dressed");
      savePng("o3-portrait-a", drawn?.pic ?? (await portrait(a)));
      numbers.afterEquip = await a.eval(MEASURE_JS);
      return { pass: worn.length >= 3 && !!drawn, detail: { worn: worn.map((e) => `${e.slot}:${e.itemTypeId}`), bits: drawn?.bits, layers: layersFetched(await resources(a)), afterEquip: numbers.afterEquip } };
    });

    await check("o4", "ข เดินไปหา ก: ตัววาดของ ข เห็น ก ใส่ชุด 03 และ ข โหลดชั้นบนตัวเมื่อเห็นคนสวม", async () => {
      const end = Date.now() + 90_000;
      let seen;
      while (Date.now() < end) {
        const vb = await b.view();
        const other = vb?.players.find((p) => p.name === NAMES.a);
        const self = me(vb);
        // ตัววาดของ ข วาด ก (ไม่ใช่ตัวเอง) ด้วยบิตชุด 03 ครบ เพิ่งวาดภายใน 1 วินาที และ ข โหลดชั้นบนตัวแล้ว
        const r = (await rigs(b)).find((x) => !x.isSelf && x.id === other?.key && (x.bits & OUTFIT_BITS) === OUTFIT_BITS && x.drawnAgoMs < 1000);
        const layers = layersFetched(await resources(b));
        if (r && layers.length === 4) {
          seen = { bits: r.bits, drawnAgoMs: r.drawnAgoMs, layers, gap: other?.drawn && self?.drawn ? Math.round(dist(other.drawn, self.drawn)) : null };
          break;
        }
        if (other?.screen && self?.drawn && other.drawn && dist(other.drawn, self.drawn) > 200) await b.click(other.screen.x, other.screen.y + 30, "right");
        await sleep(1200);
      }
      await sleep(800);
      await b.shot("o4-b-sees-a");
      return { pass: !!seen, detail: seen ?? { layers: layersFetched(await resources(b)), rigs: await rigs(b) } };
    });

    await check("o5", "ก รีโหลด: ยังสวมครบ 3 ช่อง ของในกระเป๋าเท่าเดิม (ที่สวมไม่กลับมาซ้ำ) รูปมุมจอใส่ชุด", async () => {
      const count = async () => (await bag(a)).filter((s) => OUTFIT.includes(s.itemTypeId)).reduce((n, s) => n + (s.qty ?? 1), 0);
      const before = await count();
      await open(a);
      const worn = await waitFor("สวมครบหลังรีโหลด", async () => {
        const e = await equipped(a);
        return OUTFIT.every((t) => e.some((x) => x.itemTypeId === t)) ? e : undefined;
      }, 15_000).catch(() => []);
      const pic = await waitFor("รูปมุมจอใส่ชุด", () => portrait(a), 20_000).catch(() => null);
      const still = await waitFor("กระเป๋าหลังรีโหลด", async () => ((await bag(a)).length ? await count() : undefined), 10_000).catch(() => -1);
      await sleep(800);
      await a.shot("o5-after-reload");
      savePng("o5-portrait-a", pic);
      return { pass: worn.length >= 3 && !!pic && still === before, detail: { worn: worn.map((e) => `${e.slot}:${e.itemTypeId}`), portrait: !!pic, spareInBag: { before, after: still } } };
    });

    if (args.includes("--tracker")) {
      const TS = 256, TH = 512;
      const equipId = async (page, itemTypeId, tag) => {
        const st = (await bag(page)).find((x) => x.itemTypeId === itemTypeId);
        if (!st) throw new Error("ไม่มี " + itemTypeId + " ในกระเป๋า");
        await page.eval(`__upclass.link.sendEquip({ requestId: "${tag}-${RUN}", stackId: ${JSON.stringify(st.stackId)} })`);
      };
      // ระบุตัว ก ด้วยรหัสผู้เล่น (ในแผนที่อาจมีผู้เล่นอื่นอยู่ด้วย)
      const aId = async (page) => (await page.view())?.players.find((p) => p.name === NAMES.a)?.key;
      const bitsOf = async (page, self) => {
        const id = await aId(page);
        return ((await rigs(page)).find((x) => x.isSelf === self && (self || x.id === id) && x.drawnAgoMs < 1000) ?? {}).bits;
      };
      const both = async (want, mask) => waitFor("บิตตรงทั้งสองจอ", async () => {
        const [ba, bb] = [await bitsOf(a, true), await bitsOf(b, false)];
        return ba !== undefined && bb !== undefined && (ba & mask) === want && (bb & mask) === want ? { a: ba, b: bb } : undefined;
      }, 20_000).catch(async () => ({ timeout: true, a: await bitsOf(a, true), b: await bitsOf(b, false) }));
      const trackerFiles = async (page) => (await resources(page)).filter((u) => /tracker-(sword|shield)[.]png/.test(u)).map((u) => u.slice(u.lastIndexOf("/") + 1));

      // ของพรานป่าใส่ได้ตั้งแต่เลเวล 5 (equipment.ts LOOK_MIN_LEVEL.tracker) · ล่าจนถึงก่อน แล้วให้ ข เดินกลับมาหา ก
      await check("t0", "ก ล่าจนถึงเลเวล 5 (ใส่ของพรานป่าได้) แล้ว ข เดินมาอยู่ใกล้ ก", async () => {
        const end = Date.now() + 360_000;
        let kills = 0;
        while (Date.now() < end && (me(await a.view())?.level ?? 0) < 5) {
          if (await killOne(a)) kills++;
          await sleep(300);
        }
        const level = me(await a.view())?.level;
        const near = await waitFor("ข อยู่ใกล้ ก", async () => {
          const vb = await b.view();
          const other = vb?.players.find((p) => p.name === NAMES.a);
          const self = me(vb);
          if (!other?.drawn || !self?.drawn) return undefined;
          const gap = dist(other.drawn, self.drawn);
          if (gap < 260) return Math.round(gap);
          if (other.screen) await b.click(other.screen.x, other.screen.y + 30, "right");
          else await b.click(W / 2 + Math.sign(other.drawn.x - self.drawn.x) * 300, H / 2 + Math.sign(other.drawn.y - self.drawn.y) * 200, "right");
          return undefined;
        }, 120_000, 1500).catch(() => undefined);
        return { pass: level >= 5 && near !== undefined, detail: { kills, level, gap: near } };
      });

      await check("t1", "ก สวมดาบและโล่พรานป่า: ตัววาดของ ก และของ ข เห็นบิตดาบ+โล่ · ภาพพรานป่าไม่โหลดตอนเปิดเกม", async () => {
        await equipId(a, "weapon.tracker-sword", "t1s");
        await sleep(400);
        await equipId(a, "offhand.tracker-shield", "t1h");
        const seen = await both(TS | TH, TS | TH);
        await sleep(800);
        await a.shot("t1-a-tracker");
        await b.shot("t1-b-sees-tracker");
        savePng("t1-portrait-a", await portrait(a));
        return { pass: !seen.timeout && numbers.trackerAtBoot.length === 0, detail: { bits: seen, atBoot: numbers.trackerAtBoot, aFiles: await trackerFiles(a), bFiles: await trackerFiles(b), worn: (await equipped(a)).map((e) => e.slot + ":" + e.itemTypeId) } };
      });

      await check("t2", "ก สลับเป็นดาบนักเดินทาง: บิตดาบพรานป่าหายทั้งสองจอ โล่พรานป่ายังอยู่", async () => {
        await equipId(a, "weapon.traveler-sword", "t2s");
        const seen = await both(TH, TS | TH);
        await sleep(800);
        await a.shot("t2-a-swapped");
        await b.shot("t2-b-sees-swap");
        savePng("t2-portrait-a", await portrait(a));
        return { pass: !seen.timeout, detail: { bits: seen, worn: (await equipped(a)).map((e) => e.slot + ":" + e.itemTypeId) } };
      });

      await check("t3", "ก รีโหลด: ยังเป็นดาบนักเดินทาง+โล่พรานป่า และชุด 03 · ข เห็นเหมือนกัน", async () => {
        await open(a);
        const seen = await both(TH | OUTFIT_BITS, TS | TH | OUTFIT_BITS);
        const pic = await waitFor("รูปมุมจอ", () => portrait(a), 20_000).catch(() => null);
        await sleep(800);
        await a.shot("t3-a-reload");
        await b.shot("t3-b-after-reload");
        savePng("t3-portrait-a", pic);
        return { pass: !seen.timeout && !!pic, detail: { bits: seen, worn: (await equipped(a)).map((e) => e.slot + ":" + e.itemTypeId) } };
      });
    }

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
    for (const x of ["a", "b"]) {
      try {
        fs.rmSync(path.join(OUT, `profile-${x}`), { recursive: true, force: true, maxRetries: 8, retryDelay: 400 });
      } catch (err) {
        log(`ลบโปรไฟล์ ${x} ไม่ได้ (${err.code})`);
      }
    }
    process.exitCode = passed === results.length && results.length > 0 ? 0 : 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 2;
});
