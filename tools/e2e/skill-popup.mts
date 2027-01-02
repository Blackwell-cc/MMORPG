// (G15.72 แชมป์ ทีม G 1 ม.ค. 2027) ยืนยันอัปสกิลแล้วหน้าสกิลเปิดค้าง เล่นจริงใน Chrome บนเซฟทิ้ง ทุกอาชีพ 3 ขนาดจอ จอละสองระดับติดกัน ขณะเปิด AUTO
//   (packages/client) VITE_UPCLASS_CLERIC=1 node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/skill-popup.mts --client http://127.0.0.1:5174 --port 2667 --out <โฟลเดอร์> [--jobs novice,mage] [--phone 390x844] [--reset-only] [--wait]
// คำตอบของเซิร์ฟเวอร์ถูกหน่วง 0.7 วินาทีในหน้าเว็บ เพื่อดูปุ่ม "กำลังบันทึก…" และกดซ้ำระหว่างรอ · กดและแตะจริงทุกปุ่ม
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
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
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { FIRST_CLASSES, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { SKILL_TREE_REFUND, growthLedger } from "../../packages/server/src/growth/room-growth.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";
import { TH } from "../../packages/client/src/logic/text-th.ts";
import { buildFor } from "../../packages/server/test/rooms/auto-player.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5174"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-skill-popup"))), LOCK = "D:/upclass-tmp/browser.lock";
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
fs.writeFileSync(path.join(LOCK, "who"), `${opt("team", "skill-popup")} ${new Date().toISOString()}`);

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "skill-popup-")), file = path.join(temp, "save.sqlite");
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
const JOB_LEVEL: Record<NoviceClass, number> = { novice: 10, warrior: 3, archer: 3, mage: 25, assassin: 25, "soul-binder": 3, cleric: 3 };
const [PW, PH] = opt("phone", "390x844").split("x").map(Number) as [number, number], R = TH.skills.resetPoints;
async function seed(job: NoviceClass, tag = "", at: { map: string; x: number; y: number } = { map: MAP, ...MAP_LAYOUTS[MAP]!.spawn }) {
  const name = `Pop${job.slice(0, 6)}${tag}`, key = randomUUID(), now = Date.now();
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
  await services.save.setLastMap(playerId, at.map, { x: at.x, y: at.y });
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
const PAGE = ".skw-frame:not([hidden])", UP = ".skw-up", CONFIRM = ".skw-detail .skw-confirm";
/** ทุกอย่างที่ผู้เล่นเห็นในหน้าสกิลตอนนี้ + ค่าจริงจากห้อง */
const look = () => js(`(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.checkVisibility(); };
  const frame = [...document.querySelectorAll(".skw-frame")].find(seen), sc = __upclass.scene, g = sc.lastGrowth; if (!frame) return { open: false, auto: sc.auto.active };
  const q = (c) => frame.querySelector(c), t = (c) => [...frame.querySelectorAll(c)].filter(seen).map((e) => e.textContent).join("|"), r = (c) => { const b = q(c).getBoundingClientRect(); return b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1; };
  const tip = q(".skw-tip"), node = [...frame.querySelectorAll(".skw-node[aria-pressed=true]")].find(seen), up = q(${JSON.stringify(UP)}), ok = q(${JSON.stringify(CONFIRM)});
  return { open: true, skill: node?.dataset.skill, label: node?.getAttribute("aria-label"), lv: q(".skw-detail-lv").textContent, points: Number(/\\d+/.exec(t(".skw-points"))[0]), up: up.textContent, upOff: up.disabled, ok: ok.textContent, okOff: ok.disabled,
    tip: tip.textContent, tipCut: tip.scrollWidth > tip.clientWidth + 1, tipSeen: (() => { const b = tip.getBoundingClientRect(), on = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!on && tip.contains(on); })(), okCut: ok.scrollWidth > ok.clientWidth + 1 || ok.scrollHeight > ok.clientHeight + 1, upCut: up.scrollWidth > up.clientWidth + 1, inView: r(${JSON.stringify(UP)}) && r(${JSON.stringify(CONFIRM)}), values: t(".skw-value b,.mage-compare span"), mana: t(".skw-info-value").split("|")[0],
    scroll: [q(".skw-detail").scrollTop, q(".skw-board").scrollTop, q(".skw-board").scrollLeft].map(Math.round), auto: sc.auto.active, numbers: (() => { const v = q(".skw-levels :is(.skw-value,.mage-compare)"), b = v.getBoundingClientRect(), on = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !!on && v.contains(on); })(), ranks: g.skillRanks, left: g.skillPoints, sent: window.__learn?.length ?? 0 };
})()`);

async function enter(p: Who, hunt = true) {
  await send("Page.navigate", { url: "about:blank" }); await sleep(400);
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + p.name)},${JSON.stringify(p.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},250);}` });
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.name, name: p.name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until(label + " เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 180_000);
  await until(label + " หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 150_000);
  await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
  await sleep(1000);
  for (let k = 0; k < 4; k++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(500); }
  // หน่วงคำขอ 0.7 วินาที · __refuse = ส่งสกิลที่ไม่มีจริง ให้เซิร์ฟเวอร์ปฏิเสธจริง
  await js(`(() => { const l = __upclass.scene.link, f = l.sendLearnSkills.bind(l); window.__learn = []; l.sendLearnSkills = (m) => { __learn.push(m); const out = window.__refuse ? { ...m, ranks: { "no.such": 1 } } : m; setTimeout(() => f(out), 700); return true; }; })()`);
  if (!hunt) return;
  // หน้าที่เพิ่งโหลดยังช้า: แตะสั้นอาจถูกนับเป็นกดค้าง (เปิดหน้าตั้งค่า AUTO) ปิดแล้วแตะใหม่
  for (let k = 0; k < 4 && !(await js("__upclass.scene.auto.active")); k++) {
    await js("__upclass.scene.auto.win.isOpen && __upclass.scene.auto.win.close()"); await sleep(1500);
    if (TOUCH) await click("ปุ่ม AUTO", "[data-touch=auto]"); else await key("KeyZ", "z", 90);
    await sleep(900);
  }
  assert.equal(await js("__upclass.scene.auto.active"), true, label + " AUTO เริ่ม");
  await js("(() => { let at = performance.now(); window.__stall = []; setInterval(() => { const t = performance.now(); if (t - at > 700) __stall.push([Math.round(t), Math.round(t - at)]); at = t; }, 100); })()");
  await until(label + " ภาพนิ่ง", () => js("performance.now() - (__stall.at(-1)?.[0] ?? 0) > 5000 && performance.now() > 12000"), 90_000);
}
async function openPage(skill: any) {
  // คอม = ปุ่ม K แบบผู้เล่น · มือถือ = ปุ่มสกิลในเมนู
  if (!TOUCH) await key("KeyK", "k", 75);
  else for (let k = 0; ; k++) {
    await click("ปุ่มเมนู", ".tch-menu"); await sleep(600);
    const b = await box('[data-menu="skills"]');
    if (b) { await press(b); break; }
    console.log(label, "แตะเมนูแล้วยังไม่เปิด", await js("JSON.stringify([document.querySelector('.tch-menu').getAttribute('aria-expanded'), __stall.at(-1)])"));
    assert.ok(k < 3, label + " เมนูไม่เปิด");
  }
  await until(label + " หน้าสกิล", async () => (await look()).open, 6000);
  await sleep(700);
  await pick(skill);
}
const nodeCss = (skill: any) => [skill.id, skill.codexId, skill.id.split(".").at(-1)].filter(Boolean).map((id) => `${PAGE} .skw-node[data-skill="${id}"]`).join(",");
async function pick(skill: any) {
  await js(`[...document.querySelectorAll(${JSON.stringify(nodeCss(skill))})].find((e) => e.checkVisibility()).scrollIntoView({ block: "center", inline: "center" })`); await sleep(250);
  await click(label + " ช่องสกิล " + skill.id, nodeCss(skill));
  await until("เลือกสกิล", () => js(`document.querySelector(${JSON.stringify(nodeCss(skill))})?.getAttribute("aria-pressed") === "true"`), 3000);
}

const rows: any[] = [];
let stalls = 0;
async function play(job: NoviceClass, skill: any, last: boolean) {
  const from = (await js("__upclass.scene.lastGrowth.skillRanks"))[skill.id] as number;
  await openPage(skill);
  const first = await look();
  await shot("1-open");
  let good = 0, rank = from;
  while (good < 2) {
    rank++;
    await click(`${label} วางแต้ม`, `${PAGE} ${UP}:not([disabled])`); await sleep(120);
    const before = await look();
    assert.match(before.ok, /ยืนยันอัปสกิล · 1 สกิล · 1 แต้ม/, label);
    assert.equal(before.okCut, false, label + " ปุ่มยืนยันอ่านได้ครบ");
    const at = (await box(`${PAGE} ${CONFIRM}`))!;
    await press(at); await sleep(150);
    const saving = await look(), froze = (await js("__stall")) as number[][];
    if (saving.tip?.includes(TH.requestTimeout)) {
      // เครื่องทดสอบค้างนานกว่าเวลารอคำตอบ: หน้าเปิดค้างและบอกเหตุผล แล้วคำตอบที่มาช้าอัปเดตหน้าเดิม · รอบนี้ไม่นับ
      assert.deepEqual([saving.open, saving.skill, saving.okOff], [true, before.skill, false], label);
      const late = await until(label + " คำตอบมาช้า", async () => { const v = await look(); return (!v.open || v.ranks[skill.id] === rank) && v; }, 15_000);
      assert.equal(late.open, true, `${label}: หน้าสกิลปิดเอง`);
      console.log(label, "เครื่องค้าง ลองใหม่", JSON.stringify(froze.at(-1))); stalls++;
      assert.ok(stalls < 12, "เครื่องค้างบ่อยเกินไป");
      await sleep(3000); continue;
    }
    good++;
    assert.deepEqual([saving.open, saving.ok, saving.okOff, saving.upOff, saving.skill], [true, "กำลังบันทึก…", true, true, before.skill], label + " ระหว่างบันทึก " + JSON.stringify(saving));
    await press(at); await sleep(60); await press(at);
    if (good === 1) await shot("2-saving");
    const after = await until(`${label} ระดับ ${rank}`, async () => { const v = await look(); return (!v.open || (v.ranks[skill.id] === rank && v.ok === "ยืนยันอัปสกิล")) && v; }, 8000);
    await sleep(250);
    const now = await look();
    assert.equal(after.open && now.open, true, `${label}: หน้าสกิลปิดเอง`);
    assert.equal(now.sent, before.sent + 1, `${label}: กดซ้ำระหว่างรอไม่ส่งซ้ำ`);
    assert.equal(now.skill, before.skill, `${label}: สกิลเดิม`);
    assert.match(now.lv, new RegExp(`Lv\\. ${rank} /`), label);
    assert.equal(now.points, now.left, `${label}: แต้มคงเหลือตรงกับห้อง`);
    assert.deepEqual(now.scroll, before.scroll, `${label}: หน้าไม่เลื่อนเอง`);
    assert.deepEqual([now.upOff, now.inView, now.tipCut, now.okCut, now.upCut], [false, true, false, false, false], label + " " + JSON.stringify(now));
    assert.match(now.up, new RegExp(`Lv\\. ${rank + 1}`), label);
    assert.match(now.label, new RegExp(`Lv\\. ${rank}\\b`), `${label}: ช่องในผัง ${now.label}`);
    assert.equal(now.auto, true, `${label}: AUTO ยังทำงาน`);
    assert.equal((await services.growth.loadGrowth(who.playerId)).record.skillsLearned[skill.id], rank - (skill.startRank ?? 0), `${label}: บันทึกจริง`);
    rows.push({ page: label, skill: skill.id, rank, points: now.points, values: now.values, mana: now.mana, numbersSeen: now.numbers, tip: now.tip });
    if (good === 1) await shot("3-rank1"); else await shot("4-rank2");
  }
  if (skill.kind !== "passive") assert.ok(await js(`__upclass.scene.potions.slots.keyOfSkill(${JSON.stringify(skill.id)})`), `${label}: สกิลลงแถบเอง`);
  // เซิร์ฟเวอร์ไม่รับ: เหตุผลในหน้าเดิม แผนยังอยู่ กดอีกครั้งได้
  await click("วางแต้ม", `${PAGE} ${UP}:not([disabled])`); await js("window.__refuse = true");
  await click("ยืนยัน", `${PAGE} ${CONFIRM}:not([disabled])`);
  const no = await until(label + " ปฏิเสธ", async () => { const v = await look(); return !v.open || (v.ok !== "กำลังบันทึก…" && v.tip.includes("ไม่มีสกิลนี้")) ? v : undefined; }, 8000);
  await js("window.__refuse = false");
  assert.deepEqual([no.open, no.okOff, /1 แต้ม/.test(no.ok), no.tipCut, no.tipSeen], [true, false, true, false, true], label + " " + JSON.stringify(no));
  await shot("5-refused");
  if (last) {
    // วางต่อจนปุ่มบอกว่าเต็มระดับหรือแต้มหมด แล้วยืนยันทีเดียว
    for (let i = 0; i < 40; i++) { const b = await box(`${PAGE} ${UP}:not([disabled])`); if (!b) break; await press(b); await sleep(60); }
    await click("ยืนยัน", `${PAGE} ${CONFIRM}:not([disabled])`);
    const end = await until(label + " หมด", async () => { const v = await look(); return !v.open || v.ok === "ยืนยันอัปสกิล" ? v : undefined; }, 8000);
    assert.ok(end.open && end.upOff && /แต้มสกิลหมด|ระดับสูงสุดแล้ว/.test(end.up) && !end.upCut, label + " " + JSON.stringify(end));
    rows.push({ page: label, end: end.up, lv: end.lv, points: end.points });
    await shot("6-end");
  }
  await click("ปุ่มปิด", `${PAGE} .d2-close`); await sleep(300);
  const shut = await look();
  assert.deepEqual([shut.open, shut.auto], [false, true], `${label}: ผู้เล่นปิดเองได้ AUTO ยังทำงาน`);
  console.log("ผ่าน", label, skill.id, first.lv, "→", rows.at(-1).lv ?? "");
}
/** (G4.48 G15.90) รีเซ็ตแต้ม: ในทุ่งปุ่มพาไปหาครู · ในหน้าคุยของครูนาเดียเปิดผังของอาชีพนี้พร้อมคำถาม แล้วได้แต้มคืนในหน้าเดิม */
const TRAINER = NPC_BY_ID.get("trainer")!;
const ask = () => js(`(() => { const s = [...document.querySelectorAll(".skr-shade")].find((e) => e.checkVisibility()); if (!s) return; const b = s.querySelector(".skr-box").getBoundingClientRect(); return { text: s.textContent, whole: b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 }; })()`);
const resetLabel = () => js(`[...document.querySelectorAll(".skr-btn")].find((e) => e.checkVisibility())?.textContent`);
async function farReset() {
  // เลือกสกิลที่ยังไม่เรียน: แตะสกิลที่เรียนแล้วบนมือถือเปิดแผงเลือกช่อง ซึ่งลอยทับกล่องถาม
  const ranks = await js("__upclass.scene.lastGrowth.skillRanks");
  await openPage(defs(who.job).find((d) => !ranks[d.id]));
  assert.equal(await js("!!document.querySelector('.skr-shade') && [...document.querySelectorAll('*')].some((e) => e.childElementCount === 0 && e.textContent.startsWith('แตะช่องที่จะใส่') && e.checkVisibility())"), false, label + " แตะสกิลที่ยังไม่เรียน ไม่เปิดแผงเลือกช่อง");
  assert.equal(await resetLabel(), R.label, label);
  await click(label + " ปุ่มรีเซ็ต", ".skr-btn");
  const far = await until(label + " ถามพาไปหาครู", ask, 4000);
  assert.ok(far.text.includes(R.goTitle) && far.whole, label + " " + JSON.stringify(far));
  await shot("7-far");
  await click("ยกเลิก", ".skr-box .skw-reset"); await sleep(200);
  assert.equal(!!(await ask()) || !(await look()).open, false, label + " ยกเลิกแล้วอยู่หน้าสกิลเดิม");
  await click("ปุ่มปิด", `${PAGE} .d2-close`); await sleep(300);
}
async function trainerReset() {
  const g = () => js("({ ranks: __upclass.scene.lastGrowth.skillRanks, left: __upclass.scene.lastGrowth.skillPoints })");
  // เรียนไว้ก่อนในหน้าเดียวกัน จะได้มีแต้มให้คืน
  await openPage(free(who.job)[0]);
  for (let i = 0; i < 2; i++) await click("วางแต้ม", `${PAGE} ${UP}:not([disabled])`);
  await click("ยืนยัน", `${PAGE} ${CONFIRM}:not([disabled])`);
  await until(label + " เรียนก่อนรีเซ็ต", async () => { const v = await look(); return v.open && v.ok === "ยืนยันอัปสกิล"; }, 8000);
  await click("ปุ่มปิด", `${PAGE} .d2-close`); await sleep(400);
  const before = await g(), spent = defs(who.job).reduce((n, d) => n + before.ranks[d.id] - (d.startRank ?? 0), 0);
  assert.ok(spent > 0, label);
  const talk = ".tdlg-extra";
  for (let k = 0; k < 6 && !(await box(talk)); k++) { if (TOUCH) { const b = await box("[data-touch=talk]"); if (b) await press(b); } else await key("KeyE", "e", 69); await sleep(1500); }
  const at = await until(label + " ปุ่มในหน้าคุยครู", () => box(talk), 4000);
  assert.equal(await js(`document.querySelector("${talk}").textContent.trim()`), R.talk, label);
  await shot("8-trainer"); await press(at);
  const q = await until(label + " คำถามรีเซ็ต", ask, 6000), page = await look();
  assert.ok(page.open && page.skill && defs(who.job).some((d) => nodeCss(d).includes(`"${page.skill}"`)), label + " ผังของอาชีพนี้ " + page.skill);
  assert.ok(q.whole && q.text.includes(R.refund(spent)), label + " " + JSON.stringify(q));
  await sleep(500); await shot("9-ask");
  await click("รีเซ็ต", ".skr-box .skw-confirm");
  const end = await until(label + " ได้แต้มคืน", async () => { const v = await g(); return v.left === before.left + spent && v; }, 10_000);
  assert.ok(defs(who.job).every((d) => end.ranks[d.id] === (d.startRank ?? 0)), label);
  await sleep(400);
  const now = await look();
  assert.deepEqual([now.open, now.points, now.okOff, await resetLabel()], [true, end.left, true, R.label], label + " " + JSON.stringify(now));
  await shot("10-reset");
  rows.push({ page: label, reset: spent, points: now.points });
  // เรียนใหม่ต่อได้ทันทีในหน้าเดิม
  await pick(free(who.job)[0]);
  await click("วางแต้ม", `${PAGE} ${UP}:not([disabled])`); await click("ยืนยัน", `${PAGE} ${CONFIRM}:not([disabled])`);
  await until(label + " เรียนใหม่", async () => { const v = await look(); return v.open && v.points === end.left - 1 && v.ok === "ยืนยันอัปสกิล"; }, 8000);
  console.log("ผ่าน", label, "รีเซ็ต", spent, "แต้ม");
}
let who!: Who, failed: unknown;
try {
  await launch();
  for (const job of JOBS) {
    if (!args.includes("--reset-only")) {
    who = await seed(job);
    const [a, b, c] = free(job);
    label = `${job}-1366x768`; await size(1366, 768, false); await enter(who); await play(job, a, false);
    label = `${job}-844x390`; await size(844, 390, true); await enter(who); await play(job, b, false);
    label = `${job}-${PW}x${PH}`; await size(PW, PH, true); await sleep(800); await play(job, c, true);
    await farReset();
    }
    // ตัวละครใหม่ที่ยืนข้างครูนาเดียอยู่แล้ว
    const beside = { map: TRAINER.mapId, x: TRAINER.x + 60, y: TRAINER.y + 60 };
    label = `${job}-${PW}x${PH}`; await size(PW, PH, true); who = await seed(job, "t", beside); await enter(who, false); await trainerReset();
    label = `${job}-1366x768`; await size(1366, 768, false); who = await seed(job, "d", beside); await enter(who, false); await trainerReset();
  }
  assert.deepEqual(errors, []);
  console.log("ผ่านทุกหน้า", OUT);
} catch (e) { failed = e; console.error("ไม่ผ่าน", e, errors); await shot("99-failed").catch(() => {}); }
finally {
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ rows, stalls, errors, failed: failed && String(failed) }, null, 1));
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
