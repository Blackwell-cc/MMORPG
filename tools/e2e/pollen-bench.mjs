// (G9.75 แชมป์ 23 ธ.ค.) เทียบเกสรทุ่งกระดิ่งเกสร: ตัววาดเดิมของ Codex (paint-pollen.ts) กับรุ่นเร็วของเรา (pollen-paint.ts)
//   node tools/e2e/pollen-bench.mjs --out <โฟลเดอร์> [--throttle 4]
// ไม่ต้องเปิดเซิร์ฟเวอร์เกม: รวมสองตัววาดด้วย esbuild แล้วรันใน Chrome ไม่มีหน้าจอ (โปรไฟล์ทิ้งได้ เสียงปิด)
// 1. ภาพ: วาดเฟรมเดียวกัน (เวลาและซูมเดียวกัน) ทั้งสองตัว แล้วเทียบพิกเซล
// 2. เวลาต่อเฟรม: ปกติ และจำลองเครื่องช้า (CPU ช้าลง --throttle เท่า)
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const opt = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const OUT = path.resolve(opt("out", "pollen-bench-out"));
const THROTTLE = Number(opt("throttle", "4"));
const FRAMES = Number(opt("frames", "300"));
// --software: Chrome ไม่ใช้การ์ดจอวาดแคนวาส (เหมือนเครื่องสเปกต่ำที่การ์ดจอถูกปิด)
const SOFTWARE = process.argv.includes("--software");
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HERE = path.dirname(fileURLToPath(import.meta.url));

const bundle = await build({
  entryPoints: [path.join(HERE, "pollen-bench-entry.ts")], bundle: true, write: false, format: "iife", target: "es2022",
});
const code = bundle.outputFiles[0].text;

const chromePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => p && fs.existsSync(p));
if (!chromePath) throw new Error("ไม่พบ Chrome");
const debugPort = await new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.on("error", reject);
  srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
});
const proc = spawn(chromePath, [
  "--headless=new", "--no-proxy-server", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`,
  "--window-size=1366,768", "--no-first-run", "--no-default-browser-check", "--mute-audio",
  ...(SOFTWARE ? ["--disable-gpu", "--disable-accelerated-2d-canvas"] : ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"]), "about:blank",
], { stdio: "ignore" });
const stop = () => {
  try {
    if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
    else proc.kill("SIGKILL");
  } catch {}
};

let exitCode = 1;
try {
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => undefined);
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => (ws.addEventListener("open", res, { once: true }), ws.addEventListener("error", rej, { once: true })));
  let id = 0;
  const pending = new Map();
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id;
    pending.set(i, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result?.value;
  };
  await evaluate(code);
  const gpu = await evaluate(`(() => { const c = document.createElement("canvas").getContext("webgl"); const d = c?.getExtension("WEBGL_debug_renderer_info"); return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : "unknown"; })()`);

  // 1. ภาพ: ซูมต่ำสุด สูงสุด และสูงสุดบนจอ dpr 2 · เวลาสามจุด
  const ZOOMS = [0.805, 1.2075, 2.415];
  const pixels = [];
  for (const k of ZOOMS) for (const t of [0, 3.3, 47.9]) pixels.push(await evaluate(`__pollenBench.compare(${t}, ${k})`));
  // 2. เวลาต่อเฟรมแบบเกม (แคนวาสบนจอ วาดใน requestAnimationFrame ไม่อ่านพิกเซลกลับ) · สลับลำดับเดิม/ใหม่ กันเครื่องอุ่นเข้าข้างตัวใด
  const timing = [];
  for (const rate of [1, THROTTLE]) {
    await send("Emulation.setCPUThrottlingRate", { rate });
    for (const which of ["none", "old", "fast", "old", "fast"]) {
      timing.push({ cpuSlowdown: rate, ...(await evaluate(`__pollenBench.raf(${JSON.stringify(which)}, 1.2075, ${FRAMES})`)) });
    }
  }
  await send("Emulation.setCPUThrottlingRate", { rate: 1 });
  const result = { when: new Date().toISOString(), software: SOFTWARE, gpu, pixels, timing };
  fs.writeFileSync(path.join(OUT, SOFTWARE ? "pollen-bench-software.json" : "pollen-bench.json"), JSON.stringify(result, null, 2));
  console.log(`GPU: ${gpu}`);
  for (const p of pixels) console.log(`ภาพ k=${p.k} t=${p.t}: ต่างมากสุด ${p.max}/255 เฉลี่ย ${p.mean} · ต่างเกิน 8: ${p.over8} เกิน 16: ${p.over16} พิกเซล จาก ${p.pixels} (มีเกสร/หมอก ${p.lit})`);
  for (const r of timing) console.log(`เวลา CPU ช้า ${r.cpuSlowdown}x ${r.which.padEnd(4)}: สั่งวาด เฉลี่ย ${r.js.avg} p50 ${r.js.p50} p95 ${r.js.p95} ms · ห่างระหว่างเฟรม เฉลี่ย ${r.gap.avg} p50 ${r.gap.p50} p95 ${r.gap.p95} ms`);
  exitCode = 0;
  ws.close();
} catch (e) {
  console.error(e);
} finally {
  stop();
  await sleep(500);
  fs.rmSync(path.join(OUT, "profile"), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
process.exit(exitCode);
