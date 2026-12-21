// (G10.44 · แชมป์ ทีม G 19 ธ.ค. 2026) เล่นบทสอนล่าครั้งแรกของมีนาครบ 7 ขั้นด้วยตัวละครใหม่ (สวิตช์ UPCLASS_TUTORIAL=1)
//
// Chrome แบบไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) กับเซิร์ฟเวอร์ทดสอบของเราเองที่เปิดสวิตช์บทสอน:
//   UPCLASS_TUTORIAL=1 node --import tsx tools/e2e/test-server.mts --port 2667 --save <ไฟล์ทิ้งได้>
//   node tools/e2e/first-hunt.mjs --client http://localhost:5174 --port 2667 --size 1366x768 --out <โฟลเดอร์>
// ใช้ปุ่มจริงของเกม: ปุ่มนำทางใต้ตัวติดตาม (.ahud-quest-go) ปุ่มถัดไปและปุ่มยืนยันในกล่องบทพูด (.tdlg-next .tdlg-act)
// และกดเมาส์ซ้ายค้างที่สไลม์ (ตีปกติ) · เดินเข้าใกล้สไลม์และกองของด้วยตัวเดินตามคลิกของเกม
// ขายใช้ __upclass.town.sell (ข้อความ C2S.sell เดียวกับร้าน) เพราะหน้าร้าน D2 ตรวจแยกแล้วใน town.mjs ข้อ 8s
// ตรวจ:
//   h0. ตัวละครใหม่เริ่มในเมือง บทสอนขั้น 1/7 รับเควสกับมีนา ! เหนือหัว ไม่มีภารกิจ first-steps ในตัวติดตาม
//   h1. รับเควส: ปุ่มนำทางพาไปหามีนา กล่องบทพูดมีรูปผู้พูด ปุ่มรับเควสในบรรทัดสุดท้าย → ขั้น 2 ไปทุ่ง
//   h2. ไปทุ่ง: ปุ่มนำทางพาออกประตู → ทุ่ง ขั้น 3 ล่าสไลม์ใบไม้
//   h3. ล่าสไลม์ใบไม้ 3 ตัว (ตีปกติ) → ขั้นเก็บเยลลี่ (หรือเลยไปถ้าเดินชนเก็บแล้ว)
//   h4. เก็บเยลลี่ → ขั้นกลับเมือง
//   h5. กลับเมือง: ปุ่มนำทางพาเข้าประตู → เมือง ขั้นขาย
//   h6. ขายเยลลี่ 1 ชิ้นให้โทบี้ → ขั้นส่งเควส
//   h7. ส่งเควสกับมีนา: ได้ 30 EXP 15 Job EXP 8 เหรียญ ยา HP เล็ก 2 ขวด · บทสอนจบ
//   h8. รางวัลครั้งเดียว: ยืนยันซ้ำส่งไม่ได้ คุยซ้ำไม่มีปุ่มส่ง ของไม่เพิ่ม
//   h9. ไม่มี error ในหน้าเว็บ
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
const CLIENT = opt("client", "http://localhost:5174").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2667"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-first-hunt-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if (GAME_PORT === 2567 || GAME_PORT === 8080) {
  console.error("ห้ามใช้พอร์ต 2567 (เกมของเจ้าของ) หรือ 8080 (เบต้า) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

const JELLY = "mat.slime-jelly";
const POTION = "potion.hp-s";
const COIN = "currency.coin";
const REWARD = { coins: 8, baseExp: 30, jobExp: 15, potions: 2 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const round = (p) => (p ? { x: Math.round(p.x), y: Math.round(p.y) } : p);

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
/** ขั้นบทสอนที่เครื่องรู้ (จาก S2C.tutorial ของเซิร์ฟเวอร์) */
const tut = (page) =>
  page.read("(() => { const r = __upclass.tutorial()?.read(); const e = r?.event; return e ? { step: e.step, i: e.stepIndex, n: e.totalSteps, p: e.progress, g: e.goal, line: r.line ?? '', guide: r.guide ?? '', mark: r.mark ?? '' } : false; })()");
const stepOf = async (page) => (await tut(page))?.step;
const untilStep = (page, what, steps, timeoutMs) => waitFor(what, async () => {
  const t = await tut(page);
  return t && steps.includes(t.step) ? t : undefined;
}, timeoutMs, 250);
/** กระเป๋า เหรียญ เลเวล EXP และ Job EXP ที่เครื่องรู้ (Job จาก S2C.growth ล่าสุดที่เก็บไว้ใน __fhGrowth) */
const purse = (page) =>
  page.eval(`(() => { const s = [...__upclass.scene.bag.values()]; const sum = (id) => s.filter((x) => x.itemTypeId === id).reduce((n, x) => n + x.qty, 0);
    const l = __upclass.scene.link; const p = l.state?.players.get(l.sessionId); const g = globalThis.__fhGrowth;
    return { coins: sum(${JSON.stringify(COIN)}), potions: sum(${JSON.stringify(POTION)}), jelly: sum(${JSON.stringify(JELLY)}),
      level: p?.level, exp: p?.exp, expToNext: p?.expToNext, jobLevel: g?.jobLevel, jobExp: g?.jobExp, jobExpToNext: g?.jobExpToNext }; })()`);
/** EXP ที่ได้ระหว่างสองจุด (ขึ้นเลเวลได้ 1 ครั้ง) */
const gained = (a, b, lv, xp, next) => (b[lv] === a[lv] ? b[xp] - a[xp] : b[lv] === a[lv] + 1 ? a[next] - a[xp] + b[xp] : NaN);

/** จุดกลางของปุ่ม/กล่องบนหน้า (ซ่อนหรือไม่มีขนาด = null) */
const boxOf = (page, selector) =>
  page.eval(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e || e.hidden) return null; const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, text: (e.textContent ?? '').trim() } : null; })()`);
async function clickEl(page, selector) {
  const b = await boxOf(page, selector);
  if (!b) return null;
  await page.click(b.x, b.y);
  return b.text;
}
/** ปุ่มนำทางใต้ตัวติดตาม (บทสอน) · คืนข้อความบนปุ่ม */
async function pressGuide(page) {
  const label = await waitFor("ปุ่มนำทางขึ้น", () => boxOf(page, ".ahud-quest-go"), 10_000);
  await page.click(label.x, label.y);
  return label.text;
}
const dialog = (page) => page.read("__upclass.town.dialog() ?? false");
/**
 * อ่านกล่องบทพูดจนบรรทัดสุดท้ายด้วยปุ่มถัดไปจริง แล้วกดปุ่มยืนยัน (ถ้ามี) · คืนสิ่งที่เห็น
 * expectAction = ข้อความปุ่มที่ต้องเจอ (ไม่ตรง = ไม่กด)
 */
async function talkThrough(page, shotName, expectAction, timeoutMs = 60_000) {
  const first = await waitFor("กล่องบทพูดเปิด", async () => {
    const d = await dialog(page);
    return d?.open ? d : undefined;
  }, timeoutMs);
  await sleep(700);
  const firstRead = await dialog(page);
  await page.shot(`${shotName}-first`);
  const seen = { npcId: first.npcId, count: first.count, speakers: new Set(), portraitPaints: 0, action: "" };
  for (let i = 0; i < 40; i++) {
    const d = await dialog(page);
    if (!d?.open) break;
    if (d.speaker) seen.speakers.add(d.speaker);
    seen.portraitPaints = Math.max(seen.portraitPaints, d.portraitPaints ?? 0);
    if (d.index + 1 >= d.count) {
      seen.action = d.action ?? "";
      await sleep(300);
      await page.shot(`${shotName}-last`);
      if (expectAction && seen.action === expectAction) await clickEl(page, ".tdlg-act");
      else await clickEl(page, ".tdlg-next");
      break;
    }
    await clickEl(page, ".tdlg-next");
    await sleep(250);
  }
  return { ...seen, speakers: [...seen.speakers], firstPortraitPaints: firstRead?.portraitPaints ?? 0 };
}

/** เดิน (x, y) ด้วยตัวเดินตามคลิกของเกม (เหมือนคลิกขวาที่พื้น) · รอหยุด */
async function walk(page, x, y, timeoutMs = 30_000) {
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return "no-route";
  const rec = await waitFor(`เดินถึง (${Math.round(x)}, ${Math.round(y)})`, () =>
    page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 150).catch(() => ({ stop: "timeout" }));
  await sleep(200);
  return rec.stop;
}
const nearestSlime = (page) =>
  page.read(`(() => { const l = __upclass.scene.link; const me = __upclass.predicted(); if (!me) return false; let best = false;
    l.state.monsters.forEach((m, id) => { if (m.typeId !== "slime.leaf" || m.hp <= 0) return; const d = Math.hypot(m.x - me.x, m.y - me.y);
      if (!best || d < best.d) best = { id, x: m.x, y: m.y, d, hp: m.hp }; }); return best; })()`);
/** จุดบนจอของตำแหน่งโลก (x, y) */
const screenOf = (page, x, y) =>
  page.eval(`(() => { const sc = __upclass.scene; const cam = sc.cameras.main; const cv = sc.game.canvas; const r = cv.getBoundingClientRect(); const k = r.width / cv.width;
    return { x: r.left + (${x} - cam.worldView.x) * cam.zoom * k, y: r.top + (${y} - cam.worldView.y) * cam.zoom * k }; })()`);
const monster = (page, id) => page.read(`(() => { const m = __upclass.scene.link.state.monsters.get(${JSON.stringify(id)}); return m ? { x: m.x, y: m.y, hp: m.hp } : false; })()`);

/** ตีสไลม์ 1 ตัวจนตาย: เดินเข้าใกล้ แล้วกดเมาส์ซ้ายค้างที่ตัวมัน (ตามตัวที่ขยับ) */
async function killOne(page) {
  const s = await waitFor("มีสไลม์ใบไม้ที่ยังไม่ตาย", () => nearestSlime(page), 30_000, 400);
  if (s.d > 70) await walk(page, s.x - 45, s.y + 10, 25_000);
  const attacks0 = await page.read("__upclass.link.sentByType?.attack ?? 0");
  let pressed = false;
  const end = Date.now() + 20_000;
  try {
    while (Date.now() < end) {
      const m = await monster(page, s.id);
      if (!m || m.hp <= 0) break;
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
      await sleep(150);
    }
  } finally {
    if (pressed) {
      const at = await screenOf(page, s.x, s.y).catch(() => ({ x: W / 2, y: H / 2 }));
      await page.mouse("mouseReleased", at.x, at.y);
    }
  }
  const m = await monster(page, s.id);
  return { id: s.id, dead: !m || m.hp <= 0, attacks: ((await page.read("__upclass.link.sentByType?.attack ?? 0")) ?? 0) - attacks0 };
}

const br = await launch();
const page = br.page;
const RUN = String(Date.now()).slice(-6);
try {
  log(`first-hunt.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const q = new URLSearchParams({ mute: "1", slot: `fh${RUN}`, name: `มือใหม่${RUN.slice(-3)}`, port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  const v0 = await waitFor("เข้าเกม", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId && v.players.some((p) => p.self) ? v : undefined;
  }, 90_000, 300);
  await page.eval("__upclass.link.on('growth', (g) => { globalThis.__fhGrowth = g; })");
  // ตัวละครใหม่: หน้าตั้งชื่อ (G1.2) กดเริ่มผจญภัยด้วยชื่อที่ใส่มาก่อน
  const named = await waitFor("หน้าตั้งชื่อ", () => boxOf(page, ".nm-submit"), 15_000).catch(() => null);
  if (named) {
    await page.click(named.x, named.y);
    await waitFor("หน้าตั้งชื่อปิด", async () => ((await boxOf(page, ".nm-submit")) ? undefined : true), 15_000);
  }
  await sleep(2000);

  // h0 เริ่มในเมือง ขั้นรับเควส
  {
    const t = await waitFor("บทสอนขั้นแรก", () => tut(page), 15_000).catch(() => false);
    // ตัวติดตามที่ผู้เล่นเห็น (รายการดิบ __upclass.town.quests ของเครื่องมีทุกภารกิจใน QUESTS เสมอ)
    const quests = (await page.read("__upclass.scene.questTrackerLines().map((q) => q.questId)")) ?? [];
    const guide = await boxOf(page, ".ahud-quest-go");
    await page.shot("h0-start");
    check("h0", "ตัวละครใหม่เริ่มในเมือง (ตั้งชื่อแล้ว) บทสอนขั้น 1/7 รับเควสกับมีนา ตัวติดตามไม่มี first-steps",
      v0.mapId === "town-01" && t?.step === "join-guild" && t.i === 0 && t.n === 7 && t.mark === "accept:guild-clerk" && !!guide && !quests.includes("first-steps"),
      { map: v0.mapId, named: !!named, tutorial: t, guideButton: guide?.text, tracker: quests });
  }

  // h1 รับเควส
  try {
    const label = await pressGuide(page);
    const talk = await talkThrough(page, "h1-accept", "รับเควส");
    const t = await untilStep(page, "ขั้นไปทุ่ง", ["go-field"], 10_000).catch(() => false);
    check("h1", "รับเควส: ปุ่มนำทางพาไปหามีนา กล่องบทพูดมีรูปผู้พูด ปุ่มรับเควส → ขั้นไปทุ่ง",
      talk.npcId === "guild-clerk" && talk.action === "รับเควส" && talk.portraitPaints > 0 && t?.step === "go-field" && t.i === 1,
      { guideLabel: label, talk, tutorial: t });
  } catch (err) {
    await page.shot("h1-fail");
    check("h1", "รับเควส", false, err.message);
  }

  // h2 ไปทุ่ง
  try {
    await sleep(600);
    const label = await pressGuide(page);
    const t = await untilStep(page, "ถึงทุ่ง ขั้นล่า", ["hunt-slime"], 150_000);
    await sleep(1200);
    await page.shot("h2-field");
    check("h2", "ไปทุ่ง: ปุ่มนำทางพาออกประตู → ทุ่ง ขั้นล่าสไลม์ใบไม้", (await mapOf(page)) === "meadow-01" && t.i === 2 && t.g === 3,
      { guideLabel: label, map: await mapOf(page), tutorial: t });
  } catch (err) {
    await page.shot("h2-fail");
    check("h2", "ไปทุ่ง", false, err.message);
  }

  // h3 ล่า 3 ตัว
  try {
    const kills = [];
    const end = Date.now() + 240_000;
    while (Date.now() < end && (await stepOf(page)) === "hunt-slime") {
      kills.push(await killOne(page));
      await sleep(700);
      if (kills.length > 8) break;
    }
    const t = await untilStep(page, "ล่าครบ 3", ["collect-loot", "return-town"], 15_000);
    await page.shot("h3-hunted");
    check("h3", "ล่าสไลม์ใบไม้ 3 ตัวด้วยตีปกติ → ขั้นเก็บเยลลี่", kills.filter((k) => k.dead).length >= 3 && (t.step === "collect-loot" || t.step === "return-town"),
      { kills, tutorial: t });
  } catch (err) {
    await page.shot("h3-fail");
    check("h3", "ล่าสไลม์ใบไม้ 3 ตัว", false, err.message);
  }

  // h4 เก็บเยลลี่
  try {
    const before = await purse(page);
    let how = "เก็บแล้วระหว่างล่า";
    if ((await stepOf(page)) === "collect-loot") {
      how = "ปุ่มนำทาง " + (await pressGuide(page));
      await untilStep(page, "เก็บเยลลี่", ["return-town"], 25_000).catch(async () => {
        // ปุ่มนำทางพาไปใกล้กองแล้วแต่ยังไม่ทับ: เดินทับกองเยลลี่ที่ใกล้ที่สุดเอง
        const d = await page.read(`(() => { const me = __upclass.predicted(); let best = false; __upclass.scene.link.state.drops.forEach((d) => {
          if (d.itemTypeId !== ${JSON.stringify(JELLY)}) return; const k = Math.hypot(d.x - me.x, d.y - me.y); if (!best || k < best.k) best = { x: d.x, y: d.y, k }; }); return best; })()`);
        if (d) { how += " + เดินทับกอง"; await walk(page, d.x, d.y, 20_000); }
        await untilStep(page, "เก็บเยลลี่", ["return-town"], 15_000);
      });
    }
    const t = await tut(page);
    const after = await purse(page);
    await page.shot("h4-collected");
    check("h4", "เก็บเยลลี่ → ขั้นกลับเมือง", t?.step === "return-town" && t.i === 4 && after.jelly >= 1, { how, jelly: [before.jelly, after.jelly], tutorial: t });
  } catch (err) {
    await page.shot("h4-fail");
    check("h4", "เก็บเยลลี่", false, err.message);
  }

  // h5 กลับเมือง
  try {
    const label = await pressGuide(page);
    const t = await untilStep(page, "ถึงเมือง ขั้นขาย", ["sell-loot"], 150_000);
    await sleep(1200);
    await page.shot("h5-town");
    check("h5", "กลับเมือง: ปุ่มนำทางพาเข้าประตู → เมือง ขั้นขายให้โทบี้", (await mapOf(page)) === "town-01" && t.i === 5, { guideLabel: label, map: await mapOf(page), tutorial: t });
  } catch (err) {
    await page.shot("h5-fail");
    check("h5", "กลับเมือง", false, err.message);
  }

  // h6 ขาย 1 ชิ้นให้โทบี้
  try {
    const label = await pressGuide(page);
    const shop = await waitFor("ถึงร้านรับซื้อ ร้านเปิด", async () => ((await page.read("__upclass.town.shopOpen() ?? false")) === "town-buyer" ? true : undefined), 90_000, 300)
      .catch(() => false);
    if (!shop) await page.key("KeyE", "e", 69);
    await sleep(800);
    await page.shot("h6-shop");
    const before = await purse(page);
    const id = `fh-sell-${RUN}`;
    await page.eval(`__upclass.town.sell(${JSON.stringify(JELLY)}, 1, ${JSON.stringify(id)})`);
    const sold = await waitFor("ผลขาย", () => page.read(`(__upclass.town.sellLog() ?? []).find((e) => e.requestId === ${JSON.stringify(id)}) ?? false`), 10_000);
    const t = await untilStep(page, "ขั้นส่งเควส", ["report-guild"], 10_000);
    const after = await purse(page);
    await page.key("Escape", "Escape", 27);
    await sleep(500);
    check("h6", "ขายเยลลี่ 1 ชิ้นให้โทบี้ → ขั้นส่งเควสกับมีนา", sold.ok === true && after.jelly === before.jelly - 1 && t.i === 6 && t.mark === "report:guild-clerk",
      { guideLabel: label, shopOpened: shop, sold, jelly: [before.jelly, after.jelly], coins: [before.coins, after.coins], tutorial: t });
  } catch (err) {
    await page.shot("h6-fail");
    check("h6", "ขายเยลลี่ให้โทบี้", false, err.message);
  }

  // h7 ส่งเควส
  let afterReward;
  try {
    await sleep(600);
    const before = await purse(page);
    const label = await pressGuide(page);
    const talk = await talkThrough(page, "h7-report", "ส่งเควส");
    await waitFor("บทสอนจบ", async () => {
      const t = await tut(page);
      return !t || t.step === "done" ? true : undefined;
    }, 15_000);
    await sleep(2000);
    afterReward = await purse(page);
    afterReward.tracker = (await page.read("__upclass.scene.questTrackerLines().map((q) => q.questId)")) ?? [];
    await page.shot("h7-done");
    const baseExp = gained(before, afterReward, "level", "exp", "expToNext");
    const jobExp = gained(before, afterReward, "jobLevel", "jobExp", "jobExpToNext");
    const got = { coins: afterReward.coins - before.coins, baseExp, jobExp, potions: afterReward.potions - before.potions };
    check("h7", "ส่งเควสกับมีนา: 30 EXP 15 Job EXP 8 เหรียญ ยา HP เล็ก 2 ขวด · บทสอนจบ",
      talk.action === "ส่งเควส" && got.coins === REWARD.coins && got.baseExp === REWARD.baseExp && got.jobExp === REWARD.jobExp && got.potions === REWARD.potions,
      { guideLabel: label, talk, got, before, after: afterReward });
  } catch (err) {
    await page.shot("h7-fail");
    check("h7", "ส่งเควสกับมีนา", false, err.message);
  }

  // h8 รางวัลครั้งเดียว
  try {
    const again = await page.eval("__upclass.tutorial().confirm('report-guild')");
    await page.key("KeyE", "e", 69);
    const d = await waitFor("คุยกับมีนาอีกครั้ง", async () => {
      const x = await dialog(page);
      return x?.open ? x : undefined;
    }, 8_000).catch(() => false);
    await sleep(2500);
    const later = await purse(page);
    await page.key("Escape", "Escape", 27);
    check("h8", "รางวัลครั้งเดียว: ยืนยันซ้ำส่งไม่ได้ คุยซ้ำไม่มีปุ่มส่ง ของไม่เพิ่ม",
      again === false && (!d || !d.action) && !!afterReward && later.coins === afterReward.coins && later.potions === afterReward.potions && later.exp === afterReward.exp,
      { confirmAgain: again, talkAgain: d && { npcId: d.npcId, action: d.action }, coins: [afterReward?.coins, later.coins], potions: [afterReward?.potions, later.potions] });
  } catch (err) {
    check("h8", "รางวัลครั้งเดียว", false, err.message);
  }

  check("h9", "ไม่มี error ในหน้าเว็บ", page.errors.length === 0, page.errors.length ? page.errors.slice(0, 3).join(" | ") : "ไม่มี");
  const tlog = await page.read("__upclass.tutorial()?.read().log ?? []");
  fs.writeFileSync(path.join(OUT, "tutorial-log.json"), JSON.stringify(tlog, null, 2));
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
