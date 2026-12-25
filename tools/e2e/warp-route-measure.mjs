// Warps on a slow line: town → meadow → hollowwood → meadow · owner: team G (25 Dec 2026, G9.92 + G9.88)
//
// One run = a fresh Chrome profile (empty cache, on C), a new account and Novice, the whole run on one slow line
// (--line, default 5000 kbit/s down, 80 ms round trip, shared by every connection of the page, see shared-line.mjs),
// then three warps by walking to the gate (scene.beginJourney):
//   leg 1  town-01 → meadow-01        (meadow visit 1, after --stand-s in town)
//   leg 2  meadow-01 → hollowwood-01  (walks across the meadow to the west gate, about 30 s)
//   leg 3  hollowwood-01 → meadow-01  (meadow visit 2)
// Per warp (G9.92):
//   - screen s: how long the map-change screen showed (shown → gone) and why it opened (full / stalled / capped, rest done/total)
//   - first attack: the left button is held --hold-s from the first poll that sees the screen gone (≈ 25 ms after close);
//     the first attack sent "lands" when the server answers with our own swing within 2.5 s (refused or no answer = it did not)
//   - frames: the longest frame in the first --frames-s (5 s) after the screen closed, and how many went over 50 / 100 ms
//   - after close: every file requested from the screen gone until the next screen (the --stay-s on the map, then the walk to
//     the next gate): time after close, file, server (200/304) or browser cache, kB, type, priority, page or decode worker
// Meadow visit 1 vs visit 2 (G9.88): requests and bytes from the screen shown until --stay-s after it closed, split into reached
//   the server (200 / 304) and browser cache; for visit 2 every file it asked the server for again (goal: none) and files never
//   asked for before; plus all bytes down the line in that window (pictures, scripts, game messages).
//
// The chain (all on 127.0.0.1): Chrome → https://127.0.0.1:<line-port> → shared slow line → HTTPS front (local-tls.mjs, a
// throwaway certificate made in memory, trusted by its key so the disk cache works) → production server (tools/beta-start.mjs --no-build: the online game's cache headers)
// with a throwaway save on C and its own empty settings file. The production server lets new characters in only with an
// https account origin, like the online game behind its tunnel. HTTP/1.1 here; the tunnel speaks HTTP/2 to browsers.
//
//   node tools/e2e/warp-route-measure.mjs --build --out <dir>          (the real run: builds the client, then measures)
//   node tools/e2e/warp-route-measure.mjs --dry --dist <dir> --out <dir>   (dry start: everything but the browser, then stops)
// The client build bakes the map switches in (vite.config.ts define): --build builds with the same --switches as the server and
// stamps the build (warp-route-build.json). A --dist without that stamp is refused (the hollowwood gate may be closed in it)
// unless --any-dist.
// Options: --port 2667 (server) · --line-port 5174 (page origin) · --line kbps:rttMs:queueMs (default 5000:80:250, "off" = not
//          slowed) · --entry-line (sign-up and town entry, default = --line) · --stand-s 10 (in town before leg 1) · --hold-s 4
//          · --stay-s 10 (after each close, then walk on) · --frames-s 5 · --rounds N (fresh profile each) · --size 1920x1080
//          · --timeout 180 (s per step) · --switches "HOLLOWWOOD,…" (map switches UPCLASS_<name>=1, server and build)
//          · --server-env "NEAR_MONSTERS=1,AREA_EVENTS=1,COMPACT_STATE=1,OWNER_FIELDS=1" (room switches, each UPCLASS_<name>)
//          · --profile-dir <dir on C> · --chrome <path> · --keep-profiles · --save <…/upclass-warp-route/save.sqlite>
// Writes <out>/rows.json, <out>/<run>/result.json and requests.json, server.log, build.log; prints a table.
// Stops only what it started (by PID). Never on the owner's ports (2567/5173) or the online game (8080/8096/8097/18799).
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromeFlag, dryChain, httpsFront, portFree } from "./local-tls.mjs";
import { sharedLine } from "./shared-line.mjs";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith("--") ? args[i + 1] : f; };
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097, 18799];
const PORT = Number(opt("port", "2667")), LINE_PORT = Number(opt("line-port", "5174"));
for (const p of [PORT, LINE_PORT]) if (FORBIDDEN.includes(p) || !(p > 1024 && p < 65536)) { console.error("Use your own ports (not 2567/5173/8080/8096/8097/18799)."); process.exit(2); }
if (PORT === LINE_PORT) { console.error("--port and --line-port must differ"); process.exit(2); }
const SERVER = `http://127.0.0.1:${PORT}`, ORIGIN = `https://127.0.0.1:${LINE_PORT}`;
const DRY = args.includes("--dry");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-warp-route-${Date.now()}`)));
const DIST = path.resolve(opt("dist", path.join(OUT, "dist")));
const BUILD = args.includes("--build");
const ANY_DIST = args.includes("--any-dist");
const TEMP_C = process.platform === "win32" && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Temp") : os.tmpdir();
const SAVE = path.resolve(opt("save", path.join(TEMP_C, "upclass-warp-route", "save.sqlite")));
if (!/[\\/]upclass-warp-route[\\/]save\.sqlite$/.test(SAVE)) { console.error("The save must be a throwaway …/upclass-warp-route/save.sqlite (it is deleted first)."); process.exit(2); }
// the browser cache is what visit 2 reads: keep the profile on the fast disk (C), not next to the results
const PROFILES = path.resolve(opt("profile-dir", path.join(TEMP_C, "upclass-warp-route", "profiles")));
const LINE = opt("line", "5000:80:250"), ENTRY_LINE = opt("entry-line", LINE);
for (const l of [LINE, ENTRY_LINE]) if (l !== "off" && !/^\d+(:\d+){0,2}$/.test(l)) { console.error("--line / --entry-line: kbps:rttMs:queueMs or off"); process.exit(2); }
const ROUNDS = Number(opt("rounds", "1"));
const [VW, VH] = opt("size", "1920x1080").split("x").map(Number);
const STAND_MS = Number(opt("stand-s", "10")) * 1000, HOLD_MS = Number(opt("hold-s", "4")) * 1000;
const STAY_MS = Number(opt("stay-s", "10")) * 1000, FRAMES_MS = Number(opt("frames-s", "5")) * 1000;
if (STAY_MS < HOLD_MS) { console.error("--stay-s must be at least --hold-s"); process.exit(2); }
const STEP_MS = Number(opt("timeout", "180")) * 1000;
const SWITCHES = opt("switches", "HOLLOWWOOD,WEST_FIELDS,CARAVAN_CAMP,WINDMILL,AMBER_BRIDGE,CRYSTAL_CAVERN,THUNDER_PLATEAU,EMBERCLIFF_FLATS,IRONWHORL_QUARRY,SPIRIT_WRECK,FROSTGLASS_BASIN,SHADOWVEIL_PAVILION").split(",").filter(Boolean);
const SERVER_ENV = opt("server-env", "NEAR_MONSTERS=1,AREA_EVENTS=1,COMPACT_STATE=1,OWNER_FIELDS=1").split(",").filter(Boolean);
const KEEP = args.includes("--keep-profiles");
const LEGS = [["town-01", "meadow-01"], ["meadow-01", "hollowwood-01"], ["hollowwood-01", "meadow-01"]];
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const kill = (pid) => { if (!pid) return; if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" }); else try { process.kill(pid, "SIGKILL"); } catch {} };
const started = new Set();
const cleanup = () => { for (const pid of started) kill(pid); started.clear(); };
process.on("SIGINT", () => { cleanup(); process.exit(130); });
const MB = (n) => Math.round((n / 1e6) * 100) / 100;
const STAMP = "warp-route-build.json";
const switchEnv = () => Object.fromEntries(SWITCHES.map((s) => [`UPCLASS_${s}`, "1"]));
const fail = (msg, code = 1) => { console.error(msg); cleanup(); process.exit(code); };

// ---- 0. what the probe and the walk need from the game (renamed after a merge = stop here, not halfway through a run) ----
const NEEDS = [
  ["packages/client/src/scenes/FieldScene.ts", /\(globalThis as Record<string, unknown>\)\.__upclass = \{/, "__upclass hooks (DEV build)"],
  ["packages/client/src/scenes/FieldScene.ts", /private beginJourney\(path: string\[\]\): boolean/, "scene.beginJourney(path)"],
  ["packages/client/src/scenes/FieldScene.ts", /transferScreen: \(\) => this\.transferScreen\?\.read\(\)/, "town.transferScreen()"],
  ["packages/client/src/scenes/FieldScene.ts", /private readonly gate = new ActionGate/, "scene.gate (attack gate)"],
  ["packages/client/src/scenes/FieldScene.ts", /private serverNow = /, "scene.serverNow"],
  ["packages/client/src/net/connection.ts", /sendAttack\(/, "link.sendAttack"],
  ["packages/client/src/net/connection.ts", /"rejected"/, "link 'rejected' event"],
  ["packages/client/src/logic/action-gate.ts", /busyUntil/, "gate.busyUntil"],
  ["packages/client/src/ui/map-loading.ts", /shown: this\.isShown/, "loading screen read().shown"],
  ["packages/client/src/art/world/world.ts", /__upclassPreload = /, "__upclassPreload (neighbour preload)"],
  ["packages/shared/src/data/meadow-gates.ts", /to: HOLLOWWOOD_OPEN \? "hollowwood-01"/, "meadow → hollowwood gate (HOLLOWWOOD switch)"],
  ["packages/shared/src/data/hollowwood.generated.ts", /"to":"meadow-01"/, "hollowwood → meadow gate"],
  ["packages/client/src/net/endpoint.ts", /\$\{loc\.protocol\}\/\/\$\{loc\.hostname\}:\$\{custom \? port : GAME_PORT\}/, "?port= keeps the page's protocol (wss on https)"],
];
const missing = NEEDS.filter(([f, re]) => { try { return !re.test(fs.readFileSync(path.join(REPO, f), "utf8")); } catch { return true; } });
if (missing.length) fail("The game changed under this script:\n" + missing.map(([f, , what]) => `  - ${what} (${f})`).join("\n"), 2);
if (!SWITCHES.includes("HOLLOWWOOD")) fail("--switches must include HOLLOWWOOD (leg 2 walks to hollowwood)", 2);
for (const p of [PORT, LINE_PORT]) if (!(await portFree(p))) fail(`port ${p} is busy (another run, or not yours): pick another`, 2);
const chrome = [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) fail("Chrome not found: pass --chrome <path>", 2);
log(`checks: ${NEEDS.length} game hooks found · ports ${PORT}/${LINE_PORT} free · Chrome ${chrome}`);

// ---- 1. client build (DEV mode keeps __upclass; the map switches are baked in, so they match the server's) ----
const commit = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: REPO, encoding: "utf8" }).stdout.trim();
if (BUILD && DRY) log(`dry start: would build ${commit} into ${DIST} with ${SWITCHES.length} map switches (DEV mode)`);
else if (BUILD) {
  log("building the client (DEV mode, map switches on) into", DIST);
  const out = fs.openSync(path.join(OUT, "build.log"), "w");
  const b = spawn(process.execPath, [path.join(REPO, "node_modules/vite/bin/vite.js"), "build", "--outDir", DIST, "--emptyOutDir"],
    { cwd: path.join(REPO, "packages/client"), env: { ...process.env, ...switchEnv(), NODE_ENV: "development" }, stdio: ["ignore", out, out] });
  started.add(b.pid);
  try { os.setPriority(b.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  const code = await new Promise((r) => b.on("exit", r));
  started.delete(b.pid);
  if (code !== 0) fail("build failed: see " + path.join(OUT, "build.log"));
  fs.writeFileSync(path.join(DIST, STAMP), JSON.stringify({ commit, switches: SWITCHES, mode: "development", builtAt: new Date().toISOString() }, null, 1));
}
const haveDist = fs.existsSync(path.join(DIST, "index.html"));
if (!haveDist && !(BUILD && DRY)) fail(`No client build in ${DIST} (pass --build)`, 2);
let stamp = null;
try { stamp = JSON.parse(fs.readFileSync(path.join(DIST, STAMP), "utf8")); } catch {}
const stampOk = !!stamp && SWITCHES.every((s) => stamp.switches.includes(s)) && stamp.mode === "development";
const versioned = haveDist && fs.existsSync(path.join(DIST, "art-versions.json"));
if (haveDist) {
  const say = stampOk ? `build ${stamp.commit} (${stamp.builtAt}) with the same map switches` : `build without a ${STAMP} stamp from this script: the hollowwood gate may be closed in it`;
  if (!stampOk && !DRY && !ANY_DIST) fail(`${DIST}: ${say}. Build with --build (or pass --any-dist).`, 2);
  log(`${DIST}: ${say}${versioned ? "" : " · no art-versions.json (pictures no-cache)"}${stampOk && stamp.commit !== commit ? ` · note: this checkout is ${commit}` : ""}`);
}

// ---- 2. production server, throwaway save, own empty settings file ----
fs.rmSync(path.dirname(SAVE), { recursive: true, force: true });
fs.mkdirSync(path.dirname(SAVE), { recursive: true });
const emptyEnv = path.join(OUT, "empty.env");
fs.writeFileSync(emptyEnv, "");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_") && k !== "PORT"));
Object.assign(env, {
  UPCLASS_ENV_FILE: emptyEnv, PORT: String(PORT), UPCLASS_HOST: "127.0.0.1", UPCLASS_SAVE_FILE: SAVE, UPCLASS_CLIENT_DIST: DIST,
  UPCLASS_OPEN_BETA: "1", UPCLASS_PUBLIC_ORIGIN: ORIGIN, UPCLASS_ACCOUNT_ORIGIN: ORIGIN, UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_LOG_DIR: OUT,
  UPCLASS_VERSION: "warp-route-measure", UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_TUTORIAL: "1", ...switchEnv(),
});
for (const kv of SERVER_ENV) { const [k, val = "1"] = kv.split("="); env[`UPCLASS_${k}`] = val; }
let line, front;
if (haveDist) {
  const srvLog = fs.openSync(path.join(OUT, "server.log"), "w");
  const server = spawn(process.execPath, [path.join(REPO, "tools/beta-start.mjs"), "--no-build"], { cwd: REPO, env, stdio: ["ignore", srvLog, srvLog] });
  started.add(server.pid);
  let serverExit;
  server.on("exit", (c) => { serverExit = c; });
  for (let t = Date.now(); ; await sleep(400)) {
    if (serverExit !== undefined) fail("server stopped: see " + path.join(OUT, "server.log"));
    if (Date.now() - t > 120_000) fail("server did not answer in 120 s");
    if (await fetch(SERVER + "/").then((r) => r.ok, () => false)) break;
  }
  // ---- 3. the chain: page origin (line port) → shared slow line → HTTPS front → server ----
  front = httpsFront(PORT);
  const frontPort = await front.listen(0);
  line = sharedLine(LINE_PORT, frontPort);
  await line.listen();
  line.set(ENTRY_LINE);
  log(`server up on ${SERVER} · pages and game on ${ORIGIN} through the line (${ENTRY_LINE}) and the HTTPS front on :${frontPort}`);
}
if (DRY) {
  try {
    if (haveDist) for (const l of await dryChain(ORIGIN, DIST)) log(l);
    else log("dry start: no build yet, so the server and the line were not started");
  } catch (e) { line?.close(); front?.close(); fail("dry start failed: " + (e.message ?? e)); }
  line?.close(); front?.close(); cleanup();
  fs.rmSync(path.dirname(SAVE), { recursive: true, force: true });
  log(`dry start OK · switches ${SWITCHES.join(",")} · server env ${SERVER_ENV.join(",")} · line ${LINE} (entry ${ENTRY_LINE})`);
  log(`real run: node tools/e2e/warp-route-measure.mjs --build --out ${OUT}${LINE !== "5000:80:250" ? ` --line ${LINE}` : ""}`);
  process.exit(0);
}

// ---- 4. Chrome through DevTools (page + decode worker sessions) ----
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); }); });
const GL = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
// everything must go through the line: the server's own port is blocked too
const BLOCK = [...FORBIDDEN, PORT].flatMap((p) => [`*://*:${p}/*`, `*://*:${p}`]);

async function openChrome(profile) {
  const dbg = await freePort();
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`, `--window-size=${VW},${VH}`, "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", chromeFlag(front), ...GL,
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  started.add(proc.pid);
  let target;
  for (let i = 0; i < 75 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find((t) => t.type === "page"); } catch {} }
  if (!target) throw new Error("Chrome did not start");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  const pending = new Map(), handlers = [];
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const i = ++id; pending.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify(sessionId ? { id: i, sessionId, method, params } : { id: i, method, params }));
  });
  const block = (sid) => send("Network.setBlockedURLs", { urls: BLOCK }, sid)
    .catch(() => send("Network.setBlockedURLs", { urlPatterns: BLOCK.map((urlPattern) => ({ urlPattern, block: true })) }, sid));
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Target.attachedToTarget") {
      const sid = m.params.sessionId;
      // the decode worker: its requests count too (Network events with this sessionId), the same blocked ports
      (m.params.targetInfo.type === "worker" ? send("Network.enable", {}, sid).then(() => block(sid)) : Promise.resolve())
        .catch(() => {}).finally(() => send("Runtime.runIfWaitingForDebugger", {}, sid).catch(() => {}));
      return;
    }
    for (const h of handlers) h(m);
  });
  const ev = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? "").slice(0, 200));
    return r.result.value;
  };
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await block();
  await send("Emulation.setDeviceMetricsOverride", { width: VW, height: VH, deviceScaleFactor: 1, mobile: false });
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: PROBE });
  const until = async (what, expr, ms = STEP_MS, every = 150) => {
    for (const t = Date.now(); Date.now() - t < ms; await sleep(every)) if (await ev(expr).catch(() => false)) return;
    throw new Error(`timeout: ${what}`);
  };
  const mouse = (type, x, y) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
  const key = (k, code, vk) => send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk }).then(() =>
    send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk }));
  const shot = async (file) => { const r = await send("Page.captureScreenshot", { format: "png" }).catch(() => undefined); if (r) fs.writeFileSync(file, Buffer.from(r.data, "base64")); };
  const close = () => { try { ws.close(); } catch {} kill(proc.pid); started.delete(proc.pid); };
  return { send, ev, until, mouse, key, shot, close, on: (h) => handlers.push(h) };
}

// In every page: each map-change screen (shown/gone, why it opened), frames in the first FRAMES_MS after it closed,
// the attack gate while the button is held, and every attack: sent, answered with our own swing, refused, or no answer.
const PROBE = `(() => {
  if (window.__wr) return;
  const wr = window.__wr = { phase: "page", changes: [], atk: [], rejects: [], gates: {}, err: null };
  let last = 0, cur = null, after = null, wrapped = null, lastRead = null;
  const wrap = (u) => {
    const link = u.link;
    if (!link || link === wrapped) return;
    wrapped = link;
    const send = link.sendAttack.bind(link);
    link.sendAttack = (msg) => {
      const ok = send(msg);
      try { wr.atk.push({ id: msg.requestId, t: performance.now(), wall: Date.now(), phase: wr.phase, ok, map: u.scene && u.scene.mapId, rtt: link.rttMs() }); } catch (e) { wr.err = String(e).slice(0, 160); }
      return ok;
    };
    const find = (id) => { for (let i = wr.atk.length - 1; i >= 0; i--) if (wr.atk[i].id === id) return wr.atk[i]; };
    link.on("action", (e) => { const a = e.requestId && find(e.requestId); if (a && !a.reply) a.reply = performance.now(); });
    link.on("rejected", (e) => { const a = e.requestId && find(e.requestId); wr.rejects.push({ t: performance.now(), wall: Date.now(), phase: wr.phase, reason: e.reason, attack: !!a });
      if (a && !a.reply) { a.reply = performance.now(); a.reason = e.reason; } });
  };
  function frame(now) {
    try {
      const dt = last ? now - last : 0; last = now;
      if (after && dt > 0) {
        if (now - after.goneT <= ${FRAMES_MS}) {
          const f = after.frames; f.n++; if (dt > 50) f.over50++; if (dt > 100) f.over100++;
          if (dt > f.maxMs) { f.maxMs = Math.round(dt); f.maxAtMs = Math.round(now - after.goneT); }
        } else after = null;
      }
      const u = globalThis.__upclass;
      if (u) wrap(u);
      const s = u && u.scene;
      if (s && s.input && s.input.activePointer.leftButtonDown() && s.gate) {
        const g = wr.gates[wr.phase] ??= { held: 0, waiting: 0, busy: 0, free: 0, notAlive: 0 };
        g.held++;
        if (s.selfPose && s.selfPose.kind !== "alive") g.notAlive++;
        else if (s.gate.waiting) g.waiting++;
        else if (s.gate.busyUntil > s.serverNow) g.busy++;
        else g.free++;
      }
      const sc = u && u.town && u.town.transferScreen ? u.town.transferScreen() : undefined, wall = Date.now();
      if (sc && sc.shown && !cur) { cur = { shownAt: wall, from: s.mapId, frames: { n: 0, over50: 0, over100: 0, maxMs: 0, maxAtMs: null } }; wr.changes.push(cur); }
      if (cur && sc && !sc.shown) {
        Object.assign(cur, { goneAt: wall, goneT: now, to: s.mapId, screenMs: sc.lastShownMs, open: sc.open ?? null, openItems: sc.openItems ?? null, openMap: sc.openMap ?? null, openRest: sc.openRest ?? null });
        after = cur; cur = null;
      }
    } catch (e) { wr.err = String(e).slice(0, 160); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();`;

const SIGNIN = `location.pathname === "/account.html" && document.querySelector("#username")?.offsetParent !== null && typeof document.querySelector("form").onsubmit === "function"`;
const STAGE = `location.pathname === "/characters.html" && !!document.querySelector(".stage-seat") && document.querySelector(".stage-enter")?.disabled === false`;
const NAME = `document.querySelector("#nm-input")?.offsetParent !== null`;
const IN_TOWN = `location.pathname === "/" && !document.querySelector("#arrival") && !!(globalThis.__upclass && __upclass.scene && __upclass.scene.mapId)`;
const SELF = `(() => { const s = __upclass.scene, v = __upclass.view ? __upclass.view() : null, me = v && v.players ? v.players.find((p) => p.self) : null;
  return { map: s.mapId, pose: s.selfPose ? s.selfPose.kind : null, hp: me ? me.hp : null, maxHp: me ? me.maxHp : null, level: me ? me.level : null }; })()`;
const PRELOAD = `globalThis.__upclassPreload ? __upclassPreload() : null`;
const WALK_STOP = `(() => { const s = __upclass.scene, l = s.clickMove && s.clickMove.log, r = l && l[l.length - 1];
  return r ? { stop: r.stop ?? null, at: r.stopPos ? [Math.round(r.stopPos.x), Math.round(r.stopPos.y)] : null, to: [Math.round(r.clicked.x), Math.round(r.clicked.y)], replans: r.replans ?? 0,
    frameGapMs: Math.round(s.frameGapMs ?? 0), pose: s.selfPose ? s.selfPose.kind : null, auto: !!(s.auto && s.auto.active),
    // (G9.96) where the room has us now and where the screen shows us: the room hands out the gate ticket from its own position
    room: (() => { const k = __upclass.link, me = k && k.sessionId && k.state && k.state.players && k.state.players.get(k.sessionId); return me ? [Math.round(me.x), Math.round(me.y)] : null; })(),
    shown: s.predictor ? [Math.round(s.predictor.x), Math.round(s.predictor.y)] : null } : null; })()`;
const kindOf = (u) => (/\/art\//.test(u) ? "art" : /\/assets\/.*\.(js|css)(\?|$)/.test(u) ? "code" : /\.(mp3|ogg|wav|m4a|webm)(\?|$)/.test(u) ? "sound"
  : /\.html(\?|$)|^\/(\?|$)/.test(u) ? "page" : /account-api|matchmake/.test(u) ? "api" : "other");
const folderOf = (u) => { const m = /^\/art\/([^/?]+)\//.exec(u); return m ? m[1] : kindOf(u); };
const fileOf = (u) => u.split("?")[0];

async function runOne(round) {
  const name = `r${round}`, dir = path.join(OUT, name), profile = path.join(PROFILES, `${name}-${Date.now()}`);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(PROFILES, { recursive: true });
  const q = new URLSearchParams(); q.set("mute", "1"); q.set("port", String(LINE_PORT));
  const query = q.toString();
  line.set(ENTRY_LINE);
  const c = await openChrome(profile);
  // every request of the page and the decode worker: start (wall clock), server or cache, status, bytes over the wire
  const reqs = new Map(), done = [], links = [];
  c.on((m) => {
    const p = m.params ?? {}, k = (m.sessionId ?? "p") + ":" + (p.requestId ?? "");
    // the game's WebSocket: opened, closed, frame errors (why a connection died), and the game's own [link] lines
    if (m.method === "Network.webSocketCreated") links.push({ at: Date.now(), ev: "ws-open", id: p.requestId, url: p.url.replace(/^wss?:\/\/[^/]+/, "") });
    else if (m.method === "Network.webSocketClosed") links.push({ at: Date.now(), ev: "ws-closed", id: p.requestId });
    else if (m.method === "Network.webSocketFrameError") links.push({ at: Date.now(), ev: "ws-error", id: p.requestId, error: p.errorMessage });
    else if (m.method === "Runtime.consoleAPICalled") {
      const text = (p.args ?? []).map((a) => a.value ?? a.description ?? "").join(" ");
      if (/\[link\]|\[journey\]|websocket|reconnect/i.test(text)) links.push({ at: Date.now(), ev: "console", text: text.slice(0, 240) });
    } else if (m.method === "Runtime.exceptionThrown") links.push({ at: Date.now(), ev: "exception", text: (p.exceptionDetails?.exception?.description ?? p.exceptionDetails?.text ?? "").slice(0, 240) });
    if (m.method === "Network.requestWillBeSent" && !/^(data|blob|chrome-extension):/.test(p.request.url)) {
      const u = p.request.url.replace(ORIGIN, "");
      reqs.set(k, { u, kind: kindOf(u), at: p.wallTime ? p.wallTime * 1000 : Date.now(), w: !!m.sessionId, type: p.type ?? null, prio: p.request.initialPriority ?? null });
    } else if (m.method === "Network.requestServedFromCache") { const r = reqs.get(k); if (r) r.cache = "memory"; }
    else if (m.method === "Network.responseReceived") {
      const r = reqs.get(k); if (!r) return;
      r.status = p.response.status;
      if (p.response.fromDiskCache) r.cache = "disk"; else if (p.response.fromPrefetchCache) r.cache = "prefetch"; else if (p.response.fromServiceWorker) r.cache = "worker";
    } else if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") {
      const r = reqs.get(k); if (!r) return; reqs.delete(k);
      r.end = Date.now(); r.bytes = p.encodedDataLength ?? 0; if (m.method === "Network.loadingFailed") r.failed = p.canceled ? "canceled" : p.errorText; done.push(r);
    }
  });
  const result = { run: name, line: LINE, entryLine: ENTRY_LINE, size: `${VW}x${VH}`, commit, build: stamp, versioned, switches: SWITCHES, serverEnv: SERVER_ENV,
    holdS: HOLD_MS / 1000, stayS: STAY_MS / 1000, framesS: FRAMES_MS / 1000 };
  const marks = { legs: [] };
  try {
    // sign up with a throwaway account (local server only), straight to the character page
    marks.signupAt = Date.now();
    await c.send("Page.navigate", { url: `${ORIGIN}/account.html?port=${LINE_PORT}&next=${encodeURIComponent("/characters.html?" + query)}` });
    await c.until("sign-up page", SIGNIN);
    const user = "wr" + randomBytes(5).toString("hex"), pass = randomBytes(12).toString("base64url");
    await c.ev(`(() => { document.querySelector("#register").click();
      const f = (s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
      f("#username", ${JSON.stringify(user)}); f("#password", ${JSON.stringify(pass)}); f("#confirm", ${JSON.stringify(pass)});
      document.querySelector("form").requestSubmit(); return true; })()`);
    await c.until("character page", STAGE);
    if ((await c.ev("location.search")) !== "?" + query) {
      await c.send("Page.navigate", { url: `${ORIGIN}/characters.html?${query}` });
      await c.until("character page (query)", `${STAGE} && location.search === ${JSON.stringify("?" + query)}`);
    }
    await c.ev(`(document.querySelector(".stage-enter").click(), true)`);
    await c.until("name page", NAME, 60_000);
    await c.ev(`(() => { const i = document.querySelector("#nm-input"); i.value = ${JSON.stringify("Wr" + String(Date.now()).slice(-6))}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await c.until("name accepted", `document.querySelector(".nm-submit")?.disabled === false`, 30_000);
    marks.submitAt = Date.now();
    await c.ev(`(document.querySelector(".nm-submit").click(), true)`);
    await c.until("town", IN_TOWN);
    marks.townAt = Date.now();
    if (!(await c.ev(`typeof __upclass.scene.beginJourney === "function"`))) throw new Error("no __upclass hooks: needs a DEV-mode build (--build)");
    log(name, `in town ${((marks.townAt - marks.submitAt) / 1000).toFixed(1)} s after the name`);
    line.set(LINE);
    await c.ev(`(__wr.phase = "stand", true)`);
    await sleep(STAND_MS);
    result.preloadInTown = await c.ev(PRELOAD).catch(() => null);

    for (const [i, [from, to]] of LEGS.entries()) {
      const n = i + 1, mark = { leg: n, from, to, walkAt: Date.now() };
      marks.legs.push(mark);
      await c.ev(`(__wr.phase = "walk${n}", true)`);
      const walk = async () => {
        for (let t = 0; t < 40; t++) {
          if (await c.ev(`__upclass.scene.beginJourney(${JSON.stringify([from, to])})`).catch(() => false)) return;
          if (t % 8 === 7) await c.key("Escape", "Escape", 27);
          await sleep(250);
        }
        throw new Error(`leg ${n}: could not start the walk ${from} > ${to} (${JSON.stringify(await c.ev(SELF).catch(() => null))})`);
      };
      await walk();
      // a fight or a window on the way can stop the walk (scene.journey cleared, no gate crossing): start it again
      mark.restarts = 0; mark.stops = [];
      for (const t = Date.now(); !(await c.ev(`__wr.changes.length >= ${n}`).catch(() => false)); await sleep(100)) {
        if (Date.now() - t > STEP_MS) throw new Error(`timeout: leg ${n} screen (${JSON.stringify(await c.ev(SELF).catch(() => null))})`);
        if (await c.ev(`!__upclass.scene.journey && !__upclass.scene.transferTo && __wr.changes.length < ${n}`).catch(() => false)) {
          // why: the walker's last stop (blocked / keys / down / replaced …), where, and the gap to the frame before (a long frame reads as blocked)
          const why = await c.ev(WALK_STOP).catch(() => null);
          mark.stops.push(why);
          if (++mark.restarts > 5) throw new Error(`leg ${n}: the walk stopped ${mark.restarts - 1} times (${JSON.stringify(mark.stops)})`);
          log(name, `leg ${n}: the walk stopped (${JSON.stringify(why)}), starting it again`);
          await walk();
        }
      }
      await c.until(`leg ${n} open`, `!!__wr.changes[${i}].goneAt && __upclass.scene.mapId === ${JSON.stringify(to)}`, STEP_MS, 25);
      // hold the attack the moment the screen is gone, aimed beside the player (screen centre)
      await c.ev(`(__wr.phase = "hold${n}", true)`);
      const x = Math.round(VW / 2 + 70), y = Math.round(VH / 2 - 10);
      await c.mouse("mouseMoved", x, y); await c.mouse("mousePressed", x, y);
      await sleep(HOLD_MS);
      await c.mouse("mouseReleased", x, y);
      await c.ev(`(__wr.phase = "stay${n}", true)`);
      const goneAt = await c.ev(`__wr.changes[${i}].goneAt`);
      await sleep(Math.max(0, goneAt + STAY_MS - Date.now()));
      mark.stayEndAt = Date.now();
      mark.self = await c.ev(SELF).catch(() => null);
      mark.preload = await c.ev(PRELOAD).catch(() => null);
      await c.shot(path.join(dir, `leg${n}-${to}.png`));
      log(name, `leg ${n} ${from} > ${to} done · ${JSON.stringify(mark.self)}`);
    }
    marks.endAt = Date.now();
    await sleep(1500); // the last requests finish
  } catch (e) {
    result.error = String(e.message ?? e);
    log(name, "ERROR", result.error);
    await c.shot(path.join(dir, "error.png"));
  }
  const wr = await c.ev("__wr").catch(() => null);
  for (const r of reqs.values()) done.push({ ...r, unfinished: true });
  c.close();
  if (wr?.err) result.probeError = wr.err;
  Object.assign(result, summarize(wr, marks, done));
  // raw probe data for tracing: every attack (page ms, reply, reason, ping) and refusal, each screen
  result.probe = wr ? { changes: wr.changes, atk: wr.atk, rejects: wr.rejects, gates: wr.gates } : null;
  result.links = links;
  const closed = links.filter((l) => l.ev === "ws-closed").length, errs = links.filter((l) => l.ev === "ws-error");
  if (closed || errs.length) log(name, `game connection: ${links.filter((l) => l.ev === "ws-open").length} opened, ${closed} closed, ${errs.length} frame errors${errs.length ? " (" + [...new Set(errs.map((e) => e.error))].join(" | ") + ")" : ""}`);
  fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(result, null, 1));
  fs.writeFileSync(path.join(dir, "requests.json"), JSON.stringify(done));
  await sleep(800);
  if (!KEEP) fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  return result;
}

// ---- per warp (G9.92) and the two meadow visits (G9.88) from the probe, the request log and the line's byte log ----
function summarize(wr, marks, done) {
  const toServer = (r) => !r.cache && !r.failed && !r.unfinished;
  const sum = (rs, from, to) => {
    const s = { requests: rs.length, server200: 0, revalidated304: 0, cache: 0, failed: 0, serverMB: 0, lineMB: line ? MB(line.downBytes(from - performance.timeOrigin, to - performance.timeOrigin)) : null };
    let bytes = 0;
    for (const r of rs) { if (r.cache) s.cache++; else if (r.failed || r.unfinished) s.failed++; else { if (r.status === 304) s.revalidated304++; else s.server200++; bytes += r.bytes ?? 0; } }
    s.serverMB = MB(bytes);
    return s;
  };
  const inWin = (from, to) => done.filter((r) => r.at >= from && r.at < to);
  const out = { townEntryS: marks.townAt && marks.submitAt ? Math.round((marks.townAt - marks.submitAt) / 100) / 10 : null, legs: [], meadow: null };
  const changes = wr?.changes ?? [];
  marks.legs.forEach((m, i) => {
    const ch = changes[i], next = marks.legs[i + 1];
    const leg = { leg: m.leg, warp: `${m.from} > ${m.to}`, walkRestarts: m.restarts ?? 0, walkStops: m.stops ?? [], self: m.self ?? null, preload: m.preload ?? null };
    out.legs.push(leg);
    if (!ch?.goneAt) { leg.error = "the screen did not close"; return; }
    Object.assign(leg, {
      walkS: Math.round((ch.shownAt - m.walkAt) / 100) / 10, screenS: Math.round((ch.goneAt - ch.shownAt) / 100) / 10, screenMs: ch.screenMs ?? null,
      opened: ch.open ?? null, rest: ch.openItems ? `${ch.openItems.done}/${ch.openItems.total}${ch.openItems.failures ? ` (${ch.openItems.failures} failed)` : ""}${ch.openRest != null ? ` rest ${Math.round(ch.openRest * 100)}%` : ""}` : null,
      // (G9.95) share of the map's rest (and window pictures) in when the cover opened: 1 = nothing of this map still to come
      openRest: ch.openRest ?? null,
      frames: ch.frames,
    });
    // attacks while the button was held after this screen: the first one "lands" = our own swing back within 2.5 s
    const atk = (wr.atk ?? []).filter((a) => a.phase === `hold${m.leg}`);
    const first = atk[0];
    const t0 = ch.goneT;
    leg.firstAttack = first ? {
      sentMs: Math.round(first.t - t0), answerMs: first.reply ? Math.round(first.reply - first.t) : null,
      result: first.reply && !first.reason && first.reply - first.t <= 2500 ? "landed" : first.reason ? `refused: ${first.reason}` : first.reply ? "late" : "no answer",
    } : { result: "no attack sent" };
    const answered = atk.filter((a) => a.reply && !a.reason);
    const reasons = {};
    for (const r of (wr.rejects ?? []).filter((r) => r.phase === `hold${m.leg}`)) reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
    leg.hold = { attacks: atk.length, answered: answered.length, refused: atk.filter((a) => a.reason).length, noAnswer2500: atk.filter((a) => !a.reply || a.reply - a.t > 2500).length,
      swingsPerS: Math.round((answered.length / (HOLD_MS / 1000)) * 100) / 100, firstSwingMs: answered.length ? Math.round(answered[0].t - t0) : null, reasons, gate: wr.gates?.[`hold${m.leg}`] ?? null };
    // files requested after the screen closed: on the map (stay), then on the walk to the next gate
    const end = next && changes[i + 1]?.shownAt ? changes[i + 1].shownAt : marks.endAt ?? Date.now();
    const stayEnd = m.stayEndAt ?? end;
    const after = inWin(ch.goneAt, end).sort((a, b) => a.at - b.at);
    leg.afterClose = {
      stay: sum(after.filter((r) => r.at < stayEnd), ch.goneAt, stayEnd),
      walkNext: next ? sum(after.filter((r) => r.at >= stayEnd), stayEnd, end) : null,
      byFolder: Object.entries(after.reduce((o, r) => { const f = folderOf(r.u); (o[f] ??= { files: 0, server: 0, kB: 0 }); o[f].files++; if (toServer(r)) { o[f].server++; o[f].kB += Math.round((r.bytes ?? 0) / 1000); } return o; }, {})).map(([folder, v]) => ({ folder, ...v })).sort((a, b) => b.files - a.files),
      files: after.map((r) => ({ afterMs: Math.round(r.at - ch.goneAt), on: r.at < stayEnd ? "stay" : "walk", file: r.u, from: r.cache ? `cache ${r.cache}` : r.failed ? `failed ${r.failed}` : r.unfinished ? "unfinished" : String(r.status ?? "?"),
        kB: Math.round((r.bytes ?? 0) / 100) / 10, type: r.type, prio: r.prio, by: r.w ? "worker" : "page" })),
    };
    leg.window = { shownAt: ch.shownAt, goneAt: ch.goneAt, stayEndAt: stayEnd };
  });
  // meadow visit 1 (leg 1) vs visit 2 (leg 3): from the screen shown to --stay-s after it closed
  const v = [0, 2].map((i) => out.legs[i]?.window);
  if (v[0] && v[1]) {
    const visit = (w) => inWin(w.shownAt, w.stayEndAt);
    const before2 = new Set(done.filter((r) => r.at < v[1].shownAt && !r.failed).map((r) => r.u));
    const v2 = visit(v[1]);
    const again = v2.filter((r) => toServer(r) && before2.has(r.u) && r.kind !== "api");
    const fresh = v2.filter((r) => !before2.has(r.u));
    out.meadow = {
      visit1: sum(visit(v[0]), v[0].shownAt, v[0].stayEndAt), visit2: sum(v2, v[1].shownAt, v[1].stayEndAt),
      apiCalls: [visit(v[0]), v2].map((rs) => rs.filter((r) => r.kind === "api").map((r) => fileOf(r.u))),
      askedAgain: again.map((r) => ({ file: r.u, status: r.status, kB: Math.round((r.bytes ?? 0) / 100) / 10, versioned: /[?&]v=/.test(r.u), by: r.w ? "worker" : "page" })),
      newInVisit2: fresh.map((r) => ({ file: r.u, from: r.cache ? `cache ${r.cache}` : String(r.status ?? r.failed ?? "?"), kB: Math.round((r.bytes ?? 0) / 100) / 10 })),
    };
  }
  return out;
}

const rows = [];
try {
  for (let round = 1; round <= ROUNDS; round++) rows.push(await runOne(round));
} finally {
  line?.close(); front?.close();
  cleanup();
}
fs.writeFileSync(path.join(OUT, "rows.json"), JSON.stringify(rows, null, 2));
console.log(`\nline ${LINE} (entry ${ENTRY_LINE}) · hold ${HOLD_MS / 1000} s from close · frames: first ${FRAMES_MS / 1000} s after close · stay ${STAY_MS / 1000} s`);
console.log("run  leg  warp                         walk s  screen s  opened (in view, rest)         first attack                swings/s  frame max (at ms)  >50/>100  after close on map: files server/cache MB  then walk: server MB");
for (const r of rows) {
  for (const l of r.legs ?? []) {
    const fa = l.firstAttack ?? {}, s = l.afterClose?.stay, w = l.afterClose?.walkNext;
    console.log(`${r.run.padEnd(4)} ${String(l.leg).padEnd(4)} ${l.warp.padEnd(28)} ${String(l.walkS ?? "-").padStart(6)}  ${String(l.screenS ?? "-").padStart(8)}  ${`${l.opened ?? "-"} (${l.rest ?? "-"})`.padEnd(28)}  ${`${fa.result ?? "-"} +${fa.sentMs ?? "-"}/${fa.answerMs ?? "-"} ms`.padEnd(26)}  ${String(l.hold?.swingsPerS ?? "-").padStart(8)}  ${`${l.frames?.maxMs ?? "-"} (${l.frames?.maxAtMs ?? "-"})`.padStart(17)}  ${`${l.frames?.over50 ?? "-"}/${l.frames?.over100 ?? "-"}`.padStart(8)}  ${s ? `${s.requests} ${s.server200 + s.revalidated304}/${s.cache} ${s.serverMB}` : "-"}`.padEnd(40) + `  ${w ? `${w.server200 + w.revalidated304} ${w.serverMB}` : "-"}${l.error ? "  ERROR " + l.error : ""}`);
  }
  const m = r.meadow;
  if (m) {
    for (const [k, s] of [["visit 1", m.visit1], ["visit 2", m.visit2]])
      console.log(`${r.run.padEnd(4)} meadow ${k}: ${s.requests} requests · server ${s.server200} + 304 ${s.revalidated304} = ${s.serverMB} MB · cache ${s.cache} · failed ${s.failed} · line down ${s.lineMB} MB`);
    console.log(`${r.run.padEnd(4)} account/matchmaking calls (always the server): visit 1 ${m.apiCalls[0].length} · visit 2 ${m.apiCalls[1].length}`);
    console.log(`${r.run.padEnd(4)} visit 2 asked the server again for ${m.askedAgain.length} file(s) it already had${m.askedAgain.length ? ": " + m.askedAgain.slice(0, 8).map((a) => `${a.status} ${fileOf(a.file)}`).join(", ") + (m.askedAgain.length > 8 ? " …" : "") : " (goal met)"} · new files ${m.newInVisit2.length}`);
  }
  for (const l of r.legs ?? []) {
    const files = (l.afterClose?.files ?? []).filter((f) => f.on === "stay");
    if (files.length) console.log(`${r.run.padEnd(4)} leg ${l.leg} files after close (on the map): ` + files.slice(0, 12).map((f) => `+${f.afterMs} ${f.from} ${fileOf(f.file)}`).join(" · ") + (files.length > 12 ? ` … (${files.length})` : ""));
  }
  console.log(`${r.run.padEnd(4)} town entry ${r.townEntryS ?? "-"} s after the name${r.error ? " · ERROR " + r.error : ""}${r.probeError ? " · probe " + r.probeError : ""}`);
}
console.log("\n", path.join(OUT, "rows.json"));
process.exit(rows.some((r) => r.error) ? 1 : 0);
