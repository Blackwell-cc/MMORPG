// (G7.215 แชมป์ ทีม G 2 ม.ค. 2027) ปุ่ม "ข้าม" ระหว่างภาพตีบวก กดจริงใน Chrome บนเซฟทิ้ง 3 ขนาดจอ อาวุธทุกอาชีพ ทั้งสำเร็จและพลาด
//   (packages/client) VITE_UPCLASS_CLERIC=1 node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/forge-skip.mts --client http://127.0.0.1:5174 --port 2667 --out <โฟลเดอร์> [--sizes 393x676,844x390] [--wait]
// คำขอตีบวกถูกหน่วง 0.7 วินาทีในหน้าเว็บ เพื่อดูว่าไม่มีปุ่มข้ามและไม่มีผลก่อนเซิร์ฟเวอร์ตอบ · โอกาสสำเร็จเป็นของเซิร์ฟเวอร์จริง ตีซ้ำจนเห็นทั้งสองแบบ
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { forgeStat, forgeStep } from "@upclass/shared/data/forge.ts";
import { forgeMaterialIds } from "@upclass/shared/data/forge-materials.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { FIRST_CLASSES } from "@upclass/shared/data/novice.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";
import { buildFor } from "../../packages/server/test/rooms/auto-player.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5174"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-forge-skip"))), LOCK = "D:/upclass-tmp/browser.lock";
if (/:5173|:2567/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของ");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `${opt("team", "forge-skip")} ${new Date().toISOString()}`);

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "forge-skip-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const server = createServer(services);
const port = Number(opt("port", "2667"));
await server.listen(port);
const db = new DatabaseSync(file, { timeout: 5000 });

const SMITH = NPC_BY_ID.get("smith")!;
/** อาวุธทุกชิ้นที่ชุดของทั้งหกอาชีพถือ: ตีบวกได้โดยไม่ต้องสวม */
const WEAPONS = [...new Set(FIRST_CLASSES.flatMap((job) => buildFor(job, 20).gear.map(([, item]) => item as string).filter((item) => forgeStat(item)?.weapon)))];
async function seed(tag: string) {
  const name = `Forge${tag}`, key = randomUUID(), now = Date.now();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  const put = db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)");
  db.prepare("UPDATE players SET level=20, exp=0, job_id='warrior', job_level=3, job_exp=0, coins=9000000 WHERE player_id=?").run(playerId);
  // +5 = สำเร็จ 45%: ตีไม่กี่ครั้งก็เห็นทั้งสำเร็จและพลาด
  WEAPONS.forEach((item, i) => { put.run(`${tag}-w${i}`, playerId, item, 1, now + i); db.prepare("INSERT INTO forge_levels(stack_id,level) VALUES(?,5)").run(`${tag}-w${i}`); });
  const mats = new Set(WEAPONS.flatMap((item) => Array.from({ length: 10 }, (_, lv) => forgeStep(lv, item)!.materials.map((m) => forgeMaterialIds(m)[0]!)).flat()));
  for (const m of mats) for (let i = 0; i < 12; i++) put.run(`${tag}-${m}-${i}`, playerId, m, 99, now);
  for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  await services.save.setLastMap(playerId, SMITH.mapId, { x: SMITH.x, y: SMITH.y + 66 });
  return { tag, name, key, playerId };
}
type Who = Awaited<ReturnType<typeof seed>>;

let W = 1366, H = 768, TOUCH = false, label = "";
const errors: string[] = [];
let proc: ChildProcess | undefined, send!: (method: string, params?: object) => Promise<any>;
async function launch() {
  const debug = await freePort();
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, "--window-size=1366,768", "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 20_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.method === "Runtime.exceptionThrown") errors.push(`${label} ${msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text}`.slice(0, 400));
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
  });
  send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Page.enable"); await send("Runtime.enable");
}
const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
const shot = async (name: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${label}-${name}.jpg`), Buffer.from(data, "base64")); };
/** จุดกลางของตัวที่มองเห็นและไม่มีอะไรบัง */
const box = (css: string) => js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(css)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`);
async function press(at: { x: number; y: number }) {
  if (TOUCH) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await sleep(50); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
}
const key = async (code: string, k: string, vk: number) => { for (const type of ["keyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, code, key: k, windowsVirtualKeyCode: vk }); await sleep(40); } };
const click = async (what: string, css: string, ms = 5000) => press(await until(what, () => box(css), ms));
const size = async (w: number, h: number, touch: boolean) => {
  [W, H, TOUCH] = [w, h, touch];
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  await send("Emulation.setTouchEmulationEnabled", { enabled: touch, maxTouchPoints: 5 });
  await sleep(600);
};

async function enter(p: Who) {
  await send("Page.navigate", { url: "about:blank" }); await sleep(400);
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + p.name)},${JSON.stringify(p.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},250);}` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.name, name: p.name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until(label + " เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 180_000);
  await until(label + " หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 150_000);
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  await sleep(1500);
  for (let k = 0; k < 4; k++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(500); }
  await js(`(() => {
    const sc = __upclass.scene, l = sc.link, f = l.sendForge.bind(l), u = sc.uiSound.bind(sc);
    Object.assign(window, { __forge: [], __answers: [], __sounds: [], __paint: [] });
    l.sendForge = (m) => { __forge.push(m); setTimeout(() => f(m), 700); return true; };
    l.on("forgeResult", (e) => __answers.push({ at: performance.now(), before: e.before, after: e.after, success: e.success, ok: e.ok }));
    sc.uiSound = (k, id) => { __sounds.push(k); return u(k, id); };
    // จดสิ่งที่อยู่บนจอทันทีที่ปุ่มข้ามทำงานเสร็จ (เครื่องช้าแล้วถามทีหลังอาจเลยช่วงที่ภาพผลค้าง)
    addEventListener('click', (e) => { if (e.target.closest?.('.bf-skip')) setTimeout(() => { window.__skipped = { ms: Math.round(performance.now() - e.timeStamp), paint: [...__paint] }; }); }, true);
    const P = CanvasRenderingContext2D.prototype, rect = P.fillRect, text = P.fillText;
    P.fillRect = function (x, y, w, h) { if (x === 0 && w === 840) __paint = []; return rect.call(this, x, y, w, h); };
    P.fillText = function (s, ...a) { if (this.canvas.className === "bf-motion") __paint.push(s); return text.call(this, s, ...a); };
  })()`);
  await js("__upclass.scene.requestInteract('smith', performance.now(), true)");
  await click(label + " แท็บตีบวก", ".bron-nav [data-tab=upgrade]", 15_000);
  await until(label + " ภาพตีบวก", () => js("!!document.querySelector('.bf-motion')"), 15_000); await sleep(600);
}
/** สิ่งที่เห็นในหน้าตีบวกตอนนี้ · ระยะวัดเป็นหน่วยของภาพ 840x360 */
const look = () => js(`(() => {
  const q = (c) => document.querySelector(c), go = q(".forge-shop .bf-go"), skip = q(".bf-skip"), c = q(".bf-motion"), b = c?.getBoundingClientRect();
  const out = { sent: __forge.length, answers: __answers.length, last: __answers.at(-1), paint: __paint, go: go?.textContent, goOff: go?.disabled, feedback: q(".bf-feedback")?.textContent, max: !!q(".bf-max"), stage: b && [b.width, b.height].map(Math.round), skip: undefined };
  if (!skip) return out;
  const r = skip.getBoundingClientRect(), s = skip.firstElementChild.getBoundingClientRect(), x = (v) => (v - b.left) / b.width * 840, y = (v) => (v - b.top) / b.height * 360;
  const gap = (cx, cy) => Math.round(Math.hypot(Math.max(x(s.left) - cx, 0, cx - x(s.right)), Math.max(y(s.top) - cy, 0, cy - y(s.bottom))) - 116);
  const on = document.elementFromPoint(s.x + s.width / 2, s.y + s.height / 2);
  return { ...out, skip: { text: skip.textContent, tap: [r.width, r.height].map(Math.round), face: [s.width, s.height].map(Math.round), inside: s.left >= b.left && s.right <= b.right && s.top >= b.top && s.bottom <= b.bottom, seen: !!on && skip.contains(on) && r.bottom <= innerHeight && r.top >= 0,
    item: gap(640, 162), won: gap(420, 145), textGap: Math.round(290 - y(s.bottom)), go: Math.round(go.getBoundingClientRect().top - r.bottom), cut: skip.scrollWidth > skip.clientWidth + 1 } };
})()`);
const rows: unknown[] = [];
/** ตีหนึ่งครั้งแล้วข้าม · คืนผลของเซิร์ฟเวอร์ */
async function forgeOnce(name: string, pictures = false) {
  const before = await look();
  assert.equal(before.goOff, false, `${label} ${name} ปุ่มตีบวกกดได้ ${JSON.stringify(before)}`);
  await click("ตีบวก", ".forge-shop .bf-go:not([disabled])");
  for (let k = 0; k < 4; k++) { await sleep(100); const w = await look(); if (w.answers > before.answers) break; assert.ok(!w.skip && !w.paint.some((s: string) => s.startsWith("ตีบวก")), `${label} ${name} ผลขึ้นก่อนคำตอบ ${JSON.stringify(w)}`); }
  const play = await until(`${label} ${name} ปุ่มข้าม`, async () => { const v = await look(); return v.skip && v; }, 8000);
  assert.equal(play.answers, before.answers + 1, label);
  if (pictures) { await sleep(900); await shot(`${name}-1-playing`); }
  const text = play.last.success ? "ตีบวกสำเร็จ" : "ตีบวกไม่สำเร็จ", mid = await look();
  assert.ok(mid.skip && !mid.paint.some((s: string) => s.startsWith(text)), `${label} ${name} ยังไม่เฉลยก่อนกดข้าม ${JSON.stringify(mid)}`);
  assert.ok(mid.skip.inside && mid.skip.seen && !mid.skip.cut && mid.skip.item >= 0 && mid.skip.won >= 0 && mid.skip.textGap > 0 && mid.skip.go > 0, `${label} ${name} ตำแหน่งปุ่ม ${JSON.stringify(mid)}`);
  if (TOUCH) assert.ok(Math.min(...mid.skip.tap) >= 40, `${label} เป้าแตะ ${mid.skip.tap}`);
  await js("window.__skipped = undefined");
  const at = Date.now(); await click("ข้าม", ".bf-skip");
  const end = await until(`${label} ${name} ผลหลังข้าม`, async () => { const v = await look(); return !v.skip && v; }, 1500), ms = Date.now() - at;
  const cut = await until(`${label} ${name} กดข้ามติด`, () => js("window.__skipped"), 1500);
  assert.ok(end.max || cut.paint.some((s: string) => s.startsWith(text)), `${label} ${name} ภาพผล ${JSON.stringify([cut, end, ms])}`);
  assert.equal(end.feedback ?? (end.max ? "max" : ""), end.max ? end.feedback ?? "max" : (play.last.success ? "ตีบวกสำเร็จ +" : "ตีบวกพลาด ระดับ +") + play.last.after, `${label} ${name}`);
  assert.deepEqual([end.sent, end.answers, end.max || end.goOff], [before.sent + 1, before.answers + 1, end.max], `${label} ${name} ไม่ส่งซ้ำและตีต่อได้ ${JSON.stringify(end)}`);
  if (pictures) await shot(`${name}-2-skipped`);
  rows.push({ page: label, weapon: name, ...play.last, at: undefined, skipMs: cut.ms, seenMs: ms, stage: mid.stage, skip: mid.skip });
  return play.last as { before: number; after: number; success: boolean };
}
/** ภาพเต็มไม่กดข้าม: ปุ่มอยู่จนจบ ไม่ทับผล แล้วหายเอง */
async function watchFull(name: string) {
  const before = await look();
  await click("ตีบวก", ".forge-shop .bf-go:not([disabled])");
  const play = await until(`${label} ปุ่มข้าม`, async () => { const v = await look(); return v.skip && v; }, 8000);
  await until(`${label} ผลในภาพเต็ม`, async () => (await look()).paint.some((t: string) => t.startsWith("ตีบวก")), 8000); await sleep(500);
  const shown = await look(); await shot(`${name}-0-full-result`);
  assert.ok(shown.skip.item >= 0 && shown.skip.won >= 0 && shown.skip.textGap > 0, `${label} ${JSON.stringify(shown)}`);
  const end = await until(`${label} จบเอง`, async () => { const v = await look(); return !v.skip && v; }, 8000);
  assert.deepEqual([end.sent, end.goOff], [before.sent + 1, false], label);
  rows.push({ page: label, weapon: name, full: true, ...play.last, at: undefined });
}
/** เลือกชิ้นนี้แล้วตีต่อเนื่องจนเห็นทั้งสำเร็จและพลาด ระดับบนจอตรงกับฐานข้อมูลทุกครั้ง */
async function both(p: Who, i: number, pictures: boolean) {
  const id = `${p.tag}-w${i}`, name = WEAPONS[i]!, seen = new Set<boolean>();
  await js(`document.querySelector('.bf-slot[data-stack="${id}"]').scrollIntoView({ block: "center" })`); await sleep(200);
  await click(name, `.bf-slot[data-stack="${id}"]`); await sleep(400);
  for (let n = 0; n < 30 && seen.size < 2; n++) {
    const r = await forgeOnce(name, pictures && n < 6);
    seen.add(r.success);
    assert.equal(Number((db.prepare("SELECT level FROM forge_levels WHERE stack_id=?").get(id) as any).level), r.after, `${label} ${name} ระดับจริง`);
    if (r.after >= 9) break;
  }
  console.log("ผ่าน", label, name, [...seen].map((x) => x ? "สำเร็จ" : "พลาด").join(" "));
  return seen;
}

let failed: unknown;
try {
  await launch();
  for (const [tag, w, h, touch] of [["d", 1366, 768, false], ["p", 393, 676, true], ["l", 844, 390, true]] as const) {
    if (!opt("sizes", `${w}x${h}`).split(",").includes(`${w}x${h}`)) continue;
    label = `${w}x${h}`; await size(w, h, touch);
    const who = await seed(tag); await enter(who); await shot("open");
    const all = new Set<boolean>();
    for (let i = 0; i < (touch ? 2 : WEAPONS.length); i++) for (const r of await both(who, i, i === 0)) all.add(r);
    assert.equal(all.size, 2, label);
    await watchFull(WEAPONS[touch ? 1 : WEAPONS.length - 1]!);
    // เสียงทั้งหมดมาจากการกดปุ่ม ภาพตีบวกไม่มีเสียงของตัวเองที่ต้องหยุด
    assert.deepEqual((await js("[...new Set(__sounds)]")).filter((k: string) => !["click", "uiTab", "uiOpen"].includes(k)), [], label);
  }
  assert.deepEqual(errors, []);
  console.log("ผ่านทุกหน้า", OUT);
} catch (e) { failed = e; console.error("ไม่ผ่าน", e, errors); await shot("99-failed").catch(() => {}); }
finally {
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ rows, errors, failed: failed && String(failed) }, null, 1));
  // ปิดทุกอย่างโดยไม่รอเกินเวลา ล็อกเบราว์เซอร์ต้องคืนเสมอ
  const soon = (p: Promise<unknown> | undefined) => Promise.race([Promise.resolve(p).catch(() => {}), sleep(8000)]);
  await soon(send?.("Browser.close"));
  await sleep(1000); if (proc && proc.exitCode === null) proc.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await soon(server.gracefullyShutdown(false));
  db.close(); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
process.exit(failed ? 1 : 0);
