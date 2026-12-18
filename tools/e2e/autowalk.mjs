// ตรวจเดินอัตโนมัติไปเป้าหมายบทสอนในเกมจริง (G10.20) · เจ้าของไฟล์: แชมป์ 16 ธ.ค. 2026
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบของเราเอง (เริ่มที่ทุ่ง):
//   node --import tsx tools/e2e/test-server.mts --port 2729 --save <ไฟล์ทิ้งได้>
//   node tools/e2e/autowalk.mjs --client http://localhost:5229 --port 2729 --size 1366x768 --out <โฟลเดอร์>
// เรียก __upclass.autoWalk.startAutoWalk(เป้า) แบบเดียวกับปุ่มนำทางของตัวติดตาม (ทีม C ส่ง deps.autoWalk)
// ตรวจ:
//   a1. จากทุ่งนำทางไปเจ้าหน้าที่กิลด์ในเมือง: เดินเข้าประตูเหนือ ย้ายแมพ แล้วเดินต่อเอง ถึงแล้วขอคุยครั้งเดียว (บทพูดเปิด) จบ arrived
//   a2. แตะ W สั้นที่สุด (กดและปล่อยติดกัน) ระหว่างนำทาง: หยุดทันที จบ cancelled ตัวเดินตามคลิกหยุดด้วยเหตุ keys
//   a3. Shift ระหว่างนำทาง: หยุด จบ cancelled
//   a4. เป้าในกระเป๋า / NPC ที่ไม่มี: คืน false ไม่เดิน
//   a5. จากเมืองนำทางไปสไลม์ในทุ่ง: ข้ามประตูแล้วหยุดในระยะตีของสไลม์ ไม่ส่งคำขอตีเอง จบ arrived
//   a6. ไม่มี error ในหน้าเว็บ
//
// (G2.10 แชมป์ 18 ธ.ค.) --mode town: เกิดในเมือง (เซิร์ฟเวอร์ใส่ --start-map town-01)
//   node --import tsx tools/e2e/test-server.mts --port 2731 --save <ไฟล์ทิ้งได้> --start-map town-01
//   node tools/e2e/autowalk.mjs --mode town --client http://localhost:5229 --port 2731 --out <โฟลเดอร์>
//   t1–t4.  จากจุดเกิด (3840,1260) นำทางไปมีนา พริม โทบี้ และประตูทุ่ง
//   t5.     จากทุ่งนำทางกลับเมือง มาถึงจุดมาถึงของประตู
//   t6–t9.  จากจุดมาถึง (6060,785) นำทางไปมีนา พริม โทบี้ และประตูทุ่ง
//   ทุกข้อ: จบ arrived · NPC = เซิร์ฟเวอร์ตอบรับการคุย (ไม่ "ไกลเกิน") · ไม่เข้าวงประตูไหนเลยยกเว้นข้อที่เป้าคือประตู · ไม่เกิน 45 วินาที
//   t10.    ไม่มี error ในหน้าเว็บ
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
const MODE = opt("mode", "meadow");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-autowalk-${Date.now()}`)));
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

/**
 * เดินไป (x, y) ด้วยตัวเดินตามคลิกของเกม (คลิกขวาที่พื้น) · รอจนหยุด
 * คืน { stop, at } · stop = เหตุที่หยุด (arrived blocked no-route transfer ...)
 */
async function walk(page, x, y, timeoutMs = 40_000) {
  // บันทึกการเดินเข้าไปในรายการตอนหยุด (ไม่ใช่ตอนเริ่ม) จึงจับคู่ด้วยเวลาเริ่ม
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return { stop: "no-route", at: round(await me(page)) };
  const rec = await waitFor(`เดินถึง (${x}, ${y})`, () => page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 200);
  await sleep(400);
  return { stop: rec.stop, at: round(await me(page)) };
}

/** เริ่มนำทาง · คืน true/false จาก startAutoWalk และเก็บผลจบไว้ใน __awEnds */
const startWalk = (page, target) =>
  page.eval(`(() => { const aw = __upclass.autoWalk; globalThis.__awEnds ??= []; aw.onAutoWalkEnd = (w) => __awEnds.push({ w, at: performance.now() });
    return aw.startAutoWalk(${JSON.stringify(target)}); })()`);
const ends = (page) => page.read("(globalThis.__awEnds ?? []).map((e) => e.w)");
const walking = (page) => page.read("__upclass.autoWalk.autoWalking");
const lastWalk = (page) => page.read("(() => { const r = __upclass.autoWalk.log.at(-1); return r ? { legs: r.legs, hops: r.hops, end: r.end ?? null, stop: r.stop ?? null } : false; })()");
const lastClickStop = (page) => page.read("__upclass.scene.clickMove.log.at(-1)?.stop ?? false");
const key = async (page, code, key, vk, holdMs = 0) => {
  await page.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
  if (holdMs) await sleep(holdMs);
  await page.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
};

/** (G2.10) นำทางในเมืองจากจุดเกิดและจุดมาถึงจากทุ่ง */
async function townTour(page) {
  const SPAWN = { x: 3840, y: 1260 };
  const ARRIVAL = { x: 6060, y: 785 };
  const NPCS = [
    ["mina", "guild-clerk"],
    ["prim", "potion-seller"],
    ["toby", "town-buyer"],
  ];
  const closeDialogs = async () => {
    for (let i = 0; i < 2; i++) {
      await key(page, "Escape", "Escape", 27, 40);
      await sleep(250);
    }
  };
  const goTo = async (p) => {
    const r = await walk(page, p.x, p.y, 60_000);
    return `ไป (${p.x}, ${p.y}) ${r.stop} ที่ ${JSON.stringify(r.at)}`;
  };
  /** นำทาง 1 ครั้ง: คืนผลจบ เวลา ตั๋วย้ายแมพที่เพิ่ม แมพสุดท้าย */
  const guide = async (target, timeoutMs = 90_000) => {
    await page.eval("globalThis.__awEnds = []");
    const ticketsBefore = await tickets(page);
    const talksBefore = (await page.read("__upclass.town.interactLog().length")) ?? 0;
    const t0 = Date.now();
    const ok = await startWalk(page, target);
    await waitFor("นำทางจบ", async () => (await walking(page)) === false, timeoutMs, 200);
    await sleep(1200);
    const r = await lastWalk(page);
    const talks = (await page.read(`__upclass.town.interactLog().slice(${talksBefore})`)) ?? [];
    return { ok, r, s: (Date.now() - t0) / 1000, newTickets: (await tickets(page)) - ticketsBefore, map: await mapOf(page), talks, at: round(await me(page)) };
  };
  const npcCase = async (id, from, [name, npcId]) => {
    try {
      const g = await guide({ kind: "npc", mapId: "town-01", npcId });
      const talk = g.talks.find((e) => e.npcId === npcId);
      await page.shot(`${id}-${name}`);
      check(id, `จาก${from}นำทางไป ${name}: ถึง คุยได้ ไม่เข้าประตู`,
        g.ok === true && g.r.end === "arrived" && talk?.ok === true && g.newTickets === 0 && g.map === "town-01" && g.s <= 45,
        `เริ่ม ${g.ok} · จบ ${g.r.end} (${g.r.stop}) · ${g.s.toFixed(1)} วินาที · คุย ${JSON.stringify(g.talks.map((e) => ({ npc: e.npcId, ok: e.ok, reason: e.reason })))} · ตั๋วย้ายแมพเพิ่ม ${g.newTickets} · แมพ ${g.map} · หยุดที่ ${JSON.stringify(g.at)}`);
    } catch (err) {
      await page.shot(`${id}-fail`);
      check(id, `จาก${from}นำทางไป ${name}`, false, err.message);
    }
    await closeDialogs();
  };
  const gateCase = async (id, from) => {
    try {
      const g = await guide({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" });
      const last = await page.read("__upclass.town.transferLog().at(-1) ?? false");
      check(id, `จาก${from}นำทางไปประตูทุ่ง: เข้าประตูทุ่งเท่านั้น`,
        g.ok === true && g.r.end === "arrived" && g.newTickets === 1 && last?.linkId === "meadow-gate" && g.map === "meadow-01" && g.s <= 45,
        `เริ่ม ${g.ok} · จบ ${g.r.end} (${g.r.stop}) · ${g.s.toFixed(1)} วินาที · ตั๋วเพิ่ม ${g.newTickets} ประตู ${last?.linkId} · แมพ ${g.map}`);
    } catch (err) {
      await page.shot(`${id}-fail`);
      check(id, `จาก${from}นำทางไปประตูทุ่ง`, false, err.message);
    }
  };
  const back = async (p) => log(await goTo(p).catch((e) => `กลับจุดเริ่มไม่สำเร็จ ${e.message}`));

  await page.shot("t0-spawn");
  for (const [i, n] of NPCS.entries()) {
    await back(SPAWN);
    await npcCase(`t${i + 1}`, "จุดเกิด", n);
  }
  await back(SPAWN);
  await gateCase("t4", "จุดเกิด");
  try {
    await waitFor("อยู่ในทุ่ง", async () => (await mapOf(page)) === "meadow-01", 20_000, 300);
    await sleep(1500);
    const g = await guide({ kind: "gate", mapId: "meadow-01", toMapId: "town-01" }, 150_000);
    await waitFor("กลับเมือง", async () => (await mapOf(page)) === "town-01" && (await me(page)), 20_000, 300);
    await sleep(1500);
    const at = round(await me(page));
    check("t5", "จากทุ่งนำทางกลับเมือง: มาถึงหน้าประตูทุ่งฝั่งเมือง", g.ok === true && g.r.end === "arrived" && dist(at, ARRIVAL) <= 60,
      `เริ่ม ${g.ok} · จบ ${g.r.end} (${g.r.stop}) · ${g.s.toFixed(1)} วินาที · มาถึง ${JSON.stringify(at)}`);
  } catch (err) {
    await page.shot("t5-fail");
    check("t5", "จากทุ่งนำทางกลับเมือง", false, err.message);
  }
  for (const [i, n] of NPCS.entries()) {
    if (i > 0) await back(ARRIVAL);
    await npcCase(`t${i + 6}`, "จุดมาถึง", n);
  }
  await back(ARRIVAL);
  await gateCase("t9", "จุดมาถึง");
  check("t10", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
}

const br = await launch();
const page = br.page;
try {
  if (MODE === "town") {
    log(`autowalk.mjs --mode town · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
    const q = new URLSearchParams({ mute: "1", slot: `awt${String(Date.now()).slice(-6)}`, name: "TownWalk", port: String(GAME_PORT) });
    await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
    await waitFor("เข้าเมือง", async () => {
      const v = await page.read("__upclass.view()");
      return v?.status === "connected" && v.mapId === "town-01" && v.players.some((p) => p.self) ? v : undefined;
    }, 60_000, 300);
    await sleep(2000);
    await townTour(page);
  } else {
  log(`autowalk.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const q = new URLSearchParams({ mute: "1", slot: `aw${String(Date.now()).slice(-6)}`, name: "WalkCheck", port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  await waitFor("เข้าทุ่ง", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
  }, 60_000, 300);
  await sleep(1500);

  // a1 ทุ่ง → เมือง → เจ้าหน้าที่กิลด์
  try {
    const from = round(await me(page));
    const t0 = Date.now();
    const ok = await startWalk(page, { kind: "npc", mapId: "town-01", npcId: "guild-clerk" });
    const done = await waitFor("นำทางถึงกิลด์", async () => (await walking(page)) === false, 150_000, 300);
    void done;
    await sleep(800);
    const r = await lastWalk(page);
    const map = await mapOf(page);
    const talks = await page.read("__upclass.town.interactLog().filter((e) => e.npcId === 'guild-clerk').length");
    const at = round(await me(page));
    await page.shot("a1-guild-arrived");
    check("a1", "จากทุ่งนำทางไปเจ้าหน้าที่กิลด์: ข้ามประตูแล้วเดินต่อ ถึงแล้วขอคุยครั้งเดียว",
      ok === true && r.end === "arrived" && r.hops === 1 && map === "town-01" && talks === 1 && JSON.stringify(await ends(page)) === '["arrived"]',
      `เริ่ม ${ok} จาก ${JSON.stringify(from)} · จบ ${r.end} (${r.stop}) ช่วงเดิน ${r.legs} ข้ามแมพ ${r.hops} · ${((Date.now() - t0) / 1000).toFixed(1)} วินาที · แมพ ${map} ที่ ${JSON.stringify(at)} · คำตอบคุยกิลด์ ${talks}`);
    await key(page, "Escape", "Escape", 27, 40);
    await sleep(500);
  } catch (err) {
    await page.shot("a1-fail");
    check("a1", "จากทุ่งนำทางไปเจ้าหน้าที่กิลด์", false, err.message);
  }

  // a2 แตะ W สั้นที่สุด
  try {
    await page.eval("globalThis.__awEnds = []");
    const ok = await startWalk(page, { kind: "npc", mapId: "town-01", npcId: "smith" });
    await sleep(1200);
    const before = round(await me(page));
    await key(page, "KeyW", "w", 87, 0);
    const stopped = await waitFor("หยุดเดิน", async () => (await walking(page)) === false, 1_500, 50).catch(() => false);
    check("a2", "แตะ W สั้นที่สุดระหว่างนำทาง: หยุดทันที", ok === true && stopped === true && JSON.stringify(await ends(page)) === '["cancelled"]' && (await lastClickStop(page)) === "keys",
      `เริ่ม ${ok} · เดินไปแล้วถึง ${JSON.stringify(before)} · หยุด ${stopped} · ผลจบ ${JSON.stringify(await ends(page))} · ตัวเดินตามคลิกหยุดเพราะ ${await lastClickStop(page)}`);
  } catch (err) {
    check("a2", "แตะ W สั้นที่สุดระหว่างนำทาง: หยุดทันที", false, err.message);
  }

  // a3 Shift
  try {
    await sleep(1200);
    await page.eval("globalThis.__awEnds = []");
    const ok = await startWalk(page, { kind: "npc", mapId: "town-01", npcId: "smith" });
    await sleep(1200);
    const dashesBefore = await page.read("__upclass.link.sentByType.dash ?? 0");
    await key(page, "ShiftLeft", "Shift", 16, 40);
    const stopped = await waitFor("หยุดเดิน", async () => (await walking(page)) === false, 1_500, 50).catch(() => false);
    const dashes = await page.read("__upclass.link.sentByType.dash ?? 0");
    check("a3", "Shift ระหว่างนำทาง: พุ่งแล้วหยุดนำทาง", ok === true && stopped === true && JSON.stringify(await ends(page)) === '["cancelled"]',
      `เริ่ม ${ok} · หยุด ${stopped} · ผลจบ ${JSON.stringify(await ends(page))} · ส่งคำขอพุ่ง ${dashesBefore}→${dashes}`);
  } catch (err) {
    check("a3", "Shift ระหว่างนำทาง: หยุด", false, err.message);
  }

  // a4 เป้าที่เดินไม่ได้
  {
    await sleep(800);
    const bag = await startWalk(page, { kind: "bag", itemTypeId: "sword.wood" });
    const nobody = await startWalk(page, { kind: "npc", mapId: "town-01", npcId: "nobody-here" });
    const w = await walking(page);
    check("a4", "เป้าในกระเป๋าและ NPC ที่ไม่มี: คืน false ไม่เดิน", bag === false && nobody === false && w === false, `bag ${bag} · NPC ที่ไม่มี ${nobody} · กำลังนำทาง ${w}`);
  }

  // a5 เมือง → ทุ่ง → สไลม์ (ไม่ตีเอง)
  try {
    await page.eval("globalThis.__awEnds = []");
    const attacks = await page.read("__upclass.link.sentByType.attack ?? 0");
    const t0 = Date.now();
    const ok = await startWalk(page, { kind: "monster", mapId: "meadow-01", typeId: "slime.leaf" });
    await waitFor("นำทางถึงสไลม์", async () => (await walking(page)) === false, 150_000, 300);
    await sleep(600);
    const r = await lastWalk(page);
    const map = await mapOf(page);
    const at = await me(page);
    const nearest = await page.read(`(() => { let best = null; __upclass.scene.link.state.monsters.forEach((m) => { if (m.typeId !== "slime.leaf" || m.hp <= 0) return; const d = Math.hypot(m.x - ${at.x}, m.y - ${at.y}); if (best === null || d < best) best = d; }); return best ?? -1; })()`);
    const after = await page.read("__upclass.link.sentByType.attack ?? 0");
    await page.shot("a5-slime-arrived");
    check("a5", "จากเมืองนำทางไปสไลม์ในทุ่ง: หยุดในระยะตี ไม่ตีเอง",
      ok === true && r.end === "arrived" && map === "meadow-01" && nearest >= 0 && nearest <= 165 && after === attacks,
      `เริ่ม ${ok} · จบ ${r.end} (${r.stop}) ข้ามแมพ ${r.hops} · ${((Date.now() - t0) / 1000).toFixed(1)} วินาที · แมพ ${map} · สไลม์ใกล้สุด ${Number(nearest).toFixed(0)} px · คำขอตี ${attacks}→${after}`);
  } catch (err) {
    await page.shot("a5-fail");
    check("a5", "จากเมืองนำทางไปสไลม์ในทุ่ง", false, err.message);
  }

  check("a6", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
  }
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
