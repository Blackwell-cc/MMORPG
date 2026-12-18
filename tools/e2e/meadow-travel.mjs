// ทุ่งใบอ่อนสี่ทิศในเกมจริง (G9.30) · เจ้าของไฟล์: แชมป์ 16 ธ.ค. 2026
// ตรวจเดียวกับ tools/e2e/meadow-gates.mjs ของ Codex (G9.29) แต่ใช้ Chrome ผ่าน DevTools ของเราเอง
// (ไม่ต้องมี Playwright · ไม่ลงแพ็กเกจเพิ่ม) · เงียบ: --mute-audio และ ?mute=1
//
// เซิร์ฟเวอร์ทดสอบของเราเอง (เริ่มในทุ่งตามค่าเริ่มต้น) เซฟทิ้งได้:
//   node --import tsx tools/e2e/test-server.mts --port 2733 --save <ไฟล์ทิ้งได้>
//   node tools/e2e/meadow-travel.mjs --client http://localhost:5229 --port 2733 --size 1366x768 --out <โฟลเดอร์>
// ตรวจ:
//   m1. เกิดในทุ่ง · ผังทุ่งมีจุดเชื่อม 5 จุด เปิดเฉพาะประตูใต้ (town-gate → town-01)
//   m2. แผนที่ใหญ่ (M): ทางออก 5 ทาง ยังไม่เปิด 4 ทาง · ภาพ
//   m3. เดินถึงหน้าประตูใต้ (ภาพวงและป้าย) แล้วเข้าวง → ถึงเมืองที่หน้าประตูเหนือของเมือง (±24 px) ตั๋ว +1
//   m4. เดินเข้าวงประตูเหนือของเมือง → กลับทุ่งที่จุดมาถึงเหนือประตูใต้ (±24 px) ตั๋ว +1
//       ยืนนิ่ง 3 วินาที: ยังอยู่ทุ่ง ไม่มีตั๋วเพิ่ม (ไม่เด้งไปมาระหว่างวง) · ภาพ
//   m5–m7. ประตูปิด ตะวันออก (ถ้ำผลึก) เหนือ (ด่านสำรอง) ตะวันตก (ป่าโพรงไม้): เข้าวง ยืน 2 วินาที แมพยังเป็นทุ่ง ไม่มีตั๋ว
//          ตะวันออก: แถบมินิแมปจางลงให้เห็นประตู (ความทึบ < 0.2) · ภาพ
//   m8. ไม่มี error ในหน้าเว็บ และไม่มีไฟล์ภาพที่โหลดไม่ได้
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
const CLIENT = opt("client", "http://localhost:5229").replace(/\/$/, "");
const GAME_PORT = Number(opt("port", "2727"));
const SIZE = opt("size", "1366x768");
const [W, H] = SIZE.split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-meadow-travel-${Date.now()}`)));
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = { d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }[GL] ?? [];
if (GAME_PORT === 2567) {
  console.error("ห้ามใช้พอร์ต 2567 (เซิร์ฟเวอร์ที่เจ้าของเล่นอยู่) · ใส่ --port ของเซิร์ฟเวอร์ทดสอบ");
  process.exit(2);
}
fs.mkdirSync(OUT, { recursive: true });

// (แชมป์ 17 ธ.ค.) main มี G1.2 ตั้งชื่อตอนเข้าครั้งแรก: กดยืนยันชื่อที่เติมไว้ (จาก ?name=) ทันทีที่หน้าขึ้น แบบเดียวกับ town.mjs
const AUTO_NAME_JS = `(() => { setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); } catch {} }, 150); })()`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const round = (p) => (p ? { x: Math.round(p.x), y: Math.round(p.y) } : p);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const results = [];
function check(id, title, ok, detail) {
  results.push({ id, title, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${detail}`);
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
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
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
const tickets = (page) => page.read("__upclass.town.transferLog().length");

/**
 * เดินไป (x, y) ด้วยตัวเดินตามคลิกของเกม (คลิกขวาที่พื้น) · รอจนหยุด
 * คืน { stop, at } · stop = เหตุที่หยุด (arrived blocked no-route transfer ...)
 */
async function walk(page, x, y, timeoutMs = 40_000) {
  // บันทึกการเดินเข้าไปในรายการตอนหยุด (ไม่ใช่ตอนเริ่ม) จึงจับคู่ด้วยเวลาเริ่ม
  const startAt = await page.eval(`(() => { const sc = __upclass.scene; const p = __upclass.predicted(); if (!p) return false;
    const t = performance.now(); return sc.clickMove.start(p, { x: ${x}, y: ${y}, kind: "ground" }, t) ? t : "no-route"; })()`);
  if (startAt === "no-route" || startAt === false) return { stop: "no-route", at: round(await me(page)) };
  const rec = await waitFor(`เดินถึง (${x}, ${y})`, () => page.read(`(() => { const r = __upclass.scene.clickMove.log.find((r) => r.at === ${startAt}); return r && r.stop ? { stop: r.stop } : false; })()`), timeoutMs, 200);
  await sleep(400);
  return { stop: rec.stop, at: round(await me(page)) };
}


const br = await launch();
const page = br.page;
const badArt = [];
await page.send("Network.enable");
br.page.ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method === "Network.responseReceived" && msg.params.response.status >= 400 && msg.params.response.url.includes("/art/")) badArt.push(msg.params.response.url);
});
const near = (p, t, r) => !!p && dist(p, t) <= r;
try {
  log(`meadow-travel.mjs · ${CLIENT} · เซิร์ฟเวอร์ ${GAME_PORT} · ${SIZE} · ผลที่ ${OUT}`);
  const { MEADOW_01, TOWN_01 } = await import("@upclass/shared/data/maps.ts");
  const F = Object.fromEntries(MEADOW_01.links.map((l) => [l.id, l]));
  const south = F["town-gate"];
  const north = TOWN_01.links.find((l) => l.id === "meadow-gate");
  const q = new URLSearchParams({ mute: "1", slot: `mt${String(Date.now()).slice(-6)}`, name: "MeadowCheck", port: String(GAME_PORT) });
  await page.send("Page.navigate", { url: `${CLIENT}/?${q}` });
  const v = await waitFor("เข้าทุ่ง", async () => {
    const v = await page.read("__upclass.view()");
    return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self) ? v : undefined;
  }, 60_000, 300);
  await sleep(1500);
  await page.shot("m1-spawn");
  const open = MEADOW_01.links.filter((l) => l.to).map((l) => l.id);
  check("m1", "เกิดในทุ่ง ผังมีจุดเชื่อม 5 จุด เปิดเฉพาะประตูใต้", MEADOW_01.links.length === 5 && open.join() === "town-gate" && south.to === "town-01",
    `เกิดที่ ${JSON.stringify(round(await me(page)))} · ${MEADOW_01.links.map((l) => `${l.id}→${l.to}`).join(" ")}`);

  // m2 แผนที่ใหญ่
  try {
    await page.send("Input.dispatchKeyEvent", { type: "keyDown", code: "KeyM", key: "m", windowsVirtualKeyCode: 77 });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", code: "KeyM", key: "m", windowsVirtualKeyCode: 77 });
    const wm = await waitFor("แผนที่ใหญ่เปิด", async () => { const r = await page.read("__upclass.worldMap.read()"); return r?.open ? r : undefined; }, 5_000);
    await sleep(600);
    await page.shot("m2-world-map");
    await page.send("Input.dispatchKeyEvent", { type: "keyDown", code: "Escape", key: "Escape", windowsVirtualKeyCode: 27 });
    await page.send("Input.dispatchKeyEvent", { type: "keyUp", code: "Escape", key: "Escape", windowsVirtualKeyCode: 27 });
    const closed = wm.closedExits ?? [];
    check("m2", "แผนที่ใหญ่ในทุ่ง: ทางออก 5 ทาง ยังไม่เปิด 4", wm.exits.length === 5 && closed.length === 4,
      `ทางออก ${JSON.stringify(wm.exits)} · ยังไม่เปิด ${JSON.stringify(closed)}`);
  } catch (err) {
    check("m2", "แผนที่ใหญ่ในทุ่ง: ทางออก 5 ทาง ยังไม่เปิด 4", false, err.message);
  }

  // m3 ทุ่ง → เมือง ทางใต้
  try {
    const t0 = await tickets(page);
    const a = await walk(page, south.arrive.x, south.arrive.y, 90_000);
    await page.shot("m3-south-gate-approach");
    await walk(page, south.x, south.y, 20_000).catch(() => undefined);
    const inTown = await waitFor("ถึงเมือง", async () => (await mapOf(page)) === "town-01", 20_000).catch(() => false);
    await sleep(1200);
    const at = round(await me(page));
    const t1 = await tickets(page);
    await page.shot("m3-town-arrive");
    check("m3", "ประตูใต้ของทุ่งพาไปเมือง ถึงหน้าประตูเหนือของเมือง", a.stop === "arrived" && inTown === true && near(at, north.arrive, 24) && t1 === t0 + 1,
      `หน้าวง ${a.stop} ${JSON.stringify(a.at)} · ถึงเมือง ${inTown} ที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(north.arrive)}) · ตั๋ว ${t0}→${t1}`);
  } catch (err) {
    await page.shot("m3-fail");
    check("m3", "ประตูใต้ของทุ่งพาไปเมือง ถึงหน้าประตูเหนือของเมือง", false, err.message);
  }

  // m4 เมือง → ทุ่ง แล้วยืนนิ่ง ไม่เด้ง
  try {
    const t0 = await tickets(page);
    await walk(page, north.x, north.y, 30_000).catch(() => undefined);
    const back = await waitFor("กลับทุ่ง", async () => (await mapOf(page)) === "meadow-01", 20_000).catch(() => false);
    await sleep(1200);
    const at = round(await me(page));
    const t1 = await tickets(page);
    await sleep(3000);
    const still = (await mapOf(page)) === "meadow-01";
    const t2 = await tickets(page);
    const at2 = round(await me(page));
    await page.shot("m4-meadow-return");
    check("m4", "กลับทุ่งเหนือประตูใต้ ยืนนิ่ง 3 วินาทีไม่เด้งกลับเมือง", back === true && near(at, south.arrive, 24) && t1 === t0 + 1 && still && t2 === t1 && near(at2, at, 4),
      `กลับทุ่ง ${back} ที่ ${JSON.stringify(at)} (ควร ${JSON.stringify(south.arrive)}) · ตั๋ว ${t0}→${t1}→${t2} · หลัง 3 วินาที ${still ? "ทุ่ง" : "ย้ายแมพ"} ${JSON.stringify(at2)} · ห่างวง ${Math.round(dist(at, south))}/${south.radius}`);
  } catch (err) {
    await page.shot("m4-fail");
    check("m4", "กลับทุ่งเหนือประตูใต้ ยืนนิ่ง 3 วินาทีไม่เด้งกลับเมือง", false, err.message);
  }

  // m5–m7 ประตูปิด
  const CLOSED = [["m5", "crystal-gate", "ตะวันออก · ถ้ำผลึก"], ["m6", "reserve-gate", "เหนือ · ด่านสำรอง"], ["m7", "hollow-gate", "ตะวันตก · ป่าโพรงไม้"]];
  for (const [id, linkId, name] of CLOSED) {
    const g = F[linkId];
    const title = `ประตู${name} ไม่ย้ายผู้เล่น`;
    try {
      const t0 = await tickets(page);
      const a = await walk(page, g.arrive.x, g.arrive.y, 120_000);
      await page.shot(`${id}-${linkId}-approach`);
      const inside = await walk(page, g.x, g.y, 30_000);
      await sleep(2000);
      const at = round(await me(page));
      const map = await mapOf(page);
      const t1 = await tickets(page);
      let rail = "";
      let railOk = true;
      if (linkId === "crystal-gate") {
        const r = await page.eval(`(() => { const el = document.querySelector(".ahud-rail"); return el ? { near: el.classList.contains("ahud-near-gate"), opacity: Number(getComputedStyle(el).opacity) } : null; })()`);
        railOk = !!r && r.near && r.opacity < 0.2;
        rail = ` · แถบมินิแมป ${JSON.stringify(r)}`;
      }
      await page.shot(`${id}-${linkId}-inside`);
      check(id, title, g.to === null && a.stop === "arrived" && map === "meadow-01" && t1 === t0 && near(at, g, g.radius) && railOk,
        `หน้าวง ${a.stop} ${JSON.stringify(a.at)} · เข้าวง ${inside.stop} · ยืน 2 วินาทีที่ ${JSON.stringify(at)} ห่างกลางวง ${Math.round(dist(at, g))}/${g.radius} · แมพ ${map} · ตั๋ว ${t0}→${t1}${rail}`);
    } catch (err) {
      await page.shot(`${id}-fail`);
      check(id, title, false, err.message);
    }
  }

  check("m8", "ไม่มี error ในหน้าเว็บ ไม่มีภาพที่โหลดไม่ได้", page.errors.length === 0 && badArt.length === 0,
    [...page.errors.slice(0, 3), ...badArt.slice(0, 3)].join(" | ") || "ไม่มี");
} finally {
  await closeChrome(br);
  const pass = results.filter((r) => r.ok).length;
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 2));
  log(`สรุป ${pass}/${results.length} ผ่าน · ภาพและผลที่ ${OUT}`);
  process.exitCode = pass === results.length ? 0 : 1;
}
