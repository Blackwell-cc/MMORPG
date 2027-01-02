// (G9.129 แชมป์ ทีม G 2 ม.ค. 2027) แผนที่โลก: ของดรอปรวมทั้งแมพเป็นหน้าแรก เล่นจริงใน Chrome บนเซฟทิ้ง
//   เปิดสวิตช์แมพทุกตัว (UPCLASS_* ใน shared/data/west-access.ts = 1) ทั้ง Vite และสคริปต์นี้
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5174 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/map-drops.mts --client http://127.0.0.1:5174 --out <โฟลเดอร์> [--wait] [--maps meadow-01,hollowwood-01] [--sizes 1366x768,393x676,844x390] [--look]
// เปิดแผนที่โลกจากปุ่มจริง เลือกแมพ แล้วตรวจ: เปิดมา = ภาพรวม · จำนวนตรงกับข้อมูล · กดมอน กดซ้ำ กดปุ่มภาพรวม กดชื่อมอนใน "ดรอปจาก" · ไม่ล้น ไม่ทับ เป้านิ้ว
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ
import strict from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { mapDrops, mapMonsters } from "../../packages/client/src/logic/map-drops.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5174"), OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-map-drops"))), LOCK = "D:/upclass-tmp/browser.lock";
const SIZES = opt("sizes", "1366x768,393x676,844x390").split(",").map((s) => s.split("x").map(Number) as [number, number]), LOOK = args.includes("--look");
const MAP = "town-01", MAPS = opt("maps", "meadow-01,hollowwood-01").split(",");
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
fs.writeFileSync(path.join(LOCK, "who"), `${opt("team", "map-drops")} ${new Date().toISOString()}`);

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "map-drops-")), file = path.join(temp, "save.sqlite");
const services = createDurableServices(file) as any;
const rooms: any[] = [];
// มอนตีไม่เข้า: ตัวละครไม่ล้มกลางการทดสอบ
const wrapRoom = ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); (this as any).hitPlayer = () => {}; rooms.push(this); } }) as any;
const server = createServer(services, { wrapRoom });
const port = Number(opt("port", "2667"));
await server.listen(port);
const db = new DatabaseSync(file, { timeout: 5000 });

async function seed() {
  const name = "MapDrops", key = randomUUID();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=25, exp=0 WHERE player_id=?").run(playerId);
  for (let s = 0; s < 3; s++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: s, eventId: "seed" + s, bagRules: bagRulesOf() });
  for (const id of Object.keys(MAP_LAYOUTS)) db.prepare("INSERT OR IGNORE INTO player_maps (player_id, map_id, first_at) VALUES (?, ?, ?)").run(playerId, id, Date.now());
  await services.save.setLastMap(playerId, MAP, MAP_LAYOUTS[MAP]!.spawn);
  return { name, key, playerId };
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
  await sleep(1000);
  for (let k = 0; k < 4; k++) { const b = await box(".un-window .un-go"); if (!b) break; await press(b); await sleep(500); }
}
const shown = (css: string) => js(`[...document.querySelectorAll(${JSON.stringify(css)})].some((e) => e.checkVisibility() && e.getBoundingClientRect().width > 0)`);
async function openAtlas() {
  if (!TOUCH) await key("KeyM", "m", 77);
  else for (let k = 0; ; k++) {
    await click("ปุ่มเมนู", ".tch-menu"); await sleep(600);
    const b = await box('[data-menu="map"]');
    if (b) { await press(b); break; }
    strict.ok(k < 3, label + " เมนูไม่เปิด");
  }
  await click("แผนที่โลก", ".wmap-continent", 10_000);
  await until(label + " แผนที่โลก", () => shown(".u-atlas aside"), 15_000); await sleep(700);
}

const rows: any[] = [], problems: string[] = [];
const need = (ok: unknown, what: string) => { if (!ok) problems.push(`${label} ${what}`); };
/** สภาพของการ์ด: โหมด ข้อความ จำนวน สิ่งที่ล้น ทับ หรือเล็กเกินนิ้ว */
const state = () => js(`(() => {
  const a = document.querySelector(".u-atlas aside"), q = (s) => a.querySelector(s), all = (s) => [...a.querySelectorAll(s)], r = (e) => e.getBoundingClientRect();
  const A = r(a), small = (s) => all(s).filter((e) => e.checkVisibility() && (r(e).width < 43.5 || r(e).height < 43.5)).map((e) => (e.textContent || e.getAttribute("aria-label")) + " " + Math.round(r(e).width) + "x" + Math.round(r(e).height));
  const hit = (x, y) => r(x).left < r(y).right - 1 && r(y).left < r(x).right - 1 && r(x).top < r(y).bottom - 1 && r(y).top < r(x).bottom - 1;
  const d = q("#detail"), line = [...q("#whole").parentElement.children];
  return { whole: q("#whole").getAttribute("aria-pressed"), from: q("#from").textContent, pressed: all("#roster [aria-pressed=true] b").map((e) => e.textContent),
    items: all("#loot button").map((e) => e.getAttribute("aria-label")), groups: all("#loot h4").map((e) => e.textContent), name: q("#detail strong").textContent, kind: q("#detail small").textContent, chosen: all("#loot [aria-pressed=true]").map((e) => e.getAttribute("aria-label")),
    sources: all(".sources>*").map((e) => e.textContent), chance: q(".chance b")?.textContent, wide: a.scrollWidth - a.clientWidth, out: all("#pad *").filter((e) => e.checkVisibility() && r(e).width && (r(e).left < A.left - 1 || r(e).right > A.right + 1)).map((e) => e.tagName + "." + e.className).slice(0, 5),
    go: all(".ua-warp button").some((b) => hit(b, d)), crowd: line.flatMap((x, i) => line.slice(i + 1).filter((y) => hit(x, y)).map((y) => x.textContent + " x " + y.textContent)), cutSource: all(".sources span").filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), cutName: q("#from").scrollWidth > q("#from").clientWidth + 1,
    cols: getComputedStyle(q("#loot")).gridTemplateColumns.split(" ").length, cell: Math.round(r(q("#loot button")).width), detail: [Math.round(r(d).width), Math.round(r(d).height)], lootHeight: Math.round(r(q("#loot")).height), aside: [Math.round(A.width), Math.round(A.height)],
    broken: all("#loot img").filter((i) => i.complete && !i.naturalWidth).map((i) => i.src), small: small("#loot button,#whole,.sources button,#roster button,.ua-warp button") };
})()`);
const tap = async (what: string, css: string) => { await js(`document.querySelector(${JSON.stringify(css)}).scrollIntoView({ block: "center" })`); await sleep(150); await click(what, css); await sleep(250); };
const CARD = ".u-atlas .ua-field";
function fits(m: any, where: string) {
  need(m.wide <= 1 && !m.out.length, `${where} ล้นข้าง ${m.wide} ${m.out}`);
  need(!m.go, where + " กล่องรายละเอียดทับปุ่มเดินไปหรือวาร์ป");
  need(!m.crowd.length, `${where} หัวข้อทับกัน ${m.crowd}`);
  need(!m.broken.length, `${where} ภาพเสีย ${m.broken}`);
  if (TOUCH) need(!m.small.length, `${where} เล็กกว่า 44 px: ${m.small}`);
}
async function play(map: string) {
  const roster = mapMonsters(map), drops = mapDrops(map, roster), names = (m: number) => roster[m]!.def.name;
  await js(`document.querySelector('.u-atlas .ua-land [data-key="${keyOf[map]}"]').dispatchEvent(new MouseEvent("click", { bubbles: true }))`);
  await until(label + " การ์ด " + map, () => shown(CARD)); await sleep(500);
  await js('document.querySelector(".u-atlas aside").scrollTop = 0'); await sleep(200); await shot(map + "-1-open");
  const first = await state();
  need(first.whole === "true" && !first.pressed.length, "เปิดมาไม่ใช่ภาพรวม");
  need(first.from === `ทั้งแมพ · ${drops.length} ชิ้น` && first.items.length === drops.length, `จำนวน ${first.from} / ${first.items.length} / ${drops.length}`);
  need(first.name === first.items[0] && first.sources.length === drops[0]!.sources.length, "รายละเอียดชิ้นแรก");
  fits(first, map + " ภาพรวม");
  await js(`document.querySelector("${CARD} #whole").scrollIntoView({ block: "start" })`); await sleep(700); await shot(map + "-2-whole");
  // ทุกชิ้น: กดแล้วรายละเอียดตรงกับข้อมูล
  for (const [i, d] of drops.entries()) {
    await js(`document.querySelectorAll("${CARD} #loot button")[${i}].click()`);
    const m = await state();
    need(m.sources.length === d.sources.length && d.sources.every((s, k) => m.sources[k].startsWith(s.name) && m.sources[k].endsWith(s.chance)), `${d.itemTypeId} ดรอปจาก ${m.sources}`);
    if (TOUCH) need(!m.small.length, `${d.itemTypeId} เล็กกว่า 44 px: ${m.small}`);
    need(m.wide <= 1 && !m.out.length, `${d.itemTypeId} ล้นข้าง`);
    need(!m.cutSource.length, `${d.itemTypeId} ชื่อมอนถูกตัด ${m.cutSource}`);
  }
  // ชิ้นที่มีที่มาเยอะสุด แล้วเลื่อนไปกลางรายการ: กล่องรายละเอียดยังอยู่บนจอ
  const most = drops.reduce((a, d, i) => (d.sources.length > drops[a]!.sources.length ? i : a), 0);
  await tap("ชิ้นที่มีที่มาเยอะสุด", `${CARD} #loot button[aria-label="${first.items[most]}"]`);
  const many = await state(); need(many.name === first.items[most], "กดแล้วไม่ใช่ชิ้นนั้น " + many.name); await shot(map + "-3-most");
  need(await js(`(() => { const a = document.querySelector(".u-atlas aside").getBoundingClientRect(), d = document.querySelector("${CARD} #detail").getBoundingClientRect(); return d.top >= a.top && d.bottom <= a.bottom + 1; })()`), "กล่องรายละเอียดไม่อยู่บนจอ");
  // เลื่อนไปกลางรายการ: กล่องรายละเอียดยังเห็นครบ (เกาะขอบล่าง หรืออยู่ท้ายรายการเมื่อของน้อย)
  await js(`[...document.querySelectorAll("${CARD} #loot button")][${Math.floor(drops.length / 2)}].scrollIntoView({ block: "center" })`); await sleep(400);
  need(await js(`(() => { const a = document.querySelector(".u-atlas aside").getBoundingClientRect(), d = document.querySelector("${CARD} #detail").getBoundingClientRect(); return d.top >= a.top && d.bottom <= a.bottom + 1; })()`), "เลื่อนแล้วกล่องรายละเอียดไม่อยู่บนจอ");
  await shot(map + "-5-middle");
  if (!TOUCH) {
    // ชี้ชิ้นอื่นแล้วเลื่อนเมาส์เข้ากล่อง: กลับเป็นชิ้นที่กดค้างไว้ ของในตารางไม่ขยับ
    const at = (css: string) => js(`(() => { const r = document.querySelectorAll(${JSON.stringify(css)})[${Math.floor(drops.length / 2)}] ?? document.querySelector(${JSON.stringify(css)}), b = r.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
    const spot = await at(CARD + " #loot button"); await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...spot }); await sleep(200);
    const hover = await state(); need(hover.name === first.items[Math.floor(drops.length / 2)], "ชี้แล้วไม่เห็นชิ้นนั้น " + hover.name);
    strict.deepEqual(await at(CARD + " #loot button"), spot, "ของขยับใต้เมาส์");
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...(await at(CARD + " #detail .what")) }); await sleep(200);
    need((await state()).name === many.name, "เข้ากล่องแล้วไม่กลับชิ้นที่กดไว้");
  }
  // กดชื่อมอนในรายการ = ไปดูตัวนั้นโดยชิ้นเดิมยังเลือกอยู่
  const from = drops[most]!.sources.find((s) => s.monster !== undefined)!;
  await click("ชื่อมอนใน ดรอปจาก", `${CARD} .sources button`); await sleep(250);
  const one = await state();
  need(one.whole === "false" && one.pressed.join() === from.name && one.from === from.name && one.name === many.name && one.chance === from.chance, `ไปดูมอนจากรายการ ${JSON.stringify([one.whole, one.pressed, one.name, one.chance])}`);
  fits(one, map + " มอนตัวเดียว"); await shot(map + "-4-monster");
  await tap("มอนตัวเดิมซ้ำ", `${CARD} #roster button:nth-of-type(${from.monster! + 1})`);
  need((await state()).whole === "true", "กดมอนตัวเดิมซ้ำไม่กลับภาพรวม");
  const last = roster.length - 1;
  await tap("มอนตัวสุดท้าย", `${CARD} #roster button:nth-of-type(${last + 1})`);
  const end = await state(); need(end.pressed.join() === names(last) && !end.groups.length && !end.sources.length, "เลือกมอนจากรายชื่อ"); fits(end, map + " " + names(last));
  await tap("ปุ่มภาพรวม", `${CARD} #whole`);
  const back = await state(); need(back.whole === "true" && back.items.length === drops.length, "ปุ่มภาพรวมไม่กลับ");
  rows.push({ page: label, map, first, many, one });
  console.log("เล่นจบ", label, map, first.from, "ช่องละ", first.cell, "×", first.cols, "กล่อง", many.detail, "ปัญหา", problems.length);
}
const { atlasMapIds } = await import("../../packages/client/src/ui/atlas.ts");
const keyOf = Object.fromEntries(Object.entries(atlasMapIds).map(([k, id]) => [id, k]));
let failed: unknown;
try {
  await launch();
  const who = await seed();
  for (const [w, h] of SIZES) { label = `${w}x${h}`; await size(w, h, Math.min(w, h) < 500); await enter(who); await openAtlas(); for (const map of MAPS) await play(map); }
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
