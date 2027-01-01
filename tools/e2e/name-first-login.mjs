// (แชมป์ G1.9) ทดสอบตั้งชื่อตอนเข้าเกมครั้งแรกกับเซิร์ฟเวอร์จริง (G1.2 + หน้าจอแบบ A) · เงียบ: --mute-audio และ ?mute=1
//
//   node --import tsx tools/e2e/test-server.mts --port 2694 --save <ไฟล์ทิ้งได้.sqlite>
//   node tools/e2e/name-first-login.mjs --client http://localhost:5193 --port 2694 --save <ไฟล์เดียวกัน> --out <โฟลเดอร์ภาพ> [--headed]
//
// สามหน้าต่าง (โปรไฟล์ Chrome แยก = ตัวละครแยก):
//   ก ผู้เล่นใหม่: เห็นหน้าตั้งชื่อ ช่องเริ่มด้วยชื่อจาก ?name= · ตั้งชื่อไทย → หน้าปิด ป้ายบนหัวเปลี่ยน
//   ข อีกคน: เห็นชื่อใหม่ของ ก เหนือหัว (สถานะห้อง) · ลองชื่อของ ก = ชื่อซ้ำ เหตุภาษาไทย ข้อความยังอยู่
//        · ตั้งชื่อแล้วหลุดทันทีหลังกด → ต่อใหม่ ส่ง requestId เดิม → บันทึกครั้งเดียว · รีโหลดแล้วไม่มีหน้าตั้งชื่อ ชื่อยังอยู่
//   ค ตัวละครเดิม: เข้าครั้งแรกด้วยชื่อ X แล้วออกโดยไม่ตั้งชื่อ · เข้าใหม่ด้วย ?name=Y → ช่องเริ่มด้วย X (ชื่อที่บันทึก ไม่ใช่ Y)
// ตรวจไฟล์บันทึก: ชื่อที่ตั้งมีแถวเดียว · จำนวนตัวละคร 3 (เข้าใหม่ไม่สร้างตัวซ้ำ)
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d;
};
const CLIENT = opt("client", "http://localhost:5193");
const PORT = Number(opt("port", "2694"));
const SAVE = opt("save", "");
const OUT = opt("out", path.join(os.tmpdir(), "name-e2e"));
const HEADED = args.includes("--headed");
const CHROME = opt("chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe");
const W = 1366;
const H = 768;
const RUN = String(Date.now()).slice(-4);
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);
const results = [];
const check = (id, ok, detail) => {
  results.push({ id, ok });
  log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
};
const freePort = () =>
  new Promise((res) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => res(p));
    });
  });

async function launch(label) {
  const debugPort = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), `name-${label}-`));
  const proc = spawn(CHROME, [...(HEADED ? [] : ["--headless=new"]), `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 75 && !target; i++) {
    await sleep(200);
    try {
      target = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).find((t) => t.type === "page");
    } catch {}
  }
  if (!target) throw new Error(`${label}: Chrome ไม่เปิด`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.addEventListener("open", r, { once: true });
    ws.addEventListener("error", j, { once: true });
  });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails?.exception?.description?.split("\n")[0] ?? "exception");
  });
  const send = (method, params = {}) =>
    new Promise((res) => {
      const i = ++id;
      pending.set(i, res);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const ev = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(`${label}: ${r.result.exceptionDetails.exception?.description?.split("\n")[0]}`);
    return r.result?.result?.value;
  };
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const page = {
    label,
    errors,
    send,
    ev,
    async open(slot, name) {
      const q = new URLSearchParams({ slot, name, mute: "1", port: String(PORT) });
      await send("Page.navigate", { url: `${CLIENT}/?${q}` });
    },
    async waitFor(what, expr, ms = 30000) {
      const end = Date.now() + ms;
      let last;
      while (Date.now() < end) {
        last = await ev(expr).catch(() => undefined);
        if (last) return last;
        await sleep(150);
      }
      throw new Error(`${label}: รอ "${what}" เกิน ${ms / 1000} วินาที`);
    },
    naming: () => ev(`(() => { const n = globalThis.__upclass?.naming?.(); return n ? { ...n.read(), log: n.log.map((l) => [l.kind, l.requestId ?? "", l.name ?? "", l.ok ?? "", l.reason ?? ""].join("|")) } : null })()`),
    /** ชื่อของทุกคนในห้องจากสถานะห้อง · self = ตัวเรา */
    names: () => ev(`(() => { const l = __upclass.link; return [...(l.state?.players?.entries?.() ?? [])].map(([k, p]) => ({ name: p.name, self: k === l.sessionId })) })()`),
    /** คลิกจริงที่กลางปุ่ม (ผ่านเมาส์ ไม่ใช่ .click()) */
    async clickSel(sel) {
      const b = await ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`);
      if (!b) throw new Error(`${label}: ไม่พบ ${sel}`);
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x: b.x, y: b.y, button: "left", clickCount: 1 });
    },
    /** ล้างช่องแล้วพิมพ์ (insertText = เหมือนพิมพ์ไทยผ่านแป้น/วาง) */
    async typeName(text) {
      await ev(`(() => { const i = document.querySelector("#nm-input"); i.focus(); i.select(); return true })()`);
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
      await send("Input.insertText", { text });
      await sleep(80);
    },
    async shot(file) {
      const r = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(path.join(OUT, `${file}.png`), Buffer.from(r.result.data, "base64"));
    },
    async close() {
      try {
        ws.close();
      } catch {}
      // รอ Chrome ปิดจริงก่อนลบโปรไฟล์ (เดิมรอ 0.3 วินาทีแล้วลบไม่ทัน ไฟล์ยังล็อก โปรไฟล์ค้างใน %TEMP% ราว 50–100 MB ต่อหน้าต่าง)
      const exited = proc.exitCode !== null ? Promise.resolve() : new Promise((r) => proc.once("exit", r));
      // Windows: ปิดทั้งต้นไม้ของ Chrome (โปรเซสลูกยังล็อกไฟล์โปรไฟล์ถ้าปิดแค่ตัวหลัก)
      if (process.platform === "win32") spawn("taskkill", ["/pid", String(proc.pid), "/T", "/F"], { stdio: "ignore" });
      else proc.kill();
      await Promise.race([exited, sleep(5000)]);
      await sleep(300);
      try {
        fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
      } catch (err) {
        log(`ลบโปรไฟล์ไม่สำเร็จ ${profile}: ${err.message}`);
      }
    },
  };
  return page;
}

const OPEN = `globalThis.__upclass?.naming?.()?.read().open === true`;
const CLOSED_DONE = `(() => { const n = globalThis.__upclass?.naming?.(); return n && n.flow.phase === "done" && !n.read().open })()`;
const IN_ROOM = `globalThis.__upclass?.link?.status === "connected" && !!globalThis.__upclass?.link?.sessionId`;

const NAME_A = `ผู้กล้า${RUN}`;
const NAME_B = `Rowan ${RUN}`;
const OLD_C = `เก่า-${RUN}`;
const pages = [];
let exitCode = 0;
try {
  log(`เซิร์ฟเวอร์ ws://localhost:${PORT} · หน้าเกม ${CLIENT} · รอบ ${RUN}`);
  const a = await launch("ก");
  const b = await launch("ข");
  pages.push(a, b);

  // 1 ผู้เล่นใหม่เห็นหน้าตั้งชื่อ ช่องเริ่มด้วยชื่อจาก ?name=
  await a.open(`na${RUN}`, `นักล่าก-${RUN}`);
  await b.open(`nb${RUN}`, `นักล่าข-${RUN}`);
  await a.waitFor("ก เข้าห้อง", IN_ROOM);
  await b.waitFor("ข เข้าห้อง", IN_ROOM);
  await a.waitFor("ก เห็นหน้าตั้งชื่อ", OPEN, 15000);
  await b.waitFor("ข เห็นหน้าตั้งชื่อ", OPEN, 15000);
  await a.ev("document.fonts.ready.then(() => true)");
  const a1 = await a.naming();
  check("1 ผู้เล่นใหม่เห็นหน้าตั้งชื่อ ช่องเริ่มด้วยชื่อตอนนี้", a1.open && a1.value === `นักล่าก-${RUN}` && a1.focus === "input", { value: a1.value, count: a1.count, focus: a1.focus });
  await a.shot("1-new-player");

  // 2 ก ตั้งชื่อไทย → หน้าปิด · ข เห็นชื่อใหม่เหนือหัว ก
  await a.typeName(NAME_A);
  const a2pre = await a.naming();
  await a.clickSel(".nm-submit");
  await a.waitFor("ก ตั้งชื่อสำเร็จ", CLOSED_DONE, 10000);
  const aSelf = await a.waitFor("ก ป้ายตัวเองเปลี่ยน", `(() => { const l = __upclass.link; const p = l.state?.players?.get?.(l.sessionId); return p?.name === ${JSON.stringify(NAME_A)} && p.name })()`, 5000).catch(() => undefined);
  const seenByB = await b.waitFor("ข เห็นชื่อใหม่ของ ก", `(() => { const l = __upclass.link; return [...l.state.players.values()].some((p) => p.name === ${JSON.stringify(NAME_A)}) })()`, 5000).catch(() => false);
  check("2 ตั้งชื่อไทยสำเร็จ หน้าปิด ป้ายบนหัวตัวเองและที่อีกคนเห็นเป็นชื่อใหม่", !!aSelf && !!seenByB, { typed: a2pre.value, count: a2pre.count, self: aSelf, seenByB, log: (await a.naming()).log });
  await a.shot("2-named-a");
  await b.shot("2-b-sees-a");

  // 3 ข ลองชื่อของ ก → ชื่อซ้ำ เหตุภาษาไทย ข้อความยังอยู่ หน้ายังเปิด
  await b.typeName(` ${NAME_A.toUpperCase()} `);
  await b.clickSel(".nm-submit");
  const b3 = await b.waitFor("ข ได้คำตอบชื่อซ้ำ", `(() => { const n = __upclass.naming(); return n.flow.error === "taken" && n.read() })()`, 10000).catch(async () => b.naming());
  check("3 ชื่อซ้ำ (ช่องว่าง/ตัวพิมพ์ต่างกัน) บอกเหตุภาษาไทย ข้อความยังอยู่", b3.open && /มีคนใช้ชื่อนี้แล้ว/.test(b3.error) && b3.value.trim() === NAME_A.toUpperCase(), { error: b3.error, value: b3.value, open: b3.open });
  await b.shot("3-taken");

  // 4 ข ตั้งชื่อแล้วหลุดทันทีหลังกด → ต่อใหม่ ส่ง requestId เดิม → บันทึกครั้งเดียว
  await b.typeName(NAME_B);
  await b.clickSel(".nm-submit");
  await b.ev(`(() => { __upclass.link.debugDrop(); return true })()`);
  await b.waitFor("ข ตั้งชื่อสำเร็จหลังต่อใหม่", CLOSED_DONE, 30000);
  const b4 = await b.naming();
  const sends = b4.log.filter((l) => l.startsWith("send|") || l.startsWith("resend|"));
  const results4 = b4.log.filter((l) => l.startsWith("result|"));
  const sameId = new Set(sends.slice(-2).map((l) => l.split("|")[1])).size === 1;
  check("4 หลุดตอนยืนยัน: ต่อใหม่ส่ง requestId เดิม ได้ชื่อเดียว", sameId && results4.some((l) => l.includes(`|${NAME_B}|true|`)) && !b4.log.some((l) => l.includes("already-named")), { log: b4.log });

  // 4b รีโหลด ข: ไม่มีหน้าตั้งชื่อ ชื่อยังอยู่
  await b.open(`nb${RUN}`, `นักล่าข-${RUN}`);
  await b.waitFor("ข เข้าห้องอีกครั้ง", IN_ROOM);
  await sleep(2500);
  const b4b = await b.naming();
  const bSelf = await b.ev(`(() => { const l = __upclass.link; return l.state?.players?.get?.(l.sessionId)?.name })()`);
  check("4b รีโหลดแล้วไม่ถามชื่ออีก ชื่อที่ตั้งยังอยู่", !b4b.open && bSelf === NAME_B, { open: b4b.open, name: bSelf });
  await b.shot("4-reloaded-b");

  // 5 ตัวละครเดิม: เข้าด้วยชื่อ X แล้วออกโดยไม่ตั้งชื่อ · เข้าใหม่ด้วย ?name=Y → ช่องเริ่มด้วย X
  const c = await launch("ค");
  pages.push(c);
  await c.open(`nc${RUN}`, OLD_C);
  await c.waitFor("ค เข้าห้อง", IN_ROOM);
  await c.waitFor("ค เห็นหน้าตั้งชื่อ", OPEN, 15000);
  await sleep(800);
  await c.send("Page.navigate", { url: "about:blank" });
  await sleep(2500);
  await c.open(`nc${RUN}`, `ชื่อใหม่-${RUN}`);
  await c.waitFor("ค เข้าห้องอีกครั้ง", IN_ROOM);
  await c.waitFor("ค เห็นหน้าตั้งชื่ออีกครั้ง", OPEN, 15000);
  const c5 = await c.naming();
  check("5 ตัวละครเดิมเห็นชื่อเดิมในช่อง (ไม่ใช่ชื่อจาก ?name= ใหม่)", c5.open && c5.value === OLD_C, { value: c5.value, url: `ชื่อใหม่-${RUN}` });
  await c.shot("5-existing");

  // 6 ไฟล์บันทึก: ชื่อที่ตั้งมีแถวเดียว · ตัวละครของรอบนี้ 3 ตัว (เข้าใหม่ไม่สร้างตัวซ้ำ)
  if (SAVE && fs.existsSync(SAVE)) {
    await sleep(1500);
    const db = new DatabaseSync(SAVE, { readOnly: true });
    const rows = (n) => db.prepare("SELECT COUNT(*) AS n FROM players WHERE name = ?").get(n).n;
    const chosen = db.prepare("SELECT COUNT(*) AS n FROM players WHERE name_chosen = 1 AND (name = ? OR name = ?)").get(NAME_A, NAME_B).n;
    const all = db.prepare("SELECT COUNT(*) AS n FROM players WHERE name IN (?, ?, ?)").get(NAME_A, NAME_B, OLD_C).n;
    const rowsA = rows(NAME_A);
    const rowsB = rows(NAME_B);
    const version = db.prepare("PRAGMA user_version").get().user_version;
    db.close(); // อ่านค่าทั้งหมดก่อนปิด (รอบแรกเรียก rows() หลังปิดจึงล้ม)
    check("6 ไฟล์บันทึก: ชื่อละหนึ่งแถว ตัวละครไม่ซ้ำ", rowsA === 1 && rowsB === 1 && chosen === 2 && all === 3, { [NAME_A]: rowsA, [NAME_B]: rowsB, chosen, players: all, dbVersion: version });
  } else log("ข้ามข้อ 6: ไม่ได้ระบุ --save");

  const errs = pages.flatMap((p) => p.errors.map((e) => `${p.label}: ${e}`));
  check("7 ไม่มี error ในหน้าเว็บ", errs.length === 0, errs.length ? errs.slice(0, 5) : "ไม่มี");
} catch (err) {
  log(`หยุด: ${err.message}`);
  for (const p of pages) await p.shot(`fail-${p.label}`).catch(() => undefined);
  exitCode = 1;
} finally {
  for (const p of pages) await p.close();
}
const pass = results.filter((r) => r.ok).length;
log(`สรุป ผ่าน ${pass}/${results.length} · ภาพ ${OUT}`);
process.exit(exitCode || pass !== results.length ? 1 : 0);
