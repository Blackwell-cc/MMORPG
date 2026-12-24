// Warp, then attack at once: town → meadow gate, hold the attack button the moment the map-change screen closes,
// then again once the line is quiet · owner: team G (25 Dec 2026, G9.92: "after a warp I can't attack, or only once at a time")
//
// One run ≈ 1 minute with --dist: fresh Chrome profile, new account and Novice, town entry on a free line, then
//   1. walk:   town → meadow on the slowed line (one shared line, see --line)
//   2. early:  hold the left button --hold-s seconds from the first frame without the map-change screen
//   3. settle: wait until the line has been quiet 2 s (rest of the map, neighbour preload, window pictures), at most --settle-s
//   4. late:   hold again --hold-s seconds (the baseline the early window must match)
//   5. back:   meadow → town (a map visited before: seconds on the screen, requests that reached the server)
// Per attack: page round trip (send → own action or refusal, main thread included), wire round trip (the WebSocket frames
// in Chrome's network service, main thread excluded), refusals with reasons, no answer in 2.5 s, the line's queue (ms of
// bytes waiting) when sent. Per window: bytes down, frames over 50/100 ms, frames where the attack gate waited for an answer.
//
// The line: every connection of the page (pages, pictures, decode worker, the game's WebSocket) goes through one local
// proxy on --line-port with one shared queue per direction, like a home line or a tunnel: a game message waits behind the
// picture bytes queued before it (Chrome's own emulation slows each target on its own and may skip the decode worker).
//   node tools/e2e/warp-attack-measure.mjs --build --out <dir>
//   node tools/e2e/warp-attack-measure.mjs --dist <dir> --out <dir> --line 24000:60:250 --variants "on:,off:preload=0"
// Options: --port 2667 (server) · --line-port 5174 · --line kbps:rttMs:queueMs ("off" = not slowed) · --hold-s 10
//          --settle-s 25 · --no-back · --size 1920x1080 · --rounds N · --chrome <path> · --keep-profiles
//          --server-env "NEAR_MONSTERS=1" (room switches, each UPCLASS_<name>; the online game's own settings decide)
// Runs only on 127.0.0.1 with a throwaway save on C and its own empty settings file; stops only what it started (by PID).
// Never on the owner's ports (2567/5173) or the online game (8080/8096/8097/18799): refused and blocked.
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith("--") ? args[i + 1] : f; };
const FORBIDDEN = [2567, 5173, 8080, 8096, 8097, 18799];
const PORT = Number(opt("port", "2667")), LINE_PORT = Number(opt("line-port", "5174"));
for (const p of [PORT, LINE_PORT]) if (FORBIDDEN.includes(p) || !(p > 1024 && p < 65536)) { console.error("Use your own ports (not 2567/5173/8080/8096/8097/18799)."); process.exit(2); }
const SERVER = `http://127.0.0.1:${PORT}`, ORIGIN = `http://127.0.0.1:${LINE_PORT}`;
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-warp-attack-${Date.now()}`)));
const DIST = path.resolve(opt("dist", path.join(OUT, "dist")));
const BUILD = args.includes("--build");
const TEMP_C = process.platform === "win32" && process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "Temp") : os.tmpdir();
const SAVE = path.resolve(opt("save", path.join(TEMP_C, "upclass-warp-attack", "save.sqlite")));
if (!/[\\/]upclass-warp-attack[\\/]save\.sqlite$/.test(SAVE)) { console.error("The save must be a throwaway …/upclass-warp-attack/save.sqlite (it is deleted first)."); process.exit(2); }
const VARIANTS = opt("variants", "on:").split(",").map((v) => { const i = v.indexOf(":"); return { label: i < 0 ? v : v.slice(0, i), query: i < 0 ? v : v.slice(i + 1) }; });
const ROUNDS = Number(opt("rounds", "1"));
const LINE = opt("line", "24000:60:250");
const [VW, VH] = opt("size", "1920x1080").split("x").map(Number);
const HOLD_MS = Number(opt("hold-s", "10")) * 1000, SETTLE_MS = Number(opt("settle-s", "25")) * 1000;
const BACK = !args.includes("--no-back");
const STEP_MS = Number(opt("timeout", "120")) * 1000;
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
const MB = (n) => Math.round((n / 1e6) * 100) / 100;
const pct = (xs, p) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return Math.round(s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))]); };

// ---- 1. client build (DEV mode: the walk uses __upclass) ----
if (BUILD) {
  log("building the client (DEV mode) into", DIST);
  const out = fs.openSync(path.join(OUT, "build.log"), "w");
  const b = spawn(process.execPath, [path.join(REPO, "node_modules/vite/bin/vite.js"), "build", "--outDir", DIST, "--emptyOutDir"],
    { cwd: path.join(REPO, "packages/client"), env: { ...process.env, NODE_ENV: "development" }, stdio: ["ignore", out, out] });
  started.add(b.pid);
  try { os.setPriority(b.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
  const code = await new Promise((r) => b.on("exit", r));
  started.delete(b.pid);
  if (code !== 0) { console.error("build failed: see", path.join(OUT, "build.log")); process.exit(1); }
}
if (!fs.existsSync(path.join(DIST, "index.html"))) { console.error("No client build in", DIST, "(pass --build)"); process.exit(2); }

// ---- 2. the shared line: one queue per direction for every connection ----
const line = (() => {
  const st = { rate: 0, half: 0, queue: 0 };
  const dirs = { down: { last: 0, paused: new Set(), bytes: [] }, up: { last: 0, paused: new Set(), bytes: [] } };
  const now = () => performance.now();
  const relay = (name, src, dst) => {
    const d = dirs[name];
    src.on("data", (buf) => {
      const t = now();
      d.bytes.push([t, buf.length]);
      const rate = st.rate ? (name === "down" ? st.rate : st.rate / 2) : Infinity;
      const dep = Math.max(t, d.last) + buf.length / rate;
      d.last = dep;
      const wait = dep + st.half - t;
      if (wait <= 0.5) dst.write(buf);
      else setTimeout(() => { if (!dst.destroyed) dst.write(buf); }, wait);
      if (st.rate && dep - t > st.queue && !d.paused.has(src)) { src.pause(); d.paused.add(src); }
    });
    src.on("end", () => setTimeout(() => dst.end(), Math.max(0, d.last + st.half - now()) + 1));
    src.on("error", () => dst.destroy());
    src.on("close", () => d.paused.delete(src));
  };
  const server = net.createServer((client) => {
    const up = net.connect(PORT, "127.0.0.1");
    client.setNoDelay(true); up.setNoDelay(true);
    relay("up", client, up); relay("down", up, client);
    up.on("error", () => client.destroy()); client.on("error", () => up.destroy());
  });
  const resume = setInterval(() => {
    const t = now();
    for (const d of Object.values(dirs)) if (d.last - t < st.queue / 2) { for (const s of d.paused) s.resume(); d.paused.clear(); }
  }, 5);
  return {
    listen: () => new Promise((r, j) => { server.once("error", j); server.listen(LINE_PORT, "127.0.0.1", r); }),
    set(spec) {
      if (spec === "off") Object.assign(st, { rate: 0, half: 0, queue: 0 });
      else { const [kbps, rtt, queue] = spec.split(":").map(Number); Object.assign(st, { rate: kbps / 8, half: (rtt || 0) / 2, queue: queue || 250 }); }
    },
    /** ms of bytes waiting on the way down (a game message sent now waits this long) */
    backlog: () => Math.max(0, dirs.down.last - now()),
    downBytes: (from, to) => dirs.down.bytes.reduce((s, [t, n]) => (t >= from && t < to ? s + n : s), 0),
    close: () => { clearInterval(resume); server.close(); for (const d of Object.values(dirs)) d.bytes.length = 0; },
  };
})();

// ---- 3. production server, throwaway save, own empty settings file ----
fs.rmSync(path.dirname(SAVE), { recursive: true, force: true });
fs.mkdirSync(path.dirname(SAVE), { recursive: true });
const emptyEnv = path.join(OUT, "empty.env");
fs.writeFileSync(emptyEnv, "");
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_") && k !== "PORT"));
Object.assign(env, {
  UPCLASS_ENV_FILE: emptyEnv, PORT: String(PORT), UPCLASS_HOST: "127.0.0.1", UPCLASS_SAVE_FILE: SAVE, UPCLASS_CLIENT_DIST: DIST,
  UPCLASS_OPEN_BETA: "1", UPCLASS_PUBLIC_ORIGIN: ORIGIN, UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_LOG_DIR: OUT, UPCLASS_VERSION: "warp-attack-measure",
  UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_TUTORIAL: "1",
});
for (const s of SWITCHES) env[`UPCLASS_${s}`] = "1";
// --server-env "NEAR_MONSTERS=1,AREA_EVENTS=1": room switches like the online game's settings (each becomes UPCLASS_<name>)
for (const kv of opt("server-env", "").split(",").filter(Boolean)) { const [k, val = "1"] = kv.split("="); env[`UPCLASS_${k}`] = val; }
const srvLog = fs.openSync(path.join(OUT, "server.log"), "w");
const server = spawn(process.execPath, [path.join(REPO, "tools/beta-start.mjs"), "--no-build"], { cwd: REPO, env, stdio: ["ignore", srvLog, srvLog] });
started.add(server.pid);
let serverExit;
server.on("exit", (c) => { serverExit = c; });
for (let t = Date.now(); ; await sleep(400)) {
  if (serverExit !== undefined) { console.error("server stopped: see", path.join(OUT, "server.log")); process.exit(1); }
  if (Date.now() - t > 120_000) { console.error("server did not answer in 120 s"); cleanup(); process.exit(1); }
  if (await fetch(SERVER + "/").then((r) => r.ok, () => false)) break;
}
await line.listen();
log("server up on", SERVER, "· page and game through the line on", ORIGIN);

// ---- 4. Chrome through DevTools ----
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.unref(); s.on("error", rej); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => res(port)); }); });
const chrome = [opt("chrome", process.env.CHROME_PATH), "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].filter(Boolean).find((p) => fs.existsSync(p));
if (!chrome) { console.error("Chrome not found: pass --chrome <path>"); cleanup(); process.exit(2); }
const GL = process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
const BLOCK = [...FORBIDDEN, PORT].flatMap((p) => [`*://*:${p}/*`, `*://*:${p}`]);

async function openChrome(profile) {
  const dbg = await freePort();
  const proc = spawn(chrome, ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`, `--window-size=${VW},${VH}`, "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...GL,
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
      // workers: the same blocked ports (the line slows them already: it is the only way to the server)
      (m.params.targetInfo.type === "worker" ? send("Network.enable", {}, sid).then(() => block(sid)) : Promise.resolve())
        .catch(() => {}).finally(() => send("Runtime.runIfWaitingForDebugger", {}, sid).catch(() => {}));
      return;
    }
    for (const h of handlers) h(m);
  });
  // the server's own port is blocked too: everything must go through the line
  const block = (sid) => send("Network.setBlockedURLs", { urls: BLOCK }, sid)
    .catch(() => send("Network.setBlockedURLs", { urlPatterns: BLOCK.map((urlPattern) => ({ urlPattern, block: true })) }, sid));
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
  const shot = async (file) => { const r = await send("Page.captureScreenshot", { format: "png" }).catch(() => undefined); if (r) fs.writeFileSync(file, Buffer.from(r.data, "base64")); };
  const close = () => { try { ws.close(); } catch {} kill(proc.pid); started.delete(proc.pid); };
  return { send, ev, until, mouse, shot, close, on: (h) => handlers.push(h) };
}

// In every page: frames per phase, the map-change screen, and every attack: sent, answered (own action), refused, timed out.
const PROBE = `(() => {
  if (window.__wa) return;
  const wa = window.__wa = { phase: "page", phases: {}, changes: [], atk: [], rejects: [], err: null };
  let last = 0, cur = null, wrapped = null;
  const bucket = (p) => wa.phases[p] ??= { frames: 0, over50: 0, over100: 0, maxMs: 0, held: 0, waiting: 0, busy: 0, free: 0, notAlive: 0 };
  const wrap = (u) => {
    const link = u.link;
    if (!link || link === wrapped) return;
    wrapped = link;
    const send = link.sendAttack.bind(link);
    link.sendAttack = (msg) => {
      const ok = send(msg);
      wa.atk.push({ id: msg.requestId, kind: msg.kind, t: performance.now(), phase: wa.phase, ok, rtt: link.rttMs(), map: u.scene && u.scene.mapId,
        clockErr: Math.round(u.clockOffsetMs() - (Date.now() - performance.now())) });
      return ok;
    };
    const find = (id) => { for (let i = wa.atk.length - 1; i >= 0; i--) if (wa.atk[i].id === id) return wa.atk[i]; };
    link.on("action", (e) => { const a = e.requestId && find(e.requestId); if (a && !a.reply) { a.reply = performance.now(); a.moveId = e.moveId; a.startedAt = e.startedAt; } });
    link.on("rejected", (e) => { const a = e.requestId && find(e.requestId); wa.rejects.push({ t: performance.now(), phase: wa.phase, reason: e.reason, attack: !!a });
      if (a && !a.reply) { a.reply = performance.now(); a.reason = e.reason; } });
  };
  function frame(now) {
    try {
      const b = bucket(wa.phase), dt = last ? now - last : 0; last = now;
      if (dt > 0) { b.frames++; if (dt > 50) b.over50++; if (dt > 100) b.over100++; if (dt > b.maxMs) b.maxMs = Math.round(dt); }
      const u = globalThis.__upclass;
      if (u) wrap(u);
      const s = u && u.scene;
      // attack gate while the button is held: waiting for an answer / the move still running / free (yet no attack sent)
      if (s && s.input && s.input.activePointer.leftButtonDown() && s.gate) {
        b.held++;
        if (s.selfPose && s.selfPose.kind !== "alive") b.notAlive++;
        else if (s.gate.waiting) b.waiting++;
        else if (s.gate.busyUntil > s.serverNow) b.busy++;
        else b.free++;
      }
      const sc = u && u.town && u.town.transferScreen ? u.town.transferScreen() : undefined, wall = Date.now();
      if (sc && sc.shown && !cur) { cur = { shownAt: wall, from: s.mapId }; wa.changes.push(cur); }
      if (cur && sc && !sc.shown) { cur.goneAt = wall; cur.goneT = performance.now(); cur.to = s.mapId; cur = null; }
    } catch (e) { wa.err = String(e).slice(0, 160); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();`;

// meadow monster poses drawn ahead (youngleaf-view.ts): made / reused / thrown out because the store was full
const BAKES = `globalThis.__upclassBakes ? __upclassBakes() : null`;
const SIGNIN = `location.pathname === "/account.html" && document.querySelector("#username")?.offsetParent !== null && typeof document.querySelector("form").onsubmit === "function"`;
const STAGE = `location.pathname === "/characters.html" && !!document.querySelector(".stage-seat") && document.querySelector(".stage-enter")?.disabled === false`;
const NAME = `document.querySelector("#nm-input")?.offsetParent !== null`;
const IN_TOWN = `location.pathname === "/" && !document.querySelector("#arrival") && !!(globalThis.__upclass && __upclass.scene && __upclass.scene.mapId)`;
// monsters the server sends (near the player) and how many are in the camera view
const MONSTERS = `(() => { const s = __upclass.scene, v = s.cameras.main.worldView, st = __upclass.link.state; let near = 0, view = 0;
  st && st.monsters && st.monsters.forEach((m) => { near++; if (m.x >= v.x && m.x <= v.x + v.width && m.y >= v.y && m.y <= v.y + v.height) view++; });
  return { near, view, viewW: Math.round(v.width), viewH: Math.round(v.height) }; })()`;

async function runOne(v, round) {
  const name = `${v.label}-r${round}`, dir = path.join(OUT, name);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const q = new URLSearchParams(v.query); q.set("mute", "1"); q.set("port", String(LINE_PORT));
  const query = q.toString();
  line.set("off");
  const c = await openChrome(path.join(dir, "profile"));
  // the game's WebSocket frames in Chrome's network service (timestamps without the page's main thread)
  const wsSent = new Map(), wsRecv = new Map(), wsFrames = [];
  c.on((m) => {
    if (m.method !== "Network.webSocketFrameSent" && m.method !== "Network.webSocketFrameReceived") return;
    const r = m.params.response;
    if (r.opcode !== 2) return;
    wsFrames.push([m.method === "Network.webSocketFrameSent" ? 1 : 0, m.params.timestamp * 1000, Buffer.from(r.payloadData, "base64")]);
  });
  const result = { run: name, variant: v.label, query: v.query, line: LINE, size: `${VW}x${VH}` };
  const windows = {};
  try {
    await c.send("Page.navigate", { url: `${ORIGIN}/account.html?port=${LINE_PORT}&next=${encodeURIComponent("/characters.html?" + query)}` });
    await c.until("sign-up page", SIGNIN);
    const user = "wa" + randomBytes(5).toString("hex"), pass = randomBytes(12).toString("base64url");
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
    await c.ev(`(() => { const i = document.querySelector("#nm-input"); i.value = ${JSON.stringify("Wa" + String(Date.now()).slice(-6))}; i.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
    await c.until("name accepted", `document.querySelector(".nm-submit")?.disabled === false`, 30_000);
    await c.ev(`(document.querySelector(".nm-submit").click(), true)`);
    await c.until("town", IN_TOWN);
    if (!(await c.ev(`typeof __upclass.scene.beginJourney === "function"`))) throw new Error("no __upclass hooks: needs a DEV-mode build (--build)");
    log(name, "in town");
    // let the town settle on the free line (town rest, neighbour preload of the meadow) like a player who looked around
    await sleep(4000);

    // walk to the meadow on the slowed line
    line.set(LINE);
    await c.ev(`(__wa.phase = "walk", true)`);
    let walking = false;
    for (let i = 0; i < 40 && !walking; i++) {
      walking = await c.ev(`__upclass.scene.beginJourney(["town-01", "meadow-01"])`).catch(() => false);
      if (!walking && i % 8 === 7) await c.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }).then(() =>
        c.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }));
      if (!walking) await sleep(250);
    }
    if (!walking) throw new Error("could not start the walk to the meadow");
    await c.until("map-change screen", `__wa.changes.length >= 1`, STEP_MS, 50);
    await c.until("meadow open", `!!__wa.changes[0].goneAt && __upclass.scene.mapId === "meadow-01"`, STEP_MS, 25);
    const hold = async (label) => {
      const from = performance.now();
      await c.ev(`(__wa.phase = ${JSON.stringify(label)}, true)`);
      const monsters = await c.ev(MONSTERS).catch(() => null);
      const bakes0 = await c.ev(BAKES).catch(() => null);
      const x = Math.round(VW / 2 + 70), y = Math.round(VH / 2 - 10);
      await c.mouse("mouseMoved", x, y); await c.mouse("mousePressed", x, y);
      const backlog = [];
      for (const t = Date.now(); Date.now() - t < HOLD_MS; await sleep(100)) backlog.push(line.backlog());
      await c.mouse("mouseReleased", x, y);
      await c.ev(`(__wa.phase = "between", true)`);
      const bakes1 = await c.ev(BAKES).catch(() => null);
      const bakes = bakes0 && bakes1 ? { made: bakes1.made - bakes0.made, hits: bakes1.hits - bakes0.hits, evicted: bakes1.evicted - bakes0.evicted, kept: bakes1.kept, limit: bakes1.limit } : null;
      windows[label] = { from, to: performance.now(), monsters, bakes, backlogAvgMs: Math.round(backlog.reduce((s, b) => s + b, 0) / Math.max(1, backlog.length)), backlogMaxMs: Math.round(Math.max(0, ...backlog)) };
    };
    await hold("early");
    // settle: the line quiet for 2 s (rest of the map, neighbour preload, window pictures)
    const settleFrom = Date.now();
    while (Date.now() - settleFrom < SETTLE_MS) {
      const t = performance.now();
      if (line.downBytes(t - 2000, t) < 40_000) break;
      await sleep(250);
    }
    result.settleS = Math.round((Date.now() - settleFrom) / 100) / 10;
    await hold("late");
    await c.shot(path.join(dir, "meadow.png"));
    if (BACK) {
      await c.ev(`(__wa.phase = "walkBack", true)`);
      const ok = await c.ev(`__upclass.scene.beginJourney(["meadow-01", "town-01"])`).catch(() => false);
      if (ok) {
        await c.until("back screen", `__wa.changes.length >= 2`, STEP_MS, 50);
        await c.until("back in town", `!!__wa.changes[1].goneAt && __upclass.scene.mapId === "town-01"`, STEP_MS, 50);
      } else result.backError = "could not start the walk back";
    }
    const wa = await c.ev("__wa");
    if (wa.err) result.probeError = wa.err;
    const [toMeadow, toTown] = wa.changes;
    result.meadowScreenS = toMeadow?.goneAt ? Math.round((toMeadow.goneAt - toMeadow.shownAt) / 100) / 10 : null;
    result.backScreenS = toTown?.goneAt ? Math.round((toTown.goneAt - toTown.shownAt) / 100) / 10 : null;
    // per window: attacks, answers, refusals, no answer in 2.5 s, round trips (page and wire), frames, gate, line
    const wire = (id) => {
      const tag = Buffer.concat([Buffer.from([0xa0 | id.length]), Buffer.from(id)]);
      const s = wsFrames.find(([out, , b]) => out === 1 && b.includes(tag)), r = wsFrames.find(([out, t, b]) => out === 0 && s && t >= s[1] && b.includes(tag));
      return s && r ? Math.round(r[1] - s[1]) : null;
    };
    for (const [label, w] of Object.entries(windows)) {
      const atk = wa.atk.filter((a) => a.phase === label);
      const answered = atk.filter((a) => a.reply && !a.reason), refused = atk.filter((a) => a.reason);
      const lost = atk.filter((a) => !a.reply || a.reply - a.t > 2500);
      const page = answered.map((a) => a.reply - a.t), wireRt = atk.map((a) => wire(a.id)).filter((x) => x !== null);
      const starts = answered.map((a) => a.startedAt).sort((a, b) => a - b), gaps = starts.slice(1).map((s, i) => s - starts[i]);
      const reasons = {};
      for (const r of wa.rejects.filter((r) => r.phase === label)) reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
      const f = wa.phases[label] ?? {};
      w.result = {
        attacks: atk.length, answered: answered.length, refused: refused.length, reasons, noAnswer2500: lost.length,
        swingsPerS: Math.round((answered.length / (HOLD_MS / 1000)) * 100) / 100,
        firstSwingMs: answered.length ? Math.round(answered[0].t - w.from) : null,
        pageRt: { p50: pct(page, 50), p95: pct(page, 95), max: pct(page, 100) },
        wireRt: { p50: pct(wireRt, 50), p95: pct(wireRt, 95), max: pct(wireRt, 100) },
        gapMs: { p50: pct(gaps, 50), max: pct(gaps, 100) },
        pingMs: { min: pct(atk.map((a) => a.rtt), 0), max: pct(atk.map((a) => a.rtt), 100) },
        clockErrMs: { min: pct(atk.map((a) => a.clockErr), 0), max: pct(atk.map((a) => a.clockErr), 100) },
        frames: { n: f.frames ?? 0, over50: f.over50 ?? 0, over100: f.over100 ?? 0, maxMs: f.maxMs ?? 0 },
        gate: { held: f.held ?? 0, waiting: f.waiting ?? 0, busy: f.busy ?? 0, free: f.free ?? 0, notAlive: f.notAlive ?? 0 },
        downMB: MB(line.downBytes(w.from, w.to)), backlogAvgMs: w.backlogAvgMs, backlogMaxMs: w.backlogMaxMs, monsters: w.monsters, bakes: w.bakes,
      };
    }
    result.windows = Object.fromEntries(Object.entries(windows).map(([k, w]) => [k, w.result]));
    result.attacks = wa.atk.map((a) => ({ phase: a.phase, page: a.reply ? Math.round(a.reply - a.t) : null, wire: wire(a.id), reason: a.reason ?? null, ping: a.rtt, clockErr: a.clockErr }));
  } catch (e) {
    result.error = String(e.message ?? e);
    log(name, "ERROR", result.error);
    await c.shot(path.join(dir, "error.png"));
  }
  fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify(result, null, 1));
  c.close();
  await sleep(800);
  if (!KEEP) fs.rmSync(path.join(dir, "profile"), { recursive: true, force: true, maxRetries: 5, retryDelay: 400 });
  return result;
}

const rows = [];
try {
  for (let round = 1; round <= ROUNDS; round++) {
    const order = round % 2 ? VARIANTS : [...VARIANTS].reverse();
    for (const v of order) rows.push(await runOne(v, round));
  }
} finally {
  line.close();
  cleanup();
}
fs.writeFileSync(path.join(OUT, "rows.json"), JSON.stringify(rows, null, 2));
console.log(`\nline ${LINE} · hold ${HOLD_MS / 1000}s · page/wire round trip p50/p95/max ms · gate frames held: waiting-for-answer/move-running/free`);
console.log("run        window  atk ans ref lost  swing/s  1st ms  page rt         wire rt         ping     frames>50/>100 max  gate w/b/f      MB down  queue avg/max  refusals");
for (const r of rows) {
  for (const [label, w] of Object.entries(r.windows ?? {})) {
    const rt = (x) => `${x.p50 ?? "-"}/${x.p95 ?? "-"}/${x.max ?? "-"}`.padEnd(15);
    console.log(`${r.run.padEnd(10)} ${label.padEnd(6)} ${String(w.attacks).padStart(4)} ${String(w.answered).padStart(3)} ${String(w.refused).padStart(3)} ${String(w.noAnswer2500).padStart(4)}  ${String(w.swingsPerS).padStart(7)}  ${String(w.firstSwingMs ?? "-").padStart(6)}  ${rt(w.pageRt)} ${rt(w.wireRt)} ${`${w.pingMs.min ?? "-"}-${w.pingMs.max ?? "-"}`.padEnd(8)} ${`${w.frames.over50}/${w.frames.over100} ${w.frames.maxMs}`.padEnd(19)} ${`${w.gate.waiting}/${w.gate.busy}/${w.gate.free}`.padEnd(15)} ${String(w.downMB).padStart(7)}  ${`${w.backlogAvgMs}/${w.backlogMaxMs}`.padEnd(13)}  ${JSON.stringify(w.reasons)}`);
  }
  for (const [label, w] of Object.entries(r.windows ?? {})) if (w.monsters || w.bakes)
    console.log(`${r.run.padEnd(10)} ${label.padEnd(6)} monsters near ${w.monsters?.near ?? "-"} in view ${w.monsters?.view ?? "-"} (view ${w.monsters?.viewW ?? "-"}x${w.monsters?.viewH ?? "-"}) · poses made ${w.bakes?.made ?? "-"} reused ${w.bakes?.hits ?? "-"} thrown out ${w.bakes?.evicted ?? "-"} kept ${w.bakes?.kept ?? "-"}/${w.bakes?.limit ?? "-"}`);
  console.log(`${r.run.padEnd(10)} meadow screen ${r.meadowScreenS ?? "-"} s · settle ${r.settleS ?? "-"} s · back to town ${r.backScreenS ?? "-"} s${r.error ? " · ERROR " + r.error : ""}${r.probeError ? " · probe " + r.probeError : ""}`);
}
console.log("\n", path.join(OUT, "rows.json"));
process.exit(rows.some((r) => r.error) ? 1 : 0);
