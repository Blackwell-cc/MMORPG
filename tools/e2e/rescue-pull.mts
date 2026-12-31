// (G3.18 แชมป์ ทีม A 31 ธ.ค. 2026) ดึงเพื่อนที่ล้มขึ้น 5 วินาที ใน Chrome จริงสองผู้เล่น บนเซฟทิ้ง: A = คอม 1366x768 (เมาส์) · B = มือถือ 844x390 (แตะ) · C = ผู้เล่นจำลองคนที่สาม
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5311 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/rescue-pull.mts --client http://127.0.0.1:5311 --out <โฟลเดอร์> [--wait]
// เบราว์เซอร์ทีละชุดผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { getPartyService } from "../../packages/server/src/party/party-service.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5311"), LOCK = "D:/upclass-tmp/browser.lock";
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-rescue-pull")));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 20_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team A rescue-pull ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "rescue-pull-e2e-"));
const services = createDurableServices(path.join(temp, "save.sqlite"));
const port = await freePort(), debug = await freePort();
const game = createServer(services);
await game.listen(port);
const testServer = new ColyseusTestServer(game);
const errors: string[] = [];
let proc: ChildProcess | undefined, tick: ReturnType<typeof setInterval> | undefined;

class Tab {
  private id = 0;
  private readonly waiting = new Map<number, (m: any) => void>();
  constructor(private readonly ws: WebSocket, readonly name: string, readonly touch: boolean) {
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(String(m.data));
      if (msg.method === "Runtime.exceptionThrown") errors.push(`${name}: ${String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300)}`);
      if (msg.id) { this.waiting.get(msg.id)?.(msg); this.waiting.delete(msg.id); }
    });
  }
  static async open(name: string, w: number, h: number, touch: boolean): Promise<Tab> {
    const target: any = await (await fetch(`http://127.0.0.1:${debug}/json/new?about:blank`, { method: "PUT" })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
    const t = new Tab(ws, name, touch);
    await t.send("Page.enable"); await t.send("Runtime.enable");
    await t.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await t.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await t.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await t.send("Page.addScriptToEvaluateOnNewDocument", { source: `setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
    await t.send("Page.navigate", { url: `${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(touch ? { touch: "1" } : {}) })}` });
    await until(`${name} เข้าเกม`, () => t.js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open && !__upclass.scene.arrival"), 120_000).catch(async (err) => {
      await t.shot("0-stuck");
      console.log(name, await t.js("JSON.stringify({ url: location.href, status: globalThis.__upclass?.view?.()?.status, naming: globalThis.__upclass?.naming?.()?.flow?.phase, pos: !!globalThis.__upclass?.scene?.selfPos?.(), arrival: !!globalThis.__upclass?.scene?.arrival, seen: document.visibilityState, text: document.body.innerText.slice(0, 300) })"));
      throw err;
    });
    await sleep(1200);
    for (let i = 0; i < 4; i++) { const b = await t.box(".un-window .un-go"); if (!b) break; await t.press(b); await sleep(500); }
    return t;
  }
  send(method: string, params: object = {}): Promise<any> {
    return new Promise((resolve, reject) => { const i = ++this.id; this.waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); this.ws.send(JSON.stringify({ id: i, method, params })); });
  }
  async js(expression: string): Promise<any> { const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; }
  async shot(name: string) { const { data } = await this.send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${name}-${this.name}.jpg`), Buffer.from(data, "base64")); }
  /** จุดกลางของปุ่มที่มองเห็น กดได้ และไม่มีอะไรบัง */
  box(sel: string): Promise<{ x: number; y: number } | undefined> {
    return this.js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(sel)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && !e.disabled && top && (e.contains(top) || top.contains(e))) return { x, y }; } })()`);
  }
  /** แท็บที่ไม่ได้อยู่หน้าวาดช้ามาก ปุ่มที่กดสั้น ๆ จะหาย: ดึงขึ้นหน้าก่อนทุกครั้งที่ผู้เล่นนี้ทำอะไร */
  async press(at: { x: number; y: number }) {
    await this.send("Page.bringToFront");
    if (this.touch) { await this.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [at] }); await sleep(50); await this.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await this.send("Input.dispatchMouseEvent", { type, ...at, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  }
  async tap(sel: string) { await this.send("Page.bringToFront"); await sleep(400); await this.press(await until(`${this.name} ${sel}`, () => this.box(sel), 12_000)); }
  async key(code: string, vk: number, ms = 40) { const p = { code, key: code.slice(-1).toLowerCase(), windowsVirtualKeyCode: vk }; await this.send("Page.bringToFront"); await this.send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await sleep(ms); await this.send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); }
  card(): Promise<{ title: string; hint: string; button: string; disabled: boolean; bar: string } | undefined> {
    return this.js(`(() => { const c = document.querySelector(".party-rescue-panel > div"); return c ? { title: c.querySelector("strong").textContent, hint: c.querySelector("small").textContent, button: c.querySelector("button").textContent, disabled: c.querySelector("button").disabled, bar: c.querySelector("i")?.style.width ?? "" } : undefined; })()`);
  }
  downTitle(): Promise<string> { return this.js(`document.querySelector(".frevive-pick:not([hidden]) .frevive-title")?.textContent ?? ""`); }
}
const HELP = ".party-rescue-panel button", ASK = ".frevive-party:not([hidden])";

let failed: unknown;
try {
  const { room } = await makeRoom(testServer, { slimes: [{ x: 1720, y: 900 }, { x: 1760, y: 980 }, { x: 1700, y: 820 }], spawn: { x: 1500, y: 900 } });
  room.autoDispose = false;

  tick = setInterval(() => { room.advance(50); }, 50);
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, "--no-first-run", "--no-default-browser-check", "--no-proxy-server",
    "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  await until("Chrome", async () => (await fetch(`http://127.0.0.1:${debug}/json/version`)).ok);
  const A = await Tab.open("MintA", 1366, 768, false), B = await Tab.open("MintB", 844, 390, true);
  const C = await testServer.sdk.joinById(room.roomId, { playerKey: "pull-c-key", name: "MintC" });
  C.onMessage("*", () => {});
  const seats = () => [...(room as any).runtimes.values()] as any[];
  const named = (n: string) => seats().find((r) => r.state.name.startsWith(n));
  const a = named("MintA"), b = named("MintB"), c = await until("C", () => seats().find((r) => r.sessionId === C.sessionId));
  assert.ok(a && b, "สองเบราว์เซอร์อยู่ห้องเดียวกัน");
  const party = getPartyService(), link = (room as any).party.link;
  for (const p of [b, c]) {
    party.handle("invite", link, a.sessionId, { requestId: `i-${p.playerId}`, targetId: p.playerId });
    const inv = party.invitesFor(p.playerId)[0]!;
    party.handle("answer", link, p.sessionId, { requestId: `y-${p.playerId}`, inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  }
  const fall = (rt: any) => { rt.state.hp = 0; (room as any).onPlayerKilled(rt); };
  const place = (rt: any, x: number, y: number) => { rt.state.x = x; rt.state.y = y; };
  const now = () => (room as any).now as number;
  const autoOn = () => A.js("__upclass.scene.auto.active") as Promise<boolean>;
  place(a, 1000, 900); place(b, 1050, 900); place(c, 1000, 960);
  await sleep(800);

  // 1. มือถือช่วยคอม · เวลา 30 วินาทีหมดระหว่างดึง
  fall(a);
  await A.tap(ASK);
  await until("การ์ดขอความช่วยเหลือบนมือถือ", async () => (await B.card())?.button === "ชุบชีวิต");
  await B.shot("1-ask");
  a.state.townAt = now() + 2500;
  await B.tap(HELP);
  await until("เริ่มดึง", () => a.state.rescueBy === b.playerId, 3000);
  const began = a.state.rescueUntil - DEATH.partyRescuePullMs;
  await until("ดึงไปแล้ว 3 วินาทีของห้อง", () => now() - began >= 3100);
  const cardB = await B.card(), titleA = await A.downTitle();
  await B.shot("2-pull"); await A.shot("2-pull");
  assert.ok(now() > a.state.townAt && a.state.hp === 0, "เลย 30 วินาทีแล้ว ยังรอผลการดึง");
  assert.match(cardB!.title, /^กำลังช่วย MintA · [123] วิ$/); assert.equal(cardB!.button, "ยกเลิก");
  assert.match(titleA, /^MintB กำลังช่วยคุณ [123] วิ$/);
  await until("คอมลุก", () => a.state.hp > 0, 5000);
  const took = now() - began;
  assert.ok(took >= 5000 && took <= 5150, `ใช้ ${took} ms`);
  await until("การ์ดหาย", async () => !(await B.card()), 4000);
  console.log(`1 มือถือช่วยคอม: ${cardB!.title} | ${titleA} | ลุกใน ${took} ms`);

  // 2. คอมช่วยมือถือ: เดิน = ยกเลิก · ปุ่มยกเลิก · E ไม่ทำอะไร
  await sleep(1500);
  fall(b);
  await B.tap(ASK);
  const swung = a.lastAttack;
  await A.tap(HELP);
  await until("เริ่มดึง", () => b.state.rescueBy === a.playerId, 3000);
  await A.key("KeyD", 68, 900); // เครื่องหนักหน้าจอค้างได้ครึ่งวินาที กดสั้นกว่านี้เกมไม่ทันเห็น
  await until("เดินแล้วยกเลิก", () => b.state.rescueBy === "", 2000).catch(async (err) => { console.log(await A.js("JSON.stringify({ focus: document.activeElement?.outerHTML.slice(0, 120), fps: __upclass.scene.game.loop.actualFps, keys: __upclass.scene.rawMoveKeys?.(), seen: document.visibilityState, pull: __upclass.scene.ownPull })")); await A.shot("0-walk"); throw err; });
  place(a, 1000, 900); await sleep(500);
  await A.tap(HELP);
  await until("กดใหม่ได้ทันที", () => b.state.rescueBy === a.playerId, 3000);
  const same = b.state.rescueUntil;
  await sleep(900);
  for (let i = 0; i < 3; i++) await A.key("KeyE", 69);
  await sleep(600);
  assert.deepEqual([b.state.rescueBy, b.state.rescueUntil], [a.playerId, same], "E ไม่ยกเลิก");
  await A.shot("3-pull"); await B.shot("3-pull");
  await A.tap(HELP);
  await until("กดยกเลิก", () => b.state.rescueBy === "", 2000);
  await sleep(400);
  assert.equal((await A.card())!.button, "ชุบชีวิต");
  assert.equal(a.lastAttack, swung, "คลิกปุ่มบนการ์ดไม่สั่งตี");
  console.log("2 เดินแล้วยกเลิก กดใหม่ได้ทันที E ไม่ทำอะไร ปุ่มยกเลิกใช้ได้");

  // 3. คนที่สามกำลังช่วยอยู่: การ์ดของคอมบอกและกดไม่ได้
  C.send(C2S.rescue, { requestId: "c-pull", action: "assist", targetId: b.playerId, downAt: b.state.downAt });
  await until("C เริ่มดึง", () => b.state.rescueBy === c.playerId, 3000);
  await sleep(500);
  const other = (await A.card())!;
  await A.shot("4-other");
  assert.ok(other.disabled); assert.match(other.title, /^MintB มีคนช่วยอยู่/); assert.match(other.hint, /^MintC กำลังช่วยอยู่$/);
  C.send(C2S.rescue, { requestId: "c-stop", action: "cancel" });
  await until("C หยุด", () => b.state.rescueBy === "", 2000);
  console.log(`3 คนที่สาม: ${other.title} | ${other.hint}`);

  // 4. AUTO ของคอมกำลังล่า: พักยืนนิ่งระหว่างดึง แล้วล่าต่อเอง
  place(a, 1640, 900); place(b, 1600, 900);
  b.state.townAt = now() + 30_000;
  await sleep(700);
  await A.js("__upclass.scene.auto.press()");
  await until("AUTO ล่าอยู่", async () => (await autoOn()) && a.lastAttack > now() - 1500, 15_000);
  const before = a.lastAttack;
  await A.tap(HELP);
  await until("เริ่มดึงระหว่าง AUTO", () => b.state.rescueBy === a.playerId, 3000);
  const spot = { x: a.state.x, y: a.state.y }, hit = a.lastAttack;
  await until("ดึงไปแล้ว 2.5 วินาทีของห้อง", () => b.state.rescueUntil - now() <= 2500);
  await A.shot("5-auto");
  assert.ok(await autoOn(), "AUTO ยังเปิดอยู่");
  assert.equal(a.lastAttack, hit, "ไม่ตีระหว่างดึง");
  assert.ok(Math.hypot(a.state.x - spot.x, a.state.y - spot.y) < DEATH.partyRescueRange);
  await until("มือถือลุก", () => b.state.hp > 0, 5000);
  await until("AUTO ล่าต่อเอง", () => a.lastAttack > hit, 30_000); // มอนเกิดใหม่ 20 วินาที
  assert.ok(await autoOn());
  // ยกเลิกแล้ว AUTO ก็ล่าต่อ
  place(b, a.state.x - 30, a.state.y); fall(b);
  await B.tap(ASK);
  // AUTO เดินล่าต่อ: เลื่อนคนล้มมาอยู่ในระยะจนปุ่มกดได้
  await A.send("Page.bringToFront");
  await A.press(await until("ปุ่มชุบระหว่าง AUTO", () => { place(b, a.state.x - 30, a.state.y); return A.box(HELP); }).catch(async (err) => { console.log(JSON.stringify(await A.card()), b.state.hp, b.state.downAt, b.death.rescueParty, await A.js("JSON.stringify([...__upclass.scene.rescueNotices])")); await A.shot("0-auto"); await B.shot("0-auto"); throw err; }));
  await until("เริ่มดึงอีกครั้ง", () => b.state.rescueBy === a.playerId, 3000);
  await sleep(700); await A.tap(HELP);
  await until("ยกเลิก", () => b.state.rescueBy === "", 2000);
  const again = now();
  await until("AUTO ล่าต่อหลังยกเลิก", () => a.lastAttack > again, 30_000);
  assert.ok(await autoOn());
  console.log(`4 AUTO: ตีล่าสุดก่อนช่วย ${before} พักระหว่างดึง แล้วล่าต่อเองทั้งสำเร็จและยกเลิก`);
  assert.deepEqual(errors, []);
  console.log("ผ่านทั้งหมด ภาพอยู่ที่", OUT);
} catch (err) {
  failed = err;
  console.error("ไม่ผ่าน:", err, errors);
} finally {
  clearInterval(tick);
  proc?.kill();
  fs.rmSync(LOCK, { recursive: true, force: true });
  await sleep(1500);
  await Promise.race([testServer.shutdown().then(() => services.save.close()), sleep(5000)]).catch(() => {});
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { console.log("ลบไม่ได้:", temp); }
  process.exit(failed ? 1 : 0);
}
