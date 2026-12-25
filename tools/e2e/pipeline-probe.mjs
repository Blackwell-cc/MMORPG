// (G18.80 รอบ 6 · แชมป์ 25 ธ.ค. 2026) หาว่าการวาดแบบไหนบน canvas 2D ทำให้ Chrome (Skia Graphite + Dawn) สร้าง pipeline แบบไหน
// ทำไม: งาน align:ovals ของตัวเตรียมวาด "fillRect ไล่สีวงกลม 5 สี จาง" แล้ว แต่ trace จอโหลดไม่มี
//   RP((RGBA8+D24_S8 x4->1).rgba) + AnalyticRRect + BlendCompose[RadialGradient8, AlphaOnly, SrcIn] SrcOver
//   ซึ่ง Archer brand สร้างตอนใช้จริงทุกรอบ (ค้าง 75–80 ms) · ต้องรู้ว่าต่างกันที่ค่าไหน
// วิธี: Chrome headless โปรไฟล์ใหม่ (ไม่มีแคช pipeline) · หน้าเปล่า canvas เดียว · วาดทีละกรณี กรณีละเฟรม
//   แต่ละ pipeline สร้างครั้งเดียว: ชื่อที่ขึ้นหลังป้ายกรณีไหน = กรณีนั้นทำให้เกิด (เรียงกรณีจากแบบตัวเตรียม → แบบเกมจริง ทีละค่า)
// ใช้: node tools/e2e/pipeline-probe.mjs [--cases file.mjs] [--out dir] [--size 1366x768]
//   file.mjs: export default [{ name, fresh?: true, path?: true, code: "ctx => { ... }" }] (code เป็นข้อความ รันในหน้า)
//   fresh = ล้างทั้งแคนวาสก่อน (รอบวาดใหม่ เหมือนต้นเฟรมของโลก) · false = ตัดรอบด้วย blur ก่อน (แบบ msaa load)
//   clear = (กับ fresh: false) ล้างทั้งแคนวาสหลังตัดรอบ: แบบคู่ :plain ในเฟรมที่โลกตัดรอบไปแล้ว
//   path = เติมเส้นโค้งทึบก่อน (ทำให้รอบวาดเป็น MSAA x4 แบบที่ตัวเตรียมและสกิลจริงเป็น)
// ไม่ต่อเซิร์ฟเวอร์เกม ไม่เปิดเกม · ใช้ช่องเครื่องทดสอบ (มีเบราว์เซอร์) เหมือนการวัดอื่น
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { GPU_BUILD_CATEGORIES, startTrace, stopTrace, writeTrace } from "./frame-trace.mjs";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-pipeline-probe-${Date.now()}`)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** สีของแสงไฟ brand (archer-fire.ts bloom) · 5 สี = RadialGradient8 */
const BLOOM = `g.addColorStop(0,"#ffffed");g.addColorStop(.32,"#fff7ac");g.addColorStop(.53,"#ffb22c");g.addColorStop(.8,"#ff491890");g.addColorStop(1,"#ff310000");`;
const OVALS = `for(let i=0;i<5;i++)g.addColorStop(i/4,i%2?"#ffb22c90":"#fff7ac");`;
const box = (stops, { tx = 212.37, ty = 130.61, r = 11.3, alpha = 0.6, turn = 0, scale = 1, op = "source-over" } = {}) =>
  `ctx=>{ctx.save();ctx.setTransform(${scale},0,0,${scale},${tx},${ty});ctx.rotate(${turn});ctx.globalAlpha=${alpha};ctx.globalCompositeOperation="${op}";` +
  `const g=ctx.createRadialGradient(0,0,0,0,0,${r});${stops}ctx.fillStyle=g;ctx.fillRect(-${r},-${r},${2 * r},${2 * r});ctx.restore();}`;

/** ค่าเริ่ม: brand · จากงาน align:ovals (ตัวเตรียม) ทีละค่าจนเป็นแสงไฟของ brand จริง */
const DEFAULT_CASES = [
  { name: "base: เส้นโค้งทึบ (รอบวาด x4)", fresh: true, path: true, code: "ctx=>{}" },
  // สมมติฐาน: คู่ :plain ล้างแคนวาสกลางเฟรม ถ้าโลกตัดรอบไปก่อนแล้ว ยังอยู่ในรอบ msaa load (ไม่ได้รอบวาดใหม่)
  { name: "ovals เดิม ตัดรอบแล้วล้าง (คู่ :plain หลังโลกตัดรอบ)", fresh: false, clear: true, path: true, code: box(OVALS) },
  { name: "ovals เดิม: 5 สีสลับ r11.3 จาง .6", fresh: true, path: true, code: box(OVALS) },
  { name: "ovals หมุน .12 จาง .73", fresh: true, path: true, code: box(OVALS, { turn: 0.12, alpha: 0.73 }) },
  { name: "สี bloom r11.3 จาง .6", fresh: true, path: true, code: box(BLOOM) },
  { name: "สี bloom r64 จาง .6", fresh: true, path: true, code: box(BLOOM, { r: 64, tx: 400.4, ty: 300.7 }) },
  { name: "สี bloom r106 ซูม 1.3 จาง .6", fresh: true, path: true, code: box(BLOOM, { r: 106, tx: 401.3, ty: 300.2, scale: 1.3 }) },
  { name: "สี bloom r64 จาง .2", fresh: true, path: true, code: box(BLOOM, { r: 64, tx: 400.4, ty: 300.7, alpha: 0.2 }) },
  { name: "สี bloom r64 จาง .6 ไม่มีเส้นโค้ง", fresh: true, path: false, code: box(BLOOM, { r: 64, tx: 400.4, ty: 300.7 }) },
  { name: "สี bloom r64 จาง .6 หลังตัดรอบ (msaa load)", fresh: false, path: true, code: box(BLOOM, { r: 64, tx: 400.4, ty: 300.7 }) },
  { name: "ovals เดิมอีกครั้ง (ควรไม่สร้างอะไร)", fresh: true, path: true, code: box(OVALS) },
];

function findChrome() {
  return [
    opt("chrome", process.env.CHROME_PATH),
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  ].filter(Boolean).find((p) => fs.existsSync(p));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function connect(debugPort) {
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
  let id = 0;
  const waiting = new Map();
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) (waiting.get(msg.id)(msg), waiting.delete(msg.id));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id;
    waiting.set(i, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  };
  return { ws, send, evaluate };
}

/** ในหน้า: canvas เต็มจอ · runCase = รอเฟรม ป้ายกรณี (console.timeStamp) ล้างหรือตัดรอบ วาด แล้วรออีก 4 เฟรม */
const PAGE_SETUP = `(() => {
  document.body.style.margin = "0";
  document.body.style.background = "#203030";
  const cv = document.createElement("canvas");
  cv.width = ${W}; cv.height = ${H};
  document.body.append(cv);
  const ctx = cv.getContext("2d");
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  globalThis.__probe = async (c) => {
    await frame();
    console.timeStamp("probe:" + c.i);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (c.fresh) ctx.clearRect(0, 0, cv.width, cv.height);
    else { ctx.filter = "blur(1px)"; ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, 2, 2); ctx.filter = "none"; }
    // clear หลังตัดรอบ = แบบคู่ :plain ของตัวเตรียมในเฟรมที่โลกตัดรอบไปก่อนแล้ว (ล้างทั้งแคนวาสกลางเฟรม)
    if (c.clear) ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.restore();
    if (c.path) {
      ctx.save();
      ctx.beginPath(); ctx.moveTo(60, 500); ctx.bezierCurveTo(80, 390, 320, 390, 340, 500); ctx.closePath();
      ctx.fillStyle = "#33445580"; ctx.fill();
      ctx.restore();
    }
    (0, eval)(c.code)(ctx);
    for (let i = 0; i < 4; i++) await frame();
    return true;
  };
  return true;
})()`;

async function main() {
  const casesFile = opt("cases", "");
  const cases = casesFile ? (await import(pathToFileURL(path.resolve(casesFile)).href)).default : DEFAULT_CASES;
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  fs.mkdirSync(OUT, { recursive: true });
  const debugPort = await freePort();
  const profile = path.join(OUT, "profile");
  const proc = spawn(chrome, [
    "--headless=new", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`,
    "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  const exited = new Promise((r) => proc.once("exit", r));
  try {
    const page = await connect(debugPort);
    await page.send("Runtime.enable");
    await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
    await page.evaluate(PAGE_SETUP);
    // ให้หน้าเปล่าวาดเฟรมแรกให้เสร็จก่อน (pipeline ของหน้าเองไม่ปนกับกรณีแรก)
    await sleep(800);
    const trace = await startTrace(debugPort, [...GPU_BUILD_CATEGORIES, "devtools.timeline"]);
    await sleep(300);
    for (const [i, c] of cases.entries()) {
      await page.evaluate(`__probe(${JSON.stringify({ i, fresh: c.fresh !== false, clear: !!c.clear, path: !!c.path, code: c.code })})`);
      await sleep(250);
    }
    await sleep(500);
    const events = await stopTrace(trace);
    writeTrace(path.join(OUT, "probe-trace.json"), events);
    const marks = events.filter((e) => e.name === "TimeStamp" && /^probe:/.test(e.args?.data?.message ?? "")).map((e) => ({ i: Number(e.args.data.message.slice(6)), ts: e.ts })).sort((a, b) => a.ts - b.ts);
    const built = events.filter((e) => e.name === "DeviceBase::APICreateRenderPipelineAsync").sort((a, b) => a.ts - b.ts);
    const byCase = cases.map(() => []);
    const before = [];
    for (const e of built) {
      const m = marks.filter((k) => k.ts <= e.ts).at(-1);
      (m ? byCase[m.i] : before).push(String(e.args?.label ?? "?"));
    }
    const lines = [`pipeline-probe · ${W}x${H} · ${cases.length} กรณี · สร้างทั้งหมด ${built.length}`];
    if (before.length) lines.push(`ก่อนกรณีแรก (${before.length})`, ...before.map((l) => "    " + l));
    for (const [i, c] of cases.entries()) {
      lines.push(`${i}. ${c.name} · ${c.fresh !== false ? "รอบวาดใหม่" : c.clear ? "ตัดรอบแล้วล้าง" : "msaa load"}${c.path ? " +เส้นโค้ง" : ""} → ${byCase[i].length}`);
      for (const l of byCase[i]) lines.push("    " + l);
    }
    const text = lines.join("\n");
    fs.writeFileSync(path.join(OUT, "probe.txt"), text + "\n");
    console.log(text);
    if (marks.length !== cases.length) console.log(`(ป้ายกรณีมา ${marks.length}/${cases.length})`);
  } finally {
    proc.kill();
    await Promise.race([exited, sleep(5000)]);
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
