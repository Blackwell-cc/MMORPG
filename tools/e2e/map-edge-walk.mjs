// (G18.87 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ภาพแมพยังมาทันขอบจอไหม เมื่อวางแผนโหลดไม่ทุกเฟรม + ของประกอบวาดได้ภาพเดิมทุกพิกเซล
// Do map pictures still arrive before they reach the edge of the screen now that MapArt plans its loads only when
// something changed (G18.87)? And do the props draw to the same pixels as before?
//
// One quiet headless Chrome (--mute-audio, ?mute=1), a new Novice in town, the CPU slowed --cpu times (default 4) after the
// town is in. Phases (--phases, in this order):
//   stand   --stand-s still in town
//   pixel   in the page: the props in view drawn the new way and the old way (save/scale/restore, as main drew them) on two
//           canvases, compared pixel by pixel, at the canvas size and at twice it (a 2x screen) · needs the DEV hook
//           __upclassPropPixels (G18.87 branch); on main it reports "no hook"
//   walk    the world-map journey town → meadow (scene.beginJourney), across town and through the warp
//   dash    in the meadow: hold D, then A, --dash-s each, with Shift (dash) every --dash-every-ms
//   back    the journey meadow → town, then hold D/S/A in town with Shift taps (dash in town)
// Every frame (requestAnimationFrame in the page, after the game's frame): frame time, and from __upclassMapArt():
//   bare    = ground pieces in view still without their picture (tilesFallback > 0)
//   waiting = props in view still without their picture (propsWaiting > 0, G18.87 counter; absent on main)
//   plans   = how many frames planned the map's loads (plans, G18.87 counter; absent on main)
// Frames under a map-change screen are a row of their own ("screen"); the --after-s after each screen closes are
// "after:<map>" (right after a warp). Goal: bare 0 and waiting 0 outside "screen", as on main.
//
//   node tools/e2e/map-edge-walk.mjs [--out <folder>] [--cpu 4] [--size 1366x768] [--dpr 1] [--calm]
//        [--phases stand,pixel,walk,dash,back] [--stand-s 6] [--dash-s 5] [--after-s 5] [--port 2667] [--client-port 5174]
//        [--repo <checkout>] (default: the checkout this file is in; to measure main, run a copy with --repo after
//        checking main out there) · --keep-profile · --detail (pixel: each prop on its own, written to pixel-detail.json)
// Starts its own test server (throwaway save in --out) and vite dev client (DEV = __upclass hooks) from --repo, and stops
// only what it started. Ports 2567/5173/8080/8096/8097/18799/20249 are refused. Writes <out>/results.json.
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
const REPO = path.resolve(opt("repo", path.join(path.dirname(fileURLToPath(import.meta.url)), "../..")));
const PORT = Number(opt("port", "2667"));
const CLIENT_PORT = Number(opt("client-port", "5174"));
const CPU = Number(opt("cpu", "4"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const DPR = Number(opt("dpr", "1"));
const CALM = args.includes("--calm");
const PHASES = opt("phases", "stand,pixel,walk,dash,back").split(",").filter(Boolean);
const STAND_S = Number(opt("stand-s", "6"));
const DASH_S = Number(opt("dash-s", "5"));
const DASH_EVERY = Number(opt("dash-every-ms", "800"));
const AFTER_S = Number(opt("after-s", "5"));
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-map-edge-${Date.now()}`)));
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097, 18799, 20249];
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const started = new Set();
const cleanup = () => {
  for (const pid of started) try { process.kill(pid); } catch {}
  started.clear();
};
function fail(msg, code = 1) {
  console.error(msg);
  cleanup();
  process.exit(code);
}
if (FORBIDDEN.includes(PORT) || FORBIDDEN.includes(CLIENT_PORT)) fail(`ports ${FORBIDDEN.join("/")} are not ours`, 2);
if (!(CPU >= 1 && CPU <= 20) || !(DPR >= 1 && DPR <= 3)) fail("--cpu 1–20, --dpr 1–3", 2);
const portFree = (p) => new Promise((res) => { const s = net.createServer(); s.once("error", () => res(false)); s.listen(p, "127.0.0.1", () => s.close(() => res(true))); });
for (const p of [PORT, CLIENT_PORT]) if (!(await portFree(p))) fail(`port ${p} is busy (another run, or not yours): pick another`, 2);
const chrome = [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) fail("Chrome not found: pass --chrome <path>", 2);
fs.mkdirSync(OUT, { recursive: true });
log(`map-edge-walk.mjs · repo ${REPO} · cpu ×${CPU} · ${W}x${H} dpr ${DPR}${CALM ? " · calm" : ""} · ${PHASES.join(",")} · out ${OUT}`);

// ---- servers ----
async function startProc(name, cmd, argv, opts, ready) {
  const out = fs.openSync(path.join(OUT, `${name}.log`), "w");
  const p = spawn(cmd, argv, { ...opts, stdio: ["ignore", out, out] });
  started.add(p.pid);
  let exit;
  p.on("exit", (c) => { exit = c; started.delete(p.pid); });
  for (let t = Date.now(); ; await sleep(400)) {
    if (exit !== undefined) fail(`${name} stopped: see ${path.join(OUT, `${name}.log`)}`);
    if (Date.now() - t > 120_000) fail(`${name} did not answer in 120 s`);
    if (await ready()) return p;
  }
}
const SAVE = path.join(OUT, "save.sqlite");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_")));
await startProc("server", process.execPath, ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(PORT), "--save", SAVE, "--start-map", "town-01"],
  { cwd: REPO, env }, () => new Promise((res) => { const s = net.connect(PORT, "127.0.0.1", () => (s.destroy(), res(true))); s.on("error", () => res(false)); }));
const CLIENT = `http://127.0.0.1:${CLIENT_PORT}`;
await startProc("client", process.execPath, [path.join(REPO, "node_modules/vite/bin/vite.js"), "--port", String(CLIENT_PORT), "--strictPort", "--host", "127.0.0.1"],
  { cwd: path.join(REPO, "packages/client"), env }, () => fetch(CLIENT + "/").then((r) => r.ok, () => false));
log(`test server :${PORT} · client ${CLIENT}`);

// ---- Chrome ----
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); }); });
const dbg = await freePort();
const GL = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`, "--no-first-run",
  "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL,
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
started.add(proc.pid);
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
}
if (!target) fail("Chrome did not open");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => (ws.addEventListener("open", res, { once: true }), ws.addEventListener("error", rej, { once: true })));
let id = 0;
const pending = new Map();
const errors = [];
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  const timer = setTimeout(() => (pending.delete(i), rej(new Error(`${method} timed out`))), 60_000);
  pending.set(i, (msg) => (clearTimeout(timer), msg.error ? rej(new Error(msg.error.message)) : res(msg.result)));
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
};
async function until(what, expr, ms, every = 200) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) {
    const v = await ev(`(() => { try { return ${expr}; } catch { return false; } })()`).catch(() => false);
    if (v) return v;
  }
  throw new Error(`waited ${ms / 1000} s for ${what}`);
}
const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, ShiftLeft: 16 };
const keyEvent = (type, code) => send("Input.dispatchKeyEvent", { type, code, key: code === "ShiftLeft" ? "Shift" : code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code], ...(code === "ShiftLeft" && type === "keyDown" ? { modifiers: 8 } : {}) });
/** hold a move key for ms, tapping Shift (dash) every DASH_EVERY ms */
async function holdWithDash(code, ms) {
  await keyEvent("keyDown", code);
  for (const end = Date.now() + ms; Date.now() < end; ) {
    await sleep(Math.min(DASH_EVERY, Math.max(0, end - Date.now())));
    if (Date.now() >= end) break;
    await keyEvent("keyDown", "ShiftLeft");
    await sleep(60);
    await keyEvent("keyUp", "ShiftLeft");
  }
  await keyEvent("keyUp", code);
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setFocusEmulationEnabled", { enabled: true });
if (DPR !== 1) await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: DPR, mobile: false });
if (CALM) await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
// the mandatory first-login name (same helper as gate-short.mjs) + the frame sampler
const AFTER_MS = AFTER_S * 1000;
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
  setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
    if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150);
  const me = window.__me = { phase: "load", phases: {}, changes: [], err: null };
  let last = 0, cur = null, afterUntil = 0, afterMap = null, prevPlans = null, prevArt = null;
  const bucket = (p) => me.phases[p] ??= { frames: 0, ms: [], bare: 0, maxBare: 0, waiting: 0, maxWaiting: 0, plans: 0, hasCounters: false };
  function frame(now) {
    try {
      const dt = last ? now - last : 0; last = now;
      const u = globalThis.__upclass, s = u && u.scene;
      const sc = u && u.town && u.town.transferScreen ? u.town.transferScreen() : undefined;
      if (sc && sc.shown && !cur) { cur = { from: s && s.mapId, shownAt: Date.now(), phase: me.phase }; me.changes.push(cur); }
      if (cur && sc && !sc.shown) { cur.goneAt = Date.now(); cur.to = s && s.mapId; afterUntil = now + ${AFTER_MS}; afterMap = cur.to; cur = null; }
      const name = cur ? "screen" : now < afterUntil ? "after:" + afterMap : me.phase;
      const b = bucket(name);
      const a = globalThis.__upclassMapArt ? globalThis.__upclassMapArt() : undefined;
      if (dt > 0) { b.frames++; b.ms.push(Math.round(dt * 10) / 10); }
      if (a) {
        if (a.tilesFallback > 0) { b.bare++; b.maxBare = Math.max(b.maxBare, a.tilesFallback); }
        if (typeof a.propsWaiting === "number") { b.hasCounters = true; if (a.propsWaiting > 0) { b.waiting++; b.maxWaiting = Math.max(b.maxWaiting, a.propsWaiting); } }
        if (typeof a.plans === "number") {
          // a new map = a new MapArt: its count starts again
          b.plans += prevPlans !== null && a.plans >= prevPlans && prevArt === (s && s.mapId) ? a.plans - prevPlans : a.plans;
          prevPlans = a.plans; prevArt = s && s.mapId;
        }
      }
    } catch (e) { me.err = String(e).slice(0, 160); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})()` });
const slot = `me${String(Date.now()).slice(-7)}`;
const q = new URLSearchParams({ mute: "1", slot, name: `Me${String(Date.now()).slice(-5)}`, port: String(PORT) });
await send("Page.navigate", { url: `${CLIENT}/?${q}` });
const result = { repo: REPO, cpu: CPU, size: `${W}x${H}`, dpr: DPR, calm: CALM, phases: PHASES, pixel: [], marks: [], errors };
const phase = (p) => ev(`window.__me.phase = ${JSON.stringify(p)}`);
const mark = async (what) => result.marks.push({ what, s: +((Date.now() - T0) / 1000).toFixed(1), at: await ev(`(() => { const p = __upclass.predicted && __upclass.predicted(); return { map: __upclass.scene.mapId, x: p ? Math.round(p.x) : null, y: p ? Math.round(p.y) : null, dashes: __upclass.scene.dashLog ? __upclass.scene.dashLog.length : null }; })()`).catch(() => null) });
const artReady = `(() => { const a = globalThis.__upclassMapArt && __upclassMapArt(); return !!a && a.ready && a.tilesPending === 0 && a.tilesFallback === 0 && (a.propsWaiting ?? 0) === 0; })()`;
const journey = async (from, to) => {
  if (!(await ev(`__upclass.scene.beginJourney(${JSON.stringify([from, to])})`))) throw new Error(`beginJourney ${from} → ${to} refused`);
  await until(`${to}`, `__upclass.scene.mapId === ${JSON.stringify(to)} && !__upclass.scene.transferTo && window.__me.changes.length > 0 && !!window.__me.changes.at(-1).goneAt`, 180_000, 300);
  await sleep(AFTER_MS + 300);
};
try {
  await until("town", `__upclass.view && __upclass.view().status === "connected" && __upclass.scene.mapId === "town-01" && !!__upclass.predicted()`, 150_000, 400);
  await until("town pictures in view", artReady, 90_000, 300);
  await sleep(1500);
  await send("Emulation.setCPUThrottlingRate", { rate: CPU });
  log(`in town · CPU ×${CPU}`);
  for (const p of PHASES) {
    await phase(p);
    await mark(`${p} start`);
    if (p === "stand") await sleep(STAND_S * 1000);
    else if (p === "pixel") {
      await send("Emulation.setCPUThrottlingRate", { rate: 1 });
      for (const scale of [1, 2]) {
        const r = await ev(`globalThis.__upclassPropPixels ? __upclassPropPixels(${scale}) : "no hook"`).catch((e) => `error ${e.message}`);
        result.pixel.push({ scale, ...(typeof r === "object" && r ? r : { note: r }) });
        log(`pixel ×${scale}: ${typeof r === "object" && r ? `${r.props} props on ${r.width}x${r.height} (${r.covered} px covered) · ${r.diffPixels} px differ (max ${r.maxDiff}) · state left behind: ${r.stateDiffs.length ? r.stateDiffs.join(" ; ") : "same"}` : r}`);
      }
      if (args.includes("--detail")) {
        // each prop on its own, both ways, with the matrix drawImage got (diagnosis for a non-zero result)
        const d = await ev(`globalThis.__upclassPropPixels ? __upclassPropPixels(1, true) : "no hook"`).catch((e) => `error ${e.message}`);
        fs.writeFileSync(path.join(OUT, "pixel-detail.json"), JSON.stringify(d, null, 1));
        log(`pixel detail: ${typeof d === "object" && d ? `${d.differing} of ${d.of} props differ · smoothing ${d.smoothing} ${d.quality} · worst ${d.worst.map((w) => `#${w.index} ${w.diffPixels} px (max ${w.maxDiff})`).join(", ")}` : d}`);
      }
      await send("Emulation.setCPUThrottlingRate", { rate: CPU });
    } else if (p === "walk") await journey("town-01", "meadow-01");
    else if (p === "dash") {
      await holdWithDash("KeyD", DASH_S * 1000);
      await holdWithDash("KeyA", DASH_S * 1000);
    } else if (p === "back") {
      await journey("meadow-01", "town-01");
      await phase("dashTown");
      for (const k of ["KeyD", "KeyS", "KeyA", "KeyW"]) await holdWithDash(k, Math.round((DASH_S * 1000) / 2));
    }
    await mark(`${p} end`);
    log(`${p} done`);
  }
  await phase("end");
} catch (e) {
  result.error = String(e.message ?? e);
  log(`ERROR ${result.error}`);
}
await send("Emulation.setCPUThrottlingRate", { rate: 1 }).catch(() => {});
const me = await ev("window.__me").catch(() => null);
const pct = (a, q) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] : null);
result.rows = me ? Object.entries(me.phases).filter(([k]) => k !== "load" && k !== "end").map(([name, b]) => ({ name, frames: b.frames, medianMs: pct(b.ms, 0.5), p95Ms: pct(b.ms, 0.95),
  over33: b.ms.filter((x) => x > 33.4).length, over50: b.ms.filter((x) => x > 50).length, bare: b.bare, maxBare: b.maxBare,
  waiting: b.hasCounters ? b.waiting : null, maxWaiting: b.hasCounters ? b.maxWaiting : null, plans: b.hasCounters ? b.plans : null,
  plansPerS: b.hasCounters && b.ms.length ? +((b.plans * 1000) / b.ms.reduce((s, x) => s + x, 0)).toFixed(1) : null })) : [];
result.changes = me?.changes ?? [];
result.samplerError = me?.err ?? null;
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(result, null, 1));
console.log(`\nphase            frames  median  p95   >33  >50   bare(max)  waiting(max)  plans/s`);
for (const r of result.rows) console.log(`${r.name.padEnd(16)} ${String(r.frames).padStart(6)} ${String(r.medianMs).padStart(7)} ${String(r.p95Ms).padStart(5)} ${String(r.over33).padStart(5)} ${String(r.over50).padStart(4)}   ${`${r.bare}(${r.maxBare})`.padStart(9)}  ${(r.waiting === null ? "-" : `${r.waiting}(${r.maxWaiting})`).padStart(12)}  ${String(r.plansPerS ?? "-").padStart(7)}`);
console.log(`map changes: ${result.changes.map((c) => `${c.from}→${c.to} ${((c.goneAt - c.shownAt) / 1000).toFixed(1)} s`).join(" · ") || "none"} · page errors ${errors.length}${result.samplerError ? ` · sampler ${result.samplerError}` : ""}`);
try { ws.send(JSON.stringify({ id: ++id, method: "Browser.close" })); } catch {}
await sleep(1500);
cleanup();
if (!args.includes("--keep-profile")) for (const p of [path.join(OUT, "profile"), SAVE, SAVE + "-wal", SAVE + "-shm"]) fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
const outside = result.rows.filter((r) => r.name !== "screen");
const ok = !result.error && outside.every((r) => r.bare === 0 && (r.waiting ?? 0) === 0) && result.pixel.every((p) => p.diffPixels === undefined || (p.diffPixels === 0 && p.stateDiffs.length === 0));
log(`${ok ? "PASS" : "NOT PASS"} · results ${path.join(OUT, "results.json")}`);
process.exit(ok ? 0 : 1);
