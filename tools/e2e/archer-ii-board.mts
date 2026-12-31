// (G5.204 แชมป์ ทีม A 31 ธ.ค. 2026) ปุ่ม "ดูสกิลคลาส 2" ของ Archer ใน Chrome จริง บนเซฟทิ้ง: คอม 1366x768 · มือถือตั้ง 390x844 · มือถือนอน 844x390
// ตรวจ: ภาพคลาส 2 ไม่โหลดก่อนเปิดหน้านี้ · ปุ่มและหน้าต่างอยู่ในจอ กดได้ · คลิกในหน้าต่างไม่ทะลุไปตี · ส่งคำสั่งคลาส 2 เองจากหน้าเกมแล้วไม่ได้อะไร
//   node --import tsx tools/e2e/archer-ii-board.mts --out <โฟลเดอร์> [--wait] [--dist]
//   --dist = ตรวจไฟล์ build จริงใน packages/client/dist (ไฟล์แบ่งก้อนต่างจากตอนพัฒนา): เข้าเกม เปิด K เปิดหน้าคลาส 2 ไม่มี error
// เบราว์เซอร์ทีละชุดผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ · เซฟและพอร์ตเป็นของโปรเซสนี้เท่านั้น
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ColyseusTestServer } from "@colyseus/testing";
import { createServer as vite, preview } from "vite";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../packages/server/src/playtest.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";

const args = process.argv.slice(2);
const at = args.indexOf("--out"), OUT = path.resolve(at >= 0 ? args[at + 1]! : path.join(os.tmpdir(), "upclass-archer-ii-board"));
const LOCK = "D:/upclass-tmp/browser.lock", ENTRY = "button.arc-path-entry", DIALOG = "dialog.arc-ii";
const CLASS2 = /drake|nightstalker|\/skills(?:-[\w-]+)?\.png/;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 20_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(80)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) { if (!args.includes("--wait")) { console.log("ทีมอื่นใช้เบราว์เซอร์อยู่"); process.exit(8); } await sleep(500); }
fs.writeFileSync(path.join(LOCK, "who"), `team A archer-ii-board ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "archer-ii-e2e-"));
const port = await freePort(), debug = await freePort(), web = await freePort();
const errors: string[] = [];
let last: Tab | undefined, proc: ChildProcess | undefined, tick: ReturnType<typeof setInterval> | undefined, client: { close(): Promise<void> } | undefined;
const DIST = args.includes("--dist");

class Tab {
  private id = 0;
  private readonly waiting = new Map<number, (m: any) => void>();
  /** ไฟล์ของคลาส 2 ที่หน้านี้ขอ */
  readonly class2: string[] = [];
  constructor(private readonly ws: WebSocket, readonly name: string, readonly touch: boolean) {
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(String(m.data));
      if (msg.method === "Runtime.exceptionThrown") errors.push(`${name}: ${String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300)}`);
      if (msg.method === "Network.requestWillBeSent" && CLASS2.test(msg.params.request.url)) this.class2.push(new URL(msg.params.request.url).pathname.split("/").slice(-2).join("/"));
      if (msg.id) { this.waiting.get(msg.id)?.(msg); this.waiting.delete(msg.id); }
    });
  }
  static async open(name: string, w: number, h: number, touch: boolean): Promise<Tab> {
    const target: any = await (await fetch(`http://127.0.0.1:${debug}/json/new?about:blank`, { method: "PUT" })).json();
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
    const t = last = new Tab(ws, name, touch);
    for (const d of ["Page", "Runtime", "Network"]) await t.send(`${d}.enable`);
    await t.send("Network.setCacheDisabled", { cacheDisabled: true });
    await t.send("Emulation.setFocusEmulationEnabled", { enabled: true });
    await t.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await t.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await t.send("Page.addScriptToEvaluateOnNewDocument", { source: `setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
    await t.send("Page.navigate", { url: `http://127.0.0.1:${web}/?${new URLSearchParams({ mute: "1", archer: "1", slot: name, name, port: String(port), ...(touch ? { touch: "1" } : {}) })}` });
    if (DIST) return t;
    await until(`${name} เข้าเกม`, () => t.js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos() && !__upclass.naming?.()?.open && !__upclass.scene.arrival"), 180_000).catch(async (err) => { await t.shot("0-stuck"); throw err; });
    await sleep(2500);
    for (let i = 0; i < 4; i++) { const b = await t.box(".un-window .un-go"); if (!b) break; await t.press(b); await sleep(500); }
    return t;
  }
  send(method: string, params: object = {}): Promise<any> {
    return new Promise((resolve, reject) => { const i = ++this.id; this.waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); this.ws.send(JSON.stringify({ id: i, method, params })); });
  }
  async js(expression: string): Promise<any> { const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; }
  async shot(name: string) { const { data } = await this.send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${name}-${this.name}.jpg`), Buffer.from(data, "base64")); }
  /** จุดกลางของปุ่มที่มองเห็นในจอ กดได้ และไม่มีอะไรบัง */
  box(sel: string): Promise<{ x: number; y: number; w: number; h: number } | undefined> {
    return this.js(`(() => { for (const e of document.querySelectorAll(${JSON.stringify(sel)})) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y); if (r.width && !e.disabled && top && (e.contains(top) || top.contains(e))) return { x, y, w: Math.round(r.width), h: Math.round(r.height) }; } })()`);
  }
  async press(p: { x: number; y: number }) {
    await this.send("Page.bringToFront");
    const point = { x: p.x, y: p.y };
    if (this.touch) { await this.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] }); await sleep(50); await this.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); return; }
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await this.send("Input.dispatchMouseEvent", { type, ...point, button: type === "mouseMoved" ? "none" : "left", clickCount: type === "mouseMoved" ? 0 : 1 });
  }
  async tap(sel: string) { const b = await until(`${this.name} ${sel}`, () => this.box(sel), 8000); await this.press(b); return b; }
  async key(code: string, vk: number) { const p = { code, key: code.slice(-1).toLowerCase(), windowsVirtualKeyCode: vk }; await this.send("Page.bringToFront"); await this.send("Input.dispatchKeyEvent", { type: "keyDown", ...p }); await sleep(40); await this.send("Input.dispatchKeyEvent", { type: "keyUp", ...p }); }
}

let failed: unknown;
try {
  Object.assign(process.env, { VITE_UPCLASS_CLASSES: "1" });
  setPlaytest(true);
  const services = withPlaytestStart(createDurableServices(path.join(temp, "save.sqlite")));
  const game = createServer(services);
  await game.listen(port);
  const testServer = new ColyseusTestServer(game);
  const { room } = await makeRoom(testServer, { slimes: [{ x: 1720, y: 900 }], spawn: { x: 1500, y: 900 } });
  room.autoDispose = false;
  room.monster("slime-1")!.stun(room.now + 1e9);
  tick = setInterval(() => { room.advance(50); }, 50);
  const root = fileURLToPath(new URL("../../packages/client", import.meta.url));
  if (DIST) client = await preview({ root, logLevel: "error", preview: { host: "127.0.0.1", port: web, strictPort: true } });
  else {
    const dev = await vite({ root, cacheDir: path.join(temp, "vite"), logLevel: "error", server: { host: "127.0.0.1", port: web, strictPort: true, hmr: false } });
    await dev.listen();
    client = dev;
  }
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, "profile")}`, "--no-first-run", "--no-default-browser-check", "--no-proxy-server",
    "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "about:blank"], { stdio: "ignore" });
  await until("Chrome", async () => (await fetch(`http://127.0.0.1:${debug}/json/version`)).ok);

  for (const [name, w, h, touch] of [["Desk", 1366, 768, false], ["Tall", 390, 844, true], ["Wide", 844, 390, true]] as const) {
    const t = await Tab.open(name, w, h, touch);
    if (DIST) {
      await until("ห้องรับผู้เล่น", () => [...(room as any).runtimes.values()].some((r: any) => r.state.name.startsWith(name)), 120_000);
      // K ที่กดตอนจอโหลดกำลังปิดอาจไม่ค้าง: ผังต้องเปิดอยู่สองครั้งติดห่างกัน 2.5 วินาที
      const shown = () => t.js(`!!document.querySelector("${ENTRY}")?.getBoundingClientRect().width`) as Promise<boolean>;
      const settled = async () => { if (!(await shown())) return false; await sleep(2500); return shown(); };
      for (let i = 0; i < 40 && !(await settled()); i++) {
        const b = await t.box(".un-window .un-go"); if (b) await t.press(b);
        // หน้าสร้างตัวละคร: รุ่น build ไม่มี __upclass ให้สคริปต์กดส่งชื่อแทน
        if (await t.js(`(() => { const b = [...document.querySelectorAll("button")].find((e) => e.textContent.trim() === "สร้างตัวละคร" && e.getBoundingClientRect().width); b?.click(); return !!b; })()`)) { await sleep(3000); continue; }
        await sleep(2000); await t.key("KeyK", 75); await sleep(1500);
      }
      assert.deepEqual(t.class2, [], "ก่อนเปิดหน้าคลาส 2 ไม่ขอไฟล์คลาส 2");
      await until("ปุ่มคลาส 2", () => t.js(`(() => { const e = document.querySelector("${ENTRY}"); e?.scrollIntoView({ block: "center", inline: "center" }); return !!e; })()`));
      await t.tap(ENTRY);
      await until("หน้าต่างเปิด", () => t.js(`document.querySelector("${DIALOG}")?.open`), 3000);
      await sleep(800); await t.shot("dist-drake");
      console.log(`${name} ไฟล์ build: เข้าเกมและเปิดหน้าคลาส 2 ได้ · โหลด ${[...new Set(t.class2)].join(", ")}`);
      await t.send("Page.navigate", { url: "about:blank" });
      continue;
    }
    const rt = [...(room as any).runtimes.values()].find((r: any) => r.state.name.startsWith(name)) as any;
    assert.ok(rt.state.archerTrial, "เป็น Archer");
    assert.deepEqual(t.class2, [], "ก่อนเปิดหน้าคลาส 2 ไม่ขอไฟล์คลาส 2");
    await t.key("KeyK", 75);
    await sleep(900);
    await t.shot("1-k");
    assert.deepEqual(t.class2, [], "เปิด K แล้วยังไม่ขอไฟล์คลาส 2");
    // ตัวเทียบ: คลิกในผังสกิลเดิม (มีมาก่อนคลาส 2) ทะลุไปตีหรือไม่
    const before = rt.lastAttack;
    const plain = await until("ผังสกิล", () => t.box(".skw-board"), 8000);
    await t.press({ x: plain.x + 6, y: plain.y });
    await sleep(900);
    const boardLeaks = rt.lastAttack !== before;
    const direct = !!(await t.box(ENTRY));
    if (!direct) await t.js(`document.querySelector("${ENTRY}").scrollIntoView({ block: "center", inline: "center" })`);
    const swung = rt.lastAttack, stood = [rt.state.x, rt.state.y];
    const entry = await t.tap(ENTRY);
    await sleep(900);
    const entryLeaks = rt.lastAttack !== swung;
    const opened = rt.lastAttack;
    if (touch) assert.ok(entry.h >= 40, `ปุ่มสูง ${entry.h} px`);
    await until("หน้าต่างเปิด", () => t.js(`document.querySelector(${JSON.stringify(DIALOG)})?.open`), 3000);
    await sleep(700);
    const fit = await t.js(`(() => { const d = document.querySelector("${DIALOG}"), r = d.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), sideways: d.scrollWidth - d.clientWidth, filter: getComputedStyle(d).filter }; })()`);
    assert.ok(fit.x >= 0 && fit.y >= 0 && fit.x + fit.w <= w && fit.y + fit.h <= h && fit.sideways <= 0, JSON.stringify(fit));
    assert.equal(fit.filter, "none");
    await t.shot("2-drake");
    for (let i = 0; i < 12; i++) {
      const sel = `${DIALOG} .row:nth-child(${Math.floor(i / 3) + 1})>button:nth-of-type(${(i % 3) + 1})`;
      await t.js(`document.querySelector("${sel}").scrollIntoView({ block: "center" })`);
      const want = await t.js(`document.querySelector("${sel} span").textContent`);
      await t.tap(sel);
      await until(want, () => t.js(`document.querySelector("${DIALOG} aside h2").textContent === ${JSON.stringify(want)}`), 3000);
    }
    assert.match(await t.js(`document.querySelector("${DIALOG} output").textContent`), /ยังไม่เปิด/);
    const drake = [...new Set(t.class2)];
    await t.js(`document.querySelector("${DIALOG}").scrollTo(0, 0)`);
    await t.tap(`${DIALOG} header button:nth-of-type(2)`);
    await sleep(700);
    await t.shot("3-night");
    await t.tap(`${DIALOG} header .exit`);
    await until("หน้าต่างปิด", () => t.js(`!document.querySelector("${DIALOG}").open`), 3000);
    await sleep(400);
    await t.shot("4-closed");
    const windowLeaks = rt.lastAttack !== opened, last = rt.lastAttack;
    console.log(`${name}: ปุ่มเห็นโดยไม่ต้องเลื่อน ${direct} · คลิกทะลุไปตี: ผังเดิม ${boardLeaks} ปุ่มคลาส 2 ${entryLeaks} ในหน้าต่าง ${windowLeaks}`);
    assert.deepEqual([entryLeaks, windowLeaks], [false, false], "คลิกในหน้าต่างไม่ทะลุไปตี");
    assert.deepEqual([rt.state.x, rt.state.y], stood, "ตัวละครไม่ขยับ");
    // เครื่องผู้เล่นที่ถูกแก้: ส่งเองจากหน้าเกม
    const mp = rt.growth.mp;
    await t.js(`(() => { const s = __upclass.scene; s.link.send?.("archerPath", "night"); s.link.sendAttack({ kind: "skill", skillId: "archer.nightVeil", requestId: "forged-" + Date.now(), aimX: 0, aimY: 0 }); s.link.sendAttack({ kind: "skill", skillId: "archer.drakeFang", targetId: "slime-1", requestId: "forged2-" + Date.now(), aimX: 1720, aimY: 900 }); })()`);
    await sleep(700);
    assert.deepEqual([rt.state.archerPath, rt.lastAttack, rt.skillReadyAt.has("archer.drakeFang")], ["", last, false]);
    assert.ok(rt.growth.mp >= mp, "ไม่หักมานา");
    assert.equal(await t.js(`document.querySelectorAll(".arc-keys").length`), 0, "ไม่มีแถบคลาส 2");
    const cost = touch ? undefined : await t.js(`(async () => { const fx = await import("/src/art/world/archer-ii-fx.mjs"), s = __upclass.scene, c = document.createElement("canvas").getContext("2d"), n = 20000, m = new Map(), p = new Map(), a = performance.now(); for (let i = 0; i < n; i++) { fx.drawFX(c, m, p, false); fx.labels(c, m, 0, false, new Set()); fx.echoCaption(c, { x: 0, y: 0 }, false); } return (performance.now() - a) / n * 1000; })()`);
    console.log(`${name} ${w}x${h}: ปุ่ม ${entry.w}x${entry.h} · หน้าต่าง ${JSON.stringify(fit)} · โหลดตอนเปิด ${drake.join(", ")} แล้ว ${[...new Set(t.class2)].slice(drake.length).join(", ")}${cost === undefined ? "" : ` · วาดต่อเฟรมตอนไม่มีคลาส 2 = ${cost.toFixed(2)} ไมโครวินาที`}`);
    await t.send("Page.navigate", { url: "about:blank" });
  }
  assert.deepEqual([...new Set(errors)], []);
  console.log("ผ่านทั้งหมด");
} catch (err) { failed = err; await last?.shot("0-failed").catch(() => {}); console.error(err); console.error([...new Set(errors)].slice(0, 5)); }
finally {
  clearInterval(tick);
  proc?.kill();
  await client?.close().catch(() => {});
  fs.rmSync(LOCK, { recursive: true, force: true });
  await sleep(800);
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5 }); } catch { /* Chrome ยังปิดไม่เสร็จ */ }
  process.exit(failed ? 1 : 0);
}
