// First town entry, a walk and coming back to a map · owner: team G (25 Dec 2026, after G9.88)
//
// One run = one fresh Chrome profile (cold cache), a new account and a new Novice:
//   sign up → empty character page → name page (stay --name-s, the time a player types a name) → submit, then
//   1. entry:   seconds from the name submit to the loading screen gone · when the view was ready (the rest starts)
//               · what the rest of the map had at the close (done/total: done < total = the 20 s limit ended the wait)
//   2. stand:   --stand-s still in town (the neighbour preload works here) · frames over 33 / 50 ms
//   3. walk:    to the meadow gate (scene.beginJourney) · frames over 33 / 50 ms, frames with bare ground
//   4. meadow:  seconds on the map-change screen · requests over the wire vs from the browser cache, MB
//   5. back:    meadow → town (coming back to a map) · the same · goal: no picture request reaches the server
// Variants (query added to the game link, fresh profile each): --variants "on:,off:preload=0" (default)
//   the name-page town download (G18.67, G9.88): --variants "on:,off:prefetch=game" (off = the game scripts only, no town file)
// 0. name page (G9.88 on/off): frames over 33 / 50 ms on the empty character page and the name page · the page's own pictures
//    before the first town file? · town files in when the name is submitted (--name-s after the name page's pictures are in)
// --rounds N repeats them, swapping the order every round (a round that runs first can be off).
// (G9.97) the player's real path: --from-root opens the game link "/" first (no account → the sign-in page, as for a new
//    player), then --account-s on the sign-in page (the "register" tab after 1 s, then typing) → register → the empty character
//    page (--stage-s before "create") → name page → the name goes at --path-s after the first page (not before the name page
//    + 1 s). The clock starts when the game link's page is in (a fresh profile can hold that first request for seconds).
//    The sign-in page's frames and downloads are a row of their own ("account page"); the game page keeps only ?port.
//    Compare builds: one --dist per run, e.g. main r1, new r1, new r2, main r2 with --variants on: --from-root --path-s 20.
//
// Runs everything itself, on 127.0.0.1 only, and stops only what it started (by PID):
//   - the client build: --build (DEV mode, keeps the __upclass hooks the walk needs) into <out>/dist, or --dist <dir>
//   - the production server (tools/beta-start.mjs --no-build: the same cache headers as the online game, one port for
//     pages and game) with a throwaway save on C and its own empty settings file: never reads .env or real invite codes
//   - headless Chrome, silent (--mute-audio and ?mute=1), line --net kbps:ms for the page and the decode worker
//
//   node tools/e2e/first-entry-measure.mjs --build --out <dir>
//   node tools/e2e/first-entry-measure.mjs --dist <dir> --out <dir> --rounds 2 --net 1600:300
// Options: --port 2667 · --net 24000:60 (kbps:ms, upload half; "off" = not slowed) · --cpu 1 · --size 1280x720
//          --line 24000:60:250 (one shared line through a proxy on --line-port 5174, replaces --net) · --server-env "NEAR_MONSTERS=1"
//          --name-s 10 · --stand-s 10 · --meadow-s 4 · --timeout 180 (s per step) · --switches "HOLLOWWOOD,…" (map
//          switches UPCLASS_<name>=1; set them like the online game's settings) · --save <…/upclass-first-entry/save.sqlite>
//          · --chrome <path> · --keep-profiles
// The page runs on https://127.0.0.1:<line-port> (5174) through an HTTPS front (local-tls.mjs, throwaway certificate in memory):
// the production server lets new characters in only with an https account origin (G9.92 slot 19 Dec stopped there).
// With --line the shared line sits in front of the HTTPS front. HTTP/1.1 only. --dry: everything but the browser, then stops.
// Writes <out>/rows.json (one row per run), <out>/<run>/result.json and requests.json, server.log, build.log.
// Never on the owner's ports (2567/5173) or the online game (8080/8096/8097/18799): those are refused and blocked.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromeFlag, dryChain, httpsFront } from "./local-tls.mjs";
import { sharedLine } from "./shared-line.mjs";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith("--") ? args[i + 1] : f; };
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097, 18799];
const PORT = Number(opt("port", "2667"));
if (FORBIDDEN.includes(PORT) || !(PORT > 1024 && PORT < 65536)) { console.error("Use your own port (not 2567/5173/8080/8096/8097/18799)."); process.exit(2); }
// (G9.92) --line kbps:rttMs:queueMs: one shared line for every connection through a local proxy (shared-line.mjs) instead of
// Chrome's per-target emulation (--net), which slows the page and each worker on its own and may skip the decode worker
const LINE = opt("line", ""), LINE_PORT = Number(opt("line-port", "5174"));
if (FORBIDDEN.includes(LINE_PORT) || !(LINE_PORT > 1024 && LINE_PORT < 65536) || LINE_PORT === PORT) { console.error("Use your own line port (the page origin, not the server port)."); process.exit(2); }
const SERVER = `http://127.0.0.1:${PORT}`;
// the page origin is always the HTTPS front (or the line in front of it) on the line port
const GAME_PORT = LINE_PORT;
const ORIGIN = `https://127.0.0.1:${GAME_PORT}`;
const DRY = args.includes("--dry");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-first-entry-${Date.now()}`)));
const DIST = path.resolve(opt("dist", path.join(OUT, "dist")));
const BUILD = args.includes("--build");
const TEMP_C = process.platform === "win32" && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Temp") : os.tmpdir();
const SAVE = path.resolve(opt("save", path.join(TEMP_C, "upclass-first-entry", "save.sqlite")));
if (!/[\\/]upclass-first-entry[\\/]save\.sqlite$/.test(SAVE)) { console.error("The save must be a throwaway …/upclass-first-entry/save.sqlite (it is deleted first)."); process.exit(2); }
const VARIANTS = opt("variants", "on:,off:preload=0").split(",").map((v) => { const i = v.indexOf(":"); return { label: i < 0 ? v : v.slice(0, i), query: i < 0 ? v : v.slice(i + 1) }; });
const ROUNDS = Number(opt("rounds", "1"));
const NET = opt("net", "24000:60");
const CPU = Number(opt("cpu", "1"));
const [VW, VH] = opt("size", "1280x720").split("x").map(Number);
const NAME_MS = Number(opt("name-s", "10")) * 1000, STAND_MS = Number(opt("stand-s", "10")) * 1000, MEADOW_MS = Number(opt("meadow-s", "4")) * 1000;
const STEP_MS = Number(opt("timeout", "180")) * 1000;
const FROM_ROOT = args.includes("--from-root");
const ACCOUNT_MS = Number(opt("account-s", "8")) * 1000, STAGE_MS = Number(opt("stage-s", "1.5")) * 1000;
const PATH_MS = opt("path-s", "") ? Number(opt("path-s", "")) * 1000 : null;
const SWITCHES = opt("switches", "HOLLOWWOOD,WEST_FIELDS,CARAVAN_CAMP,WINDMILL,AMBER_BRIDGE,CRYSTAL_CAVERN,THUNDER_PLATEAU,EMBERCLIFF_FLATS,IRONWHORL_QUARRY,SPIRIT_WRECK,FROSTGLASS_BASIN,SHADOWVEIL_PAVILION").split(",").filter(Boolean);
const KEEP = args.includes("--keep-profiles");
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const kill = (pid) => { if (!pid) return; if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" }); else try { process.kill(pid, "SIGKILL"); } catch {} };
const started = new Set();
const cleanup = () => { for (const pid of started) kill(pid); started.clear(); };
process.on("SIGINT", () => { cleanup(); process.exit(130); });

// ---- 1. client build (DEV mode: the walk and the map change use __upclass) ----
if (BUILD && DRY) log("dry start: would build the client into", DIST);
else if (BUILD) {
  log("building the client (DEV mode) into", DIST);
  const out = fs.openSync(path.join(OUT, "build.log"), "w");
  const b = spawn(process.execPath, [path.join(REPO, "node_modules/vite/bin/vite.js"), "build", "--outDir", DIST, "--emptyOutDir"],
    { cwd: path.join(REPO, "packages/client"), env: { ...process.env, ...Object.fromEntries(SWITCHES.map((s) => [`UPCLASS_${s}`, "1"])), NODE_ENV: "development" }, stdio: ["ignore", out, out] });
  started.add(b.pid);
  try { os.setPriority(b.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  const code = await new Promise((r) => b.on("exit", r));
  started.delete(b.pid);
  if (code !== 0) { console.error("build failed: see", path.join(OUT, "build.log")); process.exit(1); }
}
if (!fs.existsSync(path.join(DIST, "index.html"))) { console.error("No client build in", DIST, "(pass --build)"); process.exit(2); }
const versioned = fs.existsSync(path.join(DIST, "art-versions.json"));
if (!versioned) log("note: this build has no art-versions.json (map pictures are not versioned: no-cache)");

// ---- 2. production server, throwaway save, own empty settings file ----
const saveDir = path.dirname(SAVE);
fs.rmSync(saveDir, { recursive: true, force: true });
fs.mkdirSync(saveDir, { recursive: true });
const emptyEnv = path.join(OUT, "empty.env");
fs.writeFileSync(emptyEnv, "");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_") && k !== "PORT"));
Object.assign(env, {
  UPCLASS_ENV_FILE: emptyEnv, PORT: String(PORT), UPCLASS_HOST: "127.0.0.1", UPCLASS_SAVE_FILE: SAVE, UPCLASS_CLIENT_DIST: DIST,
  UPCLASS_OPEN_BETA: "1", UPCLASS_PUBLIC_ORIGIN: ORIGIN, UPCLASS_ACCOUNT_ORIGIN: ORIGIN, UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_LOG_DIR: OUT, UPCLASS_VERSION: "first-entry-measure",
  UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_TUTORIAL: "1",
});
for (const s of SWITCHES) env[`UPCLASS_${s}`] = "1";
// --server-env "NEAR_MONSTERS=1": room switches like the online game's settings (each becomes UPCLASS_<name>)
for (const kv of opt("server-env", "").split(",").filter(Boolean)) { const [k, val = "1"] = kv.split("="); env[`UPCLASS_${k}`] = val; }
const srvLog = fs.openSync(path.join(OUT, "server.log"), "w");
const server = spawn(process.execPath, [path.join(REPO, "tools/beta-start.mjs"), "--no-build"], { cwd: REPO, env, stdio: ["ignore", srvLog, srvLog] });
started.add(server.pid);
let serverExit;
server.on("exit", (c) => { serverExit = c; });
for (let t = Date.now(); ; await sleep(500)) {
  if (serverExit !== undefined) { console.error("server stopped: see", path.join(OUT, "server.log")); process.exit(1); }
  if (Date.now() - t > 120_000) { console.error("server did not answer in 120 s"); cleanup(); process.exit(1); }
  const ok = await fetch(SERVER + "/").then((r) => r.ok, () => false);
  if (ok) break;
}
const front = httpsFront(PORT);
const frontPort = await front.listen(LINE ? 0 : LINE_PORT);
const line = LINE ? sharedLine(LINE_PORT, frontPort) : undefined;
if (line) { await line.listen(); line.set(LINE); }
log("server up on", SERVER, line ? `· page and game through the shared line ${LINE} and the HTTPS front on ${ORIGIN}` : `· page and game through the HTTPS front on ${ORIGIN}`);
if (DRY) {
  try { for (const l of await dryChain(ORIGIN, DIST)) log(l); } catch (e) { console.error("dry start failed:", e.message ?? e); line?.close(); front.close(); cleanup(); process.exit(1); }
  line?.close(); front.close(); cleanup();
  fs.rmSync(saveDir, { recursive: true, force: true });
  log("dry start OK (no browser)");
  process.exit(0);
}

// ---- 3. Chrome through DevTools (page + decode worker sessions) ----
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); }); });
const chrome = [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) { console.error("Chrome not found: pass --chrome <path>"); cleanup(); process.exit(2); }
const GL = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
// everything goes through the HTTPS front (and the line): the server's own port is blocked
const BLOCK = [...FORBIDDEN, PORT].flatMap((p) => [`*://*:${p}/*`, `*://*:${p}`]);
const [KBPS, LAT] = NET === "off" ? [0, 0] : NET.split(":").map(Number);
const CONDITIONS = NET === "off" || LINE ? { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }
  : { offline: false, latency: LAT, downloadThroughput: (KBPS * 1000) / 8, uploadThroughput: (KBPS * 500) / 8 };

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
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Target.attachedToTarget") {
      const sid = m.params.sessionId;
      // every worker: same line, same blocked ports, then let it run
      (m.params.targetInfo.type === "worker"
        ? send("Network.enable", {}, sid).then(() => send("Network.emulateNetworkConditions", CONDITIONS, sid)).then(() => block(sid))
        : Promise.resolve()).catch(() => {}).finally(() => send("Runtime.runIfWaitingForDebugger", {}, sid).catch(() => {}));
      return;
    }
    for (const h of handlers) h(m);
  });
  // the owner's and the online game's ports are blocked (page and workers); a Chrome that refuses both forms stops the run
  const block = (sid) => send("Network.setBlockedURLs", { urls: BLOCK }, sid)
    .catch(() => send("Network.setBlockedURLs", { urlPatterns: BLOCK.map((urlPattern) => ({ urlPattern, block: true })) }, sid));
  const ev = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text ?? "").slice(0, 200));
    return r.result.value;
  };
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await block();
  await send("Network.emulateNetworkConditions", CONDITIONS);
  await send("Emulation.setCPUThrottlingRate", { rate: CPU });
  await send("Emulation.setDeviceMetricsOverride", { width: VW, height: VH, deviceScaleFactor: 1, mobile: false });
  await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: PROBE });
  const until = async (what, expr, ms = STEP_MS) => {
    for (const t = Date.now(); Date.now() - t < ms; await sleep(150)) if (await ev(expr).catch(() => false)) return;
    throw new Error(`timeout: ${what}`);
  };
  const shot = async (file) => { const r = await send("Page.captureScreenshot", { format: "png" }).catch(() => undefined); if (r) fs.writeFileSync(file, Buffer.from(r.data, "base64")); };
  const close = () => { try { ws.close(); } catch {} kill(proc.pid); started.delete(proc.pid); };
  return { send, ev, until, shot, close, on: (h) => handlers.push(h) };
}

// In every page from its first script: frame times per phase, the arrival screen and map changes (wall-clock ms).
const PROBE = `(() => {
  if (window.__fe) return;
  const fe = window.__fe = { phase: "page", phases: {}, arrival: null, changes: [], mapAt: {} };
  let last = 0, cur = null;
  const bucket = (p) => fe.phases[p] ??= { frames: 0, over33: 0, over50: 0, maxMs: 0, ms: 0, bareFrames: 0, maxBare: 0 };
  function frame(now) {
    try {
      const b = bucket(fe.phase), dt = last ? now - last : 0; last = now;
      if (dt > 0) { b.frames++; b.ms += dt; if (dt > 33.4) b.over33++; if (dt > 50) b.over50++; if (dt > b.maxMs) b.maxMs = Math.round(dt); }
      const a = globalThis.__upclassMapArt ? __upclassMapArt() : undefined;
      if (a && a.tilesFallback > 0) { b.bareFrames++; if (a.tilesFallback > b.maxBare) b.maxBare = a.tilesFallback; }
      const el = document.querySelector("#arrival"), wall = Date.now();
      if (el && !fe.arrival) fe.arrival = { shownAt: wall };
      const r = fe.arrival;
      if (r && !r.goneAt) {
        // the rest of the map starts the frame after the view is complete (G9.88): first frame with a rest count
        if (a && a.rest && !r.viewReadyAt) { r.viewReadyAt = wall; r.restAtView = a.rest; }
        if (el && el.classList.contains("leaving") && !r.leavingAt) { r.leavingAt = wall; r.restAtClose = a ? a.rest ?? null : null; r.pct = el.querySelector("strong")?.textContent ?? null;
          r.preload = globalThis.__upclassPreload ? __upclassPreload() : null; }
        if (!el) { r.goneAt = wall; r.restAtGone = a ? a.rest ?? null : null; }
      }
      const u = globalThis.__upclass, sc = u && u.town && u.town.transferScreen ? u.town.transferScreen() : undefined;
      if (sc && sc.shown && !cur) { cur = { shownAt: wall, from: u.scene.mapId, phase: fe.phase }; fe.changes.push(cur); if (fe.phase === "walk" || fe.phase === "walkBack") fe.phase = fe.phase === "walk" ? "toMeadow" : "backToTown"; }
      if (cur && sc && !sc.shown) { cur.goneAt = wall; cur.to = u.scene.mapId; cur.screen = sc; cur.preload = globalThis.__upclassPreload ? __upclassPreload() : null; cur = null; }
      if (u && u.scene && u.scene.mapId && !fe.mapAt[u.scene.mapId]) fe.mapAt[u.scene.mapId] = wall;
    } catch (e) { fe.err = String(e).slice(0, 160); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();`;

const SIGNIN = `location.pathname === "/account.html" && document.querySelector("#username")?.offsetParent !== null && typeof document.querySelector("form").onsubmit === "function"`;
const STAGE = `location.pathname === "/characters.html" && !!document.querySelector(".stage-seat") && document.querySelector(".stage-enter")?.disabled === false`;
const NAME = `document.querySelector("#nm-input")?.offsetParent !== null`;
const NAME_ART = `${NAME} && document.querySelector(".nm-art-status")?.textContent === "" && [...document.images].every((i) => i.complete)`;
const IN_TOWN = `location.pathname === "/" && !!(window.__fe && __fe.arrival && __fe.arrival.goneAt) && !!(globalThis.__upclass && __upclass.scene && __upclass.scene.mapId)`;
const MB = (n) => Math.round((n / 1e6) * 100) / 100;

async function runOne(v, round) {
  const name = `${v.label}-r${round}`, dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const q = new URLSearchParams(v.query); q.set("mute", "1"); q.set("port", String(GAME_PORT));
  const query = q.toString();
  const c = await openChrome(path.join(dir, "profile"));
  const reqs = new Map(), done = [];
  let phase = "signup";
  const kind = (u) => (/\/art\//.test(u) ? "art" : /\/assets\/.*\.(js|css)$/.test(u) ? "code" : "other");
  c.on((m) => {
    const p = m.params ?? {}, k = (m.sessionId ?? "p") + ":" + (p.requestId ?? "");
    if (m.method === "Network.requestWillBeSent" && !/^(data|blob):/.test(p.request.url)) {
      const u = p.request.url.replace(ORIGIN, "");
      reqs.set(k, { u, kind: kind(u), phase, at: Date.now(), w: !!m.sessionId });
    } else if (m.method === "Network.requestServedFromCache") { const r = reqs.get(k); if (r) r.cache = "memory"; }
    else if (m.method === "Network.responseReceived") { const r = reqs.get(k); if (r) { r.status = p.response.status; if (p.response.fromDiskCache) r.cache = "disk"; } }
    else if (m.method === "Network.loadingFinished" || m.method === "Network.loadingFailed") {
      const r = reqs.get(k); if (!r) return; reqs.delete(k);
      r.end = Date.now(); r.bytes = p.encodedDataLength ?? 0; if (m.method === "Network.loadingFailed") r.failed = p.canceled ? "canceled" : p.errorText; done.push(r);
    }
  });
  const result = { run: name, variant: v.label, query: v.query, net: LINE ? `line ${LINE}` : NET, cpu: CPU, size: `${VW}x${VH}`, versioned, nameS: NAME_MS / 1000 };
  let pageInfo;
  const pathAt = {};
  try {
    const user = "fe" + randomBytes(5).toString("hex"), pass = randomBytes(12).toString("base64url");
    const fill = `const f = (s, v) => { const e = document.querySelector(s); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
      f("#username", ${JSON.stringify(user)}); f("#password", ${JSON.stringify(pass)}); f("#confirm", ${JSON.stringify(pass)});`;
    if (FROM_ROOT) {
      // (G9.97) the game link first: no account = the sign-in page; the player picks "register" and types for --account-s
      phase = "root"; pathAt.start = Date.now();
      await c.send("Page.navigate", { url: `${ORIGIN}/?${query}` });
      await c.until("sign-in page from the game link", SIGNIN);
      pathAt.signin = Date.now();
      // the clock starts when the game link's page is in: a fresh Chrome profile can hold that first request for seconds
      // (6–11 s on 25 Dec runs, 5 kB), which a player's own browser does not do
      const rootDoc = done.find((r) => r.phase === "root" && /^\/\?/.test(r.u) && !r.failed);
      pathAt.navigate = pathAt.start;
      if (rootDoc?.end) pathAt.start = rootDoc.end;
      phase = "signup"; await c.ev(`(__fe.phase = "account", true)`);
      await sleep(1000);
      await c.ev(`(document.querySelector("#register").click(), true)`);
      pathAt.register = Date.now();
      await sleep(Math.max(0, ACCOUNT_MS - 1000));
      await c.ev(`(() => { ${fill} return true; })()`);
      pathAt.accountFrames = await c.ev(`window.__fe ? __fe.phases.account ?? null : null`);
      pathAt.accountSubmit = Date.now();
      await c.ev(`(document.querySelector("form").requestSubmit(), true)`);
    } else {
      // sign up with a throwaway account (local server only), straight to the character page with this run's query
      await c.send("Page.navigate", { url: `${ORIGIN}/account.html?port=${GAME_PORT}&next=${encodeURIComponent("/characters.html?" + query)}` });
      await c.until("sign-up page", SIGNIN);
      await c.ev(`(() => { document.querySelector("#register").click(); ${fill}
        document.querySelector("form").requestSubmit(); return true; })()`);
    }
    // (G9.88) from here the requests belong to the character page (its own pictures, the game scripts, the town files)
    phase = "characters";
    await c.until("character page", STAGE);
    pathAt.stage = Date.now();
    if (FROM_ROOT) await sleep(STAGE_MS);
    // the account page may keep only ?port: reopen the character page with the whole query once
    else if ((await c.ev("location.search")) !== "?" + query) {
      result.reopened = true; // the first character page ran without this run's query (its downloads count for the other arm)
      await c.send("Page.navigate", { url: `${ORIGIN}/characters.html?${query}` });
      await c.until("character page (query)", `${STAGE} && location.search === ${JSON.stringify("?" + query)}`);
    }
    const enterAt = Date.now();
    await c.ev(`(document.querySelector(".stage-enter").click(), true)`);
    await c.until("name page", NAME, 60_000);
    pathAt.name = Date.now();
    let nameArtAt;
    if (PATH_MS != null) {
      // (G9.97) the name goes at --path-s after the first page, whatever the name page's pictures are doing
      phase = "name"; await c.ev(`(__fe.phase = "name", true)`);
      const goAt = Math.max((pathAt.start ?? enterAt) + PATH_MS, pathAt.name + 1000);
      while (Date.now() < goAt) {
        if (!nameArtAt && (await c.ev(NAME_ART).catch(() => false))) nameArtAt = Date.now();
        await sleep(Math.min(200, Math.max(0, goAt - Date.now())));
      }
    } else {
      await c.until("name page pictures", NAME_ART);
      nameArtAt = Date.now();
      phase = "name"; await c.ev(`(__fe.phase = "name", true)`);
      await sleep(NAME_MS);
    }
    await c.ev(`(() => { const i = document.querySelector("#nm-input"); i.value = ${JSON.stringify("Fe" + String(Date.now()).slice(-6))}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await c.until("name accepted", `document.querySelector(".nm-submit")?.disabled === false`, 30_000);
    // (G9.88) the build's lists in this page and its frame times, read before the page goes
    const page = await c.ev(`(() => { const m = (n) => (document.querySelector('meta[name="' + n + '"]')?.content ?? "").split(/\\s+/).filter(Boolean);
      return { town: m("upclass-town-files"), game: m("upclass-game-files"), frames: window.__fe ? __fe.phases : null }; })()`);
    const submitAt = Date.now();
    pageInfo = { page, enterAt, nameArtAt, submitAt };
    phase = "entry";
    await c.ev(`(document.querySelector(".nm-submit").click(), true)`);
    await c.until("game page", `location.pathname === "/" && /entry=1/.test(location.search)`, 60_000);
    const search = new URLSearchParams(await c.ev("location.search"));
    if (FROM_ROOT ? search.get("port") !== String(GAME_PORT) : [...q].some(([k, val]) => search.get(k) !== val)) throw new Error(`game page lost the query: ${search}`);
    await c.until("loading screen gone", IN_TOWN);
    if (!(await c.ev(`typeof __upclass.scene.beginJourney === "function"`))) throw new Error("no __upclass hooks: needs a DEV-mode build (--build)");
    const fe0 = await c.ev("__fe");
    const a = fe0.arrival;
    const sec = (t) => (t ? Math.round((t - submitAt) / 100) / 10 : null);
    result.map = await c.ev("__upclass.scene.mapId");
    if (FROM_ROOT) {
      const fromStart = (t) => (t ? Math.round((t - pathAt.start) / 100) / 10 : null);
      result.path = { firstPageWaitS: Math.round((pathAt.start - pathAt.navigate) / 100) / 10, signinS: fromStart(pathAt.signin), registerTabS: fromStart(pathAt.register), accountSubmitS: fromStart(pathAt.accountSubmit),
        characterPageS: fromStart(pathAt.stage), namePageS: fromStart(pathAt.name), nameArtS: fromStart(nameArtAt), submitS: fromStart(submitAt),
        late: PATH_MS != null && submitAt - pathAt.start > PATH_MS + 500, townFromStartS: fromStart(a.goneAt) };
    }
    result.entry = {
      seconds: sec(a.goneAt), viewReadyS: sec(a.viewReadyAt), restWaitS: a.viewReadyAt && a.leavingAt ? Math.round((a.leavingAt - a.viewReadyAt) / 100) / 10 : null,
      restAtView: a.restAtView ?? null, restAtClose: a.restAtClose ?? null, restAtGone: a.restAtGone ?? null, pctAtClose: a.pct ?? null, preloadAtClose: a.preload ?? null,
    };
    log(name, "entry", JSON.stringify(result.entry));
    await c.shot(path.join(dir, "town.png"));

    // stand still in town, then walk to the meadow gate and change map
    phase = "stand"; await c.ev(`(__fe.phase = "stand", true)`);
    await sleep(STAND_MS);
    result.preloadAfterStand = await c.ev(`globalThis.__upclassPreload ? __upclassPreload() : null`);
    const journey = async (from, to, ph) => {
      phase = ph; await c.ev(`(__fe.phase = ${JSON.stringify(ph)}, true)`);
      for (let i = 0; i < 40; i++) {
        if (await c.ev(`__upclass.scene.beginJourney(${JSON.stringify([from, to])})`).catch(() => false)) return;
        if (i % 8 === 7) await c.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }).then(() =>
          c.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }));
        await sleep(250);
      }
      throw new Error(`could not start the walk ${from} > ${to}`);
    };
    const changed = (n, to) => `__fe.changes.length >= ${n} && !!__fe.changes[${n - 1}].goneAt && __upclass.scene.mapId === ${JSON.stringify(to)}`;
    await journey("town-01", "meadow-01", "walk");
    await c.until("in the meadow", changed(1, "meadow-01"));
    phase = "meadow"; await c.ev(`(__fe.phase = "meadow", true)`);
    await sleep(MEADOW_MS);
    await journey("meadow-01", "town-01", "walkBack");
    await c.until("back in town", changed(2, "town-01"));
    phase = "after"; await c.ev(`(__fe.phase = "after", true)`);
    await sleep(2000);
    const fe = await c.ev("__fe");
    result.frames = fe.phases;
    result.changes = fe.changes.map((ch, i) => {
      // requests started while this map-change screen was up (page and decode worker)
      const during = done.filter((r) => r.at >= ch.shownAt - 50 && r.at <= ch.goneAt);
      const wire = during.filter((r) => !r.cache && !r.failed);
      return {
        leg: i === 0 ? "town>meadow" : "meadow>town", seconds: Math.round((ch.goneAt - ch.shownAt) / 100) / 10, screenMs: ch.screen?.lastShownMs ?? null,
        requests: during.length, fromCache: during.filter((r) => r.cache).length, toServer: wire.length, artToServer: wire.filter((r) => r.kind === "art").length,
        revalidated304: wire.filter((r) => r.status === 304).length, downloadedMB: MB(wire.reduce((s, r) => s + (r.bytes ?? 0), 0)), preloadAtOpen: ch.preload ?? null,
        firstArtToServer: wire.filter((r) => r.kind === "art").slice(0, 6).map((r) => `${r.status ?? "?"} ${r.u.split("?")[0]}`),
      };
    });
    if (fe.err) result.probeError = fe.err;
  } catch (e) {
    result.error = String(e.message ?? e);
    log(name, "ERROR", result.error);
    await c.shot(path.join(dir, "error.png"));
  }
  if (pageInfo) result.namePage = namePage(pageInfo, done);
  if (pageInfo && FROM_ROOT) result.accountPage = accountPage(pageInfo, pathAt, done);
  // bytes per phase (page + decode worker), requests that reached the server vs answered by the browser cache
  result.phases = {};
  for (const r of done) {
    const b = (result.phases[r.phase] ??= { requests: 0, toServer: 0, fromCache: 0, MB: 0, artMB: 0, codeMB: 0, failed: 0 });
    b.requests++; if (r.cache) b.fromCache++; else if (!r.failed) b.toServer++; if (r.failed) b.failed++;
    b.MB += (r.bytes ?? 0) / 1e6; if (r.kind === "art") b.artMB += (r.bytes ?? 0) / 1e6; if (r.kind === "code") b.codeMB += (r.bytes ?? 0) / 1e6;
  }
  for (const b of Object.values(result.phases)) for (const k of ["MB", "artMB", "codeMB"]) b[k] = MB(b[k] * 1e6);
  fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(result, null, 1));
  fs.writeFileSync(path.join(dir, "requests.json"), JSON.stringify(done));
  c.close();
  await sleep(800);
  if (!KEEP) fs.rmSync(path.join(dir, "profile"), { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  return result;
}

/**
 * (G9.88 on/off) the character page: frames on the empty page ("page") and the name page ("name"); the page's own pictures
 * (not a game script, not a town file, not an account call) against the town files: did the page's pictures finish before the
 * first town file started, and how long did a page picture asked for after that take · town files in when the name went
 */
function namePage({ page, enterAt, nameArtAt, submitAt }, done) {
  const town = new Set(page.town), game = new Set(page.game);
  const kindOf = (r) => (town.has(r.u) ? "town" : game.has(r.u) ? "game" : /account-api|matchmake|\/health/.test(r.u) ? "api" : "own");
  const mine = done.filter((r) => r.phase === "characters" || r.phase === "name");
  const of = (k) => mine.filter((r) => kindOf(r) === k);
  const own = of("own").filter((r) => !r.failed), tw = of("town"), gm = of("game");
  const firstTown = tw.length ? Math.min(...tw.map((r) => r.at)) : null;
  const rel = (t) => (t == null ? null : Math.round(t - enterAt));
  const late = firstTown == null ? [] : own.filter((r) => r.at >= firstTown);
  const okTown = tw.filter((r) => !r.failed && r.end <= submitAt);
  return {
    frames: page.frames?.name ?? null, emptyPageFrames: page.frames?.page ?? null,
    nameArtMs: rel(nameArtAt), submitMs: rel(submitAt),
    own: { files: own.length, MB: MB(own.reduce((s, r) => s + (r.bytes ?? 0), 0)), lastEndMs: rel(Math.max(...own.filter((r) => r.at < (firstTown ?? Infinity)).map((r) => r.end), enterAt)) },
    firstTownMs: rel(firstTown),
    ownAfterFirstTown: late.map((r) => ({ u: r.u.split("?")[0], startMs: rel(r.at), tookMs: r.end - r.at, cache: r.cache ?? null })),
    game: { listed: page.game.length, done: gm.filter((r) => !r.failed).length, firstMs: rel(gm.length ? Math.min(...gm.map((r) => r.at)) : null) },
    town: { listed: page.town.length, started: tw.length, doneAtSubmit: okTown.length, MBAtSubmit: MB(okTown.reduce((s, r) => s + (r.bytes ?? 0), 0)),
      canceled: tw.filter((r) => r.failed === "canceled").length },
  };
}

/**
 * (G9.97) the sign-in page (and the game link before it): its frames, its own files against the game scripts and town files
 * it started (the lists of this build, read on the name page) · the own pictures done before the first prefetch file?
 */
function accountPage({ page }, pathAt, done) {
  const town = new Set(page.town), game = new Set(page.game);
  const mine = done.filter((r) => r.phase === "root" || r.phase === "signup");
  const rel = (t) => (t == null ? null : Math.round(t - pathAt.signin));
  const sum = (l) => MB(l.reduce((s, r) => s + (r.bytes ?? 0), 0));
  const signup = mine.filter((r) => r.phase === "signup");
  const tw = signup.filter((r) => town.has(r.u)), gm = signup.filter((r) => game.has(r.u));
  const own = signup.filter((r) => !town.has(r.u) && !game.has(r.u) && !r.failed && !/account-api|matchmake|\/health/.test(r.u));
  const pre = [...tw, ...gm];
  const firstPre = pre.length ? Math.min(...pre.map((r) => r.at)) : null;
  const ownBefore = own.filter((r) => r.at < (firstPre ?? Infinity));
  return {
    frames: pathAt.accountFrames ?? null,
    root: { files: mine.filter((r) => r.phase === "root").length, MB: sum(mine.filter((r) => r.phase === "root")) },
    own: { files: own.length, MB: sum(own), lastEndMs: ownBefore.length ? rel(Math.max(...ownBefore.map((r) => r.end))) : null, afterFirstPrefetch: own.filter((r) => firstPre != null && r.at >= firstPre).length },
    firstPrefetchMs: rel(firstPre),
    game: { listed: page.game.length, done: gm.filter((r) => !r.failed).length, MB: sum(gm.filter((r) => !r.failed)) },
    town: { listed: page.town.length, done: tw.filter((r) => !r.failed).length, MB: sum(tw.filter((r) => !r.failed)), canceled: tw.filter((r) => r.failed === "canceled").length },
  };
}

const rows = [];
try {
  for (let round = 1; round <= ROUNDS; round++) {
    const order = round % 2 ? VARIANTS : [...VARIANTS].reverse();
    for (const v of order) rows.push(await runOne(v, round));
  }
} finally {
  line?.close(); front.close();
  cleanup();
}
fs.writeFileSync(path.join(OUT, "rows.json"), JSON.stringify(rows, null, 2));
const f = (p) => (p ? `${p.over33}/${p.over50} max ${p.maxMs}ms bare ${p.bareFrames}` : "-");
console.log(`\nname page (G9.88): frames >33/>50 · page pictures done (ms after the click) · first town file · page pictures asked after it (slowest ms) · town at submit`);
for (const r of rows) {
  const n = r.namePage; if (!n) continue;
  const late = n.ownAfterFirstTown ?? [];
  console.log(`${r.run.padEnd(10)} name ${r.nameS} s · ${f(n.frames)} · empty page ${f(n.emptyPageFrames)} · pictures done +${n.own.lastEndMs} ms (${n.own.files} files ${n.own.MB} MB) · first town ${n.firstTownMs == null ? "-" : "+" + n.firstTownMs + " ms"}`
    + ` · after it ${late.length}${late.length ? ` (slowest ${Math.max(...late.map((x) => x.tookMs))} ms)` : ""} · game ${n.game.done}/${n.game.listed} · town ${n.town.doneAtSubmit}/${n.town.listed} ${n.town.MBAtSubmit} MB (stopped ${n.town.canceled})${r.reopened ? " · REOPENED" : ""}`);
}
if (FROM_ROOT) {
  console.log(`\npath (G9.97, s after the game link): sign-in · account submit · character page · name page · name pictures · name sent · in town · account page: frames >33/>50 · own MB (done ms after the sign-in page) · first prefetch · game · town`);
  for (const r of rows) {
    const p = r.path, a = r.accountPage; if (!p) continue;
    console.log(`${r.run.padEnd(10)} ${p.signinS} · ${p.accountSubmitS} · ${p.characterPageS} · ${p.namePageS} · ${p.nameArtS ?? "-"} · ${p.submitS}${p.late ? " (late)" : ""} · ${p.townFromStartS}`
      + (a ? ` · ${f(a.frames)} · own ${a.own.MB} MB (+${a.own.lastEndMs ?? "-"} ms, ${a.own.afterFirstPrefetch} after) · first prefetch ${a.firstPrefetchMs == null ? "-" : "+" + a.firstPrefetchMs + " ms"}`
        + ` · game ${a.game.done}/${a.game.listed} ${a.game.MB} MB · town ${a.town.done}/${a.town.listed} ${a.town.MB} MB (stopped ${a.town.canceled})` : ""));
  }
}
console.log(`\nrun        entry s  view s  rest wait  rest at close   stand >33/>50   walk >33/>50        town>meadow s/server/MB   meadow>town s/art to server`);
for (const r of rows) {
  const e = r.entry ?? {}, [m1, m2] = r.changes ?? [];
  const rest = e.restAtClose ? `${e.restAtClose.done}/${e.restAtClose.total}` : "-";
  console.log(`${r.run.padEnd(10)} ${String(e.seconds ?? "-").padStart(7)} ${String(e.viewReadyS ?? "-").padStart(7)} ${String(e.restWaitS ?? "-").padStart(10)} ${rest.padStart(14)}   ${f(r.frames?.stand).padEnd(15)} ${f(r.frames?.walk).padEnd(19)}`
    + ` ${m1 ? `${m1.seconds}/${m1.toServer}/${m1.downloadedMB}` : "-"}`.padEnd(26) + ` ${m2 ? `${m2.seconds}/${m2.artToServer}` : "-"}${r.error ? "  ERROR " + r.error : ""}`);
}
console.log("\n", path.join(OUT, "rows.json"));
process.exit(rows.some((r) => r.error) ? 1 : 0);
