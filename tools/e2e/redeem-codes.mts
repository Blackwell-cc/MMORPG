// (G11.103 G11.104 แชมป์ ทีม A 31 ธ.ค. 2026) กรอกโค้ดและชวนเพื่อนใน Chrome จริง บนเซฟทิ้ง มีบัญชีจริงในเครื่องนี้เท่านั้น
//   คนชวนเปิดหน้าต่าง ใส่โค้ดผิด ใส่โค้ดทีมงาน ลองโค้ดตัวเอง → เพื่อนใส่โค้ด แล้วเปลี่ยนอาชีพผ่านห้องเกมจริง → คนชวนได้จดหมาย กดรับการ์ด
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5311 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/redeem-codes.mts --client http://127.0.0.1:5311 --out <โฟลเดอร์> [--size 1366x768] [--touch] [--wait]
// (G11.110) หน้าตาตรวจครบทุกขนาดในรอบเดียว: คอม 1366x768 และ 1920x1080 · --touch = 844x390 390x844 360x780 และตอนแป้นพิมพ์ขึ้น
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

import { REDEEM } from "@upclass/shared/data/redeem.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { Accounts } from "../../packages/server/src/auth/accounts.ts";
import { CharacterEntry } from "../../packages/server/src/auth/character-entry.ts";
import { FileMailer } from "../../packages/server/src/auth/mailer.ts";
import { AccountRecovery } from "../../packages/server/src/auth/recovery.ts";
import { cookieName } from "../../packages/server/src/auth/cookie.ts";
import { createStaffCode, REDEEM_TEXT } from "../../packages/server/src/auth/redeem.ts";
import { startRedeemCodes } from "../../packages/server/src/auth/redeem-start.ts";
import { accountSetup } from "../../packages/server/src/auth/setup.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { recordClassPathTalk } from "../../packages/server/src/world/world-services.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5311"), TOUCH = args.includes("--touch");
const [W, H] = opt("size", TOUCH ? "844x390" : "1366x768").split("x").map(Number) as [number, number];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-redeem-codes"))), LOCK = "D:/upclass-tmp/browser.lock";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `${opt("team", "redeem-codes")} ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "redeem-e2e-")), file = path.join(temp, "save.sqlite");
setNoviceMode(true);
const services = createDurableServices(file);
const accounts = new Accounts(file, Date.now, { derive: async (p, s) => createHash("sha512").update(s + p).digest() });
const codes = startRedeemCodes(accounts);
const rooms: any[] = [];
const wrapRoom = ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } }) as any;
const server = createServer(services, accountSetup({ wrapRoom }, accounts, CLIENT, false, new CharacterEntry(accounts, services.save), new AccountRecovery(accounts, new FileMailer(undefined)), codes));
const port = await freePort();
await server.listen(port);
const row = (q: string, ...v: (string | number)[]) => accounts.db.prepare(q).get(...v) as any;
const run = (q: string, ...v: (string | number)[]) => accounts.db.prepare(q).run(...v);

/** สร้างบัญชีในหน้าสมัครจริง (G11.119): โค้ดเพื่อนผิดก่อน แล้วแก้ให้ถูก → คุกกี้ของบัญชีใหม่ */
async function signUpPage(username: string, friendCode: string): Promise<string> {
  const message = () => js("document.querySelector('#message').textContent") as Promise<string>;
  const made = () => row("SELECT count(*) n FROM login_accounts WHERE username=?", username).n as number;
  const fill = async (id: string, text: string) => { await js(`document.querySelector("#${id}").select()`); await send("Input.insertText", { text }); };
  await send("Network.clearBrowserCookies");
  await send("Page.navigate", { url: `${CLIENT}/account.html?${new URLSearchParams({ port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("หน้าบัญชีพร้อม", () => js("document.readyState === 'complete' && !!document.querySelector('#register')?.onclick"), 15_000);
  await sleep(1200);
  assert.equal(await js("document.querySelector('#friend-row').offsetHeight"), 0, "หน้าเข้าสู่ระบบไม่มีช่องโค้ดเพื่อน");
  await press((await box(all("#register")))!);
  await until("ช่องโค้ดเพื่อน", () => js("document.querySelector('#friend-row').offsetHeight > 0"), 3000);
  const secret = randomUUID();
  await fill("username", username); await fill("password", secret); await fill("confirm", secret); await fill("friend-code", "ABCD-2345");
  for (const [w, h] of [[W, H], ...SIZES, ...(TOUCH ? [[844, 390]] : [])] as [number, number][]) {
    await resize(w, h);
    assert.deepEqual(await js(`(() => { const bad = [], seen = (e) => e.getBoundingClientRect().height > 0, els = [...document.querySelectorAll(".account-card form:not(#forgot-form) :is(input,button,label,small)")].filter(seen);
      for (const e of els) { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || (e.tagName !== "INPUT" && e.scrollWidth > e.clientWidth + 1)) bad.push("out " + (e.id || e.textContent)); }
      els.forEach((e, i) => els.slice(i + 1).forEach((o) => { if (e.contains(o) || o.contains(e)) return; const a = e.getBoundingClientRect(), c = o.getBoundingClientRect(); if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) bad.push("overlap " + (e.id || e.textContent) + " / " + (o.id || o.textContent)); }));
      if (document.documentElement.scrollWidth > innerWidth) bad.push("sideways"); return bad; })()`), [], view);
    console.log("หน้าสมัคร", view, "สูง", await js("document.documentElement.scrollHeight"), "จอ", h); await shot("5-sign-up");
  }
  await resize(W, H);
  await js("document.querySelector('#submit').scrollIntoView({ block: 'center' })"); await sleep(200);
  await press((await box(all("#submit")))!);
  await until("บอกว่าโค้ดผิด", async () => (await message()) === REDEEM_TEXT.unknownFriend, 8000); await shot("5-sign-up-wrong");
  assert.equal(made(), 0, "โค้ดผิดไม่สร้างบัญชี");
  await fill("friend-code", friendCode.toLowerCase());
  await js("document.querySelector('#submit').scrollIntoView({ block: 'center' })"); await sleep(200);
  await press((await box(all("#submit")))!);
  await until("ไปหน้าตัวละคร", () => js("location.pathname === '/characters.html'"), 15_000);
  assert.equal(made(), 1);
  return ((await send("Network.getCookies", { urls: [`http://127.0.0.1:${port}/`] })).cookies as { name: string; value: string }[]).find((c) => c.name === cookieName)!.value;
}
async function signUp(username: string, name: string, have?: string) {
  const token = have ?? (await accounts.register(username, randomUUID())).token;
  const res = await fetch(`http://127.0.0.1:${port}/account-api/create-character`, { method: "POST", headers: { Origin: CLIENT, "Content-Type": "application/json", Cookie: `${cookieName}=${token}` }, body: JSON.stringify({ slot: "main", name, appearance: "M01:3:0" }) });
  assert.equal(((await res.json()) as any).ok, true);
  const id = accounts.session(token)!.id;
  return { token, id, hero: String(row("SELECT player_id FROM players WHERE player_key=?", accounts.slotKey(id, "main")).player_id) };
}
type Who = Awaited<ReturnType<typeof signUp>>;
const runtime = (p: Who) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])]).filter((r: any) => r.playerId === p.hero).at(-1);
const mails = (p: Who) => row("SELECT count(*) n FROM mail_messages WHERE player_id=?", p.hero).n as number;

const errors: string[] = [];
let proc: ChildProcess | undefined, send!: (method: string, params?: object) => Promise<any>;
async function launch() {
  const debug = await freePort();
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, `--window-size=${W},${H}`, "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 20_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
  });
  send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: TOUCH });
  if (TOUCH) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
}
const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
let view = `${W}x${H}`;
const shot = async (name: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${name}-${view}.jpg`), Buffer.from(data, "base64")); };
/** ปุ่มที่มองเห็นและไม่มีอะไรบัง */
const box = (find: string) => js(`(() => { for (const e of ${find}) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`);
const all = (sel: string) => `document.querySelectorAll(${JSON.stringify(sel)})`;
async function press(at: { x: number; y: number }, button: "left" | "right" = "left") {
  if (TOUCH) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await sleep(50); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : button, clickCount: type === "mouseMoved" ? 0 : 1 });
}
const key = async (code: string, k: string, vk: number, text?: string) => { const p = { code, key: k, windowsVirtualKeyCode: vk, ...(text ? { text } : {}) }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await sleep(30); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
/** พิมพ์ทีละปุ่มจริง: เกมที่ฟังคีย์อยู่จะเห็นถ้าหน้าต่างไม่กันไว้ */
async function type(text: string) { for (const c of text) await key(/[a-z]/i.test(c) ? "Key" + c.toUpperCase() : /\d/.test(c) ? "Digit" + c : "Minus", c, /[a-z0-9]/i.test(c) ? c.toUpperCase().charCodeAt(0) : 189, c); }
const enter = () => key("Enter", "Enter", 13, "\r");
const esc = () => key("Escape", "Escape", 27);
const said = () => js("document.querySelector('.set-codes-said').textContent") as Promise<string>;
const says = (text: string) => until("ข้อความ " + text, async () => (await said()).includes(text), 8000);
const counts = () => js("[...document.querySelectorAll('.set-codes-counts strong')].map((e) => e.textContent).join(' ')") as Promise<string>;
const at = () => js("(() => { const p = __upclass.scene.selfPos(); return Math.round(p.x) + ',' + Math.round(p.y); })()") as Promise<string>;
const settingsOpen = () => js("__upclass.scene.hud.settingsWindow.isOpen") as Promise<boolean>;
const panelOpen = () => js("!document.querySelector('.set-codes').hidden") as Promise<boolean>;
/** ทุกอย่างในแผงอยู่ในกรอบจอ ไม่ต้องเลื่อน ตัวหนังสือไม่ถูกตัด วลีไม่หักกลาง ปุ่มไม่ทับกัน ภาพของมาครบ ตัวเล็กสุด 12 px */
const fits = async (scroll = false) => assert.deepEqual(await js(`(() => { const box = document.querySelector(".set-codes .set-leave-box"), b = box.getBoundingClientRect(), bad = [];
  const seen = (e) => e.getBoundingClientRect().width > 0, name = (e) => (e.className || e.tagName) + ":" + (e.textContent || e.value || "").slice(0, 30);
  if (b.left < 0 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1) bad.push("box");
  for (const e of box.querySelectorAll("button,input,p,b,strong,span,label,small,li,dd,dt")) { const r = e.getBoundingClientRect(); if (r.width && (r.left < b.left - 1 || r.right > b.right + 1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline"))) bad.push(name(e)); }
  if (!${scroll} && box.scrollHeight > box.clientHeight + 1) bad.push("scroll " + box.scrollHeight + "/" + box.clientHeight);
  for (const e of box.querySelectorAll(".set-ph,.set-gift small,.set-codes-counts span,.set-codes-note,.set-btn")) { if (!seen(e)) continue; const t = document.createRange(); t.selectNodeContents(e); const tops = [...t.getClientRects()].filter((r) => r.width > 1).map((r) => r.top); if (Math.max(...tops) - Math.min(...tops) > 6) bad.push("broken line " + name(e)); }
  for (const t of box.querySelectorAll(".set-gift")) { const a = t.getBoundingClientRect(); if (a.width) for (const e of t.querySelectorAll("*")) { const r = e.getBoundingClientRect(); if (r.left < a.left - 1 || r.right > a.right + 1) bad.push("out of tile " + name(e)); } }
  for (const m of box.querySelectorAll(".set-gift img")) if (seen(m) && !m.naturalWidth) bad.push("no picture " + m.src);
  const hit = [...box.querySelectorAll("button,input")].filter(seen).map((e) => [e, e.getBoundingClientRect()]);
  hit.forEach(([e, a], n) => hit.slice(n + 1).forEach(([o, c]) => { if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) bad.push("overlap " + name(e) + " / " + name(o)); }));
  if (${TOUCH}) for (const e of box.querySelectorAll("*")) if (seen(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) bad.push("small text " + name(e));
  for (const e of document.querySelectorAll(".set-account .set-btn:not([hidden])")) if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) bad.push("menu:" + e.textContent);
  return bad; })()`), [], view);
const resize = async (w: number, h: number) => { view = `${w}x${h}`; await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: TOUCH }); await sleep(1200); };
const SIZES: [number, number][] = TOUCH ? [[390, 844], [360, 780]] : [[1920, 1080]];
/** หน้าเดียวกันที่ขนาดอื่น แล้วกลับขนาดเดิม */
async function everySize(name: string, scroll = false) {
  await fits(scroll); await shot(name);
  for (const [w, h] of SIZES) { await resize(w, h); await fits(scroll); await shot(name); }
  await resize(W, H);
}
/** ชี้ (คอม) หรือแตะ (มือถือ) ช่องของรางวัล: กล่องรายละเอียดขึ้นในจอ แตะที่อื่นแล้วหาย */
async function tip() {
  const tile = (await box(all(".set-codes-offer .set-gift")))!;
  if (TOUCH) await press(tile); else await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...tile, button: "none" });
  const r = await until("กล่องรายละเอียด", () => js("(() => { const e = document.querySelector('.itip:not([hidden])'); if (!e) return; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: innerWidth, h: innerHeight, text: e.textContent }; })()"), 4000);
  assert.ok(r.l >= 0 && r.t >= 0 && r.r <= r.w && r.b <= r.h, "กล่องรายละเอียดอยู่ในจอ " + JSON.stringify(r));
  await shot("2-tip");
  const away = (await js("(() => { const r = document.querySelector('.set-codes h3').getBoundingClientRect(); return { x: r.left + 8, y: r.top + r.height / 2 }; })()")) as { x: number; y: number };
  if (TOUCH) await press(away); else await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...away, button: "none" });
  await until("กล่องรายละเอียดหาย", () => js("!document.querySelector('.itip:not([hidden])')"), 3000);
}
/** จอสัมผัส: แตะช่องใส่โค้ดก่อนพิมพ์ (หน้าไม่เรียกแป้นพิมพ์เอง) */
async function field() {
  if (!TOUCH) return;
  assert.notEqual(await js("document.activeElement.id"), "set-codes-input", "เปิดหน้าแล้วแป้นพิมพ์ไม่ขึ้นเอง");
  await press((await box(all("#set-codes-input")))!); await sleep(200);
}
/** แป้นพิมพ์มือถือขึ้น (จำลองส่วนที่เห็นหดลง): ช่องใส่โค้ดยังเห็น */
async function keyboard() {
  for (const [w, h] of [[W, H], ...SIZES] as [number, number][]) {
    await resize(w, h);
    const kb = Math.round(h * (h < w ? 0.52 : 0.4));
    await js(`(() => { document.querySelector("#set-codes-input").focus(); Object.defineProperty(visualViewport, "height", { configurable: true, get: () => innerHeight - ${kb} }); visualViewport.dispatchEvent(new Event("resize")); })()`); await sleep(400);
    const r = await js("(() => { const i = document.querySelector('#set-codes-input').getBoundingClientRect(), g = document.querySelector('.set-codes .set-leave-go').getBoundingClientRect(); return [Math.min(i.top, g.top), Math.max(i.bottom, g.bottom)]; })()");
    assert.ok(r[0] >= 0 && r[1] <= h - kb, `แป้นพิมพ์สูง ${kb} ที่ ${view}: ช่องอยู่ที่ ${r}`);
    await shot("2-keyboard");
    await js("(() => { delete visualViewport.height; visualViewport.dispatchEvent(new Event('resize')); })()");
  }
  await resize(W, H);
}
async function openCodes() {
  await js("__upclass.scene.hud.settingsWindow.open(null)"); await sleep(400);
  await press(await until("ปุ่มกรอกโค้ด", () => box(all(".set-codes-open:not([hidden])")), 10_000));
  await until("หน้าต่างโค้ด", panelOpen, 3000);
  await until("โค้ดของฉัน", async () => /^[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(await js("document.querySelector('.set-codes-own').value")), 8000);
  await sleep(300);
}
async function open(p: Who) {
  await send("Page.navigate", { url: "about:blank" }); await sleep(500);
  await send("Network.setCookie", { name: cookieName, value: p.token, url: `http://127.0.0.1:${port}/`, httpOnly: true });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", entry: "1", slot: "main", port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos()"), 150_000);
  await until("หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 120_000);
  await sleep(1200);
  for (let i = 0; i < 4; i++) { const b = await box(all(".un-window .un-go")); if (!b) break; await press(b); await sleep(500); }
}
let failed: unknown;
try {
  const inviter = await signUp("e2e_inviter", "Inviter" + W), late = await signUp("e2e_late", "Late" + W);
  const staff = createStaffCode(accounts.db, { code: "WASD-E2099", title: "ของขวัญทดสอบ", items: [{ itemTypeId: "use.boost-base-bound", qty: 1 }], coins: 500, startsAt: Date.now() - 1000, endsAt: Date.now() + 3_600_000, uses: 1 });
  await launch(); await send("Network.enable");
  // 1. คนชวน
  await open(inviter);
  const start = await at();
  await js("__upclass.scene.hud.settingsWindow.open(null)"); await sleep(700); await shot("1-settings"); await js("__upclass.scene.hud.settingsWindow.close()");
  await openCodes(); await everySize("2-codes"); await tip();
  assert.deepEqual(await js("[...document.querySelectorAll('.set-codes-offer .set-gift')].map((e) => e.dataset.item + '|' + e.querySelector('b').textContent)"), REDEEM.inviterReward.map((i) => `${i.itemTypeId}|×${i.qty}`));
  await field(); if (TOUCH) await keyboard();
  const mine = (await js("document.querySelector('.set-codes-own').value")) as string;
  assert.equal(await counts(), "0 0 0/10");
  await type("wasdwasd"); await enter(); await says(REDEEM_TEXT.unknown); await fits(); await shot("3-wrong");
  await js("document.querySelector('#set-codes-input').select()");
  await type(staff.toLowerCase()); await enter(); await says("ส่งเข้าจดหมายแล้ว"); await sleep(400);
  assert.equal(await js("[...document.querySelectorAll('.set-codes-got .set-gift')].map((e) => e.textContent).join(' ')"), "×1คัมภีร์ดาวรุ่งEXP ตัวละคร×1.5 · 1 ชั่วโมง ×500เหรียญ");
  await everySize("4-staff", TOUCH);
  assert.equal(mails(inviter), 1);
  await type(staff); await press((await box(all(".set-codes .set-leave-go")))!); await says("ใช้โค้ดนี้ไปแล้ว");
  await js("document.querySelector('#set-codes-input').select()");
  await type(mine); await enter(); await says("โค้ดของคุณเอง");
  assert.equal(await at(), start, "พิมพ์ WASD ในช่องแล้วตัวละครไม่เดิน");
  assert.equal(mails(inviter), 1);
  await press((await box(`[...${all(".set-codes-line button")}].filter((b) => b.type === "button")`))!); await sleep(400);
  console.log("ปุ่มคัดลอก:", await js("[...document.querySelectorAll('.set-codes-line button')].find((b) => b.type === 'button').textContent"));
  await esc(); await sleep(300);
  assert.deepEqual([await panelOpen(), await settingsOpen()], [false, true], "Esc ปิดเฉพาะหน้าโค้ด");
  await esc(); await sleep(300); assert.equal(await settingsOpen(), false);
  console.log("1 คนชวน: โค้ดผิด โค้ดทีมงาน ใช้ซ้ำ โค้ดตัวเอง และ Esc ถูกทุกข้อ");
  // 2. เพื่อน
  const friend = await signUp("e2e_friend", "Friend" + W, await signUpPage("e2e_friend", mine));
  // คนที่เล่นอยู่แล้วใส่ในเกมไม่ได้
  await open(late); await openCodes(); await field();
  await type(mine.toLowerCase()); await enter(); await says(REDEEM_TEXT.signUpOnly); await fits(); await shot("5-late");
  await open(friend);
  assert.deepEqual([codes.view(inviter.id).invited, codes.view(inviter.id).reached], [1, 0]);
  const rt = runtime(friend); rt.state.level = 10; run("UPDATE players SET level=10 WHERE player_id=?", friend.hero);
  await recordClassPathTalk(friend.hero);
  await js(`__upclass.scene.link.sendChangeJob({ requestId: crypto.randomUUID(), jobId: "archer" })`);
  await until("เปลี่ยนอาชีพ", () => row("SELECT job_id FROM players WHERE player_id=?", friend.hero).job_id === "archer", 8000);
  await until("รางวัลคนชวน", () => mails(inviter) === 2, 3000);
  assert.equal(mails(friend), 0);
  await sleep(1500);
  await js("document.activeElement?.blur()"); await openCodes(); await js("document.querySelector('#set-codes-input').select()");
  await type(codes.view(inviter.id).code); await enter(); await says(REDEEM_TEXT.signUpOnly);
  console.log("2 เพื่อนใส่โค้ดตอนสมัคร คนเล่นอยู่แล้วใส่ไม่ได้ เปลี่ยนอาชีพผ่านห้องเกม คนชวนได้จดหมายทันที");
  // 3. คนชวนกลับมารับของ
  await open(inviter);
  await js("__upclass.scene.hud.mailbox.open()"); await sleep(900);
  await press(await until("จดหมายชวนเพื่อน", () => box(`[...${all(".mailbox-window button")}].filter((b) => b.textContent.includes(${JSON.stringify(REDEEM_TEXT.inviterTitle)}))`), 5000)); await sleep(500);
  await shot("6-mail");
  await js("document.querySelector('.mb-claim').scrollIntoView({ block: 'center' })"); await sleep(300);
  await press(await until("ปุ่มรับของ", () => box(all(".mb-claim:not([disabled])")), 5000));
  await until("การ์ดเข้ากระเป๋า", async () => { const bag = await services.save.getInventory(inviter.hero); return REDEEM.inviterReward.every((i) => bag.some((s) => s.itemTypeId === i.itemTypeId && s.qty >= i.qty)); }, 6000);
  await js("document.querySelector('.mailbox-window').close()");
  // หน้าจอตอนครบ 10 คน
  for (let i = 1; i < REDEEM.paidFriends + 2; i++) run("INSERT INTO invites(account_id,inviter_id,entered_at,changed_at,inviter_state,friend_state) VALUES(?,?,1,1,?,'none')", "fill" + i, inviter.id, i < REDEEM.paidFriends ? "paid" : "over");
  await openCodes(); assert.equal(await counts(), "12 12 10/10"); await everySize("7-full");
  console.log("3 รับการ์ดจากจดหมายแล้ว และหน้าจอบอกว่าครบ 10 คน");
  if (TOUCH) { await js("__upclass.scene.hud.settingsWindow.close()"); await resize(H, W); await js("__upclass.scene.hud.settingsWindow.open(null)"); await sleep(500); await shot("9-portrait-settings"); await fits(); }
  assert.deepEqual(errors, []);
  console.log("ผ่านทุกข้อ", `${W}x${H}`, OUT);
} catch (e) { failed = e; console.error("ไม่ผ่าน", e, errors); await shot("99-failed").catch(() => {}); }
finally {
  // ปิดทุกอย่างโดยไม่รอเกินเวลา ล็อกเบราว์เซอร์ต้องคืนเสมอ
  const soon = (p: Promise<unknown> | undefined) => Promise.race([Promise.resolve(p).catch(() => {}), sleep(8000)]);
  await soon(send?.("Browser.close"));
  await sleep(1000); if (proc && proc.exitCode === null) proc.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await soon(server.gracefullyShutdown(false));
  accounts.close(); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
process.exit(failed ? 1 : 0);
