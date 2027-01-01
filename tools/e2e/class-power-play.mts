// (G10.89 แชมป์ 1 ม.ค. 2027) เล่นเควส "พลังแห่งอาชีพ" ครบวงใน Chrome จริง บนเซฟทิ้ง ด้วยปุ่ม E ปุ่มเดียว (มือถือ = แตะปุ่มที่ใช้แทน E)
//   (packages/client) VITE_UPCLASS_CLERIC=1 node ../../node_modules/vite/bin/vite.js --port 5231 --strictPort --host 127.0.0.1
//   UPCLASS_...=1 (สวิตช์ชุดเดียวกับเกมจริง) node --import tsx tools/e2e/class-power-play.mts --run mage:1366x768,archer:393x676 --out <โฟลเดอร์>
// --run อาชีพ:ขนาดจอ  เล่นทีละตัว (จอเตี้ยหรือแคบกว่า 500 = มือถือสัมผัส)
// --z อาชีพ,อาชีพ  ช่วงล่า: เปิด AUTO เองตั้งแต่เข้าทุ่ง (ไม่รอให้นำทางถึงจุดล่า) แล้วดูว่าไปหากอบลินเองไหม
// --news  ไม่เล่นเควส: ตัว Lv 48 กับตัว Lv 10 เปลี่ยนแมพไปมา ดูว่าเควสที่ติดตามไม่ถูกสลับ และ "เควสใหม่" ขึ้นครั้งเดียวต่อตัวละคร
// สิ่งที่ไม่ใช่ E: เลือกติดตามในสมุดภารกิจ · เรียนสกิล (ส่งคำขอเดียวกับปุ่มยืนยันในหน้าสกิล) · กดสกิลใส่หุ่น
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { CLASS_POWER_ID, CLASS_POWER_POINTS, CLASS_POWER_TARGET } from "@upclass/shared/data/class-power-quest.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { TOWN_DUMMY } from "@upclass/shared/data/town-dummy.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback = "") => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] && !args[i + 1]!.startsWith("--") ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5231"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-class-power"))), LOCK = "D:/upclass-tmp/browser.lock";
const NEWS = args.includes("--news"), Z = opt("z").split(","), LIMIT = Number(opt("minutes", "9")) * 60_000;
const RUNS = opt("run", NEWS ? "warrior:1366x768" : "mage:1366x768").split(",").map((p) => { const [job, size = "1366x768"] = p.split(":"); const [w, h] = size.split("x").map(Number) as [number, number]; return { job: job!, w, h, touch: Math.min(w, h) < 500 }; });
/** ท่าที่ครูแนะนำของแต่ละอาชีพ (class-power-quest.ts) */
const SKILL: Record<string, string> = { warrior: "warrior.thrust", mage: "mage541.fire.1", archer: "archer.volley", assassin: "assassin.gust", cleric: "cleric.lance" };
if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000, every = 200): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(every)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
const T0 = Date.now(), say = (...m: unknown[]) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(6)}]`, ...m);
fs.mkdirSync(OUT, { recursive: true });

// ---------- เซิร์ฟเวอร์ ----------
applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "class-power-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } onDispose(...a: unknown[]) { rooms.splice(rooms.indexOf(this), 1); return super.onDispose?.(...a); } }) as any });
const port = Number(opt("port")) || (await freePort());
await server.listen(port);
const db = new DatabaseSync(file, { timeout: 5000 });
/** ทุกตัวที่ล้มตามที่ห้องแจ้งระบบเควสจริง */
const kills: { who: string; typeId: string; level: number; mapId: string; t: number }[] = [];
if (services.mainQuest) { const kill = services.mainQuest.kill.bind(services.mainQuest); services.mainQuest.kill = (who: string, e: any) => { kills.push({ who, typeId: e.typeId, level: e.level, mapId: e.mapId, t: Date.now() }); return kill(who, e); }; }

async function seed(job: string, level: number) {
  const name = `Pow${job.slice(0, 5)}${String(Date.now()).slice(-4)}`, key = randomUUID(), now = Date.now();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  await services.save.applyKillReward({ playerId, rewardId: "starting-level", expGained: EXP_TO_NEXT.slice(0, level).reduce((a: number, b: number) => a + b, 0), newLevel: level, newExp: 0 });
  if (!(await services.save.changeFirstClass({ playerId, jobId: job, level })).ok) throw new Error("เปลี่ยนอาชีพไม่ได้");
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  db.prepare("UPDATE players SET coins=100, name_chosen=1, name_key=? WHERE player_id=?").run(playerNameKey(name), playerId);
  db.prepare("INSERT OR REPLACE INTO player_appearance(player_id,look) VALUES(?,?)").run(playerId, { warrior: "M03:6:3", mage: "F02:4:1", archer: "F05:2:0", assassin: "M02:8:2", cleric: "F01:5:4" }[job]!);
  for (const type of [ITEM.hpPotionS, ITEM.mpPotionS]) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(randomUUID(), playerId, type, 10, now);
  const trainer = CLASS_POWER_POINTS["class-power-trainer"];
  await services.save.setLastMap(playerId, "town-01", { x: trainer.x - 180, y: trainer.y + 160 });
  return { key, name, playerId, job };
}
const live = (id: string) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])].map((rt: any) => ({ room: r, rt }))).filter((x) => x.rt.playerId === id).at(-1);
const bag = async (id: string) => Object.fromEntries(((await services.save.getInventory(id)) as any[]).map((s) => [s.itemTypeId, s.qty]));
const coins = (id: string) => (db.prepare("SELECT coins FROM players WHERE player_id=?").get(id) as any).coins as number;

// ---------- เบราว์เซอร์ ----------
/** ข้อความแจ้งทุกข้อความบนจอ (ฟังจากหน้าเว็บ ไม่พลาดข้อความตอนเพิ่งเข้าแมพ) */
const PROBE = `(() => { const n = globalThis.__cp = { notices: [] };
  const look = (node) => { const box = node.nodeType === 1 ? node : node.parentElement; if (box?.closest?.(".ahud-notices")) { const t = (node.textContent || "").trim(); const now = Date.now(); if (t && !n.notices.some((x) => x[1] === t && now - x[0] < 1500)) n.notices.push([now, t]); } };
  const go = () => new MutationObserver((l) => { for (const m of l) for (const a of m.addedNodes) look(a); }).observe(document.documentElement, { childList: true, subtree: true });
  document.documentElement ? go() : addEventListener("DOMContentLoaded", go); })()`;
const STATE = `(() => { const s = __upclass.scene, m = s.mainQuest, v = m?.view, d = s.talk?.read?.(), p = s.selfPos?.(), me = s.link.state?.players?.get(s.link.sessionId);
  const talk = s.talk?.isOpen ? s.talk.step : undefined;
  return { map: s.mapId, quest: v?.questId, status: v?.status, obj: v?.objective && v.objective.key + " " + v.objective.progress + "/" + v.objective.goal,
    talk: s.talk?.isOpen ? ((d?.index ?? 0) + 1) + "/" + d?.count : undefined, card: !!document.querySelector("dialog.quest-offer[open]"), walking: s.questNav.active, auto: s.auto.active, alive: s.selfPose.kind === "alive", near: !!m?.near,
    act: document.querySelector("dialog.quest-offer[open]") ? "card" : talk ? (talk.kind === "act" ? "act:" + talk.action.label : talk.kind) : s.questKeyAct(), loading: !!s.arrival || s.transferTo !== undefined, st: s.link.status,
    hp: me?.hp, max: me?.maxHp, x: Math.round(p?.x ?? 0), y: Math.round(p?.y ?? 0) }; })()`;
interface Page { w: number; h: number; touch: boolean; proc: ChildProcess; errors: string[]; label: string; send(m: string, p?: object): Promise<any>; js(e: string): Promise<any>; shot(n: string): Promise<void>; tap(at: { x: number; y: number }): Promise<void>; key(code: string, key: string, vk: number): Promise<void>; box(css: string): Promise<{ x: number; y: number } | undefined>; close(): Promise<void> }
async function launch(run: (typeof RUNS)[number], store: Record<string, string>): Promise<Page> {
  const { w, h, touch, job } = run, debug = await freePort(), errors: string[] = [], profile = fs.mkdtempSync(path.join(temp, "p-"));
  const proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`, "--no-first-run", "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars",
    "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  const target = await until("Chrome", async () => ((await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()) as any[]).find((t) => t.type === "page"), 25_000);
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => { const msg = JSON.parse(String(m.data)); if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 400)); if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); } });
  const send = (method: string, params = {}) => new Promise<any>((resolve, reject) => { const n = ++id, timer = setTimeout(() => (waiting.delete(n), reject(new Error(method + " ไม่ตอบ"))), 30_000); waiting.set(n, (m) => (clearTimeout(timer), m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: n, method, params })); });
  const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
  const label = `${job}-${w}x${h}`;
  const page: Page = { w, h, touch, proc, errors, label, send, js,
    shot: async (n) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 80 }); fs.writeFileSync(path.join(OUT, `${label}-${n}.jpg`), Buffer.from(data, "base64")); },
    box: (css) => js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(css)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`),
    tap: async (at) => {
      const { x, y } = at;
      if (touch) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await sleep(60); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
      for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
    },
    key: async (code, key, vk) => { for (const type of ["keyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: vk }); await sleep(40); } },
    close: async () => { await Promise.race([send("Browser.close").catch(() => {}), sleep(5000)]); await sleep(800); if (proc.exitCode === null) proc.kill(); } };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch });
  if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const set = Object.entries(store).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join("");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null"){${set}}` + PROBE });
  return page;
}
async function open(p: Page, who: { name: string }) {
  await p.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: who.name, name: who.name, port: String(port), ...(p.touch ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => p.js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos()"), 90_000);
  await until("หน้าโหลดปิด", () => p.js("!__upclass.scene.arrival"), 150_000);
  await sleep(1200);
  for (let k = 0; k < 4; k++) { const b = await p.box(".un-window .un-go"); if (!b) break; await p.tap(b); await sleep(500); }
}
const state = (p: Page) => p.js(STATE) as Promise<any>;
const useful = (a: string) => ["card", "next", "quest", "talk", "go"].includes(a) || a.startsWith("act:");
/** กดปุ่มเดียว: คอมกด E จริง · มือถือแตะปุ่มที่ขึ้นแทน E */
async function pressE(p: Page, act: string) {
  if (!p.touch) { await p.key("KeyE", "e", 69); return true; }
  const b = (await p.box("dialog.quest-offer[open] .qo-accept")) ?? (await p.box(".tdlg-act:not([hidden])")) ?? (act === "next" ? await p.box(".tdlg-next:not([hidden])") : undefined) ?? (await p.box("[data-touch=talk]:not([hidden])")) ?? (await p.box("[data-touch=go]:not([hidden])"));
  if (b) await p.tap(b);
  return !!b;
}
const notices = async (p: Page) => ((await p.js("__cp.notices")) as [number, string][]).map((n) => n[1]);

/** เลือกติดตามในสมุดภารกิจแบบผู้เล่น: เปิดสมุด แตะแถว กด "ติดตามเส้นทางนี้" */
async function trackInJournal(p: Page) {
  const button = (await p.box("[data-menu=quest]")) ?? (await p.box("[data-touch=quest]"));
  if (button) await p.tap(button); else await p.js("__upclass.scene.openQuestList()");
  await sleep(700); await p.shot("01-journal");
  const row = await until("แถวเควสในสมุด", async () => { await p.js(`document.querySelector('.tboard [data-quest*="${CLASS_POWER_ID}"]')?.scrollIntoView({block:"center"})`); return p.box(`.tboard [data-quest*="${CLASS_POWER_ID}"]`); }, 8000);
  await p.tap(row); await sleep(700); await p.shot("02-detail");
  await p.tap(await until("ปุ่มติดตาม", () => p.box("dialog[open] .qo-accept"), 8000));
  await until("ติดตามแล้ว", () => p.js(`__upclass.mainQuest().view.questId === ${JSON.stringify(CLASS_POWER_ID)}`), 10_000);
  await sleep(600);
  if (await p.js("!!__upclass.scene.board?.isOpen")) { const x = await p.box(".tboard .v71-close"); if (x) await p.tap(x); }
  return !!button;
}

async function play(run: (typeof RUNS)[number]) {
  const who = await seed(run.job, 10), r: any = { job: run.job, size: `${run.w}x${run.h}`, e: 0, noEffect: 0, marks: {}, trail: [], downs: 0, z: Z.includes(run.job) };
  const p = await launch(run, { ["upclass.playerKey." + who.name]: who.key });
  let t0 = Date.now();
  const mark = (k: string) => { if (r.marks[k] === undefined) { r.marks[k] = +((Date.now() - t0) / 1000).toFixed(1); say(p.label, k, r.marks[k]); } };
  try {
    await open(p, who);
    r.trackedAtStart = (await state(p)).quest;
    r.menuButton = await trackInJournal(p);
    t0 = Date.now();
    const before = { bag: await bag(who.playerId), coins: coins(who.playerId), level: live(who.playerId)?.rt.state.level, exp: live(who.playerId)?.rt.state.exp };
    let last = "", moved = Date.now(), lastStep = "", dummyAt = 0, wasDown = false, zAt = 0, refused = false;
    for (const end = Date.now() + LIMIT; ; ) {
      if (Date.now() > end) throw new Error("หมดเวลา");
      const s = await state(p), step = s.status === "complete" || s.quest !== CLASS_POWER_ID ? "done" : s.status === "active" ? String(s.obj).split(" ")[0]! : s.status;
      const now = JSON.stringify([s.map, step, s.obj, s.talk, s.card, s.walking, s.auto, s.act, s.loading]);
      if (now !== last) { last = now; moved = Date.now(); r.trail.push({ t: +((Date.now() - t0) / 1000).toFixed(1), e: r.e, ...s }); }
      if (step !== lastStep) { lastStep = step; mark("ขั้น " + step); await p.shot("step-" + step); }
      if (step === "done") break;
      if (!s.alive && !wasDown) { r.downs++; await p.shot("down-" + r.downs); }
      wasDown = !s.alive;
      if (!s.alive) { const b = await p.box(".frevive-btn.frevive-here:not([disabled])"); if (b) await p.tap(b); await sleep(600); continue; }
      if (Date.now() - moved > 150_000) throw new Error("ค้างเกิน 150 วินาที " + JSON.stringify(s));
      if (s.loading) { await sleep(150); continue; }
      // ของเลเวลอื่นที่ปุ่ม E พาไปก่อน (เรน คลังเก็บของ G10.88) เปิดหน้าต่างค้าง: ผู้เล่นปิดเอง · นับไว้ ไม่ใช่ปุ่ม E
      if ((s.act === "none" || p.touch) && !s.talk && !s.card && !s.walking && !s.auto) { const x = (await p.box(".sta-close")) ?? (p.touch ? await p.js(`(() => { for (const e of document.querySelectorAll(".sta-pale")) { const r = e.getBoundingClientRect(); if (r.width && e.textContent === "ปิด") return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; } })()`) : undefined); if (x) { (r.closed ??= []).push([step, s.x, s.y]); await p.tap(x); await sleep(600); continue; } }
      // เรียนสกิลก่อนให้ครูตรวจ · กดยืนยันก่อนเรียน 1 ครั้งต้องโดนบอกให้ไปเรียน
      if (step === "learn" && !refused && s.act.startsWith("act:")) { refused = true; r.e++; await pressE(p, s.act); await sleep(900); r.beforeLearn = (await notices(p)).slice(-2); await p.js("__upclass.scene.talk?.close()"); continue; }
      if (step === "learn" && refused && !r.bar) {
        await p.js(`__upclass.growth().requestLearn({${JSON.stringify(SKILL[run.job])}: 1})`);
        r.bar = await until("สกิลลงแถบเอง", () => p.js(`Object.entries(__upclass.hotbar.slots()).find(([, s]) => s?.id === ${JSON.stringify(SKILL[run.job])})?.[0]`), 10_000);
        r.autoSkill = await p.js(`__upclass.scene.auto.config.skills.includes(${JSON.stringify(SKILL[run.job])})`);
        await sleep(600); await p.shot("learned"); continue;
      }
      // หุ่นฝึก: กดช่องสกิลบนแถบ เล็งที่หุ่น
      if (step === "dummy" && !s.talk && !s.walking && s.near && Date.now() - dummyAt > 2500) {
        dummyAt = Date.now(); r.dummyTries = (r.dummyTries ?? 0) + 1;
        if (p.touch) { const b = await p.box("[data-touch=skill1]"); if (!b) throw new Error("ไม่พบปุ่มสกิล " + r.bar); await p.tap(b); }
        else {
          const at = await p.js(`(() => { const c = __upclass.scene.cameras.main, q = document.querySelector("#game canvas").getBoundingClientRect(), v = c.worldView, k = q.width / v.width; return { x: q.x + (${TOWN_DUMMY.x} - v.x) * k, y: q.y + (${TOWN_DUMMY.y} - 30 - v.y) * k }; })()`);
          await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y }); await sleep(80); await p.key("Digit" + r.bar, String(r.bar), 48 + Number(r.bar));
        }
        await sleep(700); if (r.dummyTries <= 2) await p.shot("dummy-" + r.dummyTries); continue;
      }
      if (step === "hunt" && s.map === CLASS_POWER_TARGET.mapId) {
        if (r.fieldAt === undefined) { r.fieldAt = [s.x, s.y]; mark("ถึงทุ่ง"); }
        if (r.z && !s.auto && Date.now() - zAt > 5000) { zAt = Date.now(); r.zPresses = (r.zPresses ?? 0) + 1; if (p.touch) { const b = await p.box("[data-touch=auto]"); if (b) await p.tap(b); } else await p.key("KeyZ", "z", 90); await sleep(500); continue; }
        if (s.auto && r.huntAt === undefined) { r.huntAt = [s.x, s.y]; r.autoStart = s.walking ? "ระหว่างเดิน" : "ถึงจุดล่า"; mark("AUTO เริ่ม"); await sleep(4000); await p.shot("hunting"); continue; }
      }
      // ล่าอยู่ = ปล่อย AUTO ทำเอง ไม่กดอะไร
      if (step === "hunt" && s.auto) { await sleep(400); continue; }
      if (useful(s.act)) { r.e++; if (!(await pressE(p, s.act))) { r.noEffect++; r.e--; } await sleep(300); } else await sleep(150);
    }
    await sleep(1500); await p.shot("end");
    const mine = kills.filter((k) => k.who === who.playerId), after = { bag: await bag(who.playerId), coins: coins(who.playerId), level: live(who.playerId)?.rt.state.level, exp: live(who.playerId)?.rt.state.exp };
    r.kills = { all: mine.length, counted: mine.filter((k) => k.typeId === CLASS_POWER_TARGET.typeId && k.level >= CLASS_POWER_TARGET.minLevel && k.level <= CLASS_POWER_TARGET.maxLevel).length, types: [...new Set(mine.map((k) => `${k.typeId}:${k.level}`))] };
    r.before = before; r.after = after; r.sec = +((Date.now() - t0) / 1000).toFixed(1); r.ok = true; r.trackedAfter = (await state(p)).quest;
  } catch (e) { r.ok = false; r.error = (e as Error).message; await p.shot("99-failed").catch(() => {}); }
  r.errors = p.errors; r.notices = [...new Set(await notices(p).catch(() => []))]; r.newsShown = (await notices(p).catch(() => [])).filter((n) => n.includes("เควสใหม่")).length;
  await p.close();
  say(p.label, r.ok ? "ผ่าน" : "ไม่ผ่าน " + r.error, JSON.stringify({ sec: r.sec, e: r.e, downs: r.downs, kills: r.kills, errors: r.errors.length }));
  return r;
}

/** เดินไปอีกแมพด้วยการนำทางปกติ แล้วดูว่าอะไรเปลี่ยน */
async function news(run: (typeof RUNS)[number]) {
  const old = await seed(run.job, 48), young = await seed("archer", 10), out: any = {};
  const p = await launch(run, { ["upclass.playerKey." + old.name]: old.key, ["upclass.playerKey." + young.name]: young.key });
  const go = async (mapId: string, x: number, y: number) => {
    await p.js(`__upclass.scene.navigateMainQuest({ id: "e2e", mapId: ${JSON.stringify(mapId)}, x: ${x}, y: ${y}, label: "e2e" })`);
    await until("ถึง " + mapId, () => p.js(`__upclass.scene.mapId === ${JSON.stringify(mapId)} && !__upclass.scene.arrival && __upclass.scene.transferTo === undefined && __upclass.view()?.status === "connected"`), 180_000);
    await sleep(3000);
  };
  try {
    for (const [label, who] of [["Lv 48", old], ["Lv 10", young], ["Lv 48 เปิดใหม่", old]] as const) {
      await open(p, who);
      const r: any = (out[label] = { tracked: [] }), look = async (where: string) => { const s = await state(p); r.tracked.push([where, s.quest, s.status]); };
      await sleep(2500); await look("เมือง"); await p.shot(label.replaceAll(" ", "") + "-town");
      const trainer = CLASS_POWER_POINTS["class-power-trainer"];
      await go("meadow-01", 700, 2400); await look("ทุ่ง");
      await go("town-01", trainer.x, trainer.y + 60); await look("เมืองอีกครั้ง");
      r.news = (await notices(p)).filter((n) => n.includes("เควสใหม่"));
      r.seen = await p.js("Object.keys(localStorage).filter((k) => k.startsWith('upclass.questNews.')).map((k) => localStorage[k])");
      r.routes = await p.js("__upclass.mainQuest().view.routes?.map((r) => r.questId + ':' + r.status)");
      say(label, JSON.stringify(r));
    }
  } catch (e) { out.error = (e as Error).message; await p.shot("99-news").catch(() => {}); say("ไม่ผ่าน", out.error, JSON.stringify(out)); }
  out.errors = p.errors; await p.close();
  return out;
}

const report: any = { runs: [] };
let locked = false;
try {
  await until("เบราว์เซอร์ว่าง", () => { try { fs.mkdirSync(LOCK); return (locked = true); } catch { return false; } }, 45 * 60_000, 1000);
  fs.writeFileSync(path.join(LOCK, "who"), `team D class-power-play ${new Date().toISOString()}`);
  say("ได้เบราว์เซอร์แล้ว");
  if (NEWS) report.news = await news(RUNS[0]!);
  else for (const run of RUNS) report.runs.push(await play(run));
} catch (e) { report.error = (e as Error).stack; console.error(e); }
finally {
  fs.writeFileSync(path.join(OUT, `report${NEWS ? "-news" : ""}-${Date.now()}.json`), JSON.stringify(report, null, 1));
  if (locked) fs.rmSync(LOCK, { recursive: true, force: true });
  db.close();
  const soon = (q: Promise<unknown>) => Promise.race([q.catch(() => {}), sleep(8000)]);
  await soon(server.gracefullyShutdown(false)); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
console.log(JSON.stringify({ ...report, runs: report.runs.map((r: any) => ({ ...r, trail: r.trail.length })) }, null, 1));
process.exit(report.error || report.news?.error || report.runs.some((r: any) => !r.ok) ? 1 : 0);
