// (G18.12 · แชมป์ 25 ธ.ค. 2026) วัดเฟรมตอนใช้ของครั้งแรกเทียบครั้งที่สอง: สกิล โดนตี สตัน โล่แตก ตาย ของตก เลเวลอัป หน้าต่าง
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบโหมดทดลองเล่นของเราเอง (Job Lv สูงสุด):
//   node --import tsx tools/e2e/test-server.mts --port 2902 --save <ไฟล์ทิ้งได้> --playtest
//   (Vite ของเราเอง) npx vite --port 5301 --strictPort   (ใน packages/client)
//   node tools/e2e/first-use.mjs --client http://localhost:5301 --port 2902 --out <โฟลเดอร์> [--runs 2] [--query firstwarm=0]
// --query firstwarm=0 = ปิดการเตรียมใต้จอโหลด (วัดเทียบ A/B) · ผลเป็น JSON ที่ <out>/first-use.json · ลบโปรไฟล์ Chrome ทุกรอบ
// --class warrior|archer|mage|assassin|cleric|novice (ค่าเริ่ม warrior): archer/mage/assassin/cleric ใช้ ?archer=1 / ?mage=1 … (เซิร์ฟเวอร์ต้องเปิด UPCLASS_TRIAL_CLASSES=1)
//   novice ใช้เซิร์ฟเวอร์ --novice-lab · archer/mage วางสกิลที่ลงแต้มบนช่อง 1–6 แล้วกดเลข · --no-windows ข้ามการเปิดหน้าต่าง
// ก่อนลงแต้ม: กดเมาส์ซ้ายค้างที่มอนใกล้สุด 3 วินาทีทันทีหลังจอโหลดหาย (เจ้าของ: "เข้าวาร์ปแล้วค้าง ตีไม่ได้ ตีได้ทีละครั้ง")
// ทำอะไร (ราว 1 นาทีต่อรอบ):
//   1. เข้าทุ่งด้วยตัวละครใหม่ · จดเวลาจอโหลด และผลเตรียม (__upclassFirstUse: งานที่ทำ เวลาบนเธรดหลัก ชิ้นที่นานสุด)
//   2. ลงแต้มสกิล แล้วเดินเข้าหามอนใกล้สุด กดเลข 1–6 รอบแรก แล้วรอบสอง (ห่างปุ่มละ ~2.2 วินาที)
//      ระหว่างนั้นจดเวลาจริงของ: ฮิตแรกบนมอน คริติคอล สตัน โล่แตก มอนตาย ของตก เลเวลอัป เราโดนตี (จากเหตุการณ์ของห้อง)
//   3. เปิดหน้าต่าง I K J M P C ครั้งแรกและครั้งที่สอง (Esc ปิด)
//   รายงาน: เฟรมช้าสุดและจำนวนเฟรม ≥ 50 ms ในช่วงหลังเหตุการณ์ ครั้งแรกเทียบครั้งที่สอง
// --trace <ปุ่ม,...|hold|all> (G18.80): บันทึก trace ของ Chrome ทุกโพรเซสช่วงกดปุ่มนั้น (เช่น pierce หรือ Q) หรือช่วงตีค้างหลังเข้าแมพ (hold)
//   --trace load = ทั้งช่วงจอโหลด เฉพาะงานสร้าง pipeline/shader ของ Skia และ Dawn (ดูว่าตัวเตรียมใต้จอโหลดทำอะไรแล้ว) ไฟล์ trace-load-r<รอบ>.json
//   ได้ไฟล์ <out>/trace-*.json (เปิดใน DevTools/Perfetto) และสรุปในผล: แต่ละเธรดทำงานกี่ ms ในเฟรมช้าสุด เหตุการณ์ยาวสุด
// --inject <ไฟล์.js> (G18.80): ใส่สคริปต์ในหน้าก่อนเกมโหลด ผล __inj.take(เริ่ม, จบ) ของแต่ละปุ่มอยู่ใน skills[].inj (draw-kinds.inject.js = ชนิดการวาดที่เห็นครั้งแรก)
// --passes <n> (ค่าเริ่ม 2): กดทุกสกิลกี่รอบต่อการเปิดเกม (หัวหน้าขอศรทะลุ ≥ 3 ครั้งต่อรอบ: ใช้ --passes 3)
// ผลบอกชื่อการ์ดจอที่ WebGL เห็น (gpu): SwiftShader/llvmpipe = ตัวจำลอง ตัวเลขฝั่งการ์ดจอใช้แทนเครื่องผู้เล่นไม่ได้
//   ทำไม: เฟรมช้าของ E มีสคริปต์แค่ 4–9 ms ต้องเห็นเธรดการ์ดจอด้วย · trace ทำให้รอบช้าลงเล็กน้อย ใช้วัดหาเหตุ ไม่ใช้เทียบ A/B
// ข้อจำกัด: เหตุการณ์ที่เกิดพร้อมกัน (สกิลแรกที่ตีโดนครั้งแรก) อยู่ในช่วงเดียวกัน · สตัน/ของตก/เลเวลอัปต้องเกิดจริงจึงมีผล
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { GPU_BUILD_CATEGORIES, startTrace, stopTrace, summarizeFrame, writeTrace } from "./frame-trace.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5301").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2902"));
const SIZE = opt("size", args.includes("--phone") ? "393x676" : "1366x768");
const [W, H] = SIZE.split("x").map(Number);
// (G18.118) --phone: จอสัมผัส ละเอียด 3 เท่า (หรือ --dpr) ขนาดเริ่ม 393x676 = จอเดียวกับ phone-memory.mjs
const PHONE = args.includes("--phone");
const DPR = Number(opt("dpr", PHONE ? "3" : "1"));
const RUNS = Number(opt("runs", "1"));
const QUERY = opt("query", "");
const TRACE = new Set(opt("trace", "").split(",").map((k) => k.trim()).filter(Boolean).map((k) => (k === "Q" ? "1" : k)));
const wantTrace = (key) => TRACE.has(key) || TRACE.has("all");
const PASSES = Math.max(1, Number(opt("passes", "2")) || 2);
// (G18.80) --inject <ไฟล์.js>: สคริปต์ที่ใส่ในหน้าก่อนเกมโหลด (เช่น tools/e2e/draw-kinds.inject.js) · มี __inj.take(from, to) = ผลต่อปุ่มในช่วงนั้น
const INJECT = opt("inject", "") ? fs.readFileSync(path.resolve(opt("inject", "")), "utf8") : "";
/** ชื่อการ์ดจอที่ WebGL ของหน้าเห็น (แคนวาสทิ้ง ไม่แตะของเกม) */
const GPU_NAME = `(() => { const gl = document.createElement("canvas").getContext("webgl"); if (!gl) return { webgl: false };
  const x = gl.getExtension("WEBGL_debug_renderer_info"); const renderer = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  const vendor = String(x ? gl.getParameter(x.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR)); gl.getExtension("WEBGL_lose_context")?.loseContext();
  return { renderer, vendor, emulated: /swiftshader|llvmpipe|software|basic render/i.test(renderer) }; })()`;
const CLASS = opt("class", "warrior");
const WINDOWS = !args.includes("--no-windows");
// (G18.79) --windows-only: ไม่สู้ ไม่ลงแต้ม ไม่กดสกิล · หลังจอโหลดหายรอ --settle ms (ค่าเริ่ม 6000) แล้วเปิดหน้าต่าง
//   วัดการเปิดกระเป๋า (I) และหน้าต่างสกิล (K) ครั้งแรกโดยไม่มีเอฟเฟกต์ต่อสู้ปน · ผลมี surfaces (__upclassSurfaces ก่อน/หลังเปิด) และเลือดตอนเปิด
const WINDOWS_ONLY = args.includes("--windows-only");
// (G18.80 รอบ 4) --profile: โปรไฟล์ JS ของหน้า (สุ่มทุก 0.5 ms) ตั้งแต่จอโหลดหายจนจบรอบ → profile-r<run>.cpuprofile
//   เฟรมที่ค้างบนเธรดหลัก (เช่น crit 414 ms ใน Phaser step) ดูได้ว่าฟังก์ชันไหน: tools/e2e/profile-at.mjs
const PROFILE = args.includes("--profile");
const SETTLE_MS = Math.max(0, Number(opt("settle", "6000")) || 0);
// (G18.79 รอบ 2) --shots I,K: ภาพจอ shot-<ปุ่ม>-r<รอบ>.png ตอนเปิดครั้งแรก (รอเพิ่ม 600 ms ให้ผิวแผงขึ้นครบ) · ถ่ายหลังวัดเฟรมแล้ว
//   แต่หน้าต่างถัดไปช้าตามไปด้วย: ใช้รอบแยกที่ไม่เอาตัวเลขเวลา
const SHOTS = opt("shots", "").split(",").map((k) => k.trim().toUpperCase()).filter(Boolean);
/** ลงแต้มตามลำดับ (ค่า = ระดับเป้าหมาย) และสกิลที่วางบนช่องเลข (archer/mage) */
const LEARN = {
  // (G5.92) สกิลอาชีพเริ่ม 0: ลงท่าที่ต้องเรียนก่อนด้วย (Warrior รวม 17 จาก 18 แต้ม · G5.111 เงื่อนไขเป็นระดับ 5 จึงไม่พอลงผ่าหนัก)
  warrior: [{ "warrior.thrust": 5, "warrior.bash": 5, "warrior.skill1": 1, "warrior.guard": 5 }, { "warrior.rally": 1 }],
  archer: [{ "archer.volley": 5, "archer.brand": 5, "archer.seed": 5 }, { "archer.pierce": 1, "archer.rain": 1, "archer.thorns": 1 }],
  mage: [{ "mage541.fire.1": 1, "mage541.ice.1": 1, "mage541.lightning.1": 1, "mage541.earth.1": 1, "mage541.spirit.1": 1 }],
  // (G18.119) สองท่าแรกของสายก็พอดูวงคูลดาวน์และเอฟเฟกต์แรก
  assassin: [{ "assassin.gust": 5 }, { "assassin.spin": 1, "assassin.mist": 1 }],
  cleric: [{ "cleric.lance": 5 }, { "cleric.verdict": 1 }],
  novice: [{ "warrior.thrust": 5, "warrior.skill1": 1 }],
}[CLASS] ?? [];
const SLOT_SKILLS = {
  archer: ["archer.volley", "archer.pierce", "archer.brand", "archer.rain", "archer.seed", "archer.thorns"],
  mage: ["mage541.fire.1", "mage541.ice.1", "mage541.lightning.1", "mage541.earth.1", "mage541.spirit.1"],
  assassin: ["assassin.gust", "assassin.spin", "assassin.mist"],
  cleric: ["cleric.lance", "cleric.verdict"],
}[CLASS];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-first-use-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];

// พอร์ตที่เจ้าของเล่น เกมออนไลน์ และเครื่องมือของทีมอื่น: ไม่แตะเด็ดขาด
const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097]);
const clientPort = Number(new URL(CLIENT).port || 80);
if (FORBIDDEN.has(GAME_PORT) || FORBIDDEN.has(clientPort)) {
  console.error(`ห้ามใช้พอร์ต ${[...FORBIDDEN].join(" ")} (เจ้าของเล่นหรือเกมออนไลน์) · ใส่ --client และ --port ของเครื่องทดสอบเราเอง`);
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const r1 = (v) => Math.round(v * 10) / 10;

// (G5.92) สกิลใช้ด้วยเลขของช่องเท่านั้น: วางเองที่ช่อง 1–6 แล้วกดเลข · --trace Q ยังใช้ได้ (= ช่อง 1) · ผลของรอบเก่าใช้ชื่อ R T G B Y = 2–6
const SKILL_KEYS = [
  ["1", "Digit1", 49, "warrior.skill1"],
  ["2", "Digit2", 50, "warrior.thrust"],
  ["3", "Digit3", 51, "warrior.bash"],
  ["5", "Digit5", 53, "warrior.guard"],
  ["6", "Digit6", 54, "warrior.rally"],
];
const WINDOW_KEYS = [
  ["I", "KeyI", 73, "กระเป๋า"],
  ["K", "KeyK", 75, "สกิล"],
  ["J", "KeyJ", 74, "เควส"],
  ["M", "KeyM", 77, "แผนที่"],
  ["P", "KeyP", 80, "ปาร์ตี้"],
  ["C", "KeyC", 67, "ตัวละคร"],
];
// (G18.120) --more auto,quest: หน้าต่างที่ไม่มีปุ่มลัด เปิดต่อจากชุดบน · auto = ตั้งค่า AUTO (กรอบกระดาน) · quest = หน้ารายละเอียดเควส (แตะแถวแรกในสมุด J)
//   [คำสั่งเตรียมก่อนจับเวลา, คำสั่งเปิด, ชื่อ]
const MORE = {
  auto: ["", "__upclass.scene.auto.openSettings()", "ตั้งค่า AUTO"],
  quest: ["__upclass.scene.openQuestList()", "document.querySelector('.journal-row')?.click()", "รายละเอียดเควส"],
};
for (const key of opt("more", "").split(",").map((k) => k.trim()).filter((k) => MORE[k])) WINDOW_KEYS.push([key, MORE[key]]);
/** ช่วงที่ดูหลังเหตุการณ์ (ms): G18.12 เฟรมค้างมาที่ 0.4–0.9 วินาทีหลังกด */
const SKILL_WINDOW_MS = 1800;
const EVENT_WINDOW_MS = 1200;
const OPEN_WINDOW_MS = 900;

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

/** เวลาทุกเฟรม (แบบเดียวกับ skills.mjs) และเฟรมยาว (long-animation-frame) */
const INSTRUMENT = `(() => {
  if (globalThis.__fb) return;
  const raf = window.requestAnimationFrame.bind(window);
  const fb = (globalThis.__fb = { frames: [] });
  let last = 0;
  const tick = (t) => {
    if (last) fb.frames.push(t, t - last);
    last = t;
    if (fb.frames.length > 60000) fb.frames.splice(0, 30000);
    raf(tick);
  };
  raf(tick);
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) fb.loaf = (fb.loaf ?? []).concat({ startTime: e.startTime, duration: e.duration,
      render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0,
      scripts: (e.scripts ?? []).slice().sort((a, b) => b.duration - a.duration).slice(0, 2).map((x) => ({ ms: Math.round(x.duration), fn: x.sourceFunctionName, src: (x.sourceURL ?? "").split("/").pop()?.split("?")[0], inv: x.invoker })) }).slice(-300); }).observe({ type: "long-animation-frame", buffered: true });
  } catch {}
})()`;

/** หลังเข้าทุ่ง: จดเวลาเหตุการณ์จากห้อง (เซิร์ฟเวอร์ทดสอบมีเราคนเดียว: ฮิตบนมอนคือของเรา) และของตก/เลเวลอัปทุกเฟรม */
const RECORDER = `(() => {
  if (globalThis.__fu) return true;
  const l = __upclass.link;
  const fu = (globalThis.__fu = { ev: [] });
  const mark = (kind) => fu.ev.push([kind, performance.now()]);
  const selfId = __upclass.view().players.find((p) => p.self)?.id;
  l.on("hit", (e) => {
    if (e.targetKind === "monster") {
      mark("hit");
      if (e.critical) mark("crit");
      if (e.stunUntil) mark("stun");
      if (e.broke) mark("break");
      if (e.killed) mark("kill");
    } else if (e.targetId === l.sessionId && e.damage > 0 && !e.dodged) mark("hurt");
  });
  const level = () => { let v = 0; l.state?.players.forEach((p) => { if (p.id === selfId) v = p.level; }); return v; };
  let drops = l.state?.drops?.size ?? 0;
  let lvl = level();
  const poll = () => {
    const n = l.state?.drops?.size ?? 0;
    if (n > drops) mark("drop");
    drops = n;
    const v = level();
    if (v > lvl) mark("levelup");
    lvl = v;
    requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);
  return true;
})()`;

/** ตัวละครใหม่เจอหน้าตั้งชื่อก่อน (แบบ farm-crowd.mjs): ยืนยันชื่อจาก ?name= ทันที ไม่ได้ทดสอบหน้านั้น */
const AUTO_NAME = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;

class Page {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.warnings = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.method === "Runtime.consoleAPICalled" && (msg.params.type === "error" || msg.params.type === "warning")) {
        const text = msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300);
        (msg.params.type === "error" ? this.errors : this.warnings).push(text);
      }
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
  async mouse(type, x, y, buttons = 0) {
    await this.send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1 });
  }
  async press(code, vk, holdMs = 50) {
    const key = code === "Escape" ? "Escape" : code.slice(3).toLowerCase();
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(holdMs);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
}

async function launch(label) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const profile = path.join(OUT, `profile-${label}`);
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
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
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: PHONE });
  if (PHONE) await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INSTRUMENT });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
  if (INJECT) await page.send("Page.addScriptToEvaluateOnNewDocument", { source: INJECT });
  return { page, proc, debugPort, profile, exited: new Promise((r) => proc.once("exit", r)) };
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

async function waitFor(what, fn, timeoutMs = 30_000, every = 120) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

const SLOT = String(Date.now()).slice(-6);
function gameUrl(run) {
  const q = new URLSearchParams({ mute: "1", map: "meadow-01", slot: `fu${run}${SLOT}`, name: `fu${SLOT.slice(-4)}${run}`, port: String(GAME_PORT) });
  if (["archer", "mage", "assassin", "cleric"].includes(CLASS)) q.set(CLASS, "1");
  if (PHONE) q.set("touch", "1");
  for (const pair of QUERY.split("&").filter(Boolean)) {
    const [k, v = ""] = pair.split("=");
    q.set(k, v);
  }
  return `${CLIENT}/?${q}`;
}

async function learn(page, ranks) {
  const before = await page.read("__upclass.growth().log.length");
  const sent = await page.read(`__upclass.growth().requestLearn(${JSON.stringify(ranks)})`);
  if (!sent) return { ok: false, reason: "not-sent" };
  return waitFor("ผลลงแต้มสกิล", async () => {
    const lines = await page.read(`__upclass.growth().log.slice(${before})`);
    return lines?.find((l) => l.kind === "skills");
  }, 4_000).catch(() => ({ ok: false, reason: "no-answer" }));
}

/** จุดบนจอของตำแหน่งโลก (x, y) */
const screenOf = (page, x, y) =>
  page.eval(`(() => { const sc = __upclass.scene; const cam = sc.cameras.main; const cv = sc.game.canvas; const r = cv.getBoundingClientRect(); const k = r.width / cv.width;
    return { x: r.left + (${x} - cam.worldView.x) * cam.zoom * k, y: r.top + (${y} - cam.worldView.y) * cam.zoom * k }; })()`);

/** กดเมาส์ซ้ายค้างที่มอนใกล้สุด (ตามตัวที่ขยับ) ms มิลลิวินาที · นับคำขอตีที่ส่ง ท่าของเรา และฮิต */
/** (G18.80) เริ่ม trace และจดเวลาเทียบนาฬิกา · ไม่ต้องการ = undefined */
async function beginTrace(br, key) {
  if (!wantTrace(key)) return undefined;
  const h = await startTrace(br.debugPort);
  const mark = `fu:${key}:${Date.now()}`;
  const markPageMs = await br.page.eval(`(console.timeStamp(${JSON.stringify(mark)}), performance.now())`);
  return { h, mark, markPageMs };
}

/** หยุด trace เขียนไฟล์ · เฟรมช้าสุด ≥ 50 ms ในช่วง = สรุปว่าแต่ละเธรดทำอะไรในเฟรมนั้น */
async function endTrace(t, name, from, stats) {
  if (!t) return undefined;
  const events = await stopTrace(t.h);
  const file = `trace-${name}.json`;
  writeTrace(path.join(OUT, file), events);
  if (!(stats.worst >= 50) || stats.worstAt === null) return { file, events: events.length };
  const to = from + stats.worstAt;
  return { file, events: events.length, ...summarizeFrame(events, { mark: t.mark, markPageMs: t.markPageMs, from: to - stats.worst, to }) };
}

const traceLine = (tr) => (tr?.busy ? ` · trace ${tr.file}: ${tr.busy.slice(0, 3).map(([k, ms]) => `${k} ${ms}`).join(" · ")} · ยาวสุด ${tr.longest.slice(0, 3).map((x) => `${x.name}${x.fn ? "(" + x.fn + ")" : ""} ${x.ms}`).join(", ")}` : tr ? ` · trace ${tr.file}` : "");

async function holdAttack(page, ms, br) {
  // เดินเข้าไปติดมอนก่อน (เข้าแมพมามอนอยู่ห่าง 300+ px: ตีค้างไกล ๆ ไม่โดน)
  const first = await nearestMonster(page);
  if (!first) return { none: true };
  if (first.d > 80) await walk(page, first.x - 40, first.y + 8);
  const m = (await nearestMonster(page)) || first;
  const trace = br ? await beginTrace(br, "hold") : undefined;
  const at = await page.eval("performance.now()");
  const sent0 = (await page.read("__upclass.link.sentByType?.attack ?? 0")) ?? 0;
  let p = await screenOf(page, m.x, m.y);
  await page.mouse("mouseMoved", p.x, p.y);
  await page.mouse("mousePressed", p.x, p.y, 1);
  const end = Date.now() + ms;
  while (Date.now() < end) {
    await sleep(150);
    const now = await page.read(`(() => { const x = __upclass.scene.link.state.monsters.get(${JSON.stringify(m.id)}); return x && x.hp > 0 ? { x: x.x, y: x.y } : false; })()`);
    if (now) p = await screenOf(page, now.x, now.y);
    await page.mouse("mouseMoved", p.x, p.y, 1);
  }
  await page.mouse("mouseReleased", p.x, p.y);
  const to = await page.eval("performance.now()");
  const sent = ((await page.read("__upclass.link.sentByType?.attack ?? 0")) ?? 0) - sent0;
  const swings = await page.read(`__upclass.swings.filter((s) => s.own && s.at >= ${at}).length`);
  const hits = await page.eval(`__fu.ev.filter(([k, t]) => k === "hit" && t >= ${at} && t <= ${to}).length`);
  const stats = await windowStats(page, at, to);
  const tr = await endTrace(trace, "hold", at, stats);
  return { typeId: m.typeId, distance: Math.round(m.d), from: Math.round(first.d), sent, swings, hits, ...stats, ...(tr ? { trace: tr } : {}) };
}

/** เดินด้วยตัวเดินตามคลิกของเกม · รอหยุด */
async function walk(page, x, y, timeoutMs = 15_000) {
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return "no-route";
  const rec = await waitFor("เดินถึง", () =>
    page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 150).catch(() => ({ stop: "timeout" }));
  return rec.stop;
}
const nearestMonster = (page) =>
  page.read(`(() => { const l = __upclass.scene.link; const me = __upclass.predicted(); if (!me) return false; let best = false;
    l.state.monsters.forEach((m, id) => { if (m.hp <= 0) return; const d = Math.hypot(m.x - me.x, m.y - me.y);
      if (!best || d < best.d) best = { id, typeId: m.typeId, x: m.x, y: m.y, d }; }); return best; })()`);

/** อยู่ติดมอนก่อนกดสกิล (สกิลเล็งตัวที่ใกล้ตัวละครสุด) · เดินแล้วยังไกล (มอนเดินหนี) ลองอีกครั้ง */
async function closeIn(page) {
  let m = await nearestMonster(page);
  if (!m) return undefined;
  for (let i = 0; i < 2 && m && m.d > 80; i++) {
    await walk(page, m.x - 40, m.y + 8);
    m = (await nearestMonster(page)) || m;
  }
  return m.typeId;
}

const frames = (page, from, to) =>
  page.eval(`(() => { const f = __fb.frames, out = []; for (let i = 0; i < f.length; i += 2) if (f[i] >= ${from} && f[i] <= ${to}) out.push([f[i], f[i + 1]]); return out; })()`);

/** เฟรมช้าสุด อันดับสอง และจำนวนเฟรม ≥ 50 ms ในช่วง [from, to] */
async function windowStats(page, from, to) {
  const rows = await frames(page, from, to);
  const gaps = rows.map((r) => r[1]).sort((x, y) => y - x);
  const worstRow = rows.find((r) => r[1] === gaps[0]);
  const loaf = await page.eval(`(__fb.loaf ?? []).filter((e) => e.startTime >= ${from} - 50 && e.startTime <= ${to}).sort((p, q) => q.duration - p.duration).slice(0, 1)`);
  return {
    worst: r1(gaps[0] ?? 0),
    fromMs: Math.round(from),
    worstAt: worstRow ? Math.round(worstRow[0] - from) : null,
    second: r1(gaps[1] ?? 0),
    over50: gaps.filter((g) => g >= 50).length,
    frames: rows.length,
    ...(loaf[0] ? { loaf: { at: Math.round(loaf[0].startTime - from), ms: Math.round(loaf[0].duration), render: Math.round(loaf[0].render), scripts: loaf[0].scripts } } : {}),
  };
}

const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");

async function oneRun(run) {
  const br = await launch(`r${run}`);
  const a = br.page;
  try {
    // (G18.80) --trace load: จอโหลดทั้งช่วง (ชุดเบา GPU_BUILD_CATEGORIES) ไว้ดูว่าตัวเตรียมสร้าง pipeline ไหนแล้ว
    const loadTrace = wantTrace("load") ? await startTrace(br.debugPort, GPU_BUILD_CATEGORIES) : undefined;
    const navAt = Date.now();
    await a.send("Page.navigate", { url: gameUrl(run) });
    let seen;
    await waitFor("เข้าทุ่ง", async () => {
      const v = await a.read("__upclass.view()");
      seen = v ? { status: v.status, mapId: v.mapId, self: v.players?.some((p) => p.self), ...(await a.eval("(() => { const sc = __upclass.scene; return { naming: !!sc.naming?.open, arrival: !!sc.arrival, stateMap: sc.link.state?.mapId, text: document.body.innerText.slice(0, 160) }; })()").catch((e) => ({ probe: String(e).slice(0, 120) }))), errors: a.errors.slice(0, 3) } : await a.eval("location.href + ' ' + document.title").catch(() => "no-page");
      return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
    }, 90_000, 300).catch((e) => { throw new Error(`${e.message} · เห็น ${JSON.stringify(seen)}`); });
    await waitFor("จอโหลดหาย", async () => (await coverUp(a)) === false, 40_000, 100);
    const loadMs = Date.now() - navAt;
    if (loadTrace) writeTrace(path.join(OUT, `trace-load-r${run}.json`), await stopTrace(loadTrace));
    const gpu = await a.eval(GPU_NAME).catch((e) => ({ error: String(e).slice(0, 120) }));
    log(`รอบ ${run}: การ์ดจอ ${gpu.renderer ?? JSON.stringify(gpu)}${gpu.emulated ? " (ตัวจำลอง: ตัวเลขฝั่งการ์ดจอใช้แทนเครื่องผู้เล่นไม่ได้)" : ""}`);
    const warm = await a.eval("globalThis.__upclassFirstUse ? { off: __upclassFirstUse.off, items: __upclassFirstUse.items(), stat: __upclassFirstUse.stat, runs: __upclassFirstUse.runs ?? null, windows: (__upclassFirstUse.win?.log ?? []).map((l) => l.action + (l.opened ? '' : '(ไม่ขึ้น)')), stopped: __upclassFirstUse.win?.stopped ?? '' } : null");
    log(`รอบ ${run}: จอโหลด ${(loadMs / 1000).toFixed(1)} วินาที · เตรียม ${warm ? (warm.off ? "ปิด" : `${warm.stat.done} ชิ้น ${r1(warm.stat.mainMs)} ms นานสุด ${warm.stat.worstKey} ${r1(warm.stat.worstMs)} ms · พัง ${warm.stat.errors} · หน้าต่าง ${warm.windows.join(" ") || "ไม่ได้เตรียม"}${warm.stopped ? ` (หยุด: ${warm.stopped})` : ""}`) : "ไม่มีข้อมูล (ไม่ใช่ Vite dev?)"}`);
    await a.eval(RECORDER);
    let profileFrom;
    if (PROFILE) {
      await a.send("Profiler.enable");
      await a.send("Profiler.setSamplingInterval", { interval: 500 });
      await a.send("Profiler.start");
      profileFrom = await a.eval("performance.now()");
    }
    const job = await a.read("(() => { const sc = __upclass.scene; const me = sc.link.state?.players?.get(sc.link.sessionId); return me?.archerTrial ? \"archer-trial\" : me?.mageTrial ? \"mage-trial\" : sc.growthJob ?? null; })()");
    const hold = WINDOWS_ONLY ? null : await holdAttack(a, 3000, br);
    for (const st of WINDOWS_ONLY ? [] : LEARN) await learn(a, st);
    await sleep(WINDOWS_ONLY ? SETTLE_MS : 800);
    let keys = WINDOWS_ONLY ? [] : CLASS === "warrior" ? SKILL_KEYS : CLASS === "novice" ? SKILL_KEYS.slice(0, 1) : [];
    if (keys.length) {
      // (G5.92) แถบลัดไม่วางดาบกวาดให้แล้ว · เซิร์ฟเวอร์โหมด Novice ไม่ได้เรียนดาบกวาด: ช่อง 1 เป็นฟันฉับตามค่าเริ่ม
      const ranks = (await a.read("__upclass.hotbar.ranks()")) ?? {};
      for (const [slot, , , id] of keys) if ((ranks[id] ?? 0) > 0) await a.eval(`__upclass.hotbar.place(${JSON.stringify(slot)}, ${JSON.stringify(id)})`);
    }
    if (SLOT_SKILLS && !WINDOWS_ONLY) {
      const ranks = (await a.read("__upclass.hotbar.ranks()")) ?? {};
      const usable = SLOT_SKILLS.filter((id) => (ranks[id] ?? 0) > 0);
      usable.forEach((id, i) => void a.eval(`__upclass.hotbar.place("${i + 1}", ${JSON.stringify(id)})`));
      keys = usable.map((id, i) => [id.split(".").slice(1).join("."), `Digit${i + 1}`, 49 + i]);
      await sleep(300);
    }

    // สกิล: รอบแรกทุกปุ่ม แล้วรอบสอง (ตั้งโล่ ช่อง 5 คูลดาวน์ 12 วินาที: รอบสองห่างกว่านั้น)
    const skills = [];
    for (let pass = 1; pass <= PASSES; pass++) {
      for (const [key, code, vk] of keys) {
        const near = await closeIn(a);
        const trace = await beginTrace(br, key);
        const at = await a.eval("performance.now()");
        await a.press(code, vk);
        await sleep(SKILL_WINDOW_MS);
        const to = await a.eval("performance.now()");
        const hits = await a.eval(`__fu.ev.filter(([k, t]) => k === "hit" && t >= ${at} && t <= ${to}).length`);
        const stats = await windowStats(a, at, to);
        const tr = await endTrace(trace, `${key}-p${pass}-r${run}`, at, stats);
        const inj = INJECT ? await a.eval(`globalThis.__inj?.take?.(${at}, ${to}) ?? null`).catch(() => null) : null;
        skills.push({ key, pass, near, hits, ...stats, ...(tr ? { trace: tr } : {}), ...(inj ? { inj } : {}) });
        await sleep(400);
      }
    }

    // เหตุการณ์จากห้อง: ครั้งแรกเทียบครั้งที่สอง (ครั้งที่สองต้องห่างครั้งแรกเกินช่วงที่ดู)
    const ev = await a.eval("__fu.ev");
    const events = {};
    for (const kind of ["hit", "crit", "stun", "break", "kill", "drop", "levelup", "hurt"]) {
      const times = ev.filter((e) => e[0] === kind).map((e) => e[1]);
      if (!times.length) {
        events[kind] = { seen: 0 };
        continue;
      }
      const first = times[0];
      const second = times.find((t) => t > first + EVENT_WINDOW_MS);
      events[kind] = {
        seen: times.length,
        first: await windowStats(a, first - 30, first + EVENT_WINDOW_MS),
        ...(second !== undefined ? { second: await windowStats(a, second - 30, second + EVENT_WINDOW_MS) } : {}),
      };
    }

    // หน้าต่าง: เปิดครั้งแรกและครั้งที่สอง
    const SURFACES = "globalThis.__upclassSurfaces ? { ...__upclassSurfaces } : null";
    const SELF_HP = "(() => { const sc = __upclass.scene; const me = sc.link.state?.players?.get(sc.link.sessionId); return me ? { hp: me.hp, maxHp: me.maxHp } : null; })()";
    const before = { surfaces: await a.eval(SURFACES), self: await a.read(SELF_HP), sinceLoadMs: Date.now() - navAt - loadMs };
    const windows = [];
    for (const pass of WINDOWS ? [1, 2] : []) {
      for (const [key, code, vk, keyName] of WINDOW_KEYS) {
        const more = Array.isArray(code) ? code : undefined;
        const name = more ? more[2] : keyName;
        if (more?.[0]) { await a.eval(`void ${more[0]}`); await sleep(900); }
        // (G18.79) --trace I,K: trace ตอนเปิดหน้าต่างครั้งแรก (ครั้งที่สองไม่ trace)
        const trace = pass === 1 ? await beginTrace(br, key) : undefined;
        const at = await a.eval("performance.now()");
        if (more) await a.eval(`void ${more[1]}`);
        else await a.press(code, vk);
        await sleep(OPEN_WINDOW_MS);
        const to = await a.eval("performance.now()");
        const stats = await windowStats(a, at, to);
        const tr = await endTrace(trace, `${key}-w${pass}-r${run}`, at, stats);
        windows.push({ key, name, pass, ...stats, ...(tr ? { trace: tr } : {}) });
        if (pass === 1 && SHOTS.includes(key.toUpperCase())) {
          await sleep(600);
          const { data } = await a.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT, `shot-${key}-r${run}.png`), Buffer.from(data, "base64"));
        }
        await a.press("Escape", 27);
        await sleep(450);
        if (more) { await a.press("Escape", 27); await sleep(450); }
      }
    }
    // (G18.80) --inject: ทุกชนิดที่หน้าเคยวาด พร้อมเวลา (ms ของ performance.now) ไว้เทียบกับช่วงจอโหลด
    const injAll = INJECT ? await a.eval("globalThis.__inj?.take?.(0, 1e12) ?? null").catch(() => null) : null;
    const surfaces = { before, after: { surfaces: await a.eval(SURFACES), self: await a.read(SELF_HP) } };
    let profile;
    if (PROFILE) {
      const to = await a.eval("performance.now()");
      const { profile: p } = await a.send("Profiler.stop");
      profile = `profile-r${run}.cpuprofile`;
      fs.writeFileSync(path.join(OUT, profile), JSON.stringify(p));
      profile = { file: profile, fromPageMs: Math.round(profileFrom), toPageMs: Math.round(to) };
    }
    return { job, gpu, loadMs, warm, hold, skills, events, windows, surfaces, ...(injAll ? { injAll } : {}), ...(profile ? { profile } : {}), errors: a.errors.slice(0, 8), warnings: a.warnings.slice(0, 8) };
  } finally {
    await closeChrome(br);
    fs.rmSync(br.profile, { recursive: true, force: true });
  }
}

const line = (s) => `ช้าสุด ${s.worst} ms (+${s.worstAt}) อันดับ 2 ${s.second} · ≥50 ms ${s.over50}${s.loaf ? ` · เฟรมยาว ${s.loaf.ms} ms วาด ${s.loaf.render}` : ""}`;

async function main() {
  log(`first-use.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ${RUNS} รอบ · อาชีพ ${CLASS} · query "${QUERY}" · ผลที่ ${OUT}`);
  const runs = [];
  for (let run = 1; run <= RUNS; run++) {
    const r = await oneRun(run).catch((e) => ({ error: String(e?.stack ?? e).slice(0, 500) }));
    runs.push(r);
    if (r.error) {
      log(`รอบ ${run}: หยุด · ${r.error}`);
      continue;
    }
    if (!r.hold) log(`รอบ ${run} อาชีพ ${r.job} · ไม่สู้ (--windows-only) รอ ${SETTLE_MS} ms หลังจอโหลด`);
    else log(`รอบ ${run} อาชีพ ${r.job} · ตีค้างหลังเข้าแมพ: ${r.hold.none ? "ไม่มีมอน" : `${line(r.hold)}${traceLine(r.hold.trace)} · ส่งคำขอตี ${r.hold.sent} ท่าของเรา ${r.hold.swings} ฮิต ${r.hold.hits}${r.hold.hits ? "" : " ⚠ ไม่โดน (ตัวเลขนี้ไม่ใช่ตีจริง)"} · มอน ${r.hold.typeId} ห่าง ${r.hold.distance} (เดินจาก ${r.hold.from})`}`);
    for (const s of r.skills) log(`รอบ ${run} สกิล ${s.key} ครั้งที่ ${s.pass}: ${line(s)}${traceLine(s.trace)} · ฮิต ${s.hits}${s.hits || s.key === "5" || s.key === "6" ? "" : " ⚠ ไม่โดน"}${s.near ? ` · ${s.near}` : " · ไม่มีมอนใกล้"}`);
    for (const [kind, e] of Object.entries(r.events)) {
      if (!e.seen) log(`รอบ ${run} ${kind}: ไม่เกิด`);
      else log(`รอบ ${run} ${kind} (${e.seen} ครั้ง): แรก ${line(e.first)}${e.second ? ` | สอง ${line(e.second)}` : " | ไม่มีครั้งที่สองที่ห่างพอ"}`);
    }
    for (const w of r.windows) log(`รอบ ${run} หน้าต่าง ${w.name} (${w.key}) ครั้งที่ ${w.pass}: ${line(w)}${traceLine(w.trace)}`);
    const sf = r.surfaces?.before?.surfaces;
    if (sf) log(`รอบ ${run} ผิวหน้าต่างก่อนเปิด (${r.surfaces.before.sinceLoadMs} ms หลังจอโหลด): สร้าง ${sf.made} นอกเธรด ${sf.async} · เธรดหลักรวม ${sf.mainMs.toFixed?.(1) ?? sf.mainMs} ms นานสุด ${sf.worstMs.toFixed?.(1) ?? sf.worstMs} ms · เลือด ${r.surfaces.before.self?.hp}/${r.surfaces.before.self?.maxHp} → ${r.surfaces.after.self?.hp}/${r.surfaces.after.self?.maxHp}`);
    if (r.errors.length) log(`รอบ ${run} error: ${r.errors.join(" | ")}`);
  }
  fs.writeFileSync(path.join(OUT, "first-use.json"), JSON.stringify({ size: SIZE, query: QUERY, class: CLASS, runs }, null, 2));
  // ผ่าน = ไม่มี error · ครั้งแรกของทุกอย่างไม่มีเฟรม ≥ 50 ms (ตัวเลขไว้เทียบ A/B ไม่ใช่เกณฑ์ตัดสินเดียว)
  const firsts = runs.flatMap((r) => [
    ...(r.skills ?? []).filter((s) => s.pass === 1).map((s) => [`สกิล ${s.key}`, s]),
    ...Object.entries(r.events ?? {}).filter(([, e]) => e.first).map(([k, e]) => [k, e.first]),
    ...(r.windows ?? []).filter((w) => w.pass === 1).map((w) => [`หน้าต่าง ${w.key}`, w]),
  ]);
  const slow = firsts.filter(([, s]) => s.over50 > 0).map(([k]) => k);
  const ok = runs.every((r) => !r.error && r.errors.length === 0) && slow.length === 0;
  log(`สรุป: ${ok ? "ผ่าน" : "ไม่ผ่าน"} · ครั้งแรกที่มีเฟรม ≥ 50 ms: ${slow.join(" ") || "ไม่มี"}`);
  process.exit(ok ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
