// (G15.74 G15.75 G15.77 แชมป์ ทีม G 1 ม.ค. 2027) หน้าสกิลบนมือถือทุกอาชีพ เล่นจริงใน Chrome บนเซฟทิ้ง
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/phone-skill-page.mts --client http://127.0.0.1:5174 --out <โฟลเดอร์> [--wait] [--jobs novice,cleric] [--look] [--desktop <report.json ก่อนแก้> --same 1366x768,844x390]
// เปิดจากปุ่มเมนูด้วยการแตะ กดทุกสกิลในผัง แล้ววัดว่าตัวเลขเทียบระดับเห็นครบเหนือปุ่มโดยไม่เลื่อน ป้ายชนิดอยู่ในกรอบ ปิดแล้วเมนูไม่ค้าง
// --look = เก็บภาพและค่าอย่างเดียว ไม่ตัดสิน · --desktop = ตำแหน่งทุกชิ้นบนจอใน --same (ปกติจอคอม) ต้องเท่ารายงานเดิม
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ
import strict from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { FIRST_CLASSES, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { SKILL_TREE_REFUND, growthLedger } from "../../packages/server/src/growth/room-growth.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";
import { buildFor } from "../../packages/server/test/rooms/auto-player.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5174"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-phone-skill-page"))), LOCK = "D:/upclass-tmp/browser.lock";
const SIZES = opt("sizes", "1366x768,844x390,667x375,393x676").split(",").map((s) => s.split("x").map(Number) as [number, number]), LOOK = args.includes("--look");
const JOBS = opt("jobs", ["novice", ...FIRST_CLASSES].join(",")).split(",") as NoviceClass[], MAP = "meadow-01";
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
fs.writeFileSync(path.join(LOCK, "who"), `${opt("team", "phone-skill-page")} ${new Date().toISOString()}`);

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "phone-skill-page-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const rooms: any[] = [];
// มอนตีไม่เข้า: ตัวละครไม่ล้มกลางการทดสอบ
const wrapRoom = ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); (this as any).hitPlayer = () => {}; rooms.push(this); } }) as any;
const server = createServer(services, { wrapRoom });
const port = Number(opt("port", "2667"));
await server.listen(port);
const db = new DatabaseSync(file, { timeout: 5000 });

const defs = (job: NoviceClass) => (job === "novice" ? NOVICE_SKILLS : [...CLASS_SKILLS[job].book.values()]) as any[];
/** ท่าที่ไม่มีเงื่อนไขก่อนเรียน: จอละหนึ่งสกิล */
const free = (job: NoviceClass) => defs(job).filter((d) => !d.needs && !d.needsAny && !d.alsoNeeds && !d.mastery && !d.pointGate && d.inGame !== false);
/** Job ต่ำ = แต้มหมดก่อนเต็มระดับ · Job สูง = เต็มระดับก่อน (ได้เห็นทั้งสองข้อความ) */
const JOB_LEVEL: Record<NoviceClass, number> = { novice: 10, warrior: 3, archer: 3, mage: 25, assassin: 25, cleric: 3 };
async function seed(job: NoviceClass) {
  const name = `Pop${job.slice(0, 6)}`, key = randomUUID(), now = Date.now();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  if (job === "novice") db.prepare("UPDATE players SET level=9, exp=0, job_level=10, job_exp=0 WHERE player_id=?").run(playerId);
  else {
    const b = buildFor(job, 20), n = (k: string) => b.stats[k] ?? 0;
    db.prepare("UPDATE players SET level=20, exp=0, job_id=?, job_level=?, job_exp=0, str_added=?, agi_added=?, dex_added=?, vit_added=?, int_added=? WHERE player_id=?").run(job, JOB_LEVEL[job], n("str"), n("agi"), n("dex"), n("vit"), n("int"), playerId);
    await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
    db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
    for (const [slot, item] of b.gear) db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,locked,created_at,equipped_at) VALUES(?,?,?,?,0,?,?)").run(playerId, slot, `${key}-${slot}`, item, now, now);
    for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  }
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  await services.save.setLastMap(playerId, MAP, MAP_LAYOUTS[MAP]!.spawn);
  return { job, name, key, playerId };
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
const PAGE = ".skw-frame:not([hidden])";
async function enter(p: Who) {
  await send("Page.navigate", { url: "about:blank" }); await sleep(400);
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + p.name)},${JSON.stringify(p.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},250);}` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.name, name: p.name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until(label + " เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 180_000);
  await until(label + " หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 150_000);
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  await sleep(1000);
  for (let k = 0; k < 4; k++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(500); }
}
const shown = (css: string) => js(`[...document.querySelectorAll(${JSON.stringify(css)})].some((e) => e.checkVisibility() && e.getBoundingClientRect().width > 0)`);
async function openPage() {
  if (!TOUCH) await key("KeyK", "k", 75);
  else for (let k = 0; ; k++) {
    await click("ปุ่มเมนู", ".tch-menu"); await sleep(600);
    const b = await box('[data-menu="skills"]');
    if (b) { await press(b); break; }
    strict.ok(k < 3, label + " เมนูไม่เปิด");
  }
  await until(label + " หน้าสกิล", () => shown(PAGE), 8000); await sleep(700);
}
/** กดสกิลในผังแล้ววัดทุกชิ้นในรายละเอียด (ยังไม่เลื่อน) */
const measure = (i: number) => js(`(async () => {
  const seen = (e) => e.checkVisibility() && e.getBoundingClientRect().width > 0, f = [...document.querySelectorAll(".skw-frame")].find(seen), n = [...f.querySelectorAll(".skw-node")].filter(seen)[${i}];
  n.scrollIntoView({ block: "center", inline: "center" }); n.click(); await new Promise((r) => setTimeout(r, 120));
  const d = f.querySelector(".skw-detail"); d.scrollTop = 0; const r = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map((v) => Math.round(v * 2) / 2); };
  const kids = [...d.children].filter(seen), D = r(d), floor = Math.min(D[3], ...[...d.querySelectorAll(":scope>:is(.skw-minus,.skw-up,.skw-reset,.skw-confirm)")].filter(seen).map((e) => r(e)[1]));
  const values = [...d.querySelectorAll(".skw-levels :is(.skw-value,.mage-compare)")].filter(seen), tag = d.querySelector(":scope>.skw-tag"), lv = d.querySelector(":scope>.skw-detail-lv"), T = tag && seen(tag) ? r(tag) : null, L = r(lv);
  const words = (e) => { const q = document.createRange(); q.selectNodeContents(e); return q.getBoundingClientRect(); };
  const cut = [...d.querySelectorAll(":scope>:is(.skw-up,.skw-reset,.skw-confirm)")].filter(seen).filter((e) => { const b = e.getBoundingClientRect(), t = words(e.querySelector(".skw-up-main") ?? e); return t.width && (t.left < b.left || t.right > b.right || t.top < b.top || t.bottom > b.bottom); }).map((e) => e.textContent);
  const hit = (a, b) => a && b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
  return { skill: n.dataset.skill, lv: lv.textContent, tag: tag?.textContent, tagIn: !T || (T[0] >= D[0] && T[2] <= D[2] && !hit(T, L)), cut, under: values.map((v) => Math.round(Math.max(r(v)[3], words(v).bottom + 6) - floor)), value: values.map((v) => v.textContent).join(" | "),
    wide: d.scrollWidth - d.clientWidth, over: kids.filter((a) => !/skw-(minus|up|reset|confirm|tip)/.test(a.className)).flatMap((a, k, all) => all.slice(k + 1).filter((b) => hit(r(a), r(b))).map((b) => a.className + " x " + b.className)),
    parts: kids.map((e) => [e.className.replace(/ *(d2-abs|d2-\\w+)/g, ""), ...r(e)]) };
})()`);

const rows: any[] = [], problems: string[] = [];
const need = (ok: boolean, what: string) => { if (!ok) problems.push(`${label} ${what}`); };
/** หน้าที่ต้องเท่ารายงานก่อนหน้าทุกชิ้น */
const SAME = opt("same", "1366x768").split(",");
const desk = opt("desktop", "") ? JSON.parse(fs.readFileSync(opt("desktop", ""), "utf8")).rows.filter((r: any) => SAME.some((s) => r.page.endsWith(s))) : [];
async function play(first: boolean, pick: string) {
  await openPage();
  if (first) {
    // เรียนหนึ่งระดับ ให้ตัวเลขเป็น "ตอนนี้ → ถัดไป" จริง
    const at = await js(`[...[...document.querySelectorAll(".skw-frame")].find((e) => e.checkVisibility()).querySelectorAll(".skw-node")].filter((e) => e.checkVisibility()).findIndex((e) => ${JSON.stringify(pick)}.split("|").includes(e.dataset.skill))`);
    await measure(at); await click("วางแต้ม", `${PAGE} .skw-up:not([disabled])`); await click("ยืนยัน", `${PAGE} .skw-detail .skw-confirm:not([disabled])`);
    await sleep(1500);
  }
  const count = await js(`[...[...document.querySelectorAll(".skw-frame")].find((e) => e.checkVisibility()).querySelectorAll(".skw-node")].filter((e) => e.checkVisibility()).length`) as number;
  const all: any[] = []; let shotDone = false;
  for (let i = 0; i < count; i++) {
    const m = await measure(i); all.push(m);
    if (TOUCH) {
      need(m.tagIn, `${m.skill} ป้ายชนิดพ้นกรอบหรือทับระดับ`);
      need(m.wide <= 1, `${m.skill} ล้นข้าง ${m.wide}`);
      need(m.over.length === 0, `${m.skill} ทับกัน ${m.over}`);
      need(m.under.every((v: number) => v <= 0), `${m.skill} ตัวเลขอยู่ใต้ปุ่ม ${m.under}`);
      need(m.cut.length === 0, `${m.skill} คำบนปุ่มถูกตัด ${m.cut}`);
    }
    if (!shotDone && pick.split("|").includes(m.skill)) { shotDone = true; await sleep(300); await shot("1-page"); }
  }
  const worst = all.reduce((a, b, i) => (Math.max(-999, ...b.under) > Math.max(-999, ...all[a].under) ? i : a), 0);
  if (TOUCH) {
    await measure(worst); await sleep(200); await shot("2-worst");
    // วางแต้มไว้แต่ยังไม่ยืนยัน: คำบนปุ่มยาวที่สุด
    const at = all.findIndex((m) => pick.split("|").includes(m.skill));
    await measure(at); if (await box(`${PAGE} .skw-up:not([disabled])`)) { await click("วางแต้ม", `${PAGE} .skw-up:not([disabled])`); await sleep(300); const m = await measure(at); need(m.cut.length === 0, `มีแผน คำบนปุ่มถูกตัด ${m.cut}`); need(m.under.every((v: number) => v <= 0), `มีแผน ตัวเลขอยู่ใต้ปุ่ม ${m.under}`); await shot("4-plan"); await click("ล้างแผน", `${PAGE} .skw-detail .skw-reset:not([disabled])`); await sleep(300); }
  }
  rows.push({ page: label, skills: all });
  const before = desk.find((r: any) => r.page === label);
  if (before) for (const s of all) { const old = before.skills.find((o: any) => o.skill === s.skill); need(!!old && JSON.stringify(old.parts) === JSON.stringify(s.parts), `${s.skill} หน้าที่ต้องเท่าเดิมเปลี่ยนไป`); }
  await click("ปุ่มปิด", `${PAGE} .d2-close`); await sleep(500);
  need(!(await shown(PAGE)), "หน้าสกิลไม่ปิด");
  if (TOUCH) { const open = await js("document.querySelector('.tch-menu').getAttribute('aria-expanded')"); need(open === "false" && !(await shown('[data-menu="skills"]')), "ปิดหน้าสกิลแล้วเมนูยังค้าง"); await shot("3-closed"); }
  console.log("เล่นจบ", label, count, "สกิล", problems.length);
}
let failed: unknown;
try {
  await launch();
  for (const job of JOBS) {
    const who = await seed(job), f = free(job)[0];
    for (const [i, [w, h]] of SIZES.entries()) { label = `${job}-${w}x${h}`; await size(w, h, Math.min(w, h) < 500); await enter(who); await play(i === 0, [f.id, f.codexId, f.id.split(".").at(-1)].filter(Boolean).join("|")); }
  }
  if (!LOOK) strict.deepEqual([...problems, ...errors], []);
  console.log(LOOK ? `เก็บครบ พบ ${problems.length}` : "ผ่านทุกหน้า", OUT);
} catch (e) { failed = e; console.error("ไม่ผ่าน", e, errors); await shot("99-failed").catch(() => {}); }
finally {
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ rows, problems, errors, failed: failed && String(failed) }, null, 1));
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
