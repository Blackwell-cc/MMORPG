// (G18.85 · แชมป์ ทีม H 25 ธ.ค. 2026) ตรวจแถบลัดที่วาดเฉพาะช่อง และเสียงหน้าต่างในเบราว์เซอร์จริง
//
// สามส่วน (Warrior --playtest ในทุ่ง AUTO กลางฝูง · Chrome ไม่มีหน้าจอ เงียบ --mute-audio และ ?mute=1):
//   1. นับการวาดแถบลัดต่อวินาทีระหว่างสู้ (__upclassHud.hotbarDraws) และงานของตัวฟังเสียงหน้าต่าง (uiSounds.stats)
//   2. ภาพเดียวกัน: ทุก --every ms อ่านพิกเซลแถบหลังวาดเฉพาะช่อง เทียบกับวาดทั้งแถบใหม่ และกับวิธีเดิม (วาดกรอบทุกครั้ง ไม่มีชั้นฐาน)
//      (__upclassHud.hotbarPixelCheck) · ระหว่างนั้นกด Shift (วิ่ง) และ 7 (ยา) ให้ช่องอื่นมีคูลดาวน์ด้วย
//   3. หน้าต่าง: ระหว่างจอโหลด (ตัวเตรียมเปิดกระเป๋าและสกิล hushWindowSounds 500) ต้องไม่มีเสียงหน้าต่าง
//      แล้วเปิดและปิดทุกหน้าต่างจากปุ่มลัด I K J M P C และปุ่มเมนูที่ไม่ล็อก ทีละบาน: ต้องได้ uiOpen 1 ครั้ง และ uiClose 1 ครั้ง
// ใช้: node tools/e2e/lighter-hud.mjs --out <โฟลเดอร์> [--seconds 15] [--checks 12] [--every 1500] [--rate 1] [--dpr 1] [--size 1366x768] [--tol 1] [--headed]
//      [--frames-only] [--label <ชื่อ>]: วัดแค่เวลาเฟรม (ส่วน 1) ใช้เทียบก่อนและหลัง G18.85 · ผลเป็น lighter-hud-<ชื่อ>.json
// ภาพต่างเกิน --tol จาก 255 (ค่าที่เห็นได้: สีคูณความทึบ) = ไม่ผ่าน · บอกช่องตาราง 40 × 20 px และเก็บภาพซูม pixel-<ครั้ง>-<คู่>.png ใน --out
// ข้อยกเว้นที่รู้แล้ว (หัวหน้ารับ 25 ธ.ค.): เฉพาะ "ทั้งแถบ/เดิม" ยอมได้ไม่เกิน 80 px และต่างมากสุด 45/255 (วัดที่ --tol 1: 75 px มากสุด 41
// ที่มุมใบไม้ซ้ายล่างและขอบเงาบน · พื้นแถบที่เก็บไว้วาดเงาตอนเฟรมแรก) · "เฉพาะช่อง/ทั้งแถบ" และ "วาดซ้ำ" ยังต้องเป็น 0
// เปิด Vite และเซิร์ฟเวอร์ทดสอบเองบนพอร์ตว่าง ไฟล์ชั่วคราวอยู่ใน TEMP (ลบเองเมื่อจบ) · ห้ามใช้พอร์ต 2567 5173 8080 8096 8097 20249
// ไม่แตะเกมจริง: ก่อนเริ่มอ่าน http://127.0.0.1:8097/health อย่างเดียว · exit 0 = ผ่านทั้งหมด · 1 = มีข้อที่ไม่ผ่าน · 2 = เตรียมไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const SECONDS = Number(opt("seconds", "15"));
const CHECKS = Number(opt("checks", "12"));
const EVERY = Number(opt("every", "1500"));
const RATE = Number(opt("rate", "1"));
const DPR = Number(opt("dpr", "1"));
const TOL = Number(opt("tol", "1"));
/** ข้อยกเว้นที่รู้แล้วของ ทั้งแถบ/เดิม (ดูหัวไฟล์) · เกินนี้ = มีอะไรเปลี่ยนจริง */
const OLD_LIMIT = { over: 80, max: 45 };
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const HEADED = flag("headed");
const LEVEL = Number(opt("level", "8"));
/** วัดแค่เวลาเฟรมและการวาด (ไม่ตรวจภาพและหน้าต่าง): ใช้กับรุ่นก่อน G18.85 ที่ไม่มีตัวตรวจภาพ */
const FRAMES_ONLY = flag("frames-only");
const LABEL = opt("label", "");
const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097, 20249]);
const REPO = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const CLIENT_DIR = path.join(REPO, "packages", "client");
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-lighter-hud-${STAMP}`)));
const TMP = path.join(os.tmpdir(), `upclass-lighter-hud-tmp-${STAMP}`);
const PREFIX = "lh";
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const r1 = (v) => Math.round(v * 10) / 10;

function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}
async function freePort() {
  for (;;) {
    const port = await new Promise((resolve, reject) => {
      const srv = net.createServer();
      srv.unref();
      srv.on("error", reject);
      srv.listen(0, "127.0.0.1", () => {
        const { port: p } = srv.address();
        srv.close(() => resolve(p));
      });
    });
    if (!FORBIDDEN.has(port)) return port;
  }
}
async function waitFor(what, fn, timeoutMs = 20_000, every = 150) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const v = await fn();
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}
const CHILDREN = [];
const own = (proc) => (CHILDREN.push(proc), proc);
async function stopChildren() {
  for (const proc of CHILDREN.splice(0).reverse()) {
    if (proc.exitCode !== null) continue;
    proc.kill();
    await Promise.race([new Promise((r) => proc.once("exit", r)), sleep(5000)]);
  }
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

async function startServers() {
  const viteBin = path.join(REPO, "node_modules", "vite", "bin", "vite.js");
  if (!fs.existsSync(viteBin)) throw new Error(`ไม่พบ Vite ที่ ${viteBin}`);
  fs.mkdirSync(TMP, { recursive: true });
  const env = { ...process.env, UPCLASS_NEAR_MONSTERS: "1", UPCLASS_AREA_EVENTS: "1", UPCLASS_COMPACT_STATE: "1", UPCLASS_OWNER_FIELDS: "1" };
  for (const k of ["UPCLASS_ACCOUNTS", "UPCLASS_NOVICE_ENTRY", "UPCLASS_ACCOUNT_ORIGIN", "UPCLASS_ENV"]) delete env[k];
  const spawnLogged = (label, argv, cwd) => {
    const fd = fs.openSync(path.join(TMP, `${label}.log`), "w");
    return own(spawn(process.execPath, argv, { cwd, env, stdio: ["ignore", fd, fd], windowsHide: true }));
  };
  const vitePort = await freePort();
  spawnLogged("vite", [viteBin, "--port", String(vitePort), "--strictPort"], CLIENT_DIR);
  const port = await freePort();
  spawnLogged("server", ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(port), "--save", path.join(TMP, "warrior.sqlite"), "--playtest", "--level-for", `${PREFIX}=${LEVEL}`], REPO);
  const client = `http://localhost:${vitePort}`;
  await waitFor("Vite ตอบ", async () => (await fetch(client).then((r) => r.ok, () => false)) || undefined, 60_000, 300);
  await waitFor(`เซิร์ฟเวอร์พอร์ต ${port}`, () => portOpen(port), 90_000, 300);
  return { client, port };
}

/** ห่อ scene.uiSound ทันทีที่ฉากเกิด (ก่อนตัวเตรียมหน้าต่างใต้จอโหลด) · __lhSounds = เสียงปุ่มและหน้าต่างที่เล่น */
const SOUND_LOG = `(() => { globalThis.__lhSounds = []; const t = setInterval(() => { const sc = globalThis.__upclass?.scene;
  if (!sc || typeof sc.uiSound !== "function" || sc.__lhWrapped) return; const orig = sc.uiSound.bind(sc);
  sc.uiSound = (k, id) => { if (/^(click|uiOpen|uiClose|uiTab)$/.test(k)) __lhSounds.push({ k, t: Math.round(performance.now()) }); return orig(k, id); };
  sc.__lhWrapped = true; clearInterval(t); }, 5); })()`;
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
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) (this.pending.get(msg.id)(msg), this.pending.delete(msg.id));
    });
  }
  send(method, params = {}, timeoutMs = 30_000) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), timeoutMs);
      this.pending.set(i, (msg) => (clearTimeout(timer), msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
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
  async key(code, key, vk) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
    await sleep(60);
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
  }
}

async function launch(chrome) {
  const debugPort = await freePort();
  const profile = path.join(TMP, "chrome");
  const proc = own(spawn(chrome, [
    ...(HEADED ? ["--window-position=-2600,40"] : ["--headless=new"]),
    `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" }));
  let target;
  for (let i = 0; i < 60 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => undefined);
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const page = new Page(ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  if (!HEADED) await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: SOUND_LOG });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME });
  return { page, proc, debugPort, exited: new Promise((r) => proc.once("exit", r)) };
}
async function closeChrome(br) {
  try {
    const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${br.debugPort}/json/version`)).json();
    const ws = new WebSocket(webSocketDebuggerUrl);
    await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
    ws.send(JSON.stringify({ id: 1, method: "Browser.close" }));
  } catch {
    /* ปิดไปแล้ว */
  }
  await Promise.race([br.exited, sleep(8000)]);
  if (br.proc.exitCode === null) br.proc.kill();
}

const coverUp = (page) => page.read("(() => { const sc = __upclass.scene; return !!sc.arrival || !!sc.transferScreen?.isShown; })()");
async function enter(page, ctx) {
  const id = `w${String(Date.now()).slice(-5)}`;
  const q = new URLSearchParams({ mute: "1", port: String(ctx.port), map: "meadow-01", slot: `${PREFIX}${id}`, name: `${PREFIX}${id}` });
  await page.send("Page.navigate", { url: `${ctx.client}/?${q}` });
  await waitFor("เข้าทุ่ง", async () => {
    const v = await page.read("(() => { const s = __upclass.scene; return { status: s.link.status, mapId: s.mapId, self: !!s.link.state?.players?.get(s.link.sessionId) }; })()");
    return v?.status === "connected" && v.mapId === "meadow-01" && v.self ? v : undefined;
  }, 90_000, 300);
  await waitFor("จอโหลดหาย", async () => (await coverUp(page)) === false, 60_000, 150);
  await sleep(1500);
}
async function learn(page, ranks) {
  const before = await page.read("__upclass.growth().log.length");
  if (!(await page.read(`__upclass.growth().requestLearn(${JSON.stringify(ranks)})`))) return false;
  return waitFor("ผลลงแต้มสกิล", async () => (await page.read(`__upclass.growth().log.slice(${before})`))?.find((l) => l.kind === "skills"), 4_000).then(() => true, () => false);
}
const WARRIOR_HUNT = ["warrior.skill1", "warrior.thrust", "warrior.bash", "warrior.cleave", "warrior.storm", "warrior.quake"];
async function warriorSkills(page) {
  // (G5.92) ทุกท่าเริ่ม 0: รอแค่รู้ระดับ แล้วลงท่าที่ต้องเรียนก่อนด้วย (รวม 13 จาก 14 แต้ม)
  await waitFor("รู้ระดับสกิลตั้งต้น", async () => {
    const r = await page.read("__upclass.hotbar.ranks()");
    return r && "warrior.skill1" in r ? r : undefined;
  }, 15_000).catch(() => undefined);
  for (const step of [{ "warrior.thrust": 1, "warrior.bash": 1, "warrior.skill1": 3, "warrior.guard": 1 }, { "warrior.cleave": 3, "warrior.rally": 2 }, { "warrior.storm": 1, "warrior.quake": 1 }]) await learn(page, step);
  await sleep(400);
  const ranks = (await page.read("__upclass.hotbar.ranks()")) ?? {};
  const use = WARRIOR_HUNT.filter((id) => (ranks[id] ?? 0) > 0);
  for (const [i, id] of use.entries()) await page.read(`__upclass.hotbar.place("${i + 1}", ${JSON.stringify(id)})`);
  return use;
}
const PACK = `(() => { const sc = __upclass.scene; const me = __upclass.predicted(); if (!me) return null; const ms = [];
  sc.link.state.monsters.forEach((m) => { if (m.hp > 0) ms.push({ x: m.x, y: m.y }); });
  let best = null; for (const a of ms) { const d = Math.hypot(a.x - me.x, a.y - me.y); if (d > 1800) continue; let n = 0, sx = 0, sy = 0;
    for (const b of ms) if (Math.hypot(a.x - b.x, a.y - b.y) < 260) { n++; sx += b.x; sy += b.y; }
    const score = n - d / 600; if (!best || score > best.score) best = { score, n, x: Math.round(sx / n), y: Math.round(sy / n), d: Math.round(d) }; }
  return best; })()`;
async function goToPack(page) {
  const pack = await page.read(PACK);
  if (!pack) return null;
  await page.read(`(() => { const p = __upclass.predicted(); return !!p && !!__upclass.scene.clickMove.start(p, { x: ${pack.x}, y: ${pack.y}, kind: "ground" }, performance.now()); })()`);
  const end = Date.now() + 12_000;
  while (Date.now() < end) {
    const me = await page.read("__upclass.predicted()");
    if (me && Math.hypot(me.x - pack.x, me.y - pack.y) < 180) break;
    await sleep(300);
  }
  return pack;
}
async function startAuto(page) {
  await page.read(`(() => { const a = __upclass.scene.auto; const ids = [...new Set(Object.values(__upclass.hotbar.slots()).flatMap((e) => e?.kind === "skill" ? [e.id] : []))];
    Object.assign(a.config, { skills: ids, basic: true, hp: 45, mp: 15 }); if (!a.active) a.press(); return a.active; })()`);
  await sleep(300);
  return !!(await page.read("__upclass.scene.auto.active"));
}

const DRAWS = "__upclassHud.hotbarDraws?.() ?? null";
/** เวลาเฟรม: ช่วงห่าง requestAnimationFrame + เวลาใน update() ของ HUD (ห่อเมธอดของตัว HUD จริง ใช้ได้ทั้งรุ่นก่อนและหลัง G18.85) */
const FRAMES_START = `(() => { const g = globalThis; g.__lhFrames = { t: [], hud: [], stop: false }; const h = g.__upclassHud?.owner;
  if (h && !h.__lhTimed) { const u = h.update.bind(h); h.update = (...a) => { const t0 = performance.now(); try { return u(...a); } finally { g.__lhFrames?.hud.push(performance.now() - t0); } }; h.__lhTimed = true; }
  const f = g.__lhFrames; const loop = (ts) => { if (f.stop) return; f.t.push(ts); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return !!h; })()`;
const FRAMES_STOP = `(() => { const f = globalThis.__lhFrames; f.stop = true; const gaps = f.t.slice(1).map((t, i) => t - f.t[i]).sort((a, b) => a - b);
  const q = (a, p) => a.length ? Math.round(a[Math.min(a.length - 1, Math.floor(a.length * p))] * 100) / 100 : null;
  const hud = f.hud.slice().sort((a, b) => a - b), sum = (a) => a.reduce((s, x) => s + x, 0);
  return { frames: f.t.length, gapP50: q(gaps, 0.5), gapP95: q(gaps, 0.95), gapMax: q(gaps, 1), over20: gaps.filter((g) => g > 20).length, over33: gaps.filter((g) => g > 33.4).length,
    hudCalls: hud.length, hudMean: hud.length ? Math.round((sum(hud) / hud.length) * 1000) / 1000 : null, hudP95: q(hud, 0.95), hudMax: q(hud, 1) }; })()`;
const metrics = async (page) => Object.fromEntries(((await page.send("Performance.getMetrics").catch(() => ({ metrics: [] }))).metrics ?? []).map((m) => [m.name, m.value]));
const WATCHER = "(() => { const s = __upclass.scene.uiSounds?.stats; return s ? { ...s } : null; })()";
const COOLDOWNS = "__upclassHud.slots().filter((s) => s.face?.active).map((s) => s.key)";
/** หน้าต่างที่เห็นอยู่ + เงียบโดยตั้งใจไหม (quietDialog ตัวเดียวกับเกม: กล่องคุย กระดานภารกิจ ป๊อปไอเทม ...) */
const OPEN_DIALOGS = `(async () => {
  // สำรองถ้านำเข้าไม่ได้: สำเนากฎใน ui-sounds.ts (G16.48)
  let quietDialog = (cls, quiet) => quiet || /(^|\\s)(tdlg|v88-pop|nm-root|bg-root)(\\s|$)/.test(cls) || (/(^|\\s)tboard-frame(\\s|$)/.test(cls) && !/(^|\\s)hwin-frame(\\s|$)/.test(cls));
  try { ({ quietDialog } = await import("/src/ui/ui-sounds.ts")); } catch {}
  return [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.checkVisibility()).map((d) => { const cls = typeof d.className === "string" ? d.className : "";
    return { name: cls.split(" ")[0] || d.tagName.toLowerCase(), quiet: quietDialog(cls, d.getAttribute("data-sfx") === "none") }; }); })()`;

/** ส่วน 1: นับการวาดแถบและงานตัวฟังระหว่างสู้ (ไม่อ่านพิกเซลในช่วงนี้ เพราะการตรวจภาพบังคับวาดทั้งแถบ) */
async function countDraws(page) {
  const d0 = await page.read(DRAWS), w0 = await page.read(WATCHER);
  await page.send("Performance.enable").catch(() => {});
  const m0 = await metrics(page);
  const timed = await page.eval(FRAMES_START).catch(() => false);
  const t0 = Date.now();
  let busy = 0, samples = 0;
  while (Date.now() - t0 < SECONDS * 1000) {
    await sleep(500);
    samples++;
    if (((await page.read(COOLDOWNS)) ?? []).length) busy++;
  }
  const s = (Date.now() - t0) / 1000;
  const frames = await page.eval(FRAMES_STOP).catch(() => null);
  const m1 = await metrics(page);
  const d1 = await page.read(DRAWS), w1 = await page.read(WATCHER);
  // งานเธรดหลักต่อเฟรม (Chrome Performance.getMetrics): ทั้งหมด และเฉพาะ JS
  const perFrame = (k) => (frames?.frames && m1[k] !== undefined ? Math.round(((m1[k] - m0[k]) * 1000 * 100) / frames.frames) / 100 : null);
  const frameTimes = frames && { ...frames, hudTimed: timed, taskMsPerFrame: perFrame("TaskDuration"), scriptMsPerFrame: perFrame("ScriptDuration") };
  const per = (a, b, k) => (a && b ? r1((b[k] - a[k]) / s) : null);
  return {
    seconds: r1(s),
    frameTimes,
    cooldownShare: samples ? Math.round((busy / samples) * 100) : 0,
    perSecond: { full: per(d0, d1, "full"), partial: per(d0, d1, "partial"), slots: per(d0, d1, "slots"), watcherRecords: per(w0, w1, "records"), watcherFlushes: per(w0, w1, "flushes"), watcherRewatch: per(w0, w1, "rewatch") },
  };
}

/**
 * ส่วน 2: ภาพหลังวาดเฉพาะช่อง = วาดทั้งแถบ = วิธีเดิม (บน canvas ของแถบเอง) · กด Shift และ 7 สลับกันให้ช่องวิ่งและช่องยามีคูลดาวน์
 * ยอมต่าง --tol จาก 255 (ค่าเริ่ม 1) ที่เกินบอกตำแหน่งเป็นช่องตาราง 40 × 20 px ของ canvas และเก็บภาพซูม 6 เท่า (ซ้ายเดิม/ก่อน · กลางใหม่ · ขวาจุดที่ต่าง)
 * อ่านพิกเซลจาก canvas หลายครั้ง: Chrome อาจย้ายแถบไปวาดด้วย CPU หลังจากนี้ ส่วนนับการวาดจึงทำก่อน
 */
async function pixelChecks(page) {
  const out = [];
  for (let i = 0; i < CHECKS; i++) {
    if (i % 3 === 0) await page.key("ShiftLeft", "Shift", 16);
    if (i % 3 === 1) await page.key("Digit7", "7", 55);
    const d0 = await page.read(DRAWS);
    await sleep(EVERY);
    const d1 = await page.read(DRAWS);
    const cooling = (await page.read(COOLDOWNS)) ?? [];
    const check = (await page.read(`__upclassHud.hotbarPixelCheck(${TOL})`)) ?? {};
    const { zoom = {}, ...diffs } = check;
    const images = [];
    for (const [kind, url] of Object.entries(zoom)) {
      const file = path.join(OUT, `pixel-${i}-${kind}.png`);
      fs.writeFileSync(file, Buffer.from(String(url).replace(/^data:image\/png;base64,/, ""), "base64"));
      images.push(file);
    }
    out.push({ at: i, cooling, partialSince: d1 && d0 ? d1.partial - d0.partial : null, fullSince: d1 && d0 ? d1.full - d0.full : null, ...diffs, images });
  }
  return out;
}

/** ส่วน 3: หน้าต่างทีละบาน · เปิด (ปุ่มลัดหรือปุ่มเมนู) แล้วปิด (ปุ่มเดิม ไม่ปิด = Escape) · นับเสียงที่เล่น */
async function windows(page) {
  const sounds = async () => (await page.eval("globalThis.__lhSounds.splice(0)")) ?? [];
  const kinds = (list) => list.map((s) => s.k);
  const results = [];
  const tryOne = async (name, open, close) => {
    await sounds();
    const visibleNow = async () => (await page.eval(OPEN_DIALOGS).catch(() => [])) ?? [];
    const before = new Set((await visibleNow()).map((d) => d.name));
    await open();
    await sleep(700);
    const shown = (await visibleNow()).filter((d) => !before.has(d.name));
    const onOpen = kinds(await sounds());
    await close();
    await sleep(700);
    let still = (await visibleNow()).filter((d) => !before.has(d.name));
    let closedBy = "same";
    if (still.length) {
      await page.key("Escape", "Escape", 27);
      await sleep(700);
      still = (await visibleNow()).filter((d) => !before.has(d.name));
      closedBy = "Escape";
    }
    const onClose = kinds(await sounds());
    // หน้าต่างที่มีเสียง: uiOpen 1 ครั้งตอนเปิด (ไม่ซ้อนคลิก) uiClose 1 ครั้งตอนปิด · เงียบโดยตั้งใจ (quietDialog) เช่นกระดานภารกิจ: ไม่มีเสียงหน้าต่างเลย
    const n = (list, k) => list.filter((x) => x === k).length;
    const loud = shown.some((d) => !d.quiet);
    const expect = !shown.length ? "ไม่มีหน้าต่างเปิด" : loud ? "เปิด 1 ปิด 1" : "เงียบ (ตั้งใจ)";
    const pass = !shown.length ? true
      : loud ? n(onOpen, "uiOpen") === 1 && n(onOpen, "uiClose") === 0 && !onOpen.includes("click") && n(onClose, "uiClose") === 1 && n(onClose, "uiOpen") === 0 && !still.length
      : n(onOpen, "uiOpen") + n(onOpen, "uiClose") + n(onClose, "uiOpen") + n(onClose, "uiClose") === 0 && !still.length;
    results.push({ name, shown, expect, onOpen, onClose, closedBy, stillOpen: still, pass });
    log(`หน้าต่าง ${name}: ${shown.map((d) => d.name + (d.quiet ? " (เงียบ)" : "")).join(",") || "(ไม่มีหน้าต่างเปิด)"} · คาด ${expect} · เปิด [${onOpen}] · ปิด (${closedBy}) [${onClose}]${pass ? "" : " · ไม่ผ่าน"}`);
  };
  const KEYS = [["I", "KeyI", "i", 73], ["K", "KeyK", "k", 75], ["J", "KeyJ", "j", 74], ["M", "KeyM", "m", 77], ["P", "KeyP", "p", 80], ["C", "KeyC", "c", 67]];
  for (const [name, code, key, vk] of KEYS) await tryOne(`ปุ่ม ${name}`, () => page.key(code, key, vk), () => page.key(code, key, vk));
  const menu = ((await page.read("__upclassHud.menuButtons()")) ?? []).filter((b) => b.action && b.action !== "locked" && b.action !== "auto");
  for (const b of menu) await tryOne(`เมนู ${b.action}`, () => page.read(`__upclassHud.press(${JSON.stringify(b.name)})`), () => page.read(`__upclassHud.press(${JSON.stringify(b.name)})`));
  return results;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const live = await fetch("http://127.0.0.1:8097/health").then((r) => r.json(), () => null).catch(() => null);
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const ctx = await startServers();
  log("Vite", ctx.client, "เซิร์ฟเวอร์", ctx.port, "เกมจริง", live ? `ออนไลน์ ${live.players ?? live.online ?? "?"}` : "ไม่ตอบ (ไม่เกี่ยว)");
  const br = await launch(chrome);
  const page = br.page;
  const result = { stamp: STAMP, size: `${W}x${H}`, dpr: DPR, rate: RATE, seconds: SECONDS };
  try {
    await enter(page, ctx);
    result.loadSounds = (await page.eval("globalThis.__lhSounds.splice(0)")) ?? [];
    result.loadWatcher = await page.read(WATCHER);
    log("เสียงระหว่างจอโหลด", JSON.stringify(result.loadSounds));
    result.skills = await warriorSkills(page);
    result.pack = await goToPack(page);
    result.auto = await startAuto(page);
    await sleep(2500);
    if (RATE !== 1) await page.send("Emulation.setCPUThrottlingRate", { rate: RATE });
    result.draws = await countDraws(page);
    log("วาดแถบต่อวินาที", JSON.stringify(result.draws));
    result.pixels = FRAMES_ONLY ? [] : await pixelChecks(page);
    const cellText = (d) => (d?.cells ?? []).slice(0, 4).map((c) => `x${c.x}-${c.x + c.w} y${c.y}-${c.y + c.h}: ${c.count} px มาก ${c.max}`).join(" | ");
    const diffText = (d) => (d ? `เกิน ${d.tol}/255 ${d.over} px (เห็นได้ต่าง ${d.any} px มากสุด ${d.max} · RGBA ตรง ๆ มากสุด ${d.rawMax})${d.over ? " ที่ " + cellText(d) : ""}` : "อ่านไม่ได้");
    for (const p of result.pixels) log(`ภาพ ${p.at}: คูลดาวน์ [${p.cooling}] วาดเฉพาะช่อง ${p.partialSince} รอบ · เฉพาะช่อง/ทั้งแถบ ${diffText(p.partialVsFull)} · ทั้งแถบ/เดิม ${diffText(p.fullVsOld)} · เดิม/เดิม ${diffText(p.oldVsOld)} · วาดซ้ำ ${diffText(p.again)}${p.images.length ? " · ภาพซูม " + p.images.map((f) => path.basename(f)).join(" ") : ""}`);
    if (RATE !== 1) await page.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    await page.read("(__upclass.scene.auto.active && __upclass.scene.auto.press(), true)");
    await sleep(500);
    result.windows = FRAMES_ONLY ? [] : await windows(page);
    result.errors = page.errors;
  } finally {
    await closeChrome(br);
    await stopChildren();
    fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  }
  const pixelOk = result.pixels.every((p) => p.partialVsFull && p.partialVsFull.over === 0 && p.again && p.again.over === 0);
  const oldOk = result.pixels.every((p) => p.fullVsOld && p.fullVsOld.over <= OLD_LIMIT.over && p.fullVsOld.max <= OLD_LIMIT.max);
  const oldExact = result.pixels.every((p) => p.fullVsOld && p.fullVsOld.over === 0);
  const partialSeen = result.pixels.some((p) => (p.partialSince ?? 0) > 0);
  const loadQuiet = !result.loadSounds.some((s) => s.k === "uiOpen" || s.k === "uiClose");
  const windowsOk = result.windows.every((w) => w.pass);
  result.verdict = FRAMES_ONLY ? { framesOnly: true } : { pixelOk, oldOk, oldExact, oldLimit: OLD_LIMIT, partialSeen, loadQuiet, windowsOk };
  const file = path.join(OUT, `lighter-hud${LABEL ? "-" + LABEL : ""}.json`);
  fs.writeFileSync(file, JSON.stringify(result, null, 2));
  log("ผล", JSON.stringify(result.verdict), "→", file);
  if (FRAMES_ONLY) return 0;
  return pixelOk && oldOk && partialSeen && loadQuiet && windowsOk ? 0 : 1;
}

main().then((code) => process.exit(code), async (e) => {
  console.error(e);
  await stopChildren().catch(() => {});
  fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
  process.exit(2);
});
