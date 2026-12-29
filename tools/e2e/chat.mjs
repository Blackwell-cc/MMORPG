// (แชมป์ G11.4 · G11.5) แชต A กับเซิร์ฟเวอร์จริง สามหน้าต่าง ปิดเสียง (?mute=1 + --mute-audio) ที่ 1920 × 1080 HUD 85%
//
//   node --import tsx tools/e2e/test-server.mts --port 2694 --save <ไฟล์ทิ้งได้.sqlite>
//   node tools/e2e/chat.mjs --client http://localhost:5193 --port 2694 --out <โฟลเดอร์ภาพ> [--headed]
//
// สามคนอยู่ทุ่งเดียวกัน (ตัวละครใหม่เริ่มทุ่งเสมอ เซิร์ฟเวอร์พากลับแม้ใส่ ?map=) · ข้ามห้องเมือง ↔ ทุ่งตรวจใน
// packages/server/test/chat/chat-room.test.ts ด้วยห้องจริงสองห้อง · ทุกคนตั้งชื่อตอนเข้าครั้งแรกก่อน (G1.2)
// ตรวจ: ขนาดและตำแหน่งตามภาพ · Enter เปิดช่องพิมพ์ · ปุ่มที่พิมพ์ไม่ไปถึงเกม · Enter ระหว่างผสมตัวอักษรไม่ส่ง
//   · ข้อความโลกถึงทุกห้อง · ปาร์ตี้ยังไม่มี = แจ้ง · กิลด์ปิดพร้อมเหตุผล · กระซิบข้ามห้องจากเมนูชื่อ คนอื่นไม่เห็น
//   · บล็อก (ยืนยันก่อน) แล้วไม่เห็น กระซิบหาไม่ได้ · ปลดบล็อก · รายงาน · ส่งถี่ถูกจำกัด · หลุดตอนส่งแล้วไม่ซ้ำ · Esc ออกจากช่องพิมพ์
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : d;
};
const CLIENT = opt("client", "http://localhost:5193");
const PORT = Number(opt("port", "2694"));
const OUT = opt("out", path.join(os.tmpdir(), "chat-e2e"));
const HEADED = args.includes("--headed");
/** --keep-profile: ใช้โปรไฟล์ Chrome เดิมใน <out>/profile-<หน้าต่าง> ไม่ลบ (โหลดเร็วกว่าโปรไฟล์ใหม่มากเมื่อเครื่องมีงานอื่นหนัก) */
const KEEP = args.includes("--keep-profile");
const CHROME = opt("chrome", "C:/Program Files/Google/Chrome/Application/chrome.exe");
const W = 1920;
const H = 1080;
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
  const profile = KEEP ? path.join(OUT, `profile-${label}`) : fs.mkdtempSync(path.join(os.tmpdir(), `chat-${label}-`));
  fs.mkdirSync(profile, { recursive: true });
  const proc = spawn(CHROME, [...(HEADED ? [] : ["--headless=new"]), `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, "--no-first-run", "--no-default-browser-check", "--mute-audio", "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 200 && !target; i++) {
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
    async open(slot, name, extra = {}) {
      const q = new URLSearchParams({ slot, name, mute: "1", port: String(PORT), ...extra });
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
      if (KEEP) return;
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
const CHAT_READY = `!!document.querySelector(".chat-a-input") && !document.querySelector(".chat-a-input").disabled`;

const chat = (p) => p.ev("__upclassHud.chat()");
const notices = (p) => p.ev("__upclassHud.notices()");
const ctlLog = (p) => p.ev("__upclass.chat()?.log ?? []");
const has = (lines, text) => lines.filter((l) => l.includes(text)).length;

/** คลิกจริงที่กลางปุ่มแรกที่ตรงตัวเลือกและมีข้อความนี้ */
async function clickText(p, sel, text) {
  const b = await p.ev(`(() => { const n = [...document.querySelectorAll(${JSON.stringify(sel)})].find((e) => e.textContent.includes(${JSON.stringify(text)})); const r = n?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`);
  if (!b) throw new Error(`${p.label}: ไม่พบ ${sel} "${text}"`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: b.x, y: b.y, button: "left", clickCount: 1 });
  await sleep(120);
}
async function key(p, k, code = k, vk = 13, text) {
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(text ? { text } : {}) });
  await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}
/** พิมพ์ (insertText = พิมพ์ไทยผ่านแป้น/วาง) แล้วกด Enter จริง */
async function say(p, text) {
  await p.ev(`(() => { document.querySelector(".chat-a-input").focus(); return true })()`);
  await p.send("Input.insertText", { text });
  await key(p, "Enter");
  await sleep(60);
}
/** คลิกชื่อผู้ส่งของบรรทัดที่มีข้อความนี้ */
async function clickName(p, text) {
  const b = await p.ev(`(() => { const row = [...document.querySelectorAll(".chat-a-row")].reverse().find((r) => r.textContent.includes(${JSON.stringify(text)})); const n = row?.querySelector(".chat-a-name"); n?.scrollIntoView({ block: "nearest" }); const r = n?.getBoundingClientRect(); return r && { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`);
  if (!b) throw new Error(`${p.label}: ไม่พบชื่อในบรรทัด "${text}"`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: b.x, y: b.y, button: "left", clickCount: 1 });
  await p.waitFor("เมนูชื่อ", `!!document.querySelector('.chat-a-pop[data-kind="name"]')`, 3000);
}
async function waitLine(p, text, ms = 6000, tab) {
  return p.waitFor(`เห็น "${text}"`, `(() => { const c = __upclassHud.chat(); return (${JSON.stringify(tab ?? "")} === "" || c.tab === ${JSON.stringify(tab ?? "")}) && c.lines.some((l) => l.includes(${JSON.stringify(text)})) && c })()`, ms);
}
async function waitNotice(p, text, ms = 5000) {
  return p.waitFor(`แจ้ง "${text}"`, `__upclassHud.notices().find((n) => n.includes(${JSON.stringify(text)}))`, ms).catch(async () => (await notices(p)).join(" / "));
}

const NAME_A = `ก้อง${RUN}`;
const NAME_B = `Bow${RUN}`;
const NAME_C = `ชบา${RUN}`;
const pages = [];
let exitCode = 0;
try {
  log(`เซิร์ฟเวอร์ ws://localhost:${PORT} · หน้าเกม ${CLIENT} · รอบ ${RUN} · ${W}×${H}`);
  const a = await launch("ก");
  const b = await launch("ข");
  const c = await launch("ค");
  pages.push(a, b, c);
  // เปิดทีละหน้าต่าง: โปรไฟล์ Chrome ใหม่สามตัวโหลดหน้าเกมโหมดพัฒนาพร้อมกันช้าเกิน 30 วินาที
  for (const [p, name, slot, extra] of [[a, NAME_A, `ca${RUN}`, {}], [b, NAME_B, `cb${RUN}`, {}], [c, NAME_C, `cc${RUN}`, {}]]) {
    await p.open(slot, name, extra);
    await p.waitFor(`${p.label} เข้าห้อง`, IN_ROOM, 90_000);
    await p.waitFor(`${p.label} หน้าตั้งชื่อ`, OPEN, 15000);
    await p.typeName(name);
    await p.clickSel(".nm-submit");
    await p.waitFor(`${p.label} ตั้งชื่อแล้ว`, CLOSED_DONE, 10000);
    await p.waitFor(`${p.label} แชตพร้อม`, CHAT_READY, 10000);
    // จอโหลดแรกกันทุกปุ่ม (ui/loading.ts) · พิมพ์ก่อนจอปิด = Enter หาย ข้อความค้างในช่อง
    await p.waitFor(`${p.label} จอโหลดปิด`, `!document.querySelector("#arrival")`, 60_000);
  }
  await a.ev("document.fonts.ready.then(() => true)");
  const rooms = await Promise.all(pages.map((p) => p.ev("__upclass.scene?.mapId ?? null").catch(() => null)));

  // 1 ขนาดและตำแหน่งตามภาพ G11.13: 416 × 226 ที่ HUD 85% มุมซ้ายล่าง ไม่ทับช่องลัด
  const layout = await a.ev("({ L: __upclassHud.layout(), B: __upclassHud.blocks() })");
  const ch = layout.B.chat;
  const fitsArt = Math.abs(ch.w - 416) <= 2 && Math.abs(ch.h - 226) <= 2 && ch.x <= 30 && Math.abs(H - (ch.y + ch.h) - ch.x) <= 3;
  const clear = ch.x + ch.w + 8 <= layout.B.hotbar.x;
  check("1 แชต A ขนาดตามภาพ (416×226 ที่ 1920 HUD 85%) มุมซ้ายล่าง ไม่ทับช่องลัด", fitsArt && clear && layout.L.percent === 85, { chat: ch, hotbarX: layout.B.hotbar.x, percent: layout.L.percent, rooms });
  await a.shot("1-chat-a");

  // 2 Enter ในเกมเปิดช่องพิมพ์ · ปุ่มที่พิมพ์ไม่ไปถึงเกม (ตัวไม่เดิน) · Esc ออก
  await a.ev("(() => { document.activeElement?.blur?.(); return true })()");
  const pos0 = await a.ev("(() => { const p = __upclass.scene.selfPos(); return { x: p.x, y: p.y } })()");
  await key(a, "Enter");
  const typing = (await chat(a)).typing;
  for (let i = 0; i < 12; i++) await key(a, "d", "KeyD", 68, "d");
  await sleep(500);
  const pos1 = await a.ev("(() => { const p = __upclass.scene.selfPos(); return { x: p.x, y: p.y } })()");
  const typed = (await chat(a)).input;
  await key(a, "Escape", "Escape", 27);
  const afterEsc = await chat(a);
  check("2 Enter เปิดช่องพิมพ์ · พิมพ์ d 12 ครั้งตัวไม่เดิน · Esc ออกจากช่อง", typing && typed === "d".repeat(12) && Math.hypot(pos1.x - pos0.x, pos1.y - pos0.y) < 1 && !afterEsc.typing, { typing, typed, moved: Math.hypot(pos1.x - pos0.x, pos1.y - pos0.y), afterEsc: afterEsc.typing });
  await a.ev(`(() => { const i = document.querySelector(".chat-a-input"); i.value = ""; i.dispatchEvent(new Event("input")); return true })()`);

  // 3 พิมพ์ไทยระหว่างผสมตัวอักษร (IME) กด Enter ไม่ส่ง · จบผสมแล้ว Enter ส่ง · ข (ทุ่ง) และ ค (เมือง) เห็น "ชื่อ: ข้อความ"
  const MSG1 = `สวัสดีทุกคน ${RUN}`;
  const imeSent = await a.ev(`(async () => {
    const i = document.querySelector(".chat-a-input");
    i.focus();
    i.dispatchEvent(new CompositionEvent("compositionstart", { data: "" }));
    i.value = ${JSON.stringify(MSG1)};
    i.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, isComposing: true, bubbles: true, cancelable: true }));
    await new Promise((r) => setTimeout(r, 400));
    const during = __upclass.chat().log.filter((l) => l.startsWith("send|")).length;
    i.dispatchEvent(new CompositionEvent("compositionend", { data: ${JSON.stringify(MSG1)} }));
    return { during, value: i.value };
  })()`);
  await sleep(120);
  await key(a, "Enter");
  const seenB = await waitLine(b, MSG1).catch(() => null);
  const seenC = await waitLine(c, MSG1).catch(() => null);
  const lineB = seenB?.lines.find((l) => l.includes(MSG1));
  check("3 Enter ระหว่างผสมตัวอักษรไม่ส่ง · จบแล้วส่ง · ข้อความโลกถึงอีกสองคน แสดง ชื่อ: ข้อความ", imeSent.during === 0 && imeSent.value === MSG1 && !!seenC && lineB === `${NAME_A}: ${MSG1}`, { imeSent, lineB, seenByC: !!seenC });

  // 4 พิมพ์ไทยยาวพร้อมอีโมจิผ่านแป้น · ข และ ค ส่งของตัวเองด้วย (ไว้กดชื่อ)
  const MSG2 = `ไปตีสไลม์กันไหม 🙂 ${RUN}`;
  await sleep(500); // เซิร์ฟเวอร์ให้ห่างกันอย่างน้อย 0.4 วินาที (รอบแรกส่งติดเกินไปจึงถูกจำกัดถูกต้อง)
  await say(a, MSG2);
  await say(b, `B here ${RUN}`);
  await say(c, `ค มาแล้ว ${RUN}`);
  const b4 = await waitLine(b, MSG2).catch(() => null);
  const a4 = await waitLine(a, `ค มาแล้ว ${RUN}`).catch(() => null);
  const mine = (await chat(a)).lines.filter((l) => l.startsWith(`${NAME_A}:`)).length;
  check("4 ไทย + อีโมจิถึงคนอื่นครบ · ข้อความของเราขึ้นครั้งเดียว (รอเซิร์ฟเวอร์ ไม่ขึ้นเองก่อน)", !!b4 && !!a4 && mine === 2, { mine, a4: !!a4, b4: !!b4, log: (await ctlLog(a)).slice(-4) });
  await a.shot("4-world");

  // 5 แท็บปาร์ตี้: ยังไม่มีปาร์ตี้ → แจ้ง ไม่ส่ง · แท็บกิลด์ปิดพร้อมเหตุผล
  await clickText(a, ".chat-a-tab", "ปาร์ตี้");
  await say(a, `party ${RUN}`);
  const noParty = await waitNotice(a, "ยังไม่มีปาร์ตี้");
  await clickText(a, ".chat-a-tab", "กิลด์");
  const guild = await a.ev(`(() => { const i = document.querySelector(".chat-a-input"); return { disabled: i.disabled, placeholder: i.placeholder } })()`);
  await a.shot("5-guild");
  await clickText(a, ".chat-a-tab", "ทั้งหมด");
  const leaked = has((await chat(b)).lines, `party ${RUN}`);
  check("5 ปาร์ตี้ (ยังไม่มีปาร์ตี้) แจ้งเหตุ ไม่มีใครได้ · กิลด์ปิดช่องพิมพ์พร้อมเหตุผล", typeof noParty === "string" && noParty.includes("ยังไม่มีปาร์ตี้") && leaked === 0 && guild.disabled && guild.placeholder.includes("กิลด์"), { noParty, guild, leaked });

  // 6 กระซิบจากเมนูชื่อ: ข กดชื่อ ค → กระซิบ → ส่ง · ค เห็นในแท็บส่วนตัว · ก ไม่เห็น
  await clickName(b, `ค มาแล้ว ${RUN}`);
  await b.shot("6-name-menu");
  await clickText(b, ".chat-a-do", "กระซิบ");
  const bw = await chat(b);
  const WHISPER = `ลับเฉพาะ ${RUN}`;
  await say(b, WHISPER);
  await clickText(c, ".chat-a-tab", "ส่วนตัว");
  const cw = await waitLine(c, WHISPER, 6000, "whisper").catch(() => null);
  await c.shot("6-whisper-c");
  await sleep(300);
  const aw = has((await chat(a)).lines, WHISPER);
  await clickText(c, ".chat-a-tab", "ทั้งหมด");
  check("6 กระซิบจากเมนูชื่อ ผู้รับเห็นในแท็บส่วนตัว คนอื่นไม่เห็น", bw.tab === "whisper" && bw.peer === NAME_C && !!cw && cw.peer === NAME_B && aw === 0, { b: { tab: bw.tab, peer: bw.peer, target: bw.target }, cPeer: cw?.peer, aSees: aw });

  // 7 บล็อก: ค กดชื่อ ก → บล็อก → ยืนยัน · ก ส่งโลก ข เห็น ค ไม่เห็น · ก กระซิบหา ค ไม่ได้ (เหตุไม่บอกว่าถูกบล็อก)
  await clickName(c, MSG2);
  await clickText(c, ".chat-a-do", "บล็อกผู้เล่น");
  await c.waitFor("กล่องยืนยันบล็อก", `!!document.querySelector('.chat-a-layer[data-kind="block"]')`, 3000);
  await c.shot("7-block-dialog");
  await clickText(c, ".chat-a-btn.red", `บล็อก ${NAME_A}`);
  const blocked = await waitNotice(c, `บล็อก ${NAME_A} แล้ว`);
  const hiddenOld = has((await chat(c)).lines, MSG2);
  const AFTER = `หลังบล็อก ${RUN}`;
  await say(a, AFTER);
  await waitLine(b, AFTER).catch(() => null);
  await sleep(800);
  const cAfter = has((await chat(c)).lines, AFTER);
  await clickName(a, `ค มาแล้ว ${RUN}`);
  await clickText(a, ".chat-a-do", "กระซิบ");
  await say(a, `ถึงค ${RUN}`);
  const unavailable = await waitNotice(a, "ไม่ได้ออนไลน์");
  check("7 บล็อกต้องยืนยันก่อน · ข้อความเก่าซ่อน ข้อความใหม่ไม่มาถึง · กระซิบหาคนที่บล็อกเราไม่ได้", typeof blocked === "string" && blocked.includes("แล้ว") && hiddenOld === 0 && cAfter === 0 && typeof unavailable === "string" && unavailable.includes("ไม่ได้ออนไลน์"), { blocked, hiddenOld, cAfter, unavailable, cBlocked: (await chat(c)).blocked });
  await clickText(a, ".chat-a-tab", "ทั้งหมด");
  // หลังกระซิบ แท็บทั้งหมดยังส่งถึงคนเดิม (ปุ่มช่องขึ้น "ถึง ชื่อ") · ตั้งใจ: ส่งส่วนตัวผิดไปโลกแย่กว่า
  const sticky = (await chat(a)).target;
  check("7b หลังกระซิบ แท็บทั้งหมดยังส่งถึงคนเดิม ปุ่มช่องบอก \"ถึง ชื่อ\"", sticky.channel === "whisper" && sticky.label === `ถึง ${NAME_C}`, sticky);

  // 8 ปลดบล็อกจากปุ่ม ••• → ข้อความเก่าที่ยังเก็บไว้กลับมา
  await clickText(c, ".chat-a-tab", "•••");
  await c.shot("8-more-menu");
  await clickText(c, ".chat-a-do", NAME_A);
  const unblocked = await waitNotice(c, `ปลดบล็อก ${NAME_A} แล้ว`);
  await sleep(300);
  const back = has((await chat(c)).lines, MSG2);
  check("8 ปลดบล็อกจาก ••• แล้วเห็นข้อความเดิมอีก", typeof unblocked === "string" && unblocked.includes("ปลดบล็อก") && back === 1 && (await chat(c)).blocked.length === 0, { unblocked, back });

  // 9 รายงาน: ข กดชื่อ ก บนข้อความ → รายงาน → เลือกเหตุผล → ส่ง · แจ้งเมื่อเซิร์ฟเวอร์รับแล้ว · ซ้ำ = รายงานไปแล้ว
  await clickText(b, ".chat-a-tab", "ทั้งหมด"); // ข ยังอยู่แท็บส่วนตัวจากข้อ 6
  await clickName(b, MSG2);
  await clickText(b, ".chat-a-do", "รายงานข้อความ");
  await b.waitFor("กล่องรายงาน", `!!document.querySelector('.chat-a-layer[data-kind="report"]')`, 3000);
  await b.shot("9-report-dialog");
  const quote = await b.ev(`document.querySelector(".chat-a-quote")?.textContent ?? ""`);
  await clickText(b, ".chat-a-btn.yes", "ส่งรายงาน");
  const reported = await waitNotice(b, "ส่งรายงานแล้ว");
  await clickName(b, MSG2);
  await clickText(b, ".chat-a-do", "รายงานข้อความ");
  await clickText(b, ".chat-a-btn.yes", "ส่งรายงาน");
  const again = await waitNotice(b, "รายงานข้อความนี้ไปแล้ว");
  check("9 รายงานข้อความที่กด (ชื่อและข้อความในกล่อง) · แจ้งเมื่อรับแล้ว · ส่งซ้ำไม่บันทึกซ้ำ", quote.includes(NAME_A) && quote.includes(MSG2) && typeof reported === "string" && reported.includes("ส่งรายงานแล้ว") && typeof again === "string" && again.includes("ไปแล้ว"), { quote, reported, again });

  // 10 ส่งถี่: 8 ข้อความติดกัน · ที่ผ่านถึง ข เท่าที่เซิร์ฟเวอร์ตอบ ok · มีถูกจำกัดและแจ้ง
  await sleep(10_500); // พ้นหน้าต่าง 10 วินาทีของข้อความก่อนหน้า
  await clickText(a, ".chat-a-tab", "โลก"); // ส่งโลก (แท็บทั้งหมดของ ก ยังเป็นกระซิบจากข้อ 7)
  for (let i = 0; i < 8; i++) await say(a, `ถี่ ${i} ${RUN}`);
  await sleep(1500);
  const results10 = (await ctlLog(a)).filter((l) => l.startsWith("result|")).slice(-8);
  const okN = results10.filter((l) => l.includes("|true|")).length;
  const limited = results10.filter((l) => l.includes("rate-limited")).length;
  const gotB = (await chat(b)).lines.filter((l) => l.includes(`ถี่ `) && l.includes(RUN)).length;
  const rateNotice = (await notices(a)).some((n) => n.includes("ส่งถี่เกินไป"));
  check("10 ส่งถี่ถูกจำกัด (ไม่เกิน 5 ใน 10 วินาที ห่างกันอย่างน้อย 0.4 วินาที) · ข ได้เท่าที่ผ่าน · แจ้งให้รอ", okN >= 1 && okN <= 5 && limited >= 3 && gotB === okN && rateNotice, { okN, limited, gotB, rateNotice });

  // 11 หลุดทันทีหลังกดส่ง → ต่อใหม่ ส่ง requestId เดิม → ข เห็นครั้งเดียว
  await sleep(10_500);
  const DROP = `หลุดแล้วยังได้ ${RUN}`;
  await a.ev(`(() => { document.querySelector(".chat-a-input").focus(); return true })()`);
  await a.send("Input.insertText", { text: DROP });
  await key(a, "Enter");
  await a.ev("(() => { __upclass.link.debugDrop(); return true })()");
  await a.waitFor("ก ต่อใหม่", IN_ROOM, 30000);
  await waitLine(b, DROP, 15000).catch(() => null);
  await sleep(1500);
  const l11 = await ctlLog(a);
  const sendLine = l11.filter((l) => l.startsWith("send|") && l.endsWith(DROP)).at(-1);
  const rid = sendLine?.split("|")[1];
  const resent = l11.filter((l) => l === `resend|${rid}`).length;
  const gotDrop = has((await chat(b)).lines, DROP);
  const gotDropA = has((await chat(a)).lines, DROP);
  check("11 หลุดตอนส่ง: ต่อใหม่ส่งรหัสเดิม ข้อความขึ้นครั้งเดียวทั้งสองฝั่ง", !!rid && gotDrop === 1 && gotDropA === 1 && l11.some((l) => l.startsWith(`result|${rid}|true`)), { rid, resent, gotDrop, gotDropA });
  await a.shot("11-after-reconnect");
  await b.shot("11-b");

  const errs = pages.flatMap((p) => p.errors.map((e) => `${p.label}: ${e}`));
  check("12 ไม่มี error ในหน้าเว็บ", errs.length === 0, errs.length ? errs.slice(0, 5) : "ไม่มี");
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
