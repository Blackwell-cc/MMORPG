// เทสต์ปาร์ตี้ 3 หน้าต่าง (G11.2 G11.3 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
//
// เปิด Chrome headless 3 ตัว (ก ข ค แยกโปรไฟล์ ปิดเสียง --mute-audio และ ?mute=1) คุมผ่าน DevTools protocol แบบ two-players.mjs
// กดปุ่มและพิมพ์ด้วยเมาส์/คีย์บอร์ดจริงบนหน้าต่างปาร์ตี้ (ไม่เรียกฟังก์ชันในเกมแทนการกด ยกเว้นข้อ 3 ที่ส่งคำขอซ้ำรหัสเดิมโดยตั้งใจ)
//   1. สามคนเข้าทุ่งเห็นกัน
//   2. ก เปิดหน้าต่างปาร์ตี้จากเมนู HUD พิมพ์ชื่อ ข กดส่ง · ข เห็นการ์ดเชิญ กดเข้าร่วม · ก เป็นหัวหน้า 2 คน · กรอบ HUD C ซ้ายอยู่ใต้กรอบตัวละคร ไม่ทับแชท
//   3. คำขอเดิมส่งซ้ำ (requestId เดียวกัน 2 ครั้ง) กติกาเปลี่ยนครั้งเดียว ตอบผลเดียวกัน
//   4. ก เชิญ ค · ค ปฏิเสธ (ก ได้ข้อความ) · เชิญใหม่ ค รับ · 3 คน · กรอบของ ก มี 2 แถว
//   5. แบ่ง EXP: ก ฆ่าสไลม์คนเดียว ข และ ค ที่อยู่ห้องเดียวกันได้ EXP (กติกาเท่ากัน) · ของดรอปเป็นของปาร์ตี้ (ใครเห็นก่อนได้ก่อน)
//   6. ติดตาม: ข กดแถว ก ในกรอบ HUD → ติดตามสมาชิก · ก เดินไป ข ตามไปใกล้ ๆ · ข กด W = เลิกติดตาม
//   7. ข้ามแมพ: ค เปิดเกมใหม่ในเมือง (?map=town-01) ยังอยู่ปาร์ตี้ · ก เห็น ค อยู่เมือง
//  7b. ส่วนแบ่งข้ามแมพ: ก ฆ่าในทุ่ง ข ในทุ่งได้ EXP ค ในเมืองไม่ได้ (กติกา: ห้องเดียวกัน ทุกระยะ)
//   8. เชื่อมใหม่: ข รีโหลดหน้า กลับมาอยู่ปาร์ตี้เดิม
//   9. โอนหัวหน้า: ก กด ··· ที่การ์ด ค → โอนหัวหน้า → ยืนยัน · ค เป็นหัวหน้า
//  10. เชิญออก: ค (ในเมือง) กด ··· ที่การ์ด ข → เชิญออก → ยืนยัน · ข ไม่มีปาร์ตี้
//  11. ออกจากปาร์ตี้: ก กดออก → ยืนยัน · ก ไม่มีปาร์ตี้ · ค เหลือคนเดียว
//
// ต้องมีเซิร์ฟเวอร์ทดสอบและหน้าเว็บ vite dev รันอยู่ก่อน (ห้ามใช้พอร์ต 2567/5173 ของเจ้าของ):
//   node --import tsx tools/e2e/test-server.mts --port 2801 --save <ไฟล์ทิ้งได้.sqlite>
//   npm run dev -w @upclass/client -- --port 5301 --strictPort
//   node tools/e2e/party.mjs --client http://localhost:5301 --port 2801 [--size 1366x768] [--out <โฟลเดอร์>]
// ผล: ตารางบนจอ + results.md/results.json + ภาพหน้าจอในโฟลเดอร์ผล · exit 0 = ผ่านทุกข้อ 1 = มีข้อไม่ผ่าน 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const { PARTY } = await import("@upclass/shared/data/party.ts");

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
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-party-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `ปาร์ก-${RUN}`, b: `ปาร์ข-${RUN}`, c: `ปาร์ค-${RUN}` };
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

function portOpen(port, host = "127.0.0.1") {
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
  return { page, proc, exited: new Promise((resolve) => proc.once("exit", resolve)) };
}

function gameUrl(label, map) {
  const q = new URLSearchParams({ slot: `party-${label}-${RUN}`, name: NAMES[label], mute: "1", port: String(GAME_PORT) });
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
}

const me = (v) => v?.players.find((p) => p.self);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- ผล ----------
const results = [];
const shots = [];
function record(no, name, pass, detail) {
  results.push({ no, name, pass: !!pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} ${no}. ${name} · ${detail}`);
}
async function check(no, name, fn) {
  try {
    const r = await fn();
    record(no, name, r.pass, r.detail);
  } catch (err) {
    record(no, name, false, `ผิดพลาด: ${err.message}`);
  }
}

const partyOf = async (page) => (await page.party())?.view ?? null;
const memberIds = (view) => (view?.members ?? []).map((m) => m.name).join(", ");
const leaderName = (view) => view?.members.find((m) => m.playerId === view.leaderId)?.name;

/** กรอบ HUD เทียบกล่องสถานะและแชทของ HUD (หน้าจอจริง) */
const FRAME_JS = `(() => {
  const f = document.querySelector(".pty-hud");
  if (!f || f.hidden) return null;
  const r = f.getBoundingClientRect();
  const chat = document.querySelector(".ahud-chat")?.getBoundingClientRect();
  const rows = f.querySelectorAll(".pty-hud-row").length;
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, rows, compact: f.classList.contains("compact"), chatTop: chat?.top ?? null, more: f.querySelector(".pty-hud-more")?.textContent ?? "" };
})()`;

/** ก ฆ่าสไลม์หนึ่งตัวด้วยคลิกขวาเดินไปหาแล้วคลิกซ้ายตี (สูงสุด timeoutMs) */
async function killOne(page, timeoutMs = 120_000) {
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
  log(`ผลและภาพ: ${OUT} · ขนาด ${W}x${H} · ชื่อ ${Object.values(NAMES).join(" / ")}`);
  const browsers = [];
  try {
    for (const label of ["a", "b", "c"]) browsers.push(await launch(label, chrome));
    const [a, b, c] = browsers.map((x) => x.page);

    // ---------- 1 ----------
    await check(1, "สามคนเข้าทุ่งเห็นกัน", async () => {
      await Promise.all([open(a), open(b), open(c)]);
      const ok = await waitFor("เห็นกันครบ", async () => {
        const vs = await Promise.all([a.view(), b.view(), c.view()]);
        return vs.every((v) => Object.values(NAMES).every((n) => v?.players.some((p) => p.name === n && !p.disconnected))) ? vs : undefined;
      }, 20_000).catch(() => undefined);
      return { pass: !!ok, detail: ok ? `แมพ ${ok.map((v) => v.mapId).join("/")}` : "ไม่เห็นกันครบ" };
    });

    // ---------- 2 ----------
    await check(2, "ก เชิญ ข จากหน้าต่างปาร์ตี้ ข กดเข้าร่วม · กรอบ HUD C ซ้ายไม่ทับแชท", async () => {
      await a.press('.ahud-hit[data-menu="party"]');
      await waitFor("ก หน้าต่างปาร์ตี้เปิด", async () => (await a.party())?.windowOpen);
      await a.shot("02a-window-empty");
      await a.press(".pty-invite input");
      await a.type(NAMES.b);
      await a.press(".pty-invite .pty-gold");
      await waitFor("ข เห็นการ์ดเชิญ", () => b.where(".pty-invite-card .pty-gold"), 8_000);
      await b.shot("02b-invite-card");
      await b.press(".pty-invite-card .pty-gold");
      const both = await waitFor("ทั้งสองมีปาร์ตี้ 2 คน", async () => {
        const [va, vb] = await Promise.all([partyOf(a), partyOf(b)]);
        return va?.members.length === 2 && vb?.members.length === 2 ? { va, vb } : undefined;
      }, 8_000).catch(() => undefined);
      await sleep(400);
      await a.shot("02c-window-two");
      await a.press(".pty-foot .pty-cream");
      await sleep(300);
      const frame = await waitFor("ก กรอบ HUD", () => a.eval(FRAME_JS), 4_000).catch(() => null);
      await a.shot("02d-hud-frame");
      const sameId = both && both.va.partyId === both.vb.partyId;
      const frameOk = frame && frame.rows === 1 && frame.left >= 0 && frame.top > 100 && (frame.chatTop === null || frame.bottom <= frame.chatTop);
      return {
        pass: both && sameId && leaderName(both.va) === NAMES.a && frameOk,
        detail: `สมาชิก ${memberIds(both?.va)} · หัวหน้า ${leaderName(both?.va)} · กรอบ ${frame ? `x ${frame.left.toFixed(0)} y ${frame.top.toFixed(0)}–${frame.bottom.toFixed(0)} กว้าง ${frame.width.toFixed(0)} แถว ${frame.rows} แชทเริ่ม ${frame.chatTop?.toFixed(0)}` : "ไม่เห็น"}`,
      };
    });

    // ---------- 3 ----------
    await check(3, "คำขอรหัสเดิมส่งซ้ำ: กติกาเปลี่ยนครั้งเดียว ผลเดียวกัน", async () => {
      const before = await partyOf(a);
      const rid = `dup-${RUN}`;
      const body = JSON.stringify({ requestId: rid, exp: "equal", loot: "first-come", rulesVersion: before.rules.version });
      await a.eval(`__upclass.link.sendParty("rules", ${body})`);
      await a.eval(`__upclass.link.sendParty("rules", ${body})`);
      const answers = await waitFor("ตอบครบ 2 ครั้ง", async () => {
        const l = ((await a.party())?.log ?? []).filter((x) => x.requestId === rid && x.ok !== undefined);
        return l.length >= 2 ? l : undefined;
      }, 5_000).catch(() => []);
      await sleep(500);
      const after = await partyOf(a);
      const vb = await partyOf(b);
      const pass = answers.length === 2 && answers.every((x) => x.ok) && after.rules.version === before.rules.version + 1 && after.rules.loot === "first-come" && vb?.rules.version === after.rules.version;
      return { pass, detail: `รุ่นกติกา ${before.rules.version} → ${after.rules.version} · ผล ${answers.map((x) => (x.ok ? "ok" : x.reason)).join(",")} · ข เห็นรุ่น ${vb?.rules.version} ${vb?.rules.loot}` };
    });

    // ---------- 4 ----------
    await check(4, "ค ปฏิเสธแล้วรับคำเชิญรอบสอง · 3 คน · กรอบ ก 2 แถว", async () => {
      const invite = async () => {
        await a.press('.ahud-hit[data-menu="party"]');
        await a.press(".pty-invite input");
        await a.type(NAMES.c);
        await a.press(".pty-invite .pty-gold");
        await waitFor("ค เห็นการ์ดเชิญ", () => c.where(".pty-invite-card .pty-gold"), 8_000);
        await a.press(".pty-foot .pty-cream");
      };
      await invite();
      await c.shot("04a-invite-card");
      await c.press(".pty-invite-card .pty-cream");
      const declined = await waitFor("ก ได้ข่าวปฏิเสธ", async () => ((await a.party())?.events ?? []).some((e) => e.kind === "declined" && e.name === NAMES.c), 5_000).catch(() => false);
      await sleep(500);
      await invite();
      await c.press(".pty-invite-card .pty-gold");
      const three = await waitFor("3 คน", async () => {
        const vs = await Promise.all([partyOf(a), partyOf(b), partyOf(c)]);
        return vs.every((v) => v?.members.length === 3) ? vs : undefined;
      }, 8_000).catch(() => undefined);
      await sleep(500);
      const frame = await a.eval(FRAME_JS);
      await a.shot("04b-hud-three");
      await c.shot("04c-hud-three");
      return { pass: declined && three && frame?.rows === 2, detail: `ปฏิเสธแจ้ง ${declined ? "ใช่" : "ไม่"} · สมาชิก ${memberIds(three?.[0])} · กรอบ ก ${frame?.rows ?? 0} แถว` };
    });

    // ---------- 5 ----------
    await check(5, "แบ่ง EXP: ก ฆ่าคนเดียว ข ค ในห้องเดียวกันได้ EXP · ของดรอปเป็นของปาร์ตี้", async () => {
      const exp0 = Object.fromEntries(await Promise.all([a, b, c].map(async (p) => [p.label, me(await p.view())?.exp ?? -1])));
      const lv0 = Object.fromEntries(await Promise.all([a, b, c].map(async (p) => [p.label, me(await p.view())?.level ?? -1])));
      const kill = await killOne(a);
      if (!kill) return { pass: false, detail: "ฆ่าสไลม์ไม่สำเร็จในเวลาที่ให้" };
      const got = await waitFor("EXP ทุกคนเพิ่ม", async () => {
        const now = Object.fromEntries(await Promise.all([a, b, c].map(async (p) => [p.label, me(await p.view())])));
        const up = (l) => now[l] && (now[l].level > lv0[l] || now[l].exp > exp0[l]);
        return up("a") && up("b") && up("c") ? now : undefined;
      }, 5_000).catch(() => undefined);
      await sleep(500);
      const pid = (await partyOf(a))?.partyId;
      const drops = await b.eval(`(() => { const out = []; __upclass.link.state?.drops.forEach((d, k) => out.push({ k, owner: d.priorityOwnerId, party: d.priorityParty, personal: d.personal })); return out; })()`);
      const partyDrops = drops.filter((d) => d.party && d.party === pid);
      await a.shot("05-kill-share");
      const line = (l) => (got ? `${l} EXP ${exp0[l]} → ${got[l].exp}` : `${l} ?`);
      return { pass: !!got, detail: `ฆ่า ${kill.targetId} · ${["a", "b", "c"].map(line).join(" · ")} · ของบนพื้นของปาร์ตี้ ${partyDrops.length}/${drops.length} (โอกาสดรอปอาจเป็น 0)` };
    });

    // ---------- 6 ----------
    await check(6, "ติดตาม: ข กดแถว ก ในกรอบ HUD → ติดตาม · ข ตามไปใกล้ ก · กด W เลิกติดตาม", async () => {
      await b.press(".pty-hud-row", NAMES.a);
      await b.press(".pty-menu-item", "ติดตาม");
      const following = await waitFor("ข ติดตาม ก", async () => ((await b.party())?.following ? true : undefined), 5_000).catch(() => false);
      await b.shot("06a-follow-banner");
      // ก เดินไปทางขวา ~300 px ด้วยคลิกขวา
      const va = await a.view();
      const sa = me(va);
      await a.click(Math.min(W - 80, sa.screen.x + 300), sa.screen.y, "right");
      const near = await waitFor("ข ตามทัน", async () => {
        const [pa, pb] = [me(await a.view()), me(await b.view())];
        return pa && pb && dist(pa, sa) > 150 && dist(pa, pb) <= PARTY.followGap * 1.5 + 60 ? { pa, pb } : undefined;
      }, 12_000).catch(() => undefined);
      await b.shot("06b-follow-arrived");
      await b.key("KeyW", 200);
      const stopped = await waitFor("ข เลิกติดตาม", async () => ((await b.party())?.following === null ? true : undefined), 5_000).catch(() => false);
      return { pass: following && near && stopped, detail: `ติดตาม ${following ? "ใช่" : "ไม่"} · ระยะ ${near ? dist(near.pa, near.pb).toFixed(0) : "?"} px (เกณฑ์ ≤ ${PARTY.followGap * 1.5 + 60}) · กด W เลิก ${stopped ? "ใช่" : "ไม่"}` };
    });

    // ---------- 7 ----------
    await check(7, "ข้ามแมพ: ค เปิดเกมในเมือง ยังอยู่ปาร์ตี้ · ก เห็น ค อยู่เมือง", async () => {
      await open(c, "town-01");
      const vc = await waitFor("ค ได้ปาร์ตี้ในเมือง", async () => {
        const v = await partyOf(c);
        return v?.members.length === 3 ? v : undefined;
      }, 10_000).catch(() => undefined);
      const rowA = await waitFor("ก เห็น ค อยู่เมือง", async () => {
        const rows = (await a.party())?.rows ?? [];
        const r = rows.find((x) => x.name === NAMES.c);
        return r && r.online && r.mapId === "town-01" ? r : undefined;
      }, 10_000).catch(() => undefined);
      await sleep(300);
      await a.shot("07a-hud-away");
      await c.shot("07b-town");
      return { pass: !!vc && !!rowA, detail: `ค เมือง สมาชิก ${memberIds(vc)} · ก เห็นสถานะ ${rowA?.state.kind} "${rowA?.state.text}"` };
    });

    // ---------- 7b ----------
    // กติกาที่เลือก (G11.3): ได้ส่วนแบ่งเฉพาะสมาชิกที่ต่ออยู่ในห้อง/แมพเดียวกับมอนที่ตาย ทุกระยะในแมพนั้น · อยู่แมพอื่น = ไม่ได้
    await check("7b", "ส่วนแบ่งข้ามแมพ: ก ฆ่าในทุ่ง ข (ทุ่ง) ได้ EXP ค (เมือง) ไม่ได้", async () => {
      const snap = async () => Object.fromEntries(await Promise.all([a, b, c].map(async (p) => [p.label, me(await p.view())])));
      const before = await snap();
      const kill = await killOne(a);
      if (!kill) return { pass: false, detail: "ฆ่าสไลม์ไม่สำเร็จในเวลาที่ให้" };
      const up = (now, l) => now[l] && (now[l].level > before[l].level || now[l].exp > before[l].exp);
      const got = await waitFor("ก ข ได้ EXP", async () => {
        const now = await snap();
        return up(now, "a") && up(now, "b") ? now : undefined;
      }, 5_000).catch(() => undefined);
      await sleep(1_500);
      const after = await snap();
      const cSame = after.c && after.c.level === before.c.level && after.c.exp === before.c.exp;
      return { pass: !!got && cSame, detail: `ข EXP ${before.b?.exp} → ${after.b?.exp} · ค (เมือง) EXP ${before.c?.exp} → ${after.c?.exp} · กติกา: ห้องเดียวกันทุกระยะ แมพอื่นไม่ได้` };
    });

    // ---------- 8 ----------
    await check(8, "เชื่อมใหม่: ข รีโหลดหน้า กลับมาอยู่ปาร์ตี้เดิม", async () => {
      const pid = (await partyOf(b))?.partyId;
      await open(b);
      const vb = await waitFor("ข ได้ปาร์ตี้หลังรีโหลด", async () => {
        const v = await partyOf(b);
        return v?.partyId === pid && v.members.every((m) => m.online) ? v : undefined;
      }, 12_000).catch(() => undefined);
      await sleep(400);
      await b.shot("08-reconnect");
      return { pass: !!vb, detail: `ปาร์ตี้เดิม ${vb ? "ใช่" : "ไม่"} · สมาชิก ${memberIds(vb)}` };
    });

    // ---------- 9 ----------
    await check(9, "โอนหัวหน้า: ก กด ··· ที่การ์ด ค → โอน → ยืนยัน", async () => {
      await a.press('.ahud-hit[data-menu="party"]');
      await sleep(300);
      const more = await a.eval(`(() => { const card = [...document.querySelectorAll(".pty-card")].find((c) => c.textContent.includes(${JSON.stringify(NAMES.c)})); const b = card?.querySelector(".pty-more"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      if (!more) return { pass: false, detail: "ไม่เห็นปุ่ม ··· ที่การ์ด ค" };
      await a.click(more.x, more.y);
      await sleep(250);
      await a.shot("09a-member-menu");
      await a.press(".pty-stage .pty-menu-item", "โอนหัวหน้า");
      await sleep(200);
      await a.shot("09b-confirm");
      await a.press(".pty-confirm-box .pty-gold");
      const vc = await waitFor("ค เป็นหัวหน้า", async () => {
        const v = await partyOf(c);
        return leaderName(v) === NAMES.c ? v : undefined;
      }, 6_000).catch(() => undefined);
      const youEvent = ((await c.party())?.events ?? []).some((e) => e.kind === "leader" && e.you);
      await a.press(".pty-foot .pty-cream");
      return { pass: !!vc && youEvent, detail: `หัวหน้าใหม่ ${leaderName(vc)} · ค ได้แจ้ง ${youEvent ? "ใช่" : "ไม่"}` };
    });

    // ---------- 10 ----------
    await check(10, "เชิญออก: ค (ในเมือง) กด ··· ที่การ์ด ข → เชิญออก → ยืนยัน", async () => {
      await c.press('.ahud-hit[data-menu="party"]');
      await sleep(300);
      const more = await c.eval(`(() => { const card = [...document.querySelectorAll(".pty-card")].find((c) => c.textContent.includes(${JSON.stringify(NAMES.b)})); const b = card?.querySelector(".pty-more"); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      if (!more) return { pass: false, detail: "ไม่เห็นปุ่ม ··· ที่การ์ด ข" };
      await c.click(more.x, more.y);
      await c.press(".pty-stage .pty-menu-item", "เชิญออก");
      await c.press(".pty-confirm-box .pty-gold");
      const gone = await waitFor("ข ไม่มีปาร์ตี้", async () => ((await partyOf(b)) === null ? true : undefined), 6_000).catch(() => false);
      const kicked = ((await b.party())?.events ?? []).some((e) => e.kind === "kicked" && e.you);
      const vc = await partyOf(c);
      await c.shot("10-kicked");
      await c.press(".pty-foot .pty-cream");
      return { pass: gone && kicked && vc?.members.length === 2, detail: `ข ไม่มีปาร์ตี้ ${gone ? "ใช่" : "ไม่"} · ข ได้แจ้ง ${kicked ? "ใช่" : "ไม่"} · เหลือ ${memberIds(vc)}` };
    });

    // ---------- 11 ----------
    await check(11, "ออกจากปาร์ตี้: ก กดออก → ยืนยัน", async () => {
      await a.press('.ahud-hit[data-menu="party"]');
      await a.press(".pty-foot .pty-red");
      await a.press(".pty-confirm-box .pty-gold");
      const gone = await waitFor("ก ไม่มีปาร์ตี้", async () => ((await partyOf(a)) === null ? true : undefined), 6_000).catch(() => false);
      await sleep(300);
      await a.shot("11-left");
      const vc = await partyOf(c);
      const frame = await a.eval(FRAME_JS);
      return { pass: gone && vc?.members.length === 1 && frame === null, detail: `ก ออกแล้ว ${gone ? "ใช่" : "ไม่"} · ค เหลือ ${memberIds(vc)} · กรอบ HUD ของ ก ${frame ? "ยังอยู่" : "ซ่อน"}` };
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
    await Promise.race([Promise.all(browsers.map((x) => x.exited)), sleep(3000)]);
    const passed = results.filter((r) => r.pass).length;
    const md = [`# Party e2e ${STAMP} · ${W}x${H} · ${passed}/${results.length}`, "", "| ข้อ | ตรวจ | ผล | รายละเอียด |", "|---|---|---|---|", ...results.map((r) => `| ${r.no} | ${r.name} | ${r.pass ? "ผ่าน" : "ไม่ผ่าน"} | ${String(r.detail).replace(/\|/g, "/")} |`), "", "ภาพ:", ...shots.map((s) => `- ${s}`)].join("\n");
    fs.writeFileSync(path.join(OUT, "results.md"), md);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ size: `${W}x${H}`, results, shots }, null, 2));
    for (const x of ["a", "b", "c"]) fs.rmSync(path.join(OUT, `profile-${x}`), { recursive: true, force: true });
    console.log(`\n${md}`);
    process.exitCode = passed === results.length && results.length > 0 ? 0 : 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 2;
});
