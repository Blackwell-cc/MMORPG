// (G10.84 แชมป์ ทีม A 31 ธ.ค. 2026) เควสของขวัญ Lv 30 ใน Chrome จริง บนเซฟทิ้ง: กล่องขึ้นตอนเลเวลถึง 30 → นำทาง → รับการ์ด → คุยอีกครั้งเปิดร้าน → โหลดหน้าใหม่ไม่ได้ซ้ำ · ช่องเต็มไม่ได้สักใบ
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5311 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/level30-gift.mts --client http://127.0.0.1:5311 --out <โฟลเดอร์> [--size 1366x768] [--touch] [--wait]
// เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Client } from "@colyseus/sdk";
import { CLASS_TRAINER_ID } from "@upclass/shared/data/class-path-quest.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { INTERACT } from "@upclass/shared/player-interaction.ts";
import { LEVEL30_GIFT, LEVEL30_GIFT_TEXT } from "@upclass/shared/data/level30-gift.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { bagRulesOf } from "../../packages/server/src/shop/shop-service.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5311"), TOUCH = args.includes("--touch");
const [W, H] = opt("size", TOUCH ? "844x390" : "1366x768").split("x").map(Number) as [number, number];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-level30-gift"))), LOCK = "D:/upclass-tmp/browser.lock";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team A level30-gift ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "level30-gift-e2e-")), file = path.join(temp, "save.sqlite");
setNoviceMode(true);
const SLOTS = 400; // เกมจริงแทบไม่จำกัดช่อง จำกัดที่นี่เพื่อดูข้อความตอนช่องเต็ม
const services = createDurableServices(file, { loot: { maxBagStacks: SLOTS } });
const rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } }) as any });
const port = await freePort();
await server.listen(port);
const sql = (q: string, ...v: (string | number)[]) => { const db = new DatabaseSync(file); try { return db.prepare(q).run(...v); } finally { db.close(); } };
const PRIM = NPC_BY_ID.get(LEVEL30_GIFT.npcId)!, CARDS = [ITEM.statResetCardBound, ITEM.skillResetTicketBound], BOUGHT = [ITEM.statResetCard, ITEM.skillResetTicket];
async function seed(name: string, level: number, at: { x: number; y: number }, fill = false) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  sql("UPDATE players SET level=?, job_id='warrior', job_level=20 WHERE player_id=?", level, playerId);
  for (let i = 0; i < 3; i++) await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: i, eventId: "seed" + i, bagRules: bagRulesOf() });
  if (fill) for (let i = 0; i < SLOTS; i++) sql("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)", `fill-${i}-${playerId}`, playerId, ITEM.youngLeaf);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, at);
  return { key, name, playerId };
}
type Who = Awaited<ReturnType<typeof seed>>;
const cards = async (p: Who, ids: readonly string[] = CARDS) => { const bag = await services.save.getInventory(p.playerId); return ids.map((id) => bag.filter((s) => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0)); };
const runtime = (p: Who) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])]).filter((r: any) => r.playerId === p.playerId).at(-1);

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
const shot = async (name: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${name}-${W}x${H}.jpg`), Buffer.from(data, "base64")); };
/** ปุ่มที่มองเห็นและไม่มีอะไรบัง */
const box = (find: string) => js(`(() => { for (const e of ${find}) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && r.height && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`);
const all = (sel: string) => `document.querySelectorAll(${JSON.stringify(sel)})`;
async function press(at: { x: number; y: number }, button: "left" | "right" = "left") {
  if (TOUCH) { await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await sleep(50); await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : button, clickCount: type === "mouseMoved" ? 0 : 1 });
}
const key = async (code: string, k: string, vk: number) => { const p = { code, key: k, windowsVirtualKeyCode: vk }; await send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await sleep(40); await send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); };
const useE = async () => (TOUCH ? press(await until("ปุ่มคุย", () => box(`[...${all(".tdlg:not([hidden]) .tdlg-act:not([hidden])")}, ...${all("[data-touch=talk]:not([hidden])")}]`), 10_000)) : key("KeyE", "e", 69));
const giftBox = `[...document.querySelectorAll(".ahud-tracker")].filter((e) => e.textContent.includes(${JSON.stringify(LEVEL30_GIFT_TEXT.title)}))`;
const goButton = `[...document.querySelectorAll(".ahud-quest-go")].filter((e) => { let p = e; while (p && !p.querySelector(".ahud-tracker")) p = p.parentElement; return p?.textContent.includes(${JSON.stringify(LEVEL30_GIFT_TEXT.title)}) && p.querySelectorAll(".ahud-tracker").length === 1; })`;
const dialog = () => js(`(() => { const d = document.querySelector(".tdlg:not([hidden])"); return d ? d.querySelector(".tdlg-text").textContent : ""; })()`) as Promise<string>;
/** ปิดหน้าคุยแบบผู้เล่น (E ไม่ปิดหน้าต่าง ตามที่เจ้าของสั่ง): คอมกด Esc · มือถือแตะปุ่มปิด */
const closeTalk = async () => { if (TOUCH) await press(await until("ปุ่มปิด", () => box(all(".tdlg:not([hidden]) .tdlg-next:not([hidden])")), 5000)); else await key("Escape", "Escape", 27); await until("ปิดหน้าคุย", async () => !(await dialog()), 5000); await sleep(400); };
const shopOpen = () => js("__upclass.scene.shop?.npcId") as Promise<string | undefined>;
async function open(p: Who) {
  await send("Page.navigate", { url: "about:blank" }); await sleep(300);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + p.name)},${JSON.stringify(p.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` }); // หน้าตั้งชื่อ: ใช้ชื่อเดิม
  await send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.name, name: p.name, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}` });
  await until("เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open"), 150_000);
  await until("หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 120_000);
  await sleep(1200);
  for (let i = 0; i < 4; i++) { const b = await box(all(".un-window .un-go")); if (!b) break; await press(b); await sleep(500); }
}
let failed: unknown;
try {
  await launch();
  // 1. ถึง Lv 30 ระหว่างเล่น: กล่องขึ้นเอง
  const far = { x: PRIM.x - 700, y: PRIM.y + 250 }, p = await seed(`Gift${W}`, 29, far);
  await open(p);
  assert.equal(await js(`${giftBox}.length`), 0, "Lv 29 ยังไม่มีกล่อง");
  runtime(p).state.level = 30; sql("UPDATE players SET level=30 WHERE player_id=?", p.playerId);
  await until("กล่องของขวัญ", () => js(`${giftBox}.length`), 5000);
  await sleep(500); await shot("1-box");
  console.log("1 กล่องขึ้นทันที:", await js(`${giftBox}[0].innerText`));
  // 2. ปุ่มนำทางพาไปถึง แล้วรับการ์ด
  await press(await until("ปุ่มนำทาง", () => box(goButton), 8000));
  await until("เริ่มเดิน", () => js("__upclass.scene.questNav.isWalking('gift')"), 5000);
  await until("ถึงพริม", () => js(`__upclass.scene.npcInRange === ${JSON.stringify(PRIM.id)} && !__upclass.scene.questNav.active`), 40_000);
  await sleep(500); await shot("2-at-prim");
  await useE();
  await until("พริมบอกว่าให้การ์ด", async () => (await dialog()) === LEVEL30_GIFT_TEXT.given, 8000);
  assert.deepEqual(await cards(p), [1, 1]);
  await sleep(300); await shot("3-given");
  await until("กล่องหาย", async () => (await js(`${giftBox}.length`)) === 0, 5000);
  console.log("2 นำทางถึงและได้การ์ด 1+1 กล่องหาย");
  // 3. คุยครั้งต่อไปเปิดร้าน การ์ดไม่อยู่ในรายการที่ร้านรับซื้อ
  await closeTalk();
  await useE(); await until("ร้านเปิด", shopOpen, 8000);
  assert.deepEqual(await js(`__upclass.scene.shop.offers.map((o) => o.itemTypeId).filter((id) => ${JSON.stringify(CARDS)}.includes(id))`), []);
  assert.deepEqual(await cards(p), [1, 1]);
  await sleep(900); await shot("4-shop");
  console.log("3 คุยครั้งต่อไปเปิดร้านตามเดิม");
  // 4. โหลดหน้าใหม่ Lv 30: ไม่มีเควสแล้ว
  await open(p);
  assert.equal(await js("__upclass.scene.gift30.claimed"), true);
  assert.equal(await js(`${giftBox}.length`), 0);
  assert.deepEqual(await cards(p), [1, 1]);
  console.log("4 โหลดหน้าใหม่ไม่ได้ซ้ำ");
  // 5. ช่องเต็ม: ไม่ได้สักใบ บอกเหตุผล เปิดร้านได้จากหน้าคุย เควสยังอยู่
  const full = await seed(`Full${W}`, 34, { x: PRIM.x, y: PRIM.y + 70 }, true);
  await open(full);
  await until("กล่องของขวัญ (เกิน 30 มาก่อน)", () => js(`${giftBox}.length`), 5000);
  await useE();
  await until("บอกว่าช่องเต็ม", async () => (await dialog()) === LEVEL30_GIFT_TEXT.full, 8000);
  await sleep(300); await shot("5-full");
  assert.deepEqual(await cards(full), [0, 0]);
  assert.equal(await js(`${giftBox}.length`), 1);
  await useE(); await until("เปิดร้านจากหน้าคุย", shopOpen, 5000);
  console.log("5 ช่องเต็ม: ไม่ได้สักใบ เควสยังอยู่ เปิดร้านได้");
  // 6. แตะกล่องเปิดสมุดเควส
  await js("__upclass.scene.closeShop()"); await sleep(500);
  await press(await until("กล่อง", () => box(giftBox), 5000)); await sleep(900); await shot("6-journal");
  // 7. (G7.158) การ์ดติดตัว: ขายไม่ได้ · ใช้ใบติดตัวก่อนใบที่ซื้อ · ไม่อยู่ในหน้าต่างแลกของ
  const use = await seed(`Use${W}`, 31, { x: PRIM.x, y: PRIM.y + 70 });
  BOUGHT.forEach((id, i) => sql("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)", `bought-${i}-${use.playerId}`, use.playerId, id));
  sql("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 5, 1)", "jelly-" + use.playerId, use.playerId, ITEM.slimeJelly);
  await services.growth.commitStats({ playerId: use.playerId, requestId: "seed-stat", decide: (cur) => ({ ok: true, statsAdded: { ...cur.statsAdded, str: 3 }, added: { str: 3 }, spent: 3 }) });
  const str = async () => (await services.growth.loadGrowth(use.playerId)).record.statsAdded.str;
  await open(use);
  await useE(); await until("ได้การ์ดติดตัว", async () => (await cards(use)).join() === "1,1", 8000);
  await until("หน้าคุย", dialog, 5000); await closeTalk();
  await useE(); await until("ร้านเปิด", shopOpen, 8000); await sleep(700);
  await press(await until("แท็บขาย", () => box(all('.d2-tab[data-tab="sell"]')), 5000)); await sleep(500);
  // รายการขายมีใบที่ซื้อ ไม่มีใบติดตัว (มือถือไม่มีช่องกระเป๋าข้างร้าน เห็นแค่รายการนี้)
  const listed = (id: string) => js(`document.querySelectorAll('.d2-card[data-item="${id}"]').length`);
  assert.deepEqual([await Promise.all(CARDS.map(listed)), await Promise.all(BOUGHT.map(listed))], [[0, 0], [1, 1]]);
  if (TOUCH) console.log("7 รายการขายไม่มีการ์ดติดตัว มีเฉพาะใบที่ซื้อ");
  else for (const id of CARDS) {
    await press(await until("ช่อง " + id, () => box(all(`.d2-slot[data-item="${id}"]`)), 5000), "right"); await sleep(400);
    const said = await js("document.body.innerText.includes('ร้านนี้ไม่รับซื้อ')");
    console.log("7 กดขาย", id, "ร้านบอกว่าไม่รับซื้อ:", said);
    assert.ok(said);
  }
  await shot("7-sell-refused");
  assert.deepEqual(await cards(use), [1, 1]);
  await js("__upclass.scene.closeShop()"); await sleep(500);
  // ใช้การ์ดรีสเตตัส: กดใบที่ซื้อมา ระบบหักใบติดตัวก่อน
  await js("__upclass.scene.hud.openBag()"); await sleep(700);
  await press(await until("การ์ดติดตัวในกระเป๋า", () => box(all(`.v88-slot[data-item="${CARDS[0]}"]`)), 5000)); await sleep(500);
  console.log("8 กล่องไอเทม:", String(await js("document.querySelector('.v88-pop:not([hidden])').innerText")).replace(/\n+/g, " | ")); await shot("8-bound-card");
  // มือถือกล่องไอเทมบังช่องอื่น จึงใช้ใบที่เปิดอยู่
  if (!TOUCH) await press(await until("การ์ดที่ซื้อในกระเป๋า", () => box(all(`.v88-slot[data-item="${BOUGHT[0]}"]`)), 5000)); await sleep(500);
  const useButton = () => box(all(".v88-pop:not([hidden]) .v88-pop-equip"));
  await press(await until("ปุ่มใช้การ์ด", useButton, 5000)); await sleep(300); await press(await until("ปุ่มยืนยัน", useButton, 5000));
  await until("แต้มสเตตัสคืน", async () => (await str()) === 0, 5000);
  assert.deepEqual([await cards(use), await cards(use, BOUGHT)], [[0, 1], [1, 1]]);
  await sleep(700); await shot("9-stat-reset");
  console.log("9 รีสเตตัสแล้ว หักใบติดตัว ใบที่ซื้อยังอยู่");
  await js("__upclass.scene.hud.v88.close()"); await sleep(400);
  // แลกของกับผู้เล่นอีกคนในห้องเดียวกัน
  const mate = await seed(`Mate${W}`, 40, { x: PRIM.x + 60, y: PRIM.y + 70 });
  const seat = rooms.find((r) => [...(r.runtimes?.values() ?? [])].some((x: any) => x.playerId === use.playerId));
  const other = await new Client(`ws://127.0.0.1:${port}`).joinById(seat.roomId, { playerKey: mate.key, name: mate.name });
  other.onMessage("*", () => {});
  await sleep(6000); // พ้นช่วงคุ้มกันตอนเข้า
  other.send(INTERACT, { action: "invite", targetId: use.playerId, kind: "trade" });
  await press(await until("ปุ่มตอบรับ", () => box(all('[data-action="accept"]')), 8000));
  await until("หน้าต่างแลก", () => js(`document.querySelectorAll('.tr-slot[data-item="${ITEM.slimeJelly}"]').length`), 8000); await sleep(700);
  assert.equal(await js(`document.querySelectorAll('.tr-slot[data-item^="ticket."]').length`), 0, "การ์ดต้องไม่อยู่ในรายการแลก");
  await shot("10-trade");
  console.log("10 หน้าต่างแลก: มีเยลลี่ ไม่มีการ์ด");
  await other.leave(true);
  // 11. การ์ดรีแต้มสกิลที่ครูนาเดีย
  await send("Page.navigate", { url: "about:blank" }); await until("ออกจากห้อง", () => !runtime(use), 40_000);
  // ลงแต้มหลังรอบแรก: เข้าเกมครั้งแรกระบบคืนแต้มของผังเก่าให้
  sql("INSERT OR REPLACE INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?, 'warrior.thrust', 2, 1)", use.playerId);
  const nadia = NPC_BY_ID.get(CLASS_TRAINER_ID)!;
  await services.save.setLastMap(use.playerId, TOWN_MAP_ID, { x: nadia.x, y: nadia.y + 70 });
  await open(use);
  await js("__upclass.scene.hud.openBag()"); await sleep(700);
  await press(await until("การ์ดสกิลติดตัว", () => box(all(`.v88-slot[data-item="${CARDS[1]}"]`)), 5000)); await sleep(400);
  await press(await until("ปุ่มใช้การ์ด", useButton, 5000)); await sleep(800); await shot("11-skill-ask");
  await press(await until("ตกลงรีเซ็ต", () => box(all(".skr-shade:not([hidden]) .skw-confirm")), 5000));
  await until("แต้มสกิลคืน", async () => Object.keys((await services.growth.loadGrowth(use.playerId)).record.skillsLearned).length === 0, 5000);
  assert.deepEqual([await cards(use), await cards(use, BOUGHT)], [[0, 0], [1, 1]]);
  await sleep(700); await shot("12-skill-reset");
  console.log("11 รีแต้มสกิลแล้ว หักใบติดตัว ใบที่ซื้อยังอยู่");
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
  await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
process.exit(failed ? 1 : 0);
