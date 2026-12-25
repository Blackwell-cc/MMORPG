// (G18.10 G12.13 แชมป์ 23 ธ.ค.) โหมดทดลองเล่น + AUTO ของ Archer/Mage ในเบราว์เซอร์จริง
//   node --import tsx tools/e2e/test-server.mts --port 2735 --save <ไฟล์ทิ้งได้> --playtest
//   node tools/e2e/p1-playtest.mjs --client http://localhost:5231 --port 2735 --out <โฟลเดอร์>
// Chrome ไม่มีหน้าจอ 1 ตัว เงียบ (--mute-audio และ ?mute=1) · ตัวละครใหม่ทุกรอบ (slot ไม่ซ้ำ)
// p1. Warrior ใหม่: Job Lv 10 แต้มสกิล 14 (G5.92: 5 ตอนได้อาชีพ + 9 ตาม Job Lv) ของตั้งต้นครบ (ยา HP เล็ก 20 กลาง 10 ยา MP กลาง 10 เหรียญ 1000 ชุดนักเดินทาง 4 ชิ้น)
// p2. รีโหลด: ของไม่เพิ่ม (ได้ครั้งเดียว) Job Lv เดิม
// p3. Warrior ลงแต้ม 5 ท่า (แทง กระแทกโล่ ผ่าหนัก ตั้งโล่ คำราม) ระดับ 1 เซิร์ฟเวอร์ยืนยัน
// p4. Archer ใหม่: Job Lv 10 ของครบ · เรียนศรผ่าแนว · AUTO ติ๊กแค่ศรผ่าแนว → ยิงศรผ่าแนวจริง ไม่ใช้ท่าที่ไม่ได้ติ๊ก
// p5. Mage ใหม่: เรียน Fire Ball II และ Meteor Shower (ท่าขั้นสูง) · AUTO ติ๊กสองท่านี้ → ร่ายทั้งสอง ไม่ใช้ท่าที่ไม่ได้เรียน
// p6. หน้าต่าง AUTO ของ Archer/Mage แสดงภาพสกิล (ไม่ใช่ชื่อสั้น)
// p7. Mage ถือดาบนักเดินทาง: AUTO หยุดเอง (ต้องใช้คทา)
// p8. ไม่มี error ในหน้าเกม
// --archer-runs N (G12.13 แชมป์): ทำแค่ p4 N รอบ ตัวละครใหม่ทุกรอบ · จบรอบเมื่อยิงครบ 3 นัดหรือ AUTO หยุด (หรือ 25 วินาที)
//   บันทึกจุดเริ่ม ข้อความแจ้งทุกข้อตั้งแต่กดเริ่ม เวลาและเหตุผลที่หยุด (พร้อมจุดที่เรียก stop) ลง archer-runs.json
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
const OUT = path.resolve(opt("out", "p1-playtest-out"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
// --quick: เฉพาะ p1 และ p8 (ใช้กับคำสั่งจริง npm run playtest ที่เปิดได้ไม่เกิน 3 นาที)
const QUICK = process.argv.includes("--quick");
// --params "play=warrior": ค่าเพิ่มในลิงก์ของ Warrior (npm run playtest เปิดหน้าเลือกอาชีพเมื่อไม่ระบุอาชีพ)
const EXTRA = Object.fromEntries(new URLSearchParams(opt("params", "")));
const ARCHER_RUNS = Number(opt("archer-runs", "0"));
// --archer-hunt SEC: Archer ใหม่ล่ากับ AUTO นาน SEC วินาทีในทุ่ง (มอนหนาแน่น) · ดูว่าล่าต่อเนื่อง ไม่หยุดเอง และเก็บของได้
const ARCHER_HUNT = Number(opt("archer-hunt", "0"));
// (G12.16) กรณีบังคับยิงข้ามลำธาร (ใช้คู่กับ test-server --meadow-spawn จาก tools/e2e/across-water-plan.mts):
//   --hunt-only <ชนิดมอน> ติ๊กเฉพาะชนิดนี้ · --hunt-radius <เมตร> รัศมี AUTO · --expect-skip <รหัสมอน> ตรวจว่า AUTO ยิงตัวนี้ข้ามน้ำ
//   เลือด+โล่ไม่ลดใหม่ราว 8 วินาที แล้วข้าม ไปตัวอื่นหรือพัก "ไม่มีเป้า" โดย AUTO ไม่ปิดตัวเอง · ตัวนั้นตาย = เซิร์ฟเวอร์ไม่กันการยิงข้ามน้ำ (รายงานเป็นผล)
const HUNT_ONLY = opt("hunt-only", "");
const HUNT_RADIUS = Number(opt("hunt-radius", "0"));
const EXPECT_SKIP = opt("expect-skip", "");
// (G12.17) --expect-kill <id>: AUTO ต้องฆ่าตัวนี้ได้ (ไม่เดินข้ามน้ำกลับวงตอนมันยังสู้อยู่ จนเซิร์ฟเวอร์คืนเลือดเต็ม) แล้วค่อยเดินกลับวง
const EXPECT_KILL = opt("expect-kill", "");
// (G12.17) --hunt-class archer|warrior|mage: อาชีพที่ใช้ในรอบ --archer-hunt (ค่าเริ่ม archer)
const HUNT_CLASS = opt("hunt-class", "archer");
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s] ${s}`);
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${name} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
};
const RUN = String(Date.now()).slice(-6);
const AUTO_NAME_JS = `setInterval(() => { try { const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10)); n.submit(); } catch {} }, 150);`;
const START = { "potion.hp-s": 20, "potion.hp-m": 10, "potion.mp-m": 10, "currency.coin": 1000,
  "weapon.traveler-sword": 1, "offhand.traveler-shield": 1, "top.traveler-outfit": 1, "bottom.traveler-pants": 1 };

function findChrome() {
  return [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((p) => p && fs.existsSync(p));
}
const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.on("error", reject);
  srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
});

let proc, ws, id = 0;
const pending = new Map();
const errors = [];
async function launch() {
  const debugPort = await freePort();
  proc = spawn(findChrome(), ["--headless=new", "--no-proxy-server", `--remote-debugging-port=${debugPort}`, `--user-data-dir=${path.join(OUT, "profile")}`,
    `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === "page")).catch(() => undefined);
  }
  if (!target) throw new Error("เปิด Chrome ไม่ได้");
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => (ws.addEventListener("open", res, { once: true }), ws.addEventListener("error", rej, { once: true })));
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
}
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const i = ++id;
    const timer = setTimeout(() => (pending.delete(i), reject(new Error(`${method} ไม่ตอบ`))), 30_000);
    pending.set(i, (msg) => { clearTimeout(timer); msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result); });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
}
async function ev(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result?.value;
}
async function waitFor(what, fn, ms = 60_000, every = 200) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    await sleep(every);
  }
  throw new Error(`รอไม่ครบเวลา: ${what}`);
}
async function shot(name) {
  const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 }).catch(() => undefined);
  if (r) fs.writeFileSync(path.join(OUT, `${name}.jpg`), Buffer.from(r.data, "base64"));
}

const READY = `(() => { const v = globalThis.__upclass?.view?.(); return v?.status === "connected" && v.mapId === "meadow-01" && v.players.some((p) => p.self)
  && globalThis.__upclass.naming?.()?.open !== true && !!globalThis.__upclass.scene.hud.growth; })()`;
async function enter(label, extra = {}) {
  const q = new URLSearchParams({ mute: "1", port: String(PORT), slot: `p1${label}${RUN}`, name: `P1${label}${RUN.slice(-3)}`, ...extra });
  await send("Page.navigate", { url: `${CLIENT}/?${q}` });
  await waitFor(`${label} เข้าเกม`, () => ev(READY), 120_000, 300);
  // (G9.77) จอโหลดแมพบังและไม่รับปุ่มจนภาพพร้อม: รอให้หายก่อน
  await waitFor(`${label} จอโหลดแมพหาย`, () => ev('document.querySelector(".map-cover:not([hidden])") === null'), 60_000, 300);
  await ev(`(() => { const log = __upclass.swings; if (log.__p1) return true; log.__p1 = []; const push = log.push.bind(log);
    log.push = (...e) => { for (const s of e) if (s.own && s.moveId) log.__p1.push(s.moveId); return push(...e); }; return true; })()`);
  // ข้อความแจ้งบนจอ (เหตุผลที่ AUTO หยุด ผลสวมอุปกรณ์)
  await ev(`(() => { const h = __upclass.scene.hud; if (h.__p1) return true; h.__p1 = []; h.__p1t = []; const n = h.notice.bind(h); h.notice = (m, k) => { h.__p1.push(String(m)); h.__p1t.push({ t: Math.round(performance.now()), m: String(m) }); return n(m, k); }; return true; })()`);
  await sleep(1500);
}
const status = () => ev(`(() => { const s = __upclass.scene; const bag = {}; for (const st of __upclass.town.bagStacks()) bag[st.itemTypeId] = (bag[st.itemTypeId] ?? 0) + st.qty;
  return { jobLevel: s.hud.growth?.jobLevel, skillPoints: s.hud.points?.skillPoints, mp: s.knownMp, ranks: s.knownSkillRanks ?? {}, bag }; })()`);
const startMatches = (bag) => Object.entries(START).every(([k, v]) => bag[k] === v);
async function learn(ranks) {
  const before = await ev("__upclass.growth().log.length");
  const sent = await ev(`__upclass.growth().requestLearn(${JSON.stringify(ranks)})`);
  if (!sent) return { ok: false, reason: "not-sent" };
  return waitFor("ผลลงแต้มสกิล", async () => (await ev(`__upclass.growth().log.slice(${before})`))?.find((l) => l.kind === "skills"), 10_000);
}
const ownSkills = () => ev("__upclass.swings.__p1 ?? []");
const notices = () => ev("(__upclass.scene.hud.__p1 ?? []).slice(-8)");
const autoOn = () => ev("__upclass.scene.auto.active");
/** เปิดหน้าต่าง AUTO ติ๊กเฉพาะช่องที่ให้ (ช่องอื่นไม่ติ๊ก) อ่านหน้าช่อง แล้วกดเริ่ม */
async function startAuto(keys, label) {
  await ev(`document.querySelector('[data-hunt="settings"]')?.click()`);
  await waitFor("หน้า AUTO เปิด", () => ev(`!!document.querySelector("dialog.auto-window")?.open`), 10_000);
  const faces = await ev(`(() => { const d = document.querySelector("dialog.auto-window"); const want = ${JSON.stringify(keys)};
    const out = [];
    for (const lab of d.querySelectorAll(".au-bar label")) {
      const key = lab.querySelector("b")?.textContent; const box = lab.querySelector("input");
      const face = lab.querySelector("span");
      out.push({ key, skill: lab.title || null, art: !!face?.querySelector(".au-skill-art"), label: face?.classList.contains("au-label") ? face.textContent : null, box: !!box });
      if (box) { const on = want.includes(key); if (box.checked !== on) { box.checked = on; box.dispatchEvent(new Event("change")); } }
    }
    for (const b of d.querySelectorAll(".au-targets button")) if (b.getAttribute("aria-pressed") !== "true") b.click();
    return out; })()`);
  if (HUNT_ONLY) {
    // ปุ่มเป้าอาจรวมหลายชนิด: ปิดทุกปุ่ม แล้วลองเปิดทีละปุ่ม เก็บปุ่มที่ทำให้ค่าที่ AUTO ใช้ (มีผลทันที G12.15) เป็นชนิดนี้ชนิดเดียว
    const only = await ev(`(() => { const bs = [...document.querySelectorAll("dialog.auto-window .au-targets button")];
      for (const b of bs) if (b.getAttribute("aria-pressed") === "true") b.click();
      for (const b of bs) { b.click(); const t = __upclass.scene.auto.config.targets; if (t.length === 1 && t[0] === ${JSON.stringify(HUNT_ONLY)}) return t; b.click(); }
      return __upclass.scene.auto.config.targets; })()`);
    log(`ติ๊กเฉพาะ ${HUNT_ONLY}: AUTO ใช้ ${JSON.stringify(only)}`);
    if (only.length !== 1 || only[0] !== HUNT_ONLY) throw new Error(`ติ๊กเฉพาะ ${HUNT_ONLY} ไม่ได้ (${JSON.stringify(only)})`);
  }
  if (HUNT_RADIUS) {
    await ev(`document.querySelector(".auto-window .au-more")?.click()`);
    await sleep(200);
    await ev(`(() => { const r = document.querySelector('dialog.auto-window input[name="radius"]'); r.value = "${HUNT_RADIUS}"; r.dispatchEvent(new Event("input")); return true; })()`);
    await sleep(200);
    const radius = await ev("__upclass.scene.auto.config.radius");
    log(`รัศมี AUTO: ${radius} ม.`);
    if (radius !== HUNT_RADIUS) throw new Error(`ตั้งรัศมี ${HUNT_RADIUS} ไม่ได้ (${radius})`);
    await ev(`document.querySelector(".auto-window .au-back")?.click()`);
  }
  await sleep(600);
  await shot(`auto-window-${label}-${W}`);
  await ev(`document.querySelector(".auto-window .au-go")?.click()`);
  await waitFor("AUTO เริ่ม", autoOn, 8_000);
  return faces;
}
/** หนึ่งรอบของ --archer-runs: Archer ใหม่ เรียนศรผ่าแนว วางช่อง 1 เปิด AUTO แล้วดูจนยิงครบ 3 นัด หรือ AUTO หยุด */
async function archerRun(i) {
  const tag = `a${i}r`;
  await enter(tag, { archer: "1" });
  const learned = await learn({ "archer.volley": 2, "archer.pierce": 1 }).catch((e) => ({ ok: false, reason: e.message }));
  await sleep(500);
  await ev(`__upclass.hotbar.place("1", "archer.pierce")`);
  // จับทุกครั้งที่ AUTO ถูกสั่งหยุดขณะทำงาน: เหตุผล เวลา จุดที่เรียก และสภาพตัวละคร/การเชื่อมต่อ
  await ev(`(() => { const a = __upclass.scene.auto; if (a.__p1) return true; a.__p1 = []; const stop = a.stop.bind(a);
    a.stop = (reason) => { if (a.active) { const v = __upclass.view(); const me = v?.players?.find((p) => p.self);
      a.__p1.push({ t: Math.round(performance.now()), reason, status: v?.status, mapId: v?.mapId, hidden: document.hidden, me: me ? { x: Math.round(me.x), y: Math.round(me.y), hp: me.hp } : null,
        from: String(new Error().stack).split("\\n").slice(2, 6).map((l) => l.trim().replace(/\\(.*\\/([^/]+?)(\\?[^:]*)?:(\\d+):\\d+\\)/, "($1:$3)")) }); }
      return stop(reason); }; return true; })()`);
  const start = await ev(`(() => { const me = __upclass.view()?.players?.find((p) => p.self); return me ? { x: Math.round(me.x), y: Math.round(me.y) } : null; })()`);
  const t0 = await ev("Math.round(performance.now())");
  let end = "timeout", startError;
  try { await startAuto(["1"], i === 1 ? "archer-runs" : `archer-runs-${i}`); } catch (e) { end = "no-start"; startError = e.message; }
  const until = Date.now() + 25_000;
  while (end === "timeout" && Date.now() < until) {
    if ((await ownSkills()).length >= 3) end = "shots";
    else if (!(await autoOn())) end = "stop";
    else await sleep(200);
  }
  const used = (await ownSkills()).reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  const stopRec = (await ev("__upclass.scene.auto.__p1 ?? []"))[0];
  if (end === "stop") await shot(`archer-run-${i}-stop`);
  await stopAuto();
  const all = await ev("__upclass.scene.hud.__p1t ?? []");
  const row = { run: i, end, start, learned: learned?.ok ?? learned, used, afterStartMs: Date.now() - (until - 25_000),
    notices: all.filter((n) => n.t >= t0).map((n) => ({ afterMs: n.t - t0, text: n.m })),
    stop: stopRec ? { ...stopRec, afterMs: stopRec.t - t0 } : undefined, ...(startError ? { startError } : {}) };
  log(`รอบ ${i}: ${end} · เริ่ม ${JSON.stringify(start)} · ยิง ${JSON.stringify(used)}${row.stop ? ` · หยุด ${row.stop.afterMs} ms "${row.stop.reason}" จาก ${row.stop.from?.[0] ?? "?"}` : ""}`);
  return row;
}
async function stopAuto() {
  if (await autoOn()) await ev(`document.querySelector('[data-hunt="toggle"]')?.click()`);
  await sleep(500);
}

let code = 1;
try {
  await launch();
  if (ARCHER_HUNT > 0) {
    if (HUNT_CLASS === "warrior") {
      // Warrior ตีธรรมดาอย่างเดียว (ระยะใกล้ ปูต้องเข้ามาถึงตัว)
      await enter("h", EXTRA);
      await startAuto([], "warrior-hunt");
    } else if (HUNT_CLASS === "mage") {
      await enter("h", { mage: "1" });
      await learn({ "mage541.fire.1": 5, "mage541.fire.2": 1, "mage541.fire.advanced": 1 });
      await sleep(500);
      await ev(`__upclass.hotbar.place("1", "mage541.fire.2")`);
      await ev(`__upclass.hotbar.place("2", "mage541.fire.advanced")`);
      await startAuto(["1", "2"], "mage-hunt");
    } else {
      await enter("h", { archer: "1" });
      await learn({ "archer.volley": 2, "archer.pierce": 1 });
      await sleep(500);
      await ev(`__upclass.hotbar.place("1", "archer.pierce")`);
      await startAuto(["1"], "archer-hunt");
    }
    const sample = () => ev(`(() => { const s = __upclass.scene, v = __upclass.view(), me = v?.players?.find((p) => p.self);
      const near = me ? v.monsters.filter((m) => m.hp > 0 && Math.hypot(m.x - me.x, m.y - me.y) < 900).length : -1;
      return { on: s.auto.active, swings: (__upclass.swings.__p1 ?? []).length, picked: s.pickupLog.filter((r) => r.ok).length,
        level: me?.level, exp: me?.exp, near, monsters: v?.monsters?.length, at: me ? [Math.round(me.x), Math.round(me.y)] : null }; })()`);
    // (G12.16) ทุก 2 วินาที: เป้าของ AUTO (รหัส ชนิด เลเวล เลือด โล่ ระยะ) และตัวที่ AUTO ข้ามอยู่ · อธิบายช่วงที่ไม่ได้ EXP ทีหลังได้
    const focusNow = () => ev(`(() => { const a = __upclass.scene.auto, v = __upclass.view(), me = v?.players?.find((p) => p.self);
      const st = __upclass.link?.state, id = a.run?.focus, m = id ? st?.monsters?.get?.(id) : undefined; // view() ใช้ key และไม่มีเลเวล: อ่านจากสถานะห้อง
      return { focus: id ?? null, type: m?.typeId ?? null, lv: m?.level ?? null, hp: m ? Math.round(m.hp) : null, maxHp: m?.maxHp ?? null, shield: m?.shield ?? null,
        d: m && me ? Math.round(Math.hypot(m.x - me.x, m.y - me.y)) : null, mob: m ? [Math.round(m.x), Math.round(m.y)] : null,
        skipped: [...(a.avoid ?? [])].filter(([k, u]) => u - performance.now() > 4000 && !!st?.monsters?.get?.(k)).map(([k]) => k), exp: me?.exp, lvMe: me?.level, me: me ? [Math.round(me.x), Math.round(me.y)] : null,
        home: me && a.run?.origin ? Math.round(Math.hypot(me.x - a.run.origin.x, me.y - a.run.origin.y)) : null }; })()`);
    const trace = [];
    const rows = [];
    const t0 = Date.now();
    const every = EXPECT_SKIP || EXPECT_KILL ? 1_000 : 2_000;
    let tagShot = false;
    while (Date.now() - t0 < ARCHER_HUNT * 1000) {
      await sleep(every);
      const f = await focusNow();
      trace.push({ s: Math.round((Date.now() - t0) / 1000), ...f, on: await autoOn() });
      if (EXPECT_SKIP || EXPECT_KILL) log(`เป้า ${trace.at(-1).s}s · ${JSON.stringify(trace.at(-1))}`);
      // (G6.77) ภาพหนึ่งภาพตอนมีเป้า: ป้ายชื่อในภาพเทียบเลเวลจากสถานะห้องของมอนที่อยู่ในจอ
      if (!tagShot && f.focus) {
        tagShot = true;
        await shot("level-tags");
        log(`ภาพ level-tags · มอนในจอ ${JSON.stringify(await ev(`(() => { const st = __upclass.link?.state; return (__upclass.view()?.monsters ?? [])
          .filter((m) => m.screen && m.screen.x > 0 && m.screen.y > 0 && m.screen.x < innerWidth && m.screen.y < innerHeight)
          .map((m) => ({ id: m.key, lv: st?.monsters?.get?.(m.key)?.level, type: m.typeId, sx: Math.round(m.screen.x), sy: Math.round(m.screen.y) })); })()`))}`);
      }
      if (trace.length % (10_000 / every)) continue;
      const r = await sample();
      rows.push({ s: Math.round((Date.now() - t0) / 1000), ...r });
      log(`ล่า ${rows.at(-1).s}s · ${JSON.stringify(r)} · เป้า ${JSON.stringify(f)}`);
      if (!r.on) break;
    }
    fs.writeFileSync(path.join(OUT, "hunt-samples.json"), JSON.stringify({ rows, trace }, null, 1));
    // ตัวที่ AUTO ข้ามเพราะตีไม่เข้า (G12.16): เห็นในรายการข้ามอย่างน้อยหนึ่งครั้ง
    const skippedIds = [...new Set(trace.flatMap((t) => t.skipped))];
    if (EXPECT_SKIP) {
      // (G12.16 รอบ 2) ผ่านได้สองทาง · ทุกครั้งที่ข้ามต้องมีเหตุ (ไม่ข้ามผิด):
      //   A) ปูอยู่ข้ามน้ำ ถูกคืนเกือบเต็มซ้ำ ๆ แล้ว AUTO ข้าม ไปตัวอื่นหรือพัก โดย AUTO ไม่ปิดตัวเอง
      //   B) ปูข้ามสะพานมา สู้ปกติจนตาย (รวมชีวิตถัดไปหลังเกิดใหม่) ไม่มีการข้ามเลย
      const life = (t) => (t.hp ?? 0) + (t.shield ?? 0);
      const on = trace.filter((t) => t.focus === EXPECT_SKIP);
      const skips = trace.filter((t, i) => t.skipped.includes(EXPECT_SKIP) && !(trace[i - 1]?.skipped ?? []).includes(EXPECT_SKIP));
      const judged = skips.map((sk) => {
        const before = on.filter((t) => t.s < sk.s && t.s >= sk.s - 10);
        const top = Math.max(0, ...before.map(life));
        const last3 = before.slice(-3).map(life);
        const falling = last3.length === 3 && last3[0] > last3[1] && last3[1] > last3[2] && last3[2] < top * 0.9;
        const restores = before.filter((t, i) => i > 0 && life(t) >= top * 0.95 && life(before[i - 1]) < top * 0.95).length;
        const nearFull = before.length > 0 && life(before.at(-1)) >= top * 0.95;
        return { at: sk.s, lives: before.map(life), restores, nearFull, falling, ok: !falling && (restores > 0 || nearFull) };
      });
      // ตายกี่ครั้ง: เป้าเป็นตัวนี้แล้วหายไปพร้อม EXP เพิ่ม
      let kills = 0, lives2 = false;
      for (let i = 1; i < trace.length; i++) {
        if (trace[i - 1].focus === EXPECT_SKIP && trace[i].focus !== EXPECT_SKIP && (trace[i].exp ?? 0) !== (trace[i - 1].exp ?? 0)) kills++;
        if (kills > 0 && trace[i].focus === EXPECT_SKIP) lives2 = true;
      }
      const alwaysOn = trace.every((t) => t.on);
      const pathA = judged.length > 0 && judged.every((j) => j.ok);
      const pathB = judged.length === 0 && kills > 0;
      const path = pathA ? "A ข้ามเพราะถูกคืนเลือด" : pathB ? "B ปูข้ามมา สู้ปกติ ไม่ข้ามผิด" : "ไม่เข้าทางไหน";
      const summary = { path, firstShot: on[0]?.s, skips: judged, kills, secondLife: lives2, alwaysOn, me: trace.filter((t, i) => i % 5 === 0).map((t) => ({ s: t.s, me: t.me, mob: t.mob, focus: t.focus })) };
      log(`ยิงข้ามน้ำ ${EXPECT_SKIP}: ${JSON.stringify(summary)}`);
      check(`p4w. (G12.16) ${EXPECT_SKIP}: ข้ามเฉพาะตอนถูกคืนเลือด (A) หรือสู้ปกติไม่ข้ามผิด (B) · AUTO ไม่ปิดตัวเอง`, alwaysOn && on.length > 0 && (pathA || pathB), summary);
    }
    if (EXPECT_KILL) {
      // (G12.17) ฆ่าได้: เป้าเป็นตัวนี้แล้วหายไปพร้อม EXP เพิ่ม · (G6.82) ถูกรีเซ็ต: HP ของตัวนี้เพิ่มขึ้น ≥ 10% ของ HP เต็ม โดย EXP ไม่เพิ่ม (นับจากเลือดเท่าไรก็ได้)
      // กลับวงหลังฆ่า: ภายใน 15 วินาทีหลังฆ่าครั้งแรก ระยะถึงจุดเริ่มของ AUTO ลดลงจากตอนฆ่า (หรือมีเป้าใหม่ในวง)
      const life = (t) => (t.hp ?? 0) + (t.shield ?? 0);
      const kills = [], resets = [];
      for (let i = 1; i < trace.length; i++) {
        const a = trace[i - 1], b = trace[i];
        if (a.focus === EXPECT_KILL && b.focus !== EXPECT_KILL && (b.exp ?? 0) !== (a.exp ?? 0)) kills.push({ s: b.s, me: a.me, mob: a.mob, home: a.home });
        if (a.focus === EXPECT_KILL && b.focus === EXPECT_KILL && a.maxHp && (b.hp ?? 0) >= (a.hp ?? 0) + a.maxHp * 0.1 && b.exp === a.exp)
          resets.push({ s: b.s, from: life(a), to: life(b), hp: [a.hp, b.hp], d: a.d, me: b.me, mob: b.mob });
      }
      const k0 = kills[0];
      const after = k0 ? trace.filter((t) => t.s > k0.s && t.s <= k0.s + 15) : [];
      const back = !!k0 && after.some((t) => (t.home ?? 1e9) < (k0.home ?? 0) - 20 || (t.focus && t.focus !== EXPECT_KILL));
      const alwaysOn = trace.every((t) => t.on);
      const summary = { class: HUNT_CLASS, kills, resets, backAfterKill: back, alwaysOn, firstFocus: trace.find((t) => t.focus === EXPECT_KILL)?.s,
        path: trace.filter((t, i) => i % 3 === 0).map((t) => ({ s: t.s, me: t.me, home: t.home, mob: t.mob, focus: t.focus, life: t.focus ? life(t) : null })) };
      log(`ฆ่า ${EXPECT_KILL}: ${JSON.stringify(summary)}`);
      check(`p4k. (G12.17) ${HUNT_CLASS} ฆ่า ${EXPECT_KILL} ได้โดยไม่ถูกรีเซ็ตกลางไฟต์ แล้วค่อยกลับวง · AUTO ไม่ปิดตัวเอง`, alwaysOn && kills.length > 0 && resets.length === 0 && back, summary);
    }
    log(`เป้าที่ AUTO ข้ามระหว่างล่า: ${skippedIds.length ? skippedIds.join(", ") : "ไม่มี"} · บันทึกทุก 2 วินาทีใน hunt-samples.json`);
    await shot("archer-hunt-end");
    // (G6.77) ป้ายชื่อมอนในภาพนี้เทียบกับเลเวลในบันทึกเป้า ณ ตอนถ่าย
    log(`ภาพ archer-hunt-end · เป้าตอนถ่าย ${JSON.stringify(await focusNow())}`);
    const stopRec = await ev("(__upclass.scene.hud.__p1t ?? []).filter((n) => /^AUTO ·/.test(n.m))");
    await stopAuto();
    // ทุกช่วง 30 วินาทียิงเพิ่ม (ไม่ยืนนิ่ง) · AUTO เปิดตลอด · เก็บของได้
    const steady = rows.every((r, i) => i < 3 || r.swings > rows[i - 3].swings);
    const last = rows.at(-1) ?? {};
    if (!EXPECT_SKIP && !EXPECT_KILL) check(`p4h. Archer AUTO ล่าในทุ่ง ${ARCHER_HUNT} วินาที: ไม่หยุดเอง ยิงต่อเนื่องทุก 30 วินาที และเก็บของได้`,
      rows.length > 0 && rows.every((r) => r.on) && steady && last.picked > 0,
      { samples: rows.length, swings: last.swings, picked: last.picked, level: last.level, exp: last.exp, monsters: last.monsters, stops: stopRec, skipped: skippedIds });
    check("p8. ไม่มี error ในหน้าเกม", errors.length === 0, errors.slice(0, 5));
    throw Object.assign(new Error("archer-hunt"), { quick: true });
  }
  if (ARCHER_RUNS > 0) {
    const runs = [];
    for (let i = 1; i <= ARCHER_RUNS; i++) runs.push(await archerRun(i));
    fs.writeFileSync(path.join(OUT, "archer-runs.json"), JSON.stringify(runs, null, 2));
    const stops = runs.filter((r) => r.end === "stop");
    check(`p4x. Archer AUTO ${ARCHER_RUNS} รอบ ยิงครบ 3 นัดโดยไม่หยุดเอง`, runs.every((r) => r.end === "shots"),
      { shots: runs.filter((r) => r.end === "shots").length, stops: stops.map((r) => ({ run: r.run, at: r.stop?.afterMs, reason: r.stop?.reason })), other: runs.filter((r) => !["shots", "stop"].includes(r.end)).map((r) => ({ run: r.run, end: r.end })) });
    check("p8. ไม่มี error ในหน้าเกม", errors.length === 0, errors.slice(0, 5));
    throw Object.assign(new Error("archer-runs"), { quick: true });
  }
  // p1–p3 Warrior
  await enter("w", EXTRA);
  const w1 = await status();
  check("p1. Warrior ใหม่ได้ Job Lv 10 แต้มสกิล 14 และของตั้งต้นครบ", w1.jobLevel === 10 && w1.skillPoints === 14 && startMatches(w1.bag), w1);
  await shot("p1-warrior");
  if (QUICK) {
    check("p8. ไม่มี error ในหน้าเกม", errors.length === 0, errors.slice(0, 5));
    throw Object.assign(new Error("quick"), { quick: true });
  }
  await send("Page.reload");
  await sleep(1000);
  await waitFor("w กลับเข้าเกม", () => ev(READY), 120_000, 300);
  await sleep(2500);
  const w2 = await status();
  check("p2. รีโหลดแล้วของไม่เพิ่ม Job Lv เดิม (ได้ครั้งเดียว)", w2.jobLevel === 10 && startMatches(w2.bag), w2.bag);
  // ผ่าหนักต้องมี warrior.skill1 ระดับ 3 ก่อน (ต้นไม้สกิลวันนี้) · รวม 8 แต้มตาม playtestSkillPointsNeeded (G5.92 เริ่ม 0)
  const wl = await learn({ "warrior.skill1": 3, "warrior.thrust": 1, "warrior.bash": 1, "warrior.cleave": 1, "warrior.guard": 1, "warrior.rally": 1 });
  await sleep(800);
  const w3 = await status();
  const five = ["warrior.thrust", "warrior.bash", "warrior.cleave", "warrior.guard", "warrior.rally"].every((k) => w3.ranks[k] >= 1);
  check("p3. Warrior ลงแต้ม 5 ท่าระดับ 1 เซิร์ฟเวอร์ยืนยัน", five, { result: wl, points: w3.skillPoints, ranks: w3.ranks });

  // p4 Archer
  await enter("a", { archer: "1" });
  const a1 = await status();
  const al = await learn({ "archer.volley": 2, "archer.pierce": 1 });
  await sleep(800);
  const a2 = await status();
  await ev(`__upclass.hotbar.place("1", "archer.pierce")`);
  await sleep(400);
  const aFaces = await startAuto(["1"], "archer");
  await sleep(25_000);
  const aUsed = await ownSkills();
  await shot("p4-archer-auto");
  await stopAuto();
  const aCount = aUsed.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  const aOther = Object.keys(aCount).filter((k) => k !== "archer.pierce" && !/basic/.test(k));
  check("p4. Archer: Job Lv 10 ของครบ · เรียนศรผ่าแนวแล้ว AUTO ยิงศรผ่าแนวจริง ไม่ใช้ท่าที่ไม่ได้ติ๊ก",
    a1.jobLevel === 10 && startMatches(a1.bag) && a2.ranks["archer.pierce"] >= 1 && (aCount["archer.pierce"] ?? 0) > 0 && aOther.length === 0,
    { job: a1.jobLevel, points: [a1.skillPoints, a2.skillPoints], learn: al?.ok ?? al, used: aCount, mp: a2.mp, ranks: { volley: a2.ranks["archer.volley"], pierce: a2.ranks["archer.pierce"] }, notices: await notices() });

  // p5–p7 Mage
  await enter("m", { mage: "1" });
  const m1 = await status();
  const ml = await learn({ "mage541.fire.1": 5, "mage541.fire.2": 1, "mage541.fire.advanced": 1 });
  await sleep(800);
  const m2 = await status();
  await ev(`__upclass.hotbar.place("1", "mage541.fire.2")`);
  await ev(`__upclass.hotbar.place("2", "mage541.fire.advanced")`);
  const iceRefused = await ev(`(() => { __upclass.hotbar.place("3", "mage541.ice.1"); const e = __upclass.hotbar.slots()["3"]; return !(e?.kind === "skill" && e.id === "mage541.ice.1"); })()`);
  await sleep(400);
  const mFaces = await startAuto(["1", "2", "3"], "mage");
  await sleep(30_000);
  const mUsed = await ownSkills();
  await shot("p5-mage-auto");
  const mCount = mUsed.reduce((m, k) => ((m[k] = (m[k] ?? 0) + 1), m), {});
  const mOther = Object.keys(mCount).filter((k) => !["mage541.fire.2", "mage541.fire.advanced"].includes(k) && !/basic/.test(k));
  check("p5. Mage: เรียน Fire Ball II และ Meteor Shower แล้ว AUTO ร่ายทั้งสอง ไม่ใช้ท่าที่ไม่ได้เรียน",
    m1.jobLevel === 10 && startMatches(m1.bag) && (mCount["mage541.fire.2"] ?? 0) > 0 && (mCount["mage541.fire.advanced"] ?? 0) > 0 && mOther.length === 0,
    { job: m1.jobLevel, points: [m1.skillPoints, m2.skillPoints], learn: ml?.ok ?? ml, ranks: { f1: m2.ranks["mage541.fire.1"], f2: m2.ranks["mage541.fire.2"], adv: m2.ranks["mage541.fire.advanced"] }, used: mCount, iceKeptOffBar: iceRefused });
  const skillFaces = [...aFaces, ...mFaces].filter((f) => f.box);
  check("p6. ช่องสกิล Archer/Mage ในหน้าต่าง AUTO เป็นภาพสกิล ไม่ใช่ชื่อสั้น", skillFaces.length >= 3 && skillFaces.every((f) => f.art && !f.label), skillFaces);
  // p7 ถือดาบ: AUTO ต้องหยุดเอง
  const sword = await ev(`__upclass.town.bagStacks().find((s) => s.itemTypeId === "weapon.traveler-sword")?.stackId ?? __upclass.town.bagStacks().find((s) => s.itemTypeId === "weapon.traveler-sword")?.id`);
  const sent = sword ? await ev(`__upclass.equip().requestEquip(${JSON.stringify(sword)})`) : false;
  await sleep(1500);
  const hands = await ev("(() => { const e = __upclass.equipped(); return e instanceof Map ? Object.fromEntries(e) : e; })()").catch((e) => String(e));
  const eqLog = await ev("JSON.parse(JSON.stringify(__upclass.equip().log ?? null))").catch(() => null);
  const stopped = await waitFor("AUTO หยุดเมื่อถือดาบ", async () => !(await autoOn()), 10_000).catch(() => false);
  await shot("p7-mage-sword");
  check("p7. Mage ถือดาบนักเดินทาง: AUTO หยุดเอง", !!sent && !!stopped, { stack: sword, sent, stopped, hands, equipLog: Array.isArray(eqLog) ? eqLog.slice(-3) : eqLog, notices: await notices() });
  check("p8. ไม่มี error ในหน้าเกม", errors.length === 0, errors.slice(0, 5));
  const passed = results.filter((r) => r.ok).length;
  log(`สรุป ${passed}/${results.length}`);
  code = passed === results.length ? 0 : 1;
} catch (e) {
  if (e.quick) {
    const passed = results.filter((r) => r.ok).length;
    log(`สรุป ${passed}/${results.length}`);
    code = passed === results.length ? 0 : 1;
  } else {
    log(`ไม่ผ่าน · หยุดกลางทาง · ${e.message}`);
    await shot("error");
  }
} finally {
  try { ws?.close(); } catch {}
  try { if (process.platform === "win32") execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" }); else proc.kill("SIGKILL"); } catch {}
  await sleep(500);
  fs.rmSync(path.join(OUT, "profile"), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
process.exit(code);
