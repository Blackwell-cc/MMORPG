// (G2.20 แชมป์ 28 ธ.ค. 2026) ลากสกิลออกจากแถบลัดด้วยเมาส์ในเบราว์เซอร์จริง · ผู้เล่นแจ้งว่าใช้ไม่ได้บน Microsoft Edge
//   node --import tsx tools/e2e/test-server.mts --port 2904 --save <ไฟล์ทิ้งได้> --playtest
//   node tools/e2e/drag-skill-out.mjs --client http://127.0.0.1:5291 --port 2904 --out <โฟลเดอร์> [--browser edge|chrome] [--size 1366x768]
// ตรวจ: ลากออก = ช่องว่าง · ลากไปช่องว่าง = ย้าย · ลากทับ = สลับ · โหลดหน้าใหม่แล้วไม่กลับมา · เบราว์เซอร์ไม่แย่งลากเอง · คลิกเฉย ๆ ไม่เอาออก
// ไม่ตรวจ: ท่าเมาส์ของ Edge เอง (ปุ่มขวาค้าง) เพราะเบราว์เซอร์ทดสอบไม่มีหน้าจอ
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5291").replace(/\/$/, ""), PORT = Number(opt("port", "2904")), OUT = path.resolve(opt("out", "drag-skill-out")), BROWSER = opt("browser", "edge");
const [W, H] = opt("size", "1366x768").split("x").map(Number);
if ([2567, 5173, 8097].includes(PORT)) { console.error("ห้ามใช้พอร์ตของเกมจริง"); process.exit(2); }
const EXE = {
  edge: ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe"],
  chrome: [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"],
}[BROWSER].find((p) => p && fs.existsSync(p));
if (!EXE) { console.error("ไม่พบเบราว์เซอร์", BROWSER); process.exit(2); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); });
async function waitFor(what, fn, ms = 60_000) { for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await fn().catch(() => undefined); if (v) return v; } throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`); }
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${name} · ${JSON.stringify(detail)}`); };

const debug = await freePort(), profile = path.join(OUT, `profile-${process.pid}`);
const proc = spawn(EXE, ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
  "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });
let failed;
try {
  const target = await waitFor(BROWSER, async () => (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === "page"));
  const ws = new WebSocket(target.webSocketDebuggerUrl), pending = new Map(), errors = [];
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let n = 0;
  ws.addEventListener("message", (m) => { const msg = JSON.parse(m.data); if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description?.slice(0, 300)); pending.get(msg.id)?.(msg); pending.delete(msg.id); });
  const send = (method, params = {}) => new Promise((ok, no) => { const i = ++n; pending.set(i, (m) => (m.error ? no(new Error(m.error.message)) : ok(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  const run = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result?.value; };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `globalThis.__ev = []; for (const t of ["dragstart","pointercancel","selectstart","blur"]) window.addEventListener(t, (e) => __ev.push(t + (e.defaultPrevented ? ":stopped" : "")), false);` });
  // หน้าสร้างตัวละครของตัวทดสอบ: กดยืนยันชื่อให้เอง (แบบเดียวกับ skills.mjs)
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (n && n.flow.phase === "editing") n.submit(); } catch {} }, 150);` });
  const slot = `dr${String(Date.now()).slice(-6)}`, url = `${CLIENT}/?${new URLSearchParams({ mute: "1", map: "meadow-01", slot, name: `ลาก${slot.slice(-4)}`, port: String(PORT) })}`;
  const enter = async () => { await send("Page.navigate", { url }); await waitFor("เข้าทุ่ง", () => run(`(() => { const v = globalThis.__upclass?.view(); return v?.status === "connected" && v.players.some((p) => p.self) && !!document.querySelector('.ahud-hit[data-key="1"]'); })()`), 120_000); 
    // แถบลัดต้องอยู่บนสุดจริง ไม่มีหน้าอื่นบัง
    await waitFor("แถบลัดกดได้", () => run(`(() => { const b = document.querySelector('.ahud-hit[data-key="1"]'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b; })()`), 60_000); await sleep(2500); };
  await enter();
  console.log((await send("Browser.getVersion")).product, (await run("navigator.userAgent")).match(/Edg\/[\d.]+/)?.[0] ?? "");

  const SKILLS = ["warrior.skill1", "warrior.thrust", "warrior.bash"];
  await run(`__upclass.growth().requestLearn(${JSON.stringify(Object.fromEntries(SKILLS.map((s) => [s, 1])))})`);
  await waitFor("เรียนสกิล", () => run(`${JSON.stringify(SKILLS)}.every((s) => (__upclass.hotbar.ranks()[s] ?? 0) >= 1)`), 15_000);
  await run(`${JSON.stringify(SKILLS)}.map((s, i) => __upclass.hotbar.place(String(i + 1), s))`);
  await sleep(500);
  const bar = () => run(`(() => { const s = __upclass.hotbar.slots?.() ?? {}; return s; })()`);
  const read = async () => { const b = await bar(); const of = (k) => { const v = Array.isArray(b) ? b.find((x) => String(x?.key) === k) : b[k]; return (v?.skillId ?? v?.id ?? (typeof v === "string" ? v : "")) || ""; }; return Object.fromEntries(["1", "2", "3", "4", "5"].map((k) => [k, of(k)])); };
  const at = (k) => run(`(() => { const r = document.querySelector('.ahud-hit[data-key="${k}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  const mouse = (type, p, extra = {}) => send("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, ...extra });
  const shot = async (f) => fs.writeFileSync(path.join(OUT, f), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  async function drag(from, to, file) {
    await run("__ev.length = 0; true");
    await mouse("mouseMoved", from); await sleep(120);
    await mouse("mousePressed", from, { button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= 14; i++) { await mouse("mouseMoved", { x: from.x + ((to.x - from.x) * i) / 14, y: from.y + ((to.y - from.y) * i) / 14 }, { button: "left", buttons: 1 }); await sleep(16); }
    const ghost = await run(`!!document.querySelector(".hotbar-drag-ghost")`);
    if (file) await shot(file);
    await mouse("mouseReleased", to, { button: "left", clickCount: 1 });
    await sleep(350);
    return { ghost, events: await run("__ev.slice()"), left: await run(`document.querySelectorAll(".hotbar-drag-ghost").length`) };
  }
  const start = await read();
  check("เริ่มมีสกิลช่อง 1 2 3", SKILLS.every((s, i) => start[i + 1] === s), start);
  await shot(`${BROWSER}-1-start.png`);
  const out = await drag(await at("1"), { x: W / 2, y: H / 2 }, `${BROWSER}-2-dragging.png`), afterOut = await read();
  check("ลากช่อง 1 ออกไปกลางจอ = ช่องว่าง", out.ghost && !afterOut["1"] && afterOut["2"] === SKILLS[1], { ...out, ...afterOut });
  check("เบราว์เซอร์ไม่แย่งลากเอง", !out.events.some((e) => e === "dragstart" || e === "pointercancel") && out.left === 0, out.events);
  await shot(`${BROWSER}-3-after.png`);
  const move = await drag(await at("2"), await at("5")), afterMove = await read();
  check("ลากช่อง 2 ไปช่อง 5 ที่ว่าง = ย้าย", !afterMove["2"] && afterMove["5"] === SKILLS[1], { ...move, ...afterMove });
  await drag(await at("3"), await at("5")); const swapped = await read();
  check("ลากช่อง 3 ทับช่อง 5 = สลับ", swapped["5"] === SKILLS[2] && swapped["3"] === SKILLS[1], swapped);
  const p5 = await at("5"); await mouse("mousePressed", p5, { button: "left", buttons: 1, clickCount: 1 }); await mouse("mouseReleased", p5, { button: "left", clickCount: 1 }); await sleep(400);
  const clicked = await read(); check("คลิกเฉย ๆ ไม่เอาออก", clicked["5"] === SKILLS[2], clicked);
  await sleep(800); await enter(); const again = await read();
  check("เปิดหน้าใหม่แล้วแถบลัดเหมือนเดิม ท่าที่เอาออกไม่กลับมา", !again["1"] && again["3"] === SKILLS[1] && again["5"] === SKILLS[2], again);
  check("ไม่มีข้อผิดพลาดในหน้าเว็บ", errors.length === 0, errors);
  await send("Browser.close").catch(() => undefined);
} catch (e) { failed = e; console.log("หยุดกลางทาง:", e.message); } finally {
  await sleep(500); if (proc.exitCode === null) proc.kill();
  await sleep(300); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
fs.writeFileSync(path.join(OUT, `${BROWSER}-results.json`), JSON.stringify(results, null, 1));
console.log(`ผ่าน ${results.filter((r) => r.ok).length}/${results.length}`);
process.exit(failed || results.some((r) => !r.ok) ? 1 : 0);
