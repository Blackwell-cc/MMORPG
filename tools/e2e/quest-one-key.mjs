// (G10.79 · แชมป์ ทีม E 30 ธ.ค. 2026) กดปุ่ม E ปุ่มเดียวทำเควส ตั้งแต่เควสแรกของตัวละครใหม่จนส่งเควสหลักตอนแรก
//
//   UPCLASS_TUTORIAL=1 node --import tsx tools/e2e/test-server.mts --port 2801 --save <ไฟล์ทิ้งได้.sqlite>
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5301 --strictPort --host 127.0.0.1
//   node tools/e2e/quest-one-key.mjs --client http://127.0.0.1:5301 --port 2801 --out <โฟลเดอร์> [--mash] [--touch] [--wait] [--until tutorial|main-return-02]
// ไม่ใส่ --mash = กด E เฉพาะตอนที่กดแล้วมีผล (นับจำนวนที่ต้องกดจริง) · --mash = กดรัวทุก 160 ms ไม่ดูอะไรเลย (หาการกดเกิน)
// --touch = จอมือถือ 393x676 แตะปุ่มที่ใช้แทน E แทนคีย์บอร์ด
// สิ่งที่ไม่ใช่ E: ตั้งชื่อครั้งแรก · ปุ่ม Z เปิด AUTO ตอนถึงจุดล่า (ทีม D ทำให้เปิดเองใน G12.31) · ขายเยลลี่ 1 ชิ้นในร้านโทบี้
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · ห้ามพอร์ตของเกมจริงและของเจ้าของ
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5301").replace(/\/$/, ""), PORT = Number(opt("port", "2801"));
const MASH = args.includes("--mash"), TOUCH = args.includes("--touch"), UNTIL = opt("until", "main-return-02");
const [W, H] = opt("size", TOUCH ? "393x676" : "1366x768").split("x").map(Number);
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-one-key-${Date.now()}`)));
const LOCK = opt("lock", "D:/upclass-tmp/browser.lock"), LIMIT = Number(opt("minutes", "12")) * 60_000;
if ([2567, 5173, 8080, 8096, 8097].some((p) => p === PORT || p === Number(new URL(CLIENT).port))) { console.error("ห้ามใช้พอร์ตของเจ้าของหรือเกมจริง"); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now(), log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
const freePort = () => new Promise((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
if (!grab()) {
  console.log("ทีมอื่นใช้เบราว์เซอร์อยู่:", LOCK);
  if (!args.includes("--wait")) process.exit(8);
  while (!grab()) await sleep(300);
}
fs.writeFileSync(path.join(LOCK, "who"), `team E quest-one-key ${new Date().toISOString()}`);

let proc, page, errors = [];
async function launch() {
  const exe = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
  const debug = await freePort();
  proc = spawn(exe, ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(OUT, "profile")}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check",
    "--no-proxy-server", "--mute-audio", "--hide-scrollbars", ...(process.platform === "win32" ? ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] : []),
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 100 && !target; i++) { await sleep(200); target = await fetch(`http://127.0.0.1:${debug}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page"), () => undefined); }
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map();
  await new Promise((r, j) => (ws.addEventListener("open", r, { once: true }), ws.addEventListener("error", j, { once: true })));
  let id = 0;
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id, timer = setTimeout(() => (waiting.delete(i), reject(new Error(`${method} ไม่ตอบ`))), 30_000);
    waiting.set(i, (msg) => (clearTimeout(timer), msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: TOUCH });
  if (TOUCH) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  page = { send,
    async eval(expression) { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result?.value; },
    async shot(name) { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 }); fs.writeFileSync(path.join(OUT, `${name}-${W}x${H}.jpg`), Buffer.from(data, "base64")); },
    async tap(x, y) {
      if (TOUCH) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(45); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", buttons: type === "mousePressed" ? 1 : 0, clickCount: type === "mouseMoved" ? 0 : 1 });
    },
    async key(code, key, vk) { const k = { code, key, windowsVirtualKeyCode: vk }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...k }); await sleep(30); await send("Input.dispatchKeyEvent", { type: "keyUp", ...k }); },
  };
}
async function until(what, fn, ms = 60_000, every = 200) { for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) { const v = await fn().catch(() => undefined); if (v) return v; } throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`); }
const box = (selector) => page.eval(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(selector)})) { const r = e.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(e).visibility !== "hidden") return { x: r.left + r.width / 2, y: r.top + r.height / 2, text: e.textContent.trim() }; } return null; })()`);

/** สถานะที่ผู้เล่นเห็นตอนนี้ · act = E ทำอะไรถ้ากดเดี๋ยวนี้ (อ่านจากกติกาเดียวกับเกม) */
const STATE = `(() => { const s = __upclass.scene, t = s.tutorial, m = s.mainQuest, v = m?.view, d = s.talk?.read?.(), card = document.querySelector("dialog.quest-offer[open]"), p = __upclass.predicted();
  const talk = s.talk?.isOpen ? s.talk.step : undefined;
  return { map: s.mapId, step: t?.flow.event?.step, p: t?.flow.event?.progress, quest: v && v.questId, status: v?.status, obj: v?.objective && v.objective.key + " " + v.objective.progress + "/" + v.objective.goal,
    talk: s.talk?.isOpen ? d?.npcId + " " + ((d?.index ?? 0) + 1) + "/" + d?.count : undefined, card: !!card, walking: s.questNav.active, auto: s.auto.active, shop: s.shop?.npcId, alive: s.selfPose.kind === "alive",
    act: card ? "card" : talk ? (talk.kind === "act" ? "act:" + talk.action.label : talk.kind) : s.questKeyAct(), sent: (t?.log ?? []).filter((e) => e.kind === "send").length, loading: !!s.arrival || s.transferTo !== undefined,
    x: Math.round(p?.x ?? 0), y: Math.round(p?.y ?? 0) }; })()`;
/** กดแล้วมีผลไหม */
const useful = (a) => a === "card" || a === "next" || a === "quest" || a === "talk" || a === "go" || String(a).startsWith("act:");
/** จอสัมผัส: ปุ่มที่ใช้แทน E ตอนนี้ */
const touchTarget = async (act) => (await box("dialog.quest-offer[open] .qo-accept")) ?? (await box(".tdlg-act:not([hidden])")) ?? (act === "next" ? await box(".tdlg-next:not([hidden])") : null)
  ?? (await box("[data-touch=talk]:not([hidden])")) ?? (await box("[data-touch=go]:not([hidden])"));

const trail = [], marks = {};
let presses = 0, wasted = 0, others = [], failed;
try {
  await launch();
  const run = String(Date.now()).slice(-6);
  await page.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: `ok${run}`, name: `กดอี${run.slice(-3)}`, port: String(PORT), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => page.eval("globalThis.__upclass?.view()?.status === 'connected'"), 420_000, 400);
  const named = await until("หน้าตั้งชื่อ", () => box(".nm-submit"), 25_000).catch(() => null);
  if (named) { await sleep(500); const at = await box(".nm-submit"); await page.tap(at.x, at.y); others.push("ตั้งชื่อ"); }
  await until("บทสอนขั้นแรก", () => page.eval("__upclass.tutorial()?.flow.event?.step === 'join-guild' && !__upclass.scene.arrival"), 90_000);
  await sleep(1500);
  await page.shot("01-start");
  let last = "", autoAt = 0, stuckAt = Date.now(), n = 1;
  for (const end = Date.now() + LIMIT; Date.now() < end;) {
    const s = await page.eval(STATE);
    const { x, y, ...rest } = s, now = JSON.stringify(rest);
    if (now !== last) {
      last = now; stuckAt = Date.now();
      trail.push({ t: Date.now() - T0, presses, ...s });
      log(String(presses).padStart(3), "E ·", [s.map, s.step !== "done" && `บทสอน ${s.step} ${s.p ?? ""}`, `${s.quest} ${s.status} ${s.obj ?? ""}`, s.talk && `คุย ${s.talk}`, s.card && "การ์ดเควส", s.walking && "กำลังนำทาง", s.auto && "AUTO", s.shop && `ร้าน ${s.shop}`, `E=${s.act}`].filter(Boolean).join(" · "));
      if (s.act === "act:ไปต่อ" && !marks.go) { marks.go = presses; await page.shot("02-go-on"); }
      if (s.act === "go" && !marks.field) { marks.field = presses; await page.shot("03-go-button"); }
      if (s.step === "hunt-slime" && s.walking && !marks.walk) { marks.walk = presses; }
      if (s.step === "done" && marks.tutorial === undefined) { marks.tutorial = presses; await page.shot("04-first-quest-done"); }
      if (s.step === "done" && s.quest === "main-return-02" && s.status !== "locked") marks["เควสหลัก " + s.status] ??= presses;
    }
    if (UNTIL === "tutorial" ? s.step === "done" : s.quest !== undefined && s.quest !== UNTIL && s.step === "done" && s.quest > UNTIL) { marks.end = presses; await sleep(800); await page.shot("05-end"); break; }
    // ไม่ใช่ปุ่ม E: เปิด AUTO ที่จุดล่า · ขายเยลลี่ 1 ชิ้น
    const hunting = !s.talk && !s.card && !s.walking && !s.loading && s.alive && (s.step === "hunt-slime" || s.step === "collect-loot" || (s.step === "done" && s.status === "active" && s.obj?.startsWith("hunt")));
    if (hunting && !s.auto && s.map !== "town-01" && s.act !== "go" && Date.now() - autoAt > 4000) { autoAt = Date.now(); await page.key("KeyZ", "z", 90); others.push(`Z ${s.step === "done" ? s.quest : s.step}`); await sleep(300); continue; }
    if (hunting && !s.auto && s.step !== "done" && s.map !== "town-01" && Date.now() - autoAt > 4000) { autoAt = Date.now(); await page.key("KeyZ", "z", 90); others.push(`Z ${s.step}`); await sleep(300); continue; }
    if (s.step === "sell-loot" && s.shop === "town-buyer" && !others.includes("ขายเยลลี่")) { others.push("ขายเยลลี่"); await sleep(500); await page.shot("06-shop"); await page.eval(`__upclass.town.sell("mat.slime-jelly", 1, "ok-${run}")`); await sleep(400); continue; }
    // มือถือ: หน้าร้านเต็มจอไม่มีปุ่มเล่น ผู้เล่นปิดร้านเองก่อน
    if (TOUCH && s.shop && s.step !== "sell-loot") { const x = await box(".d2-close"); if (x) { others.push("แตะปิดร้าน"); await page.tap(x.x, x.y); await sleep(500); continue; } }
    if (MASH || useful(s.act)) {
      if (!useful(s.act)) wasted++;
      if (TOUCH) { const b = await touchTarget(s.act); if (b) { presses++; await page.tap(b.x, b.y); } }
      else { presses++; await page.key("KeyE", "e", 69); }
      await sleep(MASH ? 110 : 260);
    } else await sleep(120);
    if (Date.now() - stuckAt > 150_000) { await page.shot("99-stuck"); throw new Error("ค้างเกิน 150 วินาที " + JSON.stringify(s)); }
  }
  if (marks.end === undefined) { await page.shot("99-timeout"); throw new Error("หมดเวลา"); }
} catch (e) { failed = e; await page?.shot("99-failed").catch(() => {}); }
finally {
  // กำลังเดินแล้วหยุดก่อนถึงเพราะ E = มีการเดินที่จบด้วย "dialog" หรือถูกแทนที่
  const audit = page ? await page.eval(`(() => ({ walks: (__upclass.autoWalk.log ?? []).slice(-60), stops: (__upclass.scene.clickMove.log ?? []).slice(-60).map((r) => r.stop), tutorial: (__upclass.tutorial()?.log ?? []).filter((e) => e.kind === "send" || e.kind === "resend").map((e) => e.step + ":" + e.requestId) }))()`).catch(() => undefined) : undefined;
  fs.writeFileSync(path.join(OUT, "result.json"), JSON.stringify({ mash: MASH, touch: TOUCH, size: [W, H], presses, wasted, marks, others, errors, audit, trail, failed: failed?.message }, null, 1));
  await page?.send("Browser.close").catch(() => {});
  await sleep(1500);
  if (proc && proc.exitCode === null) proc.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
}
// กด E แล้วการนำทางต้องเดินจนถึง ไม่มีใครมายกเลิกกลางทาง
const cut = (JSON.parse(fs.readFileSync(path.join(OUT, "result.json"), "utf8")).audit?.walks ?? []).filter((w) => w.end !== "arrived");
if (cut.length && !failed) failed = new Error(`การนำทางหยุดก่อนถึง ${cut.length} ครั้ง ${JSON.stringify(cut[0])}`);
log(failed ? `ไม่ผ่าน · ${failed.message}` : "ผ่าน", "· กด E", presses, "ครั้ง (ไม่มีผล", wasted + ")", JSON.stringify(marks), "· อย่างอื่น:", others.join(", "), "· error หน้าเว็บ", errors.length, errors.slice(0, 3));
process.exit(failed || errors.length ? 1 : 0);
