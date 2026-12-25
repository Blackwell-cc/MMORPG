// (G18.86 · แชมป์ ทีม H 25 ธ.ค. 2026) รองเท้า Novice B จากภาพเก็บ (boot-cache.ts) เทียบวาดตรงแบบเดิม ท่าเดียวกัน ณ เวลาเดียวกัน
//
// ในหน้าเกมจริง (Vite + เซิร์ฟเวอร์ทดสอบของตัวเอง ทุ่ง ตัวละครใหม่ Novice B · Chrome ไม่มีหน้าจอ เงียบ):
//   1. วาดตัวละครของเราด้วยภาพของเกม ลง canvas ขนาดเท่าในเกม (ซูมและ dpr ของเกม) ทีละท่า:
//      ยืนหายใจ 3 จังหวะ · วิ่ง 8 จังหวะ (และหันซ้าย 2) · ม้วน 3 จังหวะ
//      แต่ละท่า: วาดตรง (Codex) / ภาพเก็บละเอียด 2 เท่า / ภาพเก็บละเอียดเท่าจอ · เทียบพิกเซลที่เห็นได้ (ยอม --tol จาก 255)
//   2. เก็บภาพข้างกัน: ทั้งตัว 3 เท่า และช่วงรองเท้า 6 เท่า (ซ้ายวาดตรง · กลางภาพเก็บ · ขวาจุดที่ต่าง แดง = เกินที่ยอม)
//   3. เวลา: วาดตัวละคร --draws ครั้ง วนท่าวิ่ง วาดตรงเทียบภาพเก็บ ที่ CPU ปกติและช้าลง --rate เท่า · หน่วยความจำของภาพเก็บ
// ใช้: node tools/e2e/boot-cache-frames.mjs --out <โฟลเดอร์> [--frames 120] [--speed 220 (walkSpeed)] [--dpr 1] [--zoom <ซูมกล้อง>] [--tol 1] [--draws 300] [--rate 4] [--size 1366x768] [--headed]
// ไม่แตะเกมจริง · exit 0 = วัดครบ · 2 = เตรียมไม่ได้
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
const PIXELS_JS = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "pixel-diff-page.js"), "utf8");
const flag = (name) => args.includes(`--${name}`);
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const DPR = Number(opt("dpr", "1"));
const ZOOM = opt("zoom", "");
const TOL = Number(opt("tol", "1"));
const DRAWS = Number(opt("draws", "300"));
const RATE = Number(opt("rate", "4"));
const HEADED = flag("headed");
const LEVEL = Number(opt("level", "1"));
const FORBIDDEN = new Set([2567, 5173, 8080, 8096, 8097, 20249]);
const REPO = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));
const CLIENT_DIR = path.join(REPO, "packages", "client");
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-boot-cache-${STAMP}`)));
const TMP = path.join(os.tmpdir(), `upclass-boot-cache-tmp-${STAMP}`);
const PREFIX = "bc";
const SOUND_LOG = "0";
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

/** ในหน้าเกม: โมดูลชุดเดียวกับที่เกมใช้ (Vite ที่อยู่เดียวกัน = โมดูลเดียวกัน) · ตัวละครของเรา ภาพของเกม */
const SETUP = `(async () => {
  const im = (p) => import(p);
  const [mage, outfit, novice, boot, kit, look, gait, motion, poses, rig, units, px] = await Promise.all([
    im("/src/art/world/codex/mage/mage.mjs"), im("/src/art/world/outfit-layers.ts"), im("/src/art/world/novice-outfit.mjs"),
    im("/src/art/world/boot-cache.ts"), im("/src/art/world/warrior-kit.ts"), im("/src/art/world/character-look.ts"),
    im("/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs"), im("/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs"),
    im("/src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs"), im("/src/art/world/warrior-rig.ts"), im("/src/art/world/units.ts"),
    Promise.resolve(new Function(${JSON.stringify(PIXELS_JS)} + ";return { diffImages, zoomPair };")())]);
  const w = __upclass.scene.world, art = w.img, me = [...w.players.values()].find((p) => p.isSelf);
  if (!art || !me) return { error: "ยังไม่มีภาพหรือตัวละคร" };
  const zoom = ${ZOOM ? Number(ZOOM) : "__upclass.scene.cameras.main.zoom"};
  const dev = devicePixelRatio * zoom;
  const stride = gait.profiles.jog.stride * gait.scale;
  const list = [
    ...[0, 900, 1800].map((ms) => ({ name: "idle-" + ms, pose: motion.evaluate("idle", ms), face: 1 })),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ name: "jog-" + i, pose: gait.locomotion("jog", (i / 8) * stride), face: 1 })),
    ...[1, 5].map((i) => ({ name: "jog-left-" + i, pose: gait.locomotion("jog", (i / 8) * stride), face: -1 })),
    ...[0.25, 0.5, 0.75].map((u) => ({ name: "roll-" + u, pose: poses.rollPose(u).pose, face: 1 })),
  ];
  const cw = Math.ceil(170 * dev), ch = Math.ceil(200 * dev), foot = { x: cw / 2 + 0.37, y: ch - 24 * dev + 0.21 };
  const canvas = document.createElement("canvas");
  canvas.width = cw; canvas.height = ch;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const bits = me.rigBits;
  const paint = (c, item, mode) => {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    const k = dev * units.UNIT * rig.RIG_SCALE;
    c.setTransform(k * item.face, 0, 0, k, foot.x + (item.dx ?? 0), foot.y);
    const base = outfit.outfitLayers(art, bits, me.look?.head?.key);
    let layers;
    if (mode === "direct") layers = novice.noviceLayers(base, bits, me.starterOutfit);
    else {
      boot.BOOT_CACHE.supersample = mode === "cache1" ? 1 : 2;
      layers = boot.cachedNoviceLayers(base, bits, me.starterOutfit, { ...boot.BOOT_CACHE, on: true });
    }
    const parts = { customHead: look.fittedHead(me.look?.head, layers), face: art.idle, parts: art.rig, shield: art.wolfShield };
    mage.draw(c, { ...parts, outfit03: layers }, "warrior", kit.warriorKit(bits), item.pose, 0, 0, 1, 1);
  };
  globalThis.__bc = { mage, outfit, novice, boot, px, list, paint, ctx, canvas, cw, ch, foot, dev, bits, zoom };
  return { zoom, dpr: devicePixelRatio, size: [cw, ch], novice: boot.usesNoviceLegs(outfit.outfitLayers(art, bits, me.look?.head?.key), bits), bits, poses: list.length };
})()`;

/** ท่าที่ i: วาดสามแบบ เทียบพิกเซล ภาพซูม */
const COMPARE = (i, tol) => `(async () => {
  const b = globalThis.__bc, item = b.list[${i}];
  const read = (mode) => { b.paint(b.ctx, item, mode); b.paint(b.ctx, item, mode); return b.ctx.getImageData(0, 0, b.cw, b.ch).data; };
  const direct = read("direct"), cache2 = read("cache2"), cache1 = read("cache1");
  const d2 = b.px.diffImages(direct, cache2, b.cw, b.ch, ${tol}), d1 = b.px.diffImages(direct, cache1, b.cw, b.ch, ${tol});
  const whole = { x: 0, y: 0, w: b.cw, h: b.ch, count: 0, max: 0 };
  const boots = { x: Math.round(b.foot.x - 48 * b.dev), y: Math.round(b.foot.y - 52 * b.dev), w: Math.round(96 * b.dev), h: Math.round(66 * b.dev), count: 0, max: 0 };
  return { name: item.name, ss2: d2, ss1: d1,
    images: { body: b.px.zoomPair(direct, cache2, b.cw, b.ch, whole, 3, 0, ${tol}), boots2: b.px.zoomPair(direct, cache2, b.cw, b.ch, boots, 6, 0, ${tol}), boots1: b.px.zoomPair(direct, cache1, b.cw, b.ch, boots, 6, 0, ${tol}) } };
})()`;

/** เวลาเฉลี่ยต่อการวาดตัวละคร 1 ตัว (ms) วนท่าวิ่ง 90 จังหวะ · อุ่นภาพเก็บก่อนจับเวลา */
const GAIT_TIMING = (mode, n) => `(async () => {
  const b = globalThis.__bc;
  const gait = await import("/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs");
  const stride = gait.profiles.jog.stride * gait.scale;
  const items = Array.from({ length: 90 }, (_, i) => ({ pose: gait.locomotion("jog", (i / 90) * stride * 1.5), face: 1 }));
  for (let i = 0; i < 180; i++) b.paint(b.ctx, items[i % 90], "${mode}");
  b.ctx.getImageData(0, 0, 1, 1);
  const t0 = performance.now();
  for (let i = 0; i < ${n}; i++) b.paint(b.ctx, items[i % 90], "${mode}");
  b.ctx.getImageData(0, 0, 1, 1);
  return (performance.now() - t0) / ${n};
})()`;

/**
 * วิ่งต่อเนื่องที่ความเร็วเดิน (เฟรมละ speed/60 พิกเซลโลก · ตำแหน่งเศษพิกเซลเลื่อนตามจริง): ขอบรองเท้าของภาพเก็บกระพริบไหม
 * ต่อเฟรมในกรอบรองเท้า: ต่างจากวาดตรง (เฉลี่ย p95 มากสุด) · จุดศูนย์กลางเนื้อภาพ (ขยับต่างจากวาดตรงระหว่างเฟรมเท่าไร)
 * พื้นที่เนื้อภาพ (กระพริบ) · พลังงานเปลี่ยนเฟรมต่อเฟรม (ภาพเก็บ/วาดตรง: มากกว่า 1 ชัด ๆ = สั่นเพิ่ม) · ภาพเรียง 12 เฟรม 4 เท่า
 */
const SHIMMER = (frames, speed) => `(async () => {
  const b = globalThis.__bc;
  const gait = await import("/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs");
  const stride = gait.profiles.jog.stride * gait.scale;
  const step = ${speed} / 60, devStep = step * b.zoom * devicePixelRatio;
  const bx = Math.round(b.foot.x - 48 * b.dev), by = Math.round(b.foot.y - 52 * b.dev), bw = Math.round(96 * b.dev), bh = Math.round(66 * b.dev);
  const read = (item, mode) => { b.paint(b.ctx, item, mode); return b.ctx.getImageData(bx, by, bw, bh).data; };
  const stat = (d) => { let a = 0, sx = 0, sy = 0; for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const al = d[(y * bw + x) * 4 + 3] / 255; a += al; sx += al * x; sy += al * y; } return { a, x: sx / a, y: sy / a }; };
  const vis = (p, q, i) => { const pa = p[i + 3], qa = q[i + 3]; let m = Math.abs(pa - qa); for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(Math.round(p[i + k] * pa / 255) - Math.round(q[i + k] * qa / 255))); return m; };
  const err = (p, q) => { const v = []; for (let i = 0; i < p.length; i += 4) if (p[i + 3] || q[i + 3]) v.push(vis(p, q, i)); v.sort((x, y) => x - y); return { mean: v.reduce((s, x) => s + x, 0) / Math.max(1, v.length), p95: v[Math.floor(v.length * 0.95)] ?? 0, max: v.at(-1) ?? 0 }; };
  const energy = (p, q) => { let s = 0, n = 0; for (let i = 0; i < p.length; i += 4) if (p[i + 3] || q[i + 3]) { s += vis(p, q, i); n++; } return s / Math.max(1, n); };
  const modes = ["direct", "cache2", "cache1"], prev = {}, sum = {}, strip = [];
  for (const m of modes) sum[m] = { err: { mean: 0, p95: 0, max: 0 }, wobble: { mean: 0, max: 0 }, area: { mean: 0, max: 0 }, energy: 0 };
  for (let f = 0; f < ${frames}; f++) {
    const dist = f * step, dx = (f * devStep) % 1;
    const item = { pose: gait.locomotion("jog", dist % stride), face: 1, dx };
    const img = {}, st = {};
    for (const m of modes) { b.paint(b.ctx, item, m); img[m] = read(item, m); st[m] = stat(img[m]); }
    if (f < 12) strip.push({ direct: img.direct, cache2: img.cache2 });
    for (const m of modes) {
      const s = sum[m];
      if (m !== "direct") {
        const e = err(img.direct, img[m]);
        s.err.mean += e.mean / ${frames}; s.err.p95 = Math.max(s.err.p95, e.p95); s.err.max = Math.max(s.err.max, e.max);
      }
      if (prev[m]) {
        const off = { x: st[m].x - st.direct.x, y: st[m].y - st.direct.y }, was = prev[m].off;
        const wob = Math.hypot(off.x - was.x, off.y - was.y), area = Math.abs((st[m].a - st.direct.a) - prev[m].area) / st.direct.a;
        s.wobble.mean += wob / (${frames} - 1); s.wobble.max = Math.max(s.wobble.max, wob);
        s.area.mean += area / (${frames} - 1); s.area.max = Math.max(s.area.max, area);
        s.energy += energy(prev[m].img, img[m]) / (${frames} - 1);
      }
      prev[m] = { off: { x: st[m].x - st.direct.x, y: st[m].y - st.direct.y }, area: st[m].a - st.direct.a, img: img[m] };
    }
  }
  const z = 4, out = document.createElement("canvas");
  out.width = 12 * bw * z; out.height = 2 * bh * z;
  const oc = out.getContext("2d"); oc.imageSmoothingEnabled = false;
  oc.fillStyle = "#9aa0a6"; oc.fillRect(0, 0, out.width, out.height);
  const tmp = document.createElement("canvas"); tmp.width = bw; tmp.height = bh; const tc = tmp.getContext("2d");
  strip.forEach((s, i) => ["direct", "cache2"].forEach((m, row) => { tc.putImageData(new ImageData(new Uint8ClampedArray(s[m]), bw, bh), 0, 0); oc.drawImage(tmp, i * bw * z, row * bh * z, bw * z, bh * z); }));
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const fix = (s) => ({ err: { mean: r3(s.err.mean), p95: s.err.p95, max: s.err.max }, wobblePx: { mean: r3(s.wobble.mean), max: r3(s.wobble.max) }, areaFlicker: { mean: r3(s.area.mean), max: r3(s.area.max) }, energy: r3(s.energy) });
  const r = Object.fromEntries(modes.map((m) => [m, fix(sum[m])]));
  return { frames: ${frames}, devStepPx: r3(devStep), box: [bw, bh], ...r, energyRatio: { cache2: r3(sum.cache2.energy / sum.direct.energy), cache1: r3(sum.cache1.energy / sum.direct.energy) }, strip: out.toDataURL("image/png") };
})()`;

const MEMORY = `(() => { const c = globalThis.__bc.boot.bootCache; return { entries: c.size, bytes: c.bytes, stats: { ...c.stats }, capMb: globalThis.__bc.boot.BOOT_CACHE.capMb }; })()`;

async function main() {
  const health = await fetch("http://127.0.0.1:8097/health").then((r) => r.status, () => "ไม่ตอบ");
  log(`เกมจริง /health: ${health} (อ่านอย่างเดียว)`);
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const ctx = await startServers();
  log(`Vite ${ctx.client} · เซิร์ฟเวอร์ ${ctx.port}`);
  const br = await launch(chrome);
  const result = { stamp: STAMP, size: `${W}x${H}`, dpr: DPR, tol: TOL, rate: RATE };
  try {
    await enter(br.page, ctx);
    const setup = await br.page.eval(SETUP);
    if (setup?.error) throw new Error(setup.error);
    result.setup = setup;
    log(`ซูม ${setup.zoom} dpr ${setup.dpr} · canvas ${setup.size.join("x")} · ขา Novice B: ${setup.novice}`);
    result.poses = [];
    for (let i = 0; i < setup.poses; i++) {
      const r = await br.page.eval(COMPARE(i, TOL));
      const files = {};
      for (const [k, url] of Object.entries(r.images)) {
        const file = path.join(OUT, `${r.name}-${k}.png`);
        fs.writeFileSync(file, Buffer.from(String(url).replace(/^data:image\/png;base64,/, ""), "base64"));
        files[k] = path.basename(file);
      }
      const brief = (d) => ({ any: d.any, over: d.over, max: d.max, cells: d.cells.slice(0, 3) });
      result.poses.push({ name: r.name, ss2: brief(r.ss2), ss1: brief(r.ss1), files });
      log(`${r.name.padEnd(12)} ละเอียด 2 เท่า: เกิน ${TOL}/255 ${r.ss2.over} px (เห็นต่าง ${r.ss2.any} มากสุด ${r.ss2.max}) · เท่าจอ: เกิน ${r.ss1.over} px (เห็นต่าง ${r.ss1.any} มากสุด ${r.ss1.max})`);
    }
    result.timing = {};
    for (const rate of [1, RATE]) {
      if (rate !== 1) await br.page.send("Emulation.setCPUThrottlingRate", { rate });
      const t = {};
      for (const [key, mode] of [["direct", "direct"], ["cache2", "cache2"], ["cache1", "cache1"], ["directAgain", "direct"]]) t[key] = await br.page.eval(GAIT_TIMING(mode, DRAWS));
      if (rate !== 1) await br.page.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      result.timing[`cpu${rate}`] = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, Math.round(v * 1000) / 1000]));
      log(`CPU ×${rate}: ms ต่อตัวต่อเฟรม วาดตรง ${t.direct.toFixed(3)} / ${t.directAgain.toFixed(3)} · ภาพเก็บ 2 เท่า ${t.cache2.toFixed(3)} · เท่าจอ ${t.cache1.toFixed(3)}`);
    }
    const sh = await br.page.eval(SHIMMER(Number(opt("frames", "120")), Number(opt("speed", "220"))));
    const stripFile = path.join(OUT, "jog-strip.png");
    fs.writeFileSync(stripFile, Buffer.from(String(sh.strip).replace(/^data:image\/png;base64,/, ""), "base64"));
    delete sh.strip;
    result.shimmer = { ...sh, strip: path.basename(stripFile) };
    for (const m of ["cache2", "cache1"]) log(`วิ่งต่อเนื่อง ${sh.frames} เฟรม (เลื่อน ${sh.devStepPx} px/เฟรม) ${m}: ต่างจากวาดตรง เฉลี่ย ${sh[m].err.mean} p95 ${sh[m].err.p95} มากสุด ${sh[m].err.max} · ศูนย์กลางขยับต่างระหว่างเฟรม เฉลี่ย ${sh[m].wobblePx.mean} มากสุด ${sh[m].wobblePx.max} px · พื้นที่กระพริบ มากสุด ${(sh[m].areaFlicker.max * 100).toFixed(2)}% · พลังงานเปลี่ยนเฟรม/วาดตรง ${sh.energyRatio[m]}`);
    log(`ภาพเรียง 12 เฟรม (บน วาดตรง · ล่าง ภาพเก็บ 2 เท่า) ${stripFile}`);
    result.memory = await br.page.eval(MEMORY);
    log(`ภาพเก็บ ${result.memory.entries} ภาพ ${(result.memory.bytes / 2 ** 20).toFixed(2)} MB (เพดาน ${result.memory.capMb} MB) · ${JSON.stringify(result.memory.stats)}`);
    result.errors = br.page.errors.slice(0, 10);
  } finally {
    fs.writeFileSync(path.join(OUT, "boot-cache.json"), JSON.stringify(result, null, 1));
    await closeChrome(br);
    await stopChildren();
    try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* ยังล็อก */ }
  }
  log(`ผล ${path.join(OUT, "boot-cache.json")}`);
}

main().then(() => process.exit(0), async (e) => {
  console.error(e);
  await stopChildren();
  process.exit(2);
});
