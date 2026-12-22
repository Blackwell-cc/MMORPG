// (G18.30 G18.11 แชมป์ 22 ธ.ค.) เข้า-ออกเกมให้สะอาด · ใช้กับ tools/e2e/test-server.mts --start-map town-01
//   node tools/e2e/leave-room.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์>
// ผู้เล่น ก ข ค ในหมู่บ้าน (ข ชวน ก เข้าปาร์ตี้)
// 1. หมู่บ้าน: ก ไปหน้าอื่น (pagehide) → ข ไม่เห็น ก ภายใน 3 วินาที ปาร์ตี้ขึ้นว่า ก ไม่อยู่ (เดิมยืนค้าง 30–90 วินาที)
// 2. ก เปิดเกมกลับภายใน 30 วินาที → ข เห็น ก อีก
// 3. เน็ตหลุดจริง (ปิด Chrome ของ ก ทั้งตัว ไม่มีข้อความปิดหน้า) → ข ยังเห็นตัวจางรอต่อใหม่เหมือนเดิม
// 4. ข รีโหลด → ตัวเดิม แมพเดิม ที่เดิม HP เดิม
// 5. ข เข้าประตูทุ่งโดยกด W ค้าง แล้วกด D ใหม่ระหว่างจอเปลี่ยนแมพยังบัง → ถึงทุ่งแล้วไม่ไหล (G18.11)
// 6. ทุ่ง: ค ไปหน้าอื่น → ข ไม่เห็น ค ภายใน 3 วินาที
// 7. ไม่มี error ในหน้าเกม · 8. ไอคอนแท็บโหลดได้ (G18.31)
// Chrome ไม่มีหน้าจอ 3 ตัว (โปรไฟล์ทิ้งได้คนละตัว = ผู้เล่นคนละคน) คุยผ่าน DevTools · เสียงปิด (--mute-audio และ ?mute=1)
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const opt = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const CLIENT = opt("client", "http://localhost:5231");
const PORT = Number(opt("port", "2735"));
const OUT = path.resolve(opt("out", "leave-room-out"));
const BOOT_MS = Number(opt("boot-timeout", "300")) * 1000;
const [W, H] = opt("size", "1366x768").split("x").map(Number);
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s] ${s}`);
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${name} · ${detail}`);
};
const RUN = String(Date.now()).slice(-5);
const gameUrl = (name) => `${CLIENT}/?${new URLSearchParams({ name, mute: "1", port: String(PORT) })}`;
const AUTO_NAME_JS = `setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150);`;

function findChrome() {
  return [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
  ].find((p) => p && fs.existsSync(p));
}
const freePort = () =>
  new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

class Page {
  constructor(label, ws) {
    Object.assign(this, { label, ws, id: 0, pending: new Map(), errors: [] });
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Runtime.exceptionThrown") this.errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 30_000);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${this.label}: ${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${this.label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result?.value;
  }
  key(type, code) {
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };
    return this.send("Input.dispatchKeyEvent", { type, code, key: code.slice(3).toLowerCase(), windowsVirtualKeyCode: VK[code] });
  }
  async rightClick(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", buttons: 2, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", buttons: 0, clickCount: 1 });
  }
  async waitFor(what, expr, ms = BOOT_MS) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await this.eval(expr).catch(() => false)) return true;
      await sleep(150);
    }
    throw new Error(`${this.label}: รอไม่ครบเวลา: ${what}`);
  }
  async shot(name) {
    const r = await this.send("Page.captureScreenshot", { format: "jpeg", quality: 80 }).catch(() => undefined);
    if (r) fs.writeFileSync(path.join(OUT, `${name}-${this.label}.jpg`), Buffer.from(r.data, "base64"));
  }
}

const chromes = [];
async function launch(label) {
  const chrome = findChrome();
  if (!chrome) throw new Error("ไม่พบ Chrome");
  const debugPort = await freePort();
  const proc = spawn(chrome, [
    "--headless=new", "--no-proxy-server", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, `profile-${label}`)}`,
    `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank",
  ], { stdio: "ignore" });
  chromes.push(proc);
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => undefined);
  }
  if (!target) throw new Error(`เปิด Chrome ${label} ไม่ได้`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => (ws.addEventListener("open", res, { once: true }), ws.addEventListener("error", rej, { once: true })));
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  page.proc = proc;
  return page;
}

const READY = `globalThis.__upclass?.scene?.link?.status === "connected" && !document.querySelector("#arrival")`;
const ME = `(() => { const sc = globalThis.__upclass?.scene; const link = sc?.link; const sid = link?.sessionId; const st = link?.state;
  const p = sid ? st?.players?.get(sid) : undefined; const pr = globalThis.__upclass?.predicted?.();
  return { sid, status: link?.status, map: st?.mapId, hp: p?.hp, x: pr ? Math.round(pr.x) : undefined, y: pr ? Math.round(pr.y) : undefined, others: sc ? [...sc.others.keys()] : [] }; })()`;
const me = (page) => page.eval(ME);

async function enter(label, name) {
  const page = await launch(label);
  const t = Date.now();
  await page.send("Page.navigate", { url: gameUrl(name) });
  await page.waitFor("เข้าเกม", READY);
  log(`${label} เข้าเกมใน ${((Date.now() - t) / 1000).toFixed(1)} วินาที`);
  return page;
}
/** ปิด Chrome ทั้งตัวแบบไม่มี pagehide (เหมือนเน็ตหลุดหรือเครื่องดับ) */
function killChrome(page) {
  try {
    if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(page.proc.pid), "/T", "/F"], { stdio: "ignore" });
    else page.proc.kill("SIGKILL");
  } catch {}
}
/** รอจน fn() เป็นจริง คืนเวลาที่ใช้ (ms) หรือ -1 ถ้าไม่ทัน */
async function within(ms, fn) {
  const t = Date.now();
  while (Date.now() - t < ms) {
    if (await fn().catch(() => false)) return Date.now() - t;
    await sleep(100);
  }
  return -1;
}
const NAMES = { a: `ออกก${RUN}`, b: `ออกข${RUN}`, c: `ออกค${RUN}` };
const sees = (page, sid) => page.eval(`globalThis.__upclass.scene.others.has(${JSON.stringify(sid)})`);
const seat = (page, sid) => page.eval(`(() => { const p = globalThis.__upclass.scene.link.state.players.get(${JSON.stringify(sid)}); return p ? { disconnected: p.disconnected, pageClosed: p.pageClosed } : null; })()`);
const PARTY_A = `(() => { const m = globalThis.__upclass.party.debug().view?.members?.find((m) => m.name === ${JSON.stringify(NAMES.a)}); return m ? m.online : null; })()`;
const GATE_BELOW = { x: 6060, y: 700 };

/** คลิกขวาเดินไปใต้ประตูทุ่งพร้อมกันหลายคน */
async function walkToGate(pages) {
  const t = Date.now();
  for (let i = 0; i < 90; i++) {
    let left = 0;
    for (const page of pages) {
      const p = await me(page);
      if (p.map !== "town-01" || Math.hypot(p.x - GATE_BELOW.x, p.y - GATE_BELOW.y) < 40) continue;
      left++;
      // คลิกห่างตัวไม่เกิน 220 px ไปทางเป้า (ชิดขอบจอ = โดนมินิแมปและปุ่มมุมบนขวา ไม่ใช่พื้น)
      const s = await page.eval(`(() => { const u = globalThis.__upclass; const pr = u.predicted(); return { me: u.screenOf(pr.x, pr.y), to: u.screenOf(${GATE_BELOW.x}, ${GATE_BELOW.y}) }; })()`);
      const dx = s.to.x - s.me.x, dy = s.to.y - s.me.y, d = Math.hypot(dx, dy) || 1, r = Math.min(220, d);
      await page.rightClick(Math.round(s.me.x + (dx / d) * r), Math.round(s.me.y + (dy / d) * r));
    }
    if (!left) break;
    await sleep(800);
  }
  for (const page of pages) {
    const p = await me(page);
    log(`${page.label} อยู่ที่ (${p.x},${p.y}) แมพ ${p.map} หลังเดิน ${((Date.now() - t) / 1000).toFixed(1)} วินาที`);
  }
}

try {
  const A = await enter("a", NAMES.a);
  const B = await enter("b", NAMES.b);
  const C = await enter("c", NAMES.c);
  const sidA = (await me(A)).sid;
  const sidC = (await me(C)).sid;
  await within(15_000, async () => (await sees(B, sidA)) && (await sees(B, sidC)));

  // 0. ข ชวน ก เข้าปาร์ตี้ (ไว้ดูว่าปิดหน้าแล้วรายชื่อปาร์ตี้ขึ้นว่าไม่อยู่)
  await B.eval(`globalThis.__upclass.link.sendParty("invite", { requestId: "e2e-inv-${RUN}", targetName: ${JSON.stringify(NAMES.a)} })`);
  await within(10_000, () => A.eval("globalThis.__upclass.party.debug().invites.length > 0"));
  await A.eval(`(() => { const i = globalThis.__upclass.party.debug().invites[0]; return !!i && globalThis.__upclass.link.sendParty("answer", { requestId: "e2e-ans-${RUN}", inviteId: i.inviteId, accept: true, rulesVersion: i.rules.version }); })()`);
  await within(10_000, async () => (await B.eval(PARTY_A)) === true);
  const partyBefore = await B.eval(PARTY_A);
  const sawA = await sees(B, sidA);
  await B.shot("1-before");

  // 1. ในหมู่บ้าน ก ไปหน้าอื่น (pagehide → closingPage) · ข ไม่เห็น ก ภายใน 3 วินาที · ปาร์ตี้ขึ้นว่า ก ไม่อยู่
  await A.send("Page.navigate", { url: "about:blank" });
  const goneMs = await within(20_000, async () => !(await sees(B, sidA)));
  const awayMs = await within(5_000, async () => (await B.eval(PARTY_A)) === false);
  await B.shot("1-after");
  check("1. หมู่บ้าน: ก ปิดหน้า ข เห็นตัวหายเร็ว ปาร์ตี้ขึ้นว่าไม่อยู่", sawA && goneMs >= 0 && goneMs <= 3_000 && partyBefore === true && awayMs >= 0,
    `ข เห็น ก ก่อนออก ${sawA} · หายใน ${goneMs} ms (ต้อง ≤ 3000 · เดิม 30–90 วินาที) · ปาร์ตี้ ก ออนไลน์ก่อนปิด ${partyBefore} → ไม่อยู่ใน ${awayMs} ms`);

  // 2. ก เปิดเกมกลับมาในแท็บเดิมภายใน 30 วินาที → ข เห็น ก อีก ที่เดิม
  await A.send("Page.navigate", { url: gameUrl(NAMES.a) });
  await A.waitFor("ก กลับเข้าเกม", READY);
  const a2 = await me(A);
  const backMs = await within(10_000, () => sees(B, a2.sid));
  check("2. ก กลับมาภายใน 30 วินาที ข เห็นตัวอีก", backMs >= 0 && (await B.eval(PARTY_A)) === true,
    `รหัสห้อง ${a2.sid === sidA ? "เดิม (ต่อใหม่)" : "ใหม่ (รับช่วง)"} · ข เห็นใน ${backMs} ms · ปาร์ตี้ขึ้นออนไลน์`);

  // 3. เน็ตหลุดจริง (ปิด Chrome ของ ก ทั้งตัว ไม่มี pagehide) → ยังเห็นตัวจางรอต่อใหม่เหมือนเดิม
  killChrome(A);
  const dropMs = await within(15_000, async () => (await seat(B, a2.sid))?.disconnected === true);
  await sleep(3_000);
  const dropped = await seat(B, a2.sid);
  const stillSeen = await sees(B, a2.sid);
  await B.shot("3-dropped");
  check("3. เน็ตหลุด (ไม่มีข้อความปิดหน้า) ยังเห็นตัวจางเหมือนเดิม", dropMs >= 0 && stillSeen && dropped?.pageClosed === false && (await B.eval(PARTY_A)) === false,
    `รู้ว่าหลุดใน ${dropMs} ms · 3 วินาทีต่อมา ข ยังเห็น ก ${stillSeen} · หลุด ${dropped?.disconnected} ปิดหน้า ${dropped?.pageClosed} · ปาร์ตี้ขึ้นไม่อยู่`);

  // 4. ข รีโหลด: ตัวเดิม แมพเดิม ที่เดิม HP เดิม
  await B.key("keyDown", "KeyD");
  await sleep(600);
  await B.key("keyUp", "KeyD");
  await sleep(700);
  const b0 = await me(B);
  const reloadAt = Date.now();
  await B.send("Page.reload");
  await sleep(500);
  await B.waitFor("กลับเข้าเกมหลังรีโหลด", READY);
  await sleep(500);
  const b1 = await me(B);
  const off = Math.hypot(b1.x - b0.x, b1.y - b0.y);
  check("4. ข รีโหลดกลับมาที่เดิม", b1.sid === b0.sid && b1.map === b0.map && b1.hp === b0.hp && off <= 8,
    `รหัสห้อง ${b0.sid === b1.sid ? "เดิม" : "ใหม่"} · แมพ ${b0.map}→${b1.map} · HP ${b0.hp}→${b1.hp} · (${b0.x},${b0.y})→(${b1.x},${b1.y}) ห่าง ${off.toFixed(0)} px · ใช้ ${((Date.now() - reloadAt) / 1000).toFixed(1)} วินาที`);

  // 5. ข กับ ค เดินไปประตูทุ่ง · ค เข้าก่อน · ข กด W ค้างเข้าประตู ได้ตั๋วแล้วปล่อย W กด D ค้างขณะจอยังบัง
  await walkToGate([B, C]);
  await C.key("keyDown", "KeyW");
  await within(15_000, () => C.eval(`globalThis.__upclass.scene.link.state?.mapId === "meadow-01"`));
  await C.key("keyUp", "KeyW");
  const before = await B.eval("globalThis.__upclass.scene.transferLog.length");
  await B.key("keyDown", "KeyW");
  await within(15_000, () => B.eval(`globalThis.__upclass.scene.transferLog.length > ${before}`));
  await B.key("keyUp", "KeyW");
  await B.key("keyDown", "KeyD");
  const underCard = await B.eval("!!globalThis.__upclass.town.transferScreen()?.shown");
  await within(20_000, () => B.eval("globalThis.__upclass.scene.transferLog.at(-1)?.arrivedAt !== undefined"));
  await within(5_000, () => B.eval("!globalThis.__upclass.town.transferScreen()?.shown"));
  const arrived = await me(B);
  await sleep(1_000);
  const held = await me(B);
  await B.key("keyUp", "KeyD");
  const slid = Math.hypot(held.x - arrived.x, held.y - arrived.y);
  await sleep(200);
  await B.key("keyDown", "KeyD");
  await sleep(500);
  await B.key("keyUp", "KeyD");
  const fresh = await me(B);
  const moved = Math.hypot(fresh.x - held.x, fresh.y - held.y);
  check("5. กด D ใหม่ระหว่างจอเปลี่ยนแมพ ถึงทุ่งแล้วไม่ไหล", arrived.map === "meadow-01" && underCard && slid <= 2 && moved > 20,
    `แมพ ${arrived.map} · กด D ตอนจอยังบัง ${underCard} · ค้าง D 1 วินาทีหลังจอหาย ขยับ ${slid.toFixed(0)} px (ต้อง ≤ 2) · ปล่อยแล้วกด D ใหม่เดิน ${moved.toFixed(0)} px`);

  // 6. ในทุ่ง ค ไปหน้าอื่น → ข ไม่เห็น ค ภายใน 3 วินาที
  const c2 = await me(C);
  const sidC2 = c2.sid;
  const bMap = (await me(B)).map;
  const sawC = (await within(10_000, () => sees(B, sidC2))) >= 0;
  await B.shot("6-before");
  await C.send("Page.navigate", { url: "about:blank" });
  const goneC = await within(20_000, async () => !(await sees(B, sidC2)));
  await B.shot("6-after");
  check("6. ทุ่ง: ค ปิดหน้า ข เห็นตัวหายเร็ว", c2.map === "meadow-01" && bMap === "meadow-01" && sawC && goneC >= 0 && goneC <= 3_000, `แมพ ค ${c2.map} ข ${bMap} · ข เห็น ค ก่อนออก ${sawC} · หายใน ${goneC} ms`);

  // 8. (G18.31) ไอคอนแท็บ: หน้าเกมประกาศ <link rel=icon> และโหลดได้ (เบราว์เซอร์จึงไม่ขอ /favicon.ico แล้วได้ 404)
  const icon = await B.eval(`(async () => { const l = document.querySelector("link[rel=icon]"); if (!l) return { href: null }; const r = await fetch(l.href); return { href: l.getAttribute("href"), status: r.status, type: r.headers.get("content-type") }; })()`);
  check("8. ไอคอนแท็บโหลดได้", icon.status === 200 && /image/.test(icon.type ?? ""), `${icon.href} · ${icon.status} ${icon.type}`);

  const errors = [...A.errors, ...B.errors, ...C.errors];
  check("7. ไม่มี error ในหน้าเกม", errors.length === 0, errors.length ? errors.slice(0, 3).join(" | ") : "ไม่มี");
} catch (err) {
  check("สคริปต์ทำงานจบ", false, err.message);
} finally {
  for (const p of chromes) {
    try {
      if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(p.pid), "/T", "/F"], { stdio: "ignore" });
      else p.kill("SIGKILL");
    } catch {}
  }
  const pass = results.filter((r) => r.ok).length;
  log(`สรุป ผ่าน ${pass}/${results.length}`);
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
  process.exitCode = pass === 8 && results.length === 8 ? 0 : 1;
}
