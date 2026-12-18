// (G2.10 แชมป์ 18 ธ.ค.) คลิกขวาเดินในเมือง (ไม่ใช้ตัวนำทาง auto-walk.ts จึงรันบน main ได้)
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบของเราเอง เริ่มในเมือง:
//   node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --start-map town-01
//   node tools/e2e/rightclick-town.mjs --client http://localhost:5231 --port 2735 --size 1366x768 --out <โฟลเดอร์>
// คลิกขวาที่ NPC ผ่านคิวคลิกขวาของฉาก (scene.rightClick = จุดในโลก แบบที่ queueRightClick ทำ) เพราะจากหน้าประตู NPC อยู่นอกจอ
// ทางเดิน การเลือก NPC (npcAt) ตัวทาย และเซิร์ฟเวอร์เป็นของจริงทั้งหมด · ข้ามแค่การแปลงจุดบนจอเป็นจุดในโลก
// ตรวจ:
//   r1–r3. จากหน้าประตูทุ่งฝั่งเมือง (6060,785) คลิกขวามีนา พริม โทบี้: หยุด arrived ภายใน 45 วินาที
//          ตัวบนเซิร์ฟเวอร์อยู่ในระยะคุย (≤ 140) · กด E แล้วเซิร์ฟเวอร์ตอบรับ · ไม่มีตั๋วย้ายแมพเพิ่ม (ไม่เข้าวงประตู)
//   r4.    คลิกขวาเลยประตูทุ่งไปทางเหนือ (หลังวงประตู): หยุดนอกวง ไม่ย้ายแมพ
//   r5.    คลิกขวาที่กลางประตูทุ่ง: เข้าประตู ย้ายไปทุ่ง (คลิกที่ประตูเองยังเข้าได้)
//   r6.    ไม่มี error ในหน้าเว็บ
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
const CLIENT = opt("client", "http://localhost:5229").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2729"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-rightclick-town-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if (GAME_PORT === 2567) {
  console.error("ห้ามใช้พอร์ต 2567 (เซิร์ฟเวอร์ที่เจ้าของเล่นอยู่) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

// (แชมป์ 17 ธ.ค.) main มี G1.2 ตั้งชื่อตอนเข้าครั้งแรก: กดยืนยันชื่อที่เติมไว้ (จาก e336369d แบบ town.mjs)
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const round = (p) => (p ? { x: Math.round(p.x), y: Math.round(p.y) } : p);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${detail}`);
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
    const file = path.join(OUT, `${name}-${SIZE}.png`);
    fs.writeFileSync(file, Buffer.from(data, "base64"));
    return file;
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

const me = (page) => page.read("__upclass.predicted() ?? false");
const mapOf = (page) => page.read("__upclass.scene.link?.state?.mapId ?? false");
const tickets = (page) => page.read("__upclass.town.transferLog().length");


/** เริ่มนำทาง · คืน true/false จาก startAutoWalk และเก็บผลจบไว้ใน __awEnds */
const key = async (page, code, key, vk, holdMs = 0) => {
  await page.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
  if (holdMs) await sleep(holdMs);
  await page.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
};


/** ตัวเราบนเซิร์ฟเวอร์ (ตัวที่ตัดสินระยะคุยและการเข้าประตู) */
const server = (page) => page.read("(() => { const v = __upclass.view(); const s = v && v.players.find((p) => p.self); return s ? { x: Math.round(s.x), y: Math.round(s.y) } : false; })()");
/** คลิกขวาที่จุดในโลกผ่านคิวของฉาก แล้วรอการเดินครั้งนั้นหยุด */
async function rightClickWorld(page, x, y, timeoutMs = 60_000) {
  const before = (await page.read("__upclass.scene.clickMove.log.length")) ?? 0;
  await page.eval(`(() => { __upclass.scene.rightClick = { x: ${x}, y: ${y} }; return true; })()`);
  const t0 = Date.now();
  const rec = await waitFor(`คลิกขวาที่ (${x}, ${y}) หยุด`, () => page.read(`(() => { const l = __upclass.scene.clickMove.log; const r = l.length > ${before} ? l[l.length - 1] : null; return r && r.stop && !__upclass.scene.clickMove.active ? { stop: r.stop, kind: r.kind, id: r.id ?? null, replans: r.replans ?? 0, routePx: r.routePx ?? null } : false; })()`), timeoutMs, 200);
  await sleep(1200);
  return { ...rec, s: (Date.now() - t0) / 1000, me: round(await me(page)), server: await server(page) };
}

const ARRIVAL = { x: 6060, y: 785 };
const GATE = { x: 6060, y: 550, radius: 56 };
const NPCS = [["r1", "mina", "guild-clerk", { x: 4055, y: 1206 }], ["r2", "prim", "potion-seller", { x: 6520, y: 1580 }], ["r3", "toby", "town-buyer", { x: 5800, y: 1710 }]];

const br = await launch();
const page = br.page;
try {
  log(`rightclick-town.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const q = new URLSearchParams({ mute: "1", slot: `rct${String(Date.now()).slice(-6)}`, name: "RightClick", port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  await waitFor("เข้าเมือง", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === "town-01" && v.players.some((p) => p.self) ? v : undefined;
  }, 60_000, 300);
  await sleep(2000);
  const goGate = async () => {
    const r = await rightClickWorld(page, ARRIVAL.x, ARRIVAL.y);
    log(`ไปหน้าประตู: ${r.stop} ${r.s.toFixed(1)} วินาที ที่ ${JSON.stringify(r.server)}`);
  };
  for (const [id, name, npcId, at] of NPCS) {
    try {
      await goGate();
      const t0 = await tickets(page);
      const talksBefore = (await page.read("__upclass.town.interactLog().length")) ?? 0;
      const r = await rightClickWorld(page, at.x, at.y);
      const gap = r.server ? Math.round(dist(r.server, at)) : -1;
      await key(page, "KeyE", "e", 69, 40);
      const talk = await waitFor("เซิร์ฟเวอร์ตอบการคุย", () => page.read(`(() => { const l = __upclass.town.interactLog().slice(${talksBefore}); return l.length ? l[l.length - 1] : false; })()`), 5_000, 150).catch(() => false);
      const newTickets = (await tickets(page)) - t0;
      await page.shot(`${id}-${name}`);
      check(id, `จากหน้าประตูคลิกขวา ${name}: ถึง คุยได้ ไม่เข้าประตู`,
        r.kind === "npc" && r.id === npcId && r.stop === "arrived" && r.s <= 45 && gap >= 0 && gap <= 140 && talk?.ok === true && newTickets === 0 && (await mapOf(page)) === "town-01",
        `เดิน ${r.kind}/${r.id} ${r.stop} ${r.s.toFixed(1)} วินาที ทาง ${r.routePx} px หาทางใหม่ ${r.replans} · เซิร์ฟเวอร์ ${JSON.stringify(r.server)} ห่าง NPC ${gap} · คุย ${talk ? (talk.ok ? "ได้" : `ไม่ได้ (${talk.reason})`) : "ไม่มีคำตอบ"} · ตั๋วย้ายแมพเพิ่ม ${newTickets}`);
    } catch (err) {
      await page.shot(`${id}-fail`);
      check(id, `จากหน้าประตูคลิกขวา ${name}`, false, err.message);
    }
    for (let i = 0; i < 2; i++) { await key(page, "Escape", "Escape", 27, 40); await sleep(250); }
  }

  try {
    await goGate();
    const t0 = await tickets(page);
    const r = await rightClickWorld(page, GATE.x, GATE.y - GATE.radius - 60);
    await sleep(1000);
    const newTickets = (await tickets(page)) - t0;
    const gap = r.server ? Math.round(dist(r.server, GATE)) : -1;
    check("r4", "คลิกขวาเลยประตูทุ่ง: หยุดนอกวง ไม่ย้ายแมพ", newTickets === 0 && (await mapOf(page)) === "town-01" && gap > GATE.radius,
      `${r.stop} ${r.s.toFixed(1)} วินาที · เซิร์ฟเวอร์ ${JSON.stringify(r.server)} ห่างกลางประตู ${gap} (วง ${GATE.radius}) · ตั๋วเพิ่ม ${newTickets}`);
  } catch (err) {
    check("r4", "คลิกขวาเลยประตูทุ่ง", false, err.message);
  }

  try {
    const t0 = await tickets(page);
    await page.eval(`(() => { __upclass.scene.rightClick = { x: ${GATE.x}, y: ${GATE.y} }; return true; })()`);
    await waitFor("ย้ายไปทุ่ง", async () => (await mapOf(page)) === "meadow-01", 30_000, 300);
    const last = await page.read("__upclass.town.transferLog().at(-1) ?? false");
    check("r5", "คลิกขวากลางประตูทุ่ง: เข้าประตู ย้ายไปทุ่ง", (await tickets(page)) - t0 === 1 && last?.linkId === "meadow-gate", `ประตู ${last?.linkId} · ตั๋วเพิ่ม ${(await tickets(page)) - t0}`);
  } catch (err) {
    check("r5", "คลิกขวากลางประตูทุ่ง", false, err.message);
  }

  check("r6", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
