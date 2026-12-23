// Map-change loading screen measure (G9.77, G9.78) · owner: team G (23 Dec 2026)
// Seconds on the map-change screen, how the percent moved, bare ground / monsters without art when it opens,
// and every file the page and the map decode worker downloaded during each leg, timed from the screen showing.
// Chrome through DevTools only (no Playwright) · silent: --mute-audio and ?mute=1 · fresh profile per run.
//
// Needs a DEV-mode client build (keeps the __upclass hooks):
//   cd packages/client && NODE_ENV=development node ../../node_modules/vite/bin/vite.js build --outDir <dir>
//   node ../../node_modules/vite/bin/vite.js preview --outDir <dir> --port 5174 --strictPort
// and our own test server with a throwaway save:
//   node --import tsx tools/e2e/test-server.mts --port 2667 --save <throwaway.sqlite> --start-map town-01 --main-quest
// then:
//   node tools/e2e/map-change-measure.mjs --client http://localhost:5174 --port 2667 \
//     --route "town-01>meadow-01,meadow-01>town-01" --net 1600:300 --size 1366x768 --out <dir>
//
// Options:
//   --route a>b,b>c   legs in order (each walks to the gate with scene.beginJourney, or --warp uses the world-map warp)
//   --cpu N           CPU slowdown during each leg (default 1)
//   --net kbps:ms     line speed and latency during each leg, page and decode worker both (default: not slowed)
//   --throttle-from-start  slow the line (and CPU) from page load, not only during the legs (G9.78: time spent in a map counts)
//   --dwell S         stand still S seconds in the start map before each leg (G9.78: preload while the player is in town)
//                     frame times while standing are kept in the row (dwellFrames: p50/p95/p99/max ms, frames over 50 ms)
//   --query k=v&k=v   extra page parameters, e.g. --query preload=1 (G9.78: preload is off unless this is given)
//   --walk S          hold one walk key (WASD) for S seconds from the moment the cover opens, on the same line (G9.78:
//                     how long the player sees blurry ground or missing props while walking on) · row.walk
//   --walk-dir D      up|down|left|right|auto per leg, comma separated (default auto: towards the map centre)
//   --throttle-at-dwell  slow the line from the start of --dwell (the start map loaded at full speed, like a returning player)
//   --walk-turn       turn around halfway through --walk (G9.78 1.1: files behind the player were skipped while walking)
//   --dwell-walk      walk left and right in turns (3 s each) during --dwell instead of standing (frame times while walking)
//   --timeout S       give up a leg after S seconds (default 150)
//   --size WxH        window size (default 1366x768) · --label L (file name prefix) · --chrome <path>
// Writes rows.json (one row per leg), files-<from>-<to>.json (every request of the leg), enter-log.json and screenshots.
// Never use the owner's ports (2567/5173) or the online game (8080/8096/8097/18799).
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : f; };
const CLIENT = opt("client", "http://localhost:5174").replace(/\/$/, ""), PORT = Number(opt("port", "2667"));
if ([2567, 5173, 8080, 8096, 8097, 18799].includes(PORT) || /:(2567|5173|8080|8096|8097|18799)\b/.test(CLIENT)) {
  console.error("Not on the owner's ports (2567/5173) or the online game (8080/8096/8097/18799): use your own test server and client.");
  process.exit(2);
}
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-map-change-${Date.now()}`)));
const ROUTE = opt("route", "town-01>meadow-01").split(",").map((s) => s.split(">"));
const CPU = Number(opt("cpu", "1"));
const NET = opt("net", "");
const FROM_START = args.includes("--throttle-from-start");
const DWELL = Number(opt("dwell", "0")) * 1000;
const LEG_TIMEOUT = Number(opt("timeout", "150")) * 1000;
const LABEL = opt("label", path.basename(OUT));
const [VW, VH] = opt("size", "1366x768").split("x").map(Number);
const WARP = args.includes("--warp");
const QUERY = opt("query", "");
const WALK = Number(opt("walk", "0")) * 1000;
const WALK_DIRS = opt("walk-dir", "auto").split(",");
const DWELL_WALK = args.includes("--dwell-walk");
const WALK_TURN = args.includes("--walk-turn");
const OPPOSITE = { up: "down", down: "up", left: "right", right: "left" };
const THROTTLE_AT_DWELL = args.includes("--throttle-at-dwell");
/** frames sampled after the cover opens (ms) */
const AFTER_MS = Math.max(10000, WALK + 2000);
const WALK_KEYS = { up: ["KeyW", "w", 87], down: ["KeyS", "s", 83], left: ["KeyA", "a", 65], right: ["KeyD", "d", 68] };
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const GAME = `${CLIENT}/?slot=mc&name=${encodeURIComponent("ย้ายแมพ" + String(Date.now()).slice(-5))}&mute=1&port=${PORT}${QUERY ? "&" + QUERY : ""}`;

const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); }); });
const chrome = [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) { console.error("Chrome not found: pass --chrome <path>"); process.exit(2); }
const GL = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const dbg = await freePort();
const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${VW},${VH}`, "--no-first-run",
  "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL,
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
let target;
for (let i = 0; i < 50 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${dbg}/json/list`)).json()).find((t) => t.type === "page"); } catch {} }
if (!target) { console.error("Chrome did not open a page"); proc.kill(); process.exit(3); }

let ws, id = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, (msg) => (msg.error ? rej(new Error(`${method}: ${msg.error.message}`)) : res(msg.result))); ws.send(JSON.stringify({ id: i, method, params })); });
// worker sessions (the map decode worker fetches its own files): slowed like the page, their requests listed too
const workers = new Set();
const sendS = (sessionId, method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, (msg) => res(msg.result)); ws.send(JSON.stringify({ id: i, sessionId, method, params })); });
let netNow = { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
// bytes: last time any data arrived (page or worker), requests in flight, the longest gap with no bytes while the cover is up,
// and per request: url, who asked (p = page, w = worker), start/end (epoch ms), status, from cache, bytes on the wire
const bytes = { lastData: 0, inflight: new Map(), leg: false, maxGap: 0, gapFrom: 0, reqs: new Map() };
const ev = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true }); if (r.exceptionDetails) throw new Error("eval " + (r.exceptionDetails.exception?.description ?? "").slice(0, 160)); return r.result.value; };
const warnings = [];
ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === "Target.attachedToTarget" && msg.params.targetInfo.type === "worker") {
    const sid = msg.params.sessionId; workers.add(sid);
    sendS(sid, "Network.enable").then(() => sendS(sid, "Network.emulateNetworkConditions", netNow)).then(() => sendS(sid, "Runtime.runIfWaitingForDebugger"));
    return;
  }
  const key = (msg.sessionId ?? "page") + ":" + (msg.params?.requestId ?? "");
  const now = Date.now();
  if (msg.method === "Network.requestWillBeSent" && !/^(data|blob):/.test(msg.params.request.url)) {
    const url = msg.params.request.url.replace(/^https?:\/\/[^/]+/, "").replace(/\?.*$/, "");
    bytes.inflight.set(key, url);
    bytes.reqs.set(key, { u: url, k: msg.sessionId ? "w" : "p", start: Math.round((msg.params.wallTime ?? now / 1000) * 1000), pri: msg.params.request.initialPriority });
  }
  if (msg.method === "Network.responseReceived") {
    const r = bytes.reqs.get(key);
    if (r) { r.status = msg.params.response.status; r.cache = !!(msg.params.response.fromDiskCache || msg.params.response.fromMemoryCache); }
  }
  if (msg.method === "Network.dataReceived" || msg.method === "Network.loadingFinished" || msg.method === "Network.loadingFailed") {
    if (bytes.leg && bytes.lastData && now - bytes.lastData > bytes.maxGap) { bytes.maxGap = now - bytes.lastData; bytes.gapFrom = bytes.lastData; }
    bytes.lastData = now;
    const r = bytes.reqs.get(key);
    if (r && msg.method === "Network.loadingFinished") { r.end = now; r.n = msg.params.encodedDataLength ?? 0; }
    if (r && msg.method === "Network.loadingFailed") { r.end = now; r.failed = msg.params.canceled ? "canceled" : msg.params.errorText; }
    if (msg.method !== "Network.dataReceived") bytes.inflight.delete(key);
  }
  if (msg.method === "Runtime.consoleAPICalled" && /map-art|map-loading|โหลดภาพไม่ได้|error/i.test(msg.params.args.map((a) => a.value ?? "").join(" ")))
    warnings.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 160));
});
await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
await send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: false, flatten: true });
await send("Emulation.setDeviceMetricsOverride", { width: VW, height: VH, deviceScaleFactor: 1, mobile: false });
// keep every file timing (default 250): the probe reads the monster sheets from it
await send("Page.addScriptToEvaluateOnNewDocument", { source: "try { performance.setResourceTimingBufferSize(20000); } catch (e) {}" });
const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }).catch(() => undefined); if (r) fs.writeFileSync(path.join(OUT, name + ".png"), Buffer.from(r.data, "base64")); };
const throttle = async (on) => {
  await send("Emulation.setCPUThrottlingRate", { rate: on ? CPU : 1 });
  if (NET) {
    const [kbps, lat] = NET.split(":").map(Number);
    netNow = on
      ? { offline: false, latency: lat, downloadThroughput: (kbps * 1000) / 8, uploadThroughput: (kbps * 500) / 8 }
      : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
    await send("Network.emulateNetworkConditions", netNow);
    for (const sid of workers) await sendS(sid, "Network.emulateNetworkConditions", netNow);
  }
};
if (FROM_START) await throttle(true);

// ---- first entry (not slowed unless --throttle-from-start) ----
await send("Page.navigate", { url: GAME });
const ENTER = `(() => { const nm = document.querySelector(".nm-root"); const sub = nm && nm.querySelector(".nm-submit");
  if (nm && nm.offsetParent !== null && sub && !sub.disabled) sub.click();
  const u = globalThis.__upclass; const s = u && u.scene;
  const r = document.querySelector("#arrival"); const link = s && s.link;
  return { arrival: !!r, hooks: !!s, map: s && s.mapId, self: !!(s && s.self), status: link && link.status, entry: link && link.entryName,
    title: r && r.querySelector("h1") ? r.querySelector("h1").textContent : null, pct: r && r.querySelector("strong") ? r.querySelector("strong").textContent : null }; })()`;
let entered; const enterLog = []; let lastKey = "";
const t0Enter = Date.now();
for (let t = Date.now(); Date.now() - t < 240_000; ) {
  const p = await ev(ENTER).catch((e) => ({ evalError: String(e).slice(0, 80) }));
  const key = JSON.stringify(p);
  if (key !== lastKey) { lastKey = key; enterLog.push({ at: ((Date.now() - t0Enter) / 1000).toFixed(1), ...p }); }
  if (p && !p.arrival && p.hooks && p.self && p.status === "connected") { entered = p; break; }
  await sleep(300);
}
fs.writeFileSync(path.join(OUT, "enter-log.json"), JSON.stringify(enterLog, null, 1));
if (!entered) {
  log("STUCK entering", JSON.stringify(enterLog.slice(-3)));
  await shot(`${LABEL}-stuck-enter`); fs.writeFileSync(path.join(OUT, "rows.json"), "[]"); proc.kill(); process.exit(3);
}
const enterMs = Date.now() - t0Enter;
log("in game at", entered.map, "after", (enterMs / 1000).toFixed(1), "s");
await sleep(2500);

// ---- per-frame probe: the frame the screen stops covering (shown → false), then 10 s after ----
const PROBE_INIT = `(() => {
  if (window.__mc) return true;
  const st = window.__mc = { rows: [], cur: null };
  st.sample = () => sample();
  function sample() {
    const s = __upclass.scene, a = globalThis.__upclassMapArt ? __upclassMapArt() : null, w = s.world, v = s.cameras.main.worldView;
    const pad = 160, mons = [];
    for (const m of (w.monsters ? w.monsters.values() : [])) {
      if (m.hidden || !m.alive) continue;
      if (m.wx < v.x - pad || m.wx > v.x + v.width + pad || m.wy < v.y - pad || m.wy > v.y + v.height + pad) continue;
      mons.push(typeof m.artReady === "function" ? (m.artReady() ? 1 : 0) : 1);
    }
    // props in view whose picture is not drawn yet (MapArt.visibleFiles / cache: same fields in old and new builds)
    const art = w.props && w.props.art; let propsMissing = null;
    if (art && art.visibleFiles && art.cache) { propsMissing = 0; for (const f of art.visibleFiles) { const e = art.cache.get(f); if (!e || !e.bitmap) propsMissing++; } }
    return { map: s.mapId, shown: a ? a.tilesShown : null, bare: a ? a.tilesFallback : null, pending: a ? a.tilesPending : null,
      monsters: mons.length, monstersMissing: mons.filter((x) => !x).length, propsMissing,
      x: s.predictor ? Math.round(s.predictor.x) : null, y: s.predictor ? Math.round(s.predictor.y) : null };
  }
  // (G9.78) frame times of the whole page, reset at each dwell start (town frames with preload on vs off)
  st.gaps = []; st.lastFrame = 0;
  function frame() {
    const tf = performance.now();
    if (st.lastFrame) st.gaps.push(tf - st.lastFrame);
    st.lastFrame = tf;
    try {
      const sc = __upclass.town.transferScreen && __upclass.town.transferScreen();
      const now = performance.now();
      if (sc && sc.shown && !st.cur) st.cur = { shownAt: now, shownEpoch: performance.timeOrigin + now, pcts: [] };
      if (st.cur && sc && sc.shown && sc.percent !== undefined && st.cur.pcts[st.cur.pcts.length - 1]?.[0] !== sc.percent) st.cur.pcts.push([sc.percent, Math.round(now - st.cur.shownAt)]);
      if (st.cur && sc && sc.shown && sc.help && st.cur.helpAt === undefined) st.cur.helpAt = Math.round(now - st.cur.shownAt);
      if (st.cur && sc && !sc.shown && st.cur.openAt === undefined) { st.cur.openAt = now; st.cur.atOpen = sample(); st.cur.after = []; st.cur.screen = sc; }
      if (st.cur && st.cur.openAt !== undefined) {
        if (now - st.cur.openAt <= ${AFTER_MS}) st.cur.after.push({ ...sample(), t: Math.round(now - st.cur.shownAt), o: Math.round(now - st.cur.openAt) });
        else { st.rows.push(st.cur); st.cur = null; }
      }
    } catch (e) { st.err = String(e).slice(0, 120); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return true; })()`;
await ev(PROBE_INIT);

const rows = [];
for (const [from, to] of ROUTE) {
  warnings.length = 0;
  const here = await ev("__upclass.scene.mapId");
  if (here !== from) { log("not at", from, "but", here); rows.push({ from, to, error: `at ${here}` }); break; }
  // (G9.78) stand still in the start map first: the map files of the next map may load meanwhile
  const dwellFrom = Date.now();
  let dwellFrames = null;
  if (DWELL > 0) {
    log("standing in", from, "for", DWELL / 1000, "s");
    if (THROTTLE_AT_DWELL && !FROM_START) await throttle(true);
    await ev("(window.__mc.gaps = [], true)");
    if (!DWELL_WALK) await sleep(DWELL);
    else for (let i = 0, end = Date.now() + DWELL; Date.now() < end; i++) {
      const [code, key, vk] = WALK_KEYS[i % 2 ? "right" : "left"];
      await send("Input.dispatchKeyEvent", { type: "keyDown", code, key, windowsVirtualKeyCode: vk });
      await sleep(Math.min(3000, Math.max(0, end - Date.now())));
      await send("Input.dispatchKeyEvent", { type: "keyUp", code, key, windowsVirtualKeyCode: vk });
    }
    dwellFrames = await ev(`(() => { const g = window.__mc.gaps.slice().sort((a, b) => a - b), q = (p) => +(g[Math.min(g.length - 1, Math.floor(p * g.length))] ?? 0).toFixed(1);
      return { frames: g.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: +(g[g.length - 1] ?? 0).toFixed(1), over50: g.filter((x) => x > 50).length }; })()`).catch(() => null);
  }
  const preload = await ev("globalThis.__upclassPreload ? __upclassPreload() : null").catch(() => null);
  const before = await ev("__mc.rows.length");
  if (!FROM_START) await throttle(true);
  let started = false;
  if (WARP) { await ev(`(__upclass.scene.requestWarp(${JSON.stringify(to)}), true)`).catch((e) => log("warp call failed", String(e).slice(0, 80))); started = "warp"; }
  else for (let i = 0; i < 20 && !started; i++) { started = await ev(`__upclass.scene.beginJourney(${JSON.stringify([from, to])})`).catch(() => false); if (!started) await sleep(500); }
  const t = Date.now();
  bytes.leg = true; bytes.maxGap = 0; bytes.gapFrom = 0; bytes.lastData = Date.now();
  let midShot = false, openShot = false, lateShot = false, row, helpSeen;
  // (G9.78) walk on from the moment the cover opens
  const walk = { dir: WALK_DIRS[Math.min(rows.length, WALK_DIRS.length - 1)] ?? "auto", key: null, downAt: null, upAt: null, turnAt: null, firstDir: null };
  const walkKey = async (type) => { const [code, key, vk] = WALK_KEYS[walk.dir]; await send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: vk }); };
  while (Date.now() - t < LEG_TIMEOUT) {
    const st = await ev("({ n: __mc.rows.length, cur: __mc.cur && { shownAt: __mc.cur.shownAt, openAt: __mc.cur.openAt, helpAt: __mc.cur.helpAt, pct: __mc.cur.pcts.at(-1) }, now: performance.now(), err: __mc.err })").catch(() => undefined);
    if (st?.cur?.helpAt !== undefined && !helpSeen) {
      helpSeen = { helpAt: st.cur.helpAt, pct: st.cur.pct?.[0] ?? null, msSinceBytes: Date.now() - bytes.lastData, inflight: [...bytes.inflight.values()].slice(0, 8), inflightN: bytes.inflight.size };
      log("HELP shown", JSON.stringify(helpSeen)); await shot(`${LABEL}-${to}-help`);
    }
    if (st?.cur && st.cur.openAt === undefined && !midShot && st.now - st.cur.shownAt > 1500) { midShot = true; await shot(`${LABEL}-${to}-cover`); }
    if (st?.cur?.openAt !== undefined && bytes.leg) { const g = Date.now() - bytes.lastData; if (g > bytes.maxGap) { bytes.maxGap = g; bytes.gapFrom = bytes.lastData; } bytes.leg = false; } // byte gaps count only while the cover is up
    if (WALK && st?.cur?.openAt !== undefined && walk.downAt === null) {
      if (walk.dir === "auto") walk.dir = await ev(`(() => { const s = __upclass.scene, l = s.world.layout, x = s.predictor.x, y = s.predictor.y;
        const dx = l.width / 2 - x, dy = l.height / 2 - y; return Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? "up" : "down") : (dx < 0 ? "left" : "right"); })()`).catch(() => "up");
      walk.key = WALK_KEYS[walk.dir][0]; await walkKey("keyDown"); walk.downAt = Math.round(st.now - st.cur.openAt);
    }
    if (WALK_TURN && walk.downAt !== null && walk.turnAt === null && walk.upAt === null && st?.cur?.openAt !== undefined && st.now - st.cur.openAt >= walk.downAt + WALK / 2) {
      await walkKey("keyUp"); walk.firstDir = walk.dir; walk.dir = OPPOSITE[walk.dir]; await walkKey("keyDown"); walk.turnAt = Math.round(st.now - st.cur.openAt);
    }
    if (WALK && walk.downAt !== null && walk.upAt === null && st?.cur?.openAt !== undefined && st.now - st.cur.openAt >= WALK) { await walkKey("keyUp"); walk.upAt = Math.round(st.now - st.cur.openAt); }
    if (st?.cur?.openAt !== undefined && !openShot) { openShot = true; await shot(`${LABEL}-${to}-open`); }
    if (st?.cur?.openAt !== undefined && !lateShot && st.now - st.cur.openAt >= 600) { lateShot = true; await shot(`${LABEL}-${to}-open600`); }
    if (st && st.n > before) { row = await ev(`__mc.rows[${before}]`); break; }
    await sleep(100);
  }
  bytes.leg = false;
  if (walk.downAt !== null && walk.upAt === null) { await walkKey("keyUp").catch(() => undefined); walk.upAt = -1; }
  if (!FROM_START) await throttle(false);
  const log2 = await ev("(__upclass.town.transferLog ? __upclass.town.transferLog() : null)").catch(() => null);
  const last = Array.isArray(log2) ? log2[log2.length - 1] : undefined;
  if (!row) { log("TIMEOUT", from, ">", to); await shot(`${LABEL}-${to}-timeout`); rows.push({ from, to, started, error: "timeout", warnings: [...new Set(warnings)].slice(0, 4) }); break; }
  const after = row.after ?? [];
  // every request from the start of the dwell to 10 s after the open, timed in seconds from the screen showing
  const c0 = row.shownEpoch, open = row.shownEpoch + (row.openAt - row.shownAt);
  const files = [...bytes.reqs.values()].filter((r) => r.start >= dwellFrom && r.start <= open + AFTER_MS)
    .map((r) => ({ ...r, s: +((r.start - c0) / 1000).toFixed(2), e: r.end ? +((r.end - c0) / 1000).toFixed(2) : null, kb: r.n !== undefined ? Math.round(r.n / 1000) : null, start: undefined, end: undefined, n: undefined }))
    .sort((a, b) => a.s - b.s);
  fs.writeFileSync(path.join(OUT, `files-${from}-${to}.json`), JSON.stringify(files, null, 1));
  const during = files.filter((f) => f.s >= -0.5 && f.s * 1000 <= open - c0);
  const sum = (list) => +(list.reduce((n, f) => n + (f.kb ?? 0), 0) / 1000).toFixed(2);
  const r = {
    from, to, arrived: row.atOpen?.map, cpu: CPU, net: NET || null, fromStart: FROM_START, dwellS: DWELL / 1000, enterS: +(enterMs / 1000).toFixed(1),
    coverMs: row.screen?.lastShownMs ?? Math.round(row.openAt - row.shownAt),
    open: row.screen?.open ?? null, helpAt: row.helpAt ?? null, size: `${VW}x${VH}`,
    atOpen: row.atOpen,
    after3s: { maxBare: Math.max(0, ...after.filter((x) => x.o <= 3000).map((x) => x.bare ?? 0)), maxMonstersMissing: Math.max(0, ...after.filter((x) => x.o <= 3000).map((x) => x.monstersMissing)), frames: after.length },
    // screen shown → first frame where the arrival map is fully drawn (no bare tile, no tile pending, no monster in view without art); null = not within 10 s of open
    fullMs: (() => { const full = (x) => x && x.map === to && x.shown > 0 && x.bare === 0 && x.pending === 0 && x.monstersMissing === 0;
      if (full(row.atOpen)) return Math.round(row.openAt - row.shownAt); const x = after.find(full); return x ? x.t : null; })(),
    pcts: row.pcts.length > 12 ? [...row.pcts.slice(0, 6), "…", ...row.pcts.slice(-5)] : row.pcts,
    // longest time the percent did not move while the cover was up (ms), and the percent it sat at
    stillest: (() => { const p = [...row.pcts, [100, Math.round(row.openAt - row.shownAt)]]; let best = [0, 0]; for (let i = 1; i < p.length; i++) { const g = p[i][1] - p[i - 1][1]; if (g > best[0]) best = [g, p[i - 1][0]]; } return { ms: best[0], at: best[1] }; })(),
    via: WARP ? "warp" : "gate",
    help: helpSeen ?? null,
    // requests started while the cover was up: downloaded (200 over the wire) vs answered from the cache (304 / disk cache)
    cover: { maxGapMs: bytes.maxGap, requests: during.length, downloadedMB: sum(during.filter((f) => f.status === 200 && !f.cache)), revalidated: during.filter((f) => f.status === 304 || f.cache).length,
      workerMB: sum(during.filter((f) => f.k === "w")), pageMB: sum(during.filter((f) => f.k === "p")),
      biggest: [...during].sort((x, y) => (y.kb ?? 0) - (x.kb ?? 0)).slice(0, 8).map((f) => `${f.k}:${f.u.split("/").slice(-2).join("/")} ${((f.kb ?? 0) / 1000).toFixed(2)}MB ${f.s}→${f.e ?? "?"}s`) },
    // (G9.78) walking on after the open: time (ms, frame-weighted) with blurry ground tiles / props in view not drawn / monsters without art
    walk: WALK ? (() => {
      const w = after.filter((x) => x.o <= walk.upAt + 500 || walk.upAt < 0);
      const msWith = (k) => { let n = 0; for (let i = 1; i < w.length; i++) if ((w[i - 1][k] ?? 0) > 0) n += w[i].o - w[i - 1].o; return n; };
      const lastWith = (k) => { const x = [...w].reverse().find((v) => (v[k] ?? 0) > 0); return x ? x.o : null; };
      const a0 = w[0], a1 = w[w.length - 1];
      return { dir: walk.firstDir ? `${walk.firstDir}>${walk.dir}` : walk.dir, downAt: walk.downAt, turnAt: walk.turnAt, upAt: walk.upAt, movedPx: a0 && a1 && a0.x !== null ? Math.round(Math.hypot(a1.x - a0.x, a1.y - a0.y)) : null,
        blurryMs: msWith("bare"), maxBlurry: Math.max(0, ...w.map((x) => x.bare ?? 0)), lastBlurryMs: lastWith("bare"),
        propsMissingMs: msWith("propsMissing"), maxPropsMissing: Math.max(0, ...w.map((x) => x.propsMissing ?? 0)), lastPropsMissingMs: lastWith("propsMissing"),
        monstersMissingMs: msWith("monstersMissing"), frames: w.length };
    })() : null,
    // (G9.78) what the preload had loaded before the leg (null = this build has no preload hook)
    preload,
    dwellFrames,
    dwellWalk: DWELL_WALK,
    throttleAtDwell: THROTTLE_AT_DWELL,
    query: QUERY || null,
    ticketToArrive: last?.arrivedAt ? Math.round(last.arrivedAt - last.at) : null,
    warnings: [...new Set(warnings)].slice(0, 4),
  };
  rows.push(r);
  log(to, JSON.stringify(r));
  await sleep(2500);
}
fs.writeFileSync(path.join(OUT, "rows.json"), JSON.stringify(rows, null, 2));
ws.close();
proc.kill();
process.exit(0);
