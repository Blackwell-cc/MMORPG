// (G9.98 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) บังคับเคส G9.96 ในห้องทดสอบ แล้วดูว่าเครื่องผู้เล่นเดินเข้าประตูใหม่จริง
// Forces the G9.96 case and checks that the client really walks in again:
//   the client walks to the town's meadow gate and arrives there, but the test room (test-server.mts --gate-short <px>)
//   puts the room position <px> outside the ring when the walk stops → no ticket → the client's WorldJourney.gateStep
//   sees the room has it outside for 600 ms, logs "[journey] the room has us outside the gate ring, walking in again"
//   and walks in again → ticket → meadow-01.
//
//   node tools/e2e/gate-short.mjs [--px 10] [--rounds 2] [--port 2667] [--client-port 5174] [--out <folder>]
//
// Starts its own test server (throwaway save in --out), its own vite dev server (DEV = __upclass hooks) and one quiet
// headless Chrome (--mute-audio, ?mute=1). It stops only what it started. Ports 2567/5173/8080/8096/8097/18799 are refused.
// Each round is a new character (?slot=…) that starts in town (--start-map town-01) and travels town → meadow
// with the world-map journey (scene.beginJourney), like a player who picks the meadow on the map.
// Checks per round:
//   g1. the first walk ended "arrived" on the client, and the room position then was px outside the ring (±3)
//   g2. the client logged the rewalk line at least once, 450–2500 ms after that arrival (the game waits 600 ms; this script
//       sees the arrival up to ~150 ms late, sampling every 80 ms, so the gap it measures can be shorter)
//   g3. a ticket came after the rewalk and the client reached meadow-01, with no journey cancel notice
//   g4. no page errors
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const PX = Number(opt("px", "10"));
const ROUNDS = Number(opt("rounds", "2"));
const PORT = Number(opt("port", "2667"));
const CLIENT_PORT = Number(opt("client-port", "5174"));
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-gate-short-${Date.now()}`)));
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097, 18799];
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const started = new Set();
function cleanup() {
  for (const pid of started) try { process.kill(pid); } catch {}
  started.clear();
}
function fail(msg, code = 1) {
  console.error(msg);
  cleanup();
  process.exit(code);
}
if (FORBIDDEN.includes(PORT) || FORBIDDEN.includes(CLIENT_PORT)) fail(`ports ${FORBIDDEN.join("/")} are not ours`, 2);
if (!(PX > 0 && PX <= 200) || !(ROUNDS >= 1 && ROUNDS <= 10)) fail("--px 1–200, --rounds 1–10", 2);
const portFree = (p) => new Promise((res) => { const s = net.createServer(); s.once("error", () => res(false)); s.listen(p, "127.0.0.1", () => s.close(() => res(true))); });
for (const p of [PORT, CLIENT_PORT]) if (!(await portFree(p))) fail(`port ${p} is busy (another run, or not yours): pick another`, 2);
const chrome = [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) fail("Chrome not found: pass --chrome <path>", 2);
fs.mkdirSync(OUT, { recursive: true });
const { TOWN_01 } = await import("../../packages/shared/src/data/town-01.ts").catch(() => ({}));
const GATE = (TOWN_01?.links ?? []).find((l) => l.id === "meadow-gate") ?? { x: 6060, y: 550, radius: 56 };
log(`gate-short.mjs · hold ${PX} px · meadow gate (${GATE.x}, ${GATE.y}) r ${GATE.radius} · ${ROUNDS} rounds · out ${OUT}`);

// ---- servers: test server with the hold, vite dev client ----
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
await startProc("server", process.execPath, ["--import", "tsx", "tools/e2e/test-server.mts", "--port", String(PORT), "--save", SAVE, "--start-map", "town-01", "--gate-short", String(PX)],
  { cwd: REPO, env }, () => new Promise((res) => { const s = net.connect(PORT, "127.0.0.1", () => (s.destroy(), res(true))); s.on("error", () => res(false)); }));
const CLIENT = `http://127.0.0.1:${CLIENT_PORT}`;
await startProc("client", process.execPath, [path.join(REPO, "node_modules/vite/bin/vite.js"), "--port", String(CLIENT_PORT), "--strictPort", "--host", "127.0.0.1"],
  { cwd: path.join(REPO, "packages/client"), env }, () => fetch(CLIENT + "/").then((r) => r.ok, () => false));
log(`test server :${PORT} (hold ${PX} px) · client ${CLIENT}`);

// ---- Chrome ----
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); }); });
const dbg = await freePort();
const GL = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${path.join(OUT, "profile")}`, "--window-size=1366,768", "--no-first-run",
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
let consoleLines = [];
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
  if (msg.method === "Runtime.consoleAPICalled") {
    const text = msg.params.args.map((a) => a.value ?? a.description ?? (a.preview ? JSON.stringify(a.preview.properties?.map((p) => `${p.name}:${p.value}`)) : "")).join(" ");
    if (msg.params.type === "error") errors.push(text.slice(0, 300));
    if (/\[journey\]|\[link\]/.test(text)) consoleLines.push({ at: Date.now(), text: text.slice(0, 300) });
  }
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id;
  const timer = setTimeout(() => (pending.delete(i), rej(new Error(`${method} timed out`))), 20_000);
  pending.set(i, (msg) => (clearTimeout(timer), msg.error ? rej(new Error(msg.error.message)) : res(msg.result)));
  ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
};
await send("Page.enable");
await send("Runtime.enable");
// the mandatory first-login name (same helper as autowalk.mjs): confirm it on these throwaway characters
await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()` });
async function until(what, expr, ms, every = 100) {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) {
    const v = await ev(`(() => { try { return ${expr}; } catch { return false; } })()`).catch(() => false);
    if (v) return v;
  }
  throw new Error(`waited ${ms / 1000} s for ${what}`);
}

// ---- rounds ----
const ROOM = `(() => { const k = __upclass.scene.link, me = k && k.sessionId && k.state && k.state.players && k.state.players.get(k.sessionId); return me ? { x: me.x, y: me.y } : null; })()`;
const SAMPLE = `(() => { const s = __upclass.scene, r = ${ROOM}, p = __upclass.predicted ? __upclass.predicted() : null, l = s.clickMove && s.clickMove.log, last = l && l[l.length - 1];
  return { t: Date.now(), map: s.mapId, room: r, local: p ? { x: p.x, y: p.y } : null, journey: !!s.journey, transferTo: s.transferTo ?? null, stops: (l || []).filter((x) => x.stop).length, lastStop: last ? last.stop ?? null : null }; })()`;
const results = [];
const dist = (a) => (a ? Math.hypot(a.x - GATE.x, a.y - GATE.y) : NaN);
for (let round = 1; round <= ROUNDS; round++) {
  consoleLines = [];
  errors.length = 0;
  const slot = `gs${round}${String(Date.now()).slice(-6)}`;
  const q = new URLSearchParams({ mute: "1", slot, name: `Gs${String(Date.now()).slice(-5)}${round}`, port: String(PORT) });
  await send("Page.navigate", { url: `${CLIENT}/?${q}` });
  try {
    await until("town", `__upclass.view && __upclass.view().status === "connected" && __upclass.scene.mapId === "town-01" && !!__upclass.predicted()`, 120_000, 300);
    await sleep(2000);
    const begin = Date.now();
    if (!(await ev(`__upclass.scene.beginJourney(["town-01", "meadow-01"])`))) throw new Error("beginJourney refused");
    log(`round ${round}: journey town → meadow started (slot ${slot})`);
    const samples = [];
    let arrivedAt = null, arrivedRoom = null, notices = [];
    for (const end = Date.now() + 90_000; Date.now() < end; await sleep(80)) {
      const s = await ev(SAMPLE).catch(() => null);
      if (!s) continue;
      samples.push(s);
      if (!arrivedAt && s.lastStop === "arrived" && s.map === "town-01") {
        arrivedAt = s.t;
        // the room places us at the stop on its next tick: read it a moment later
        await sleep(250);
        arrivedRoom = await ev(ROOM).catch(() => null);
      }
      if (s.map === "meadow-01" && !s.transferTo) break;
    }
    notices = await ev(`[...document.querySelectorAll(".notice, [class*=notice]")].map((n) => n.textContent).filter((t) => /นำทาง|ประตู/.test(t)).slice(-5)`).catch(() => []);
    const rewalks = consoleLines.filter((l) => /walking in again/.test(l.text));
    const last = samples.at(-1);
    const r = {
      round, slot, px: PX,
      arrivedAfterMs: arrivedAt ? arrivedAt - begin : null,
      roomAtArrive: arrivedRoom ? { x: Math.round(arrivedRoom.x), y: Math.round(arrivedRoom.y), outsideRingPx: +(dist(arrivedRoom) - GATE.radius).toFixed(1) } : null,
      rewalks: rewalks.length,
      rewalkAfterArriveMs: rewalks[0] && arrivedAt ? rewalks[0].at - arrivedAt : null,
      reachedMeadow: last?.map === "meadow-01",
      totalMs: (last?.t ?? Date.now()) - begin,
      notices, console: consoleLines.map((l) => ({ ms: l.at - begin, text: l.text })), errors: [...errors],
    };
    r.checks = {
      g1: !!r.roomAtArrive && Math.abs(r.roomAtArrive.outsideRingPx - PX) <= 3,
      g2: r.rewalks >= 1 && r.rewalkAfterArriveMs >= 450 && r.rewalkAfterArriveMs <= 2500,
      g3: r.reachedMeadow && !notices.some((t) => /หยุดนำทาง|กีดขวาง/.test(t)),
      g4: errors.length === 0,
    };
    results.push(r);
    fs.writeFileSync(path.join(OUT, `round-${round}-samples.json`), JSON.stringify(samples));
    log(`round ${round}: ${Object.entries(r.checks).map(([k, v]) => `${k} ${v ? "pass" : "FAIL"}`).join(" · ")} · room at arrive ${r.roomAtArrive?.outsideRingPx ?? "?"} px outside · rewalks ${r.rewalks} (+${r.rewalkAfterArriveMs ?? "?"} ms) · meadow ${r.reachedMeadow} in ${(r.totalMs / 1000).toFixed(1)} s`);
  } catch (e) {
    const state = await ev(`JSON.stringify({ href: location.href, hooks: globalThis.__upclass ? Object.keys(__upclass) : null, status: globalThis.__upclass && __upclass.view ? __upclass.view()?.status : null,
      map: globalThis.__upclass?.scene?.mapId ?? null, predicted: !!(globalThis.__upclass?.predicted && __upclass.predicted()), view: JSON.stringify(globalThis.__upclass?.view?.() ?? null).slice(0, 700),
      linkMap: globalThis.__upclass?.link?.state?.mapId ?? null, sceneKey: globalThis.__upclass?.scene?.sys?.settings?.key ?? null, text: (document.body?.innerText ?? "").slice(0, 300) })`).catch((x) => String(x));
    results.push({ round, slot, error: String(e.message ?? e), state, console: consoleLines, errors: [...errors] });
    log(`round ${round}: page state ${state}`);
    log(`round ${round}: ERROR ${e.message ?? e}`);
  }
}
fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ px: PX, gate: GATE, results }, null, 1));
try { ws.send(JSON.stringify({ id: ++id, method: "Browser.close" })); } catch {}
await sleep(1500);
cleanup();
// the Chrome profile and the throwaway save go (results stay); --keep-profile keeps them
if (!args.includes("--keep-profile")) for (const p of [path.join(OUT, "profile"), SAVE, SAVE + "-wal", SAVE + "-shm"]) fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
const ok = results.every((r) => r.checks && Object.values(r.checks).every(Boolean));
log(`${ok ? "ALL PASS" : "NOT ALL PASS"} · results ${path.join(OUT, "results.json")}`);
process.exit(ok ? 0 : 1);
