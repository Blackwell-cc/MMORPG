// (G15.70 แชมป์ ทีม C 31 ธ.ค. 2026) การตั้งค่าของผู้เล่นต้องอยู่ตลอด · Chrome จริง เซฟทิ้ง บัญชีจริงในเครื่องนี้เท่านั้น
//   ตั้งเสียง ขนาด HUD สวิตช์แสดงผล เงื่อนไขขาย และ AUTO แล้วลองทุกทางที่ผู้เล่นออกและกลับเข้าเกม บอกว่าค่าไหนหายตอนไหน
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5312 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/settings-follow.mts --client http://127.0.0.1:5312 [--size 1366x768] [--touch] [--probe] [--out <โฟลเดอร์>]
// --probe = แค่บอกผล ไม่ตกเมื่อค่าหาย (ใช้หาสาเหตุ) · เบราว์เซอร์ทีละหน้าต่างผ่านล็อก D:/upclass-tmp/browser.lock · เงียบเสมอ
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";

import { createServer } from "../../packages/server/src/app.ts";
import { Accounts } from "../../packages/server/src/auth/accounts.ts";
import { CharacterEntry } from "../../packages/server/src/auth/character-entry.ts";
import { cookieName } from "../../packages/server/src/auth/cookie.ts";
import { FileMailer } from "../../packages/server/src/auth/mailer.ts";
import { PlayerSettings } from "../../packages/server/src/auth/player-settings.ts";
import { AccountRecovery } from "../../packages/server/src/auth/recovery.ts";
import { accountSetup } from "../../packages/server/src/auth/setup.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1]! : fallback; };
const CLIENT = opt("client", "http://127.0.0.1:5312"), TOUCH = args.includes("--touch"), PROBE = args.includes("--probe");
const [W, H] = opt("size", TOUCH ? "390x844" : "1366x768").split("x").map(Number) as [number, number];
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), "upclass-settings-follow"))), LOCK = "D:/upclass-tmp/browser.lock";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise<number>((resolve) => { const s = net.createServer().listen(0, "127.0.0.1", () => { const { port } = s.address() as net.AddressInfo; s.close(() => resolve(port)); }); });
async function until<T>(what: string, fn: () => Promise<T> | T, ms = 60_000): Promise<NonNullable<T>> {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(150)) { const v = await Promise.resolve().then(fn).catch(() => undefined); if (v) return v as NonNullable<T>; }
  throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
}
fs.mkdirSync(OUT, { recursive: true });
const grab = () => { try { fs.mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await sleep(1000);
fs.writeFileSync(path.join(LOCK, "who"), `team C settings-follow ${new Date().toISOString()}`);

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "settings-e2e-")), file = path.join(temp, "save.sqlite");
setNoviceMode(true);
const services = createDurableServices(file);
const accounts = new Accounts(file, Date.now, { derive: async (p, s) => createHash("sha512").update(s + p).digest() });
const server = createServer(services, accountSetup({}, accounts, CLIENT, false, new CharacterEntry(accounts, services.save), new AccountRecovery(accounts, new FileMailer(undefined)), undefined, new PlayerSettings(accounts)));
const port = await freePort();
await server.listen(port);

type Who = { token: string; username: string; password: string };
async function signUp(username: string, heroes: Record<string, string>): Promise<Who> {
  const password = randomUUID(), { token } = await accounts.register(username, password);
  for (const [slot, name] of Object.entries(heroes)) {
    const res = await fetch(`http://127.0.0.1:${port}/account-api/create-character`, { method: "POST", headers: { Origin: CLIENT, "Content-Type": "application/json", Cookie: `${cookieName}=${token}` }, body: JSON.stringify({ slot, name, appearance: "M01:3:0" }) });
    assert.equal(((await res.json()) as any).ok, true);
  }
  return { token, username, password };
}

const errors: string[] = [];
let proc: ChildProcess | undefined, debug = 0, send!: (method: string, params?: object) => Promise<any>, closeTab!: () => Promise<void>;
/** ต่อแท็บใหม่ในเบราว์เซอร์ที่เปิดอยู่ */
async function tab() {
  const target = (await (await fetch(`http://127.0.0.1:${debug}/json/new?about:blank`, { method: "PUT" })).json()) as any;
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  await new Promise((r, j) => { ws.addEventListener("open", r, { once: true }); ws.addEventListener("error", j, { once: true }); });
  let id = 0;
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(String(m.data));
    if (msg.method === "Runtime.exceptionThrown") errors.push(String(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
    if (msg.id) { waiting.get(msg.id)?.(msg); waiting.delete(msg.id); }
  });
  send = (method, params = {}) => new Promise((resolve, reject) => { const i = ++id; waiting.set(i, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
  closeTab = async () => { await fetch(`http://127.0.0.1:${debug}/json/close/${target.id}`); await sleep(400); ws.close(); };
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: TOUCH });
  if (TOUCH) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
}
/** เบราว์เซอร์ใหม่ โปรไฟล์ว่าง */
async function browser(profile: string) {
  debug = await freePort();
  proc = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${debug}`, `--user-data-dir=${path.join(temp, profile)}`, `--window-size=${W},${H}`, "--no-first-run",
    "--no-default-browser-check", "--no-proxy-server", "--mute-audio", "--hide-scrollbars", "--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows", "about:blank"], { stdio: "ignore" });
  await until("Chrome", async () => (await fetch(`http://127.0.0.1:${debug}/json/version`)).ok, 20_000);
  await tab();
}
async function quit() {
  await Promise.race([send?.("Browser.close").catch(() => {}), sleep(5000)]);
  await sleep(800); if (proc && proc.exitCode === null) proc.kill();
  proc = undefined;
}
const js = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result?.value; };
const shot = async (name: string) => { const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(path.join(OUT, `${name}-${W}x${H}.jpg`), Buffer.from(data, "base64")); };
const cookie = (p: Who) => send("Network.setCookie", { name: cookieName, value: p.token, url: `http://127.0.0.1:${port}/`, httpOnly: true });
const gameUrl = (slot: string) => `${CLIENT}/?${new URLSearchParams({ mute: "1", entry: "1", slot, port: String(port), ...(TOUCH ? { touch: "1" } : {}) })}`;
async function ready() {
  await until("เข้าเกม", () => js("globalThis.__upclass?.view()?.status === 'connected' && !!__upclass.scene.selfPos()"), 150_000);
  await until("หน้าโหลดปิด", () => js("!__upclass.scene.arrival"), 120_000);
  await sleep(900);
  await js("document.querySelector('.un-window .un-go')?.click()"); await sleep(300);
}
async function open(slot: string) { await send("Page.navigate", { url: gameUrl(slot) }); await ready(); }
async function refresh() { await js("globalThis.__upclass = undefined"); await send("Page.reload"); await ready(); }

/** ค่าที่เกมใช้อยู่จริงตอนนี้ (อ่านจากตัวเกมและหน้าตั้งค่า ไม่ใช่จากที่เก็บ) */
const now = () => js(`(() => { const s = __upclass.scene, w = s.hud.settingsWindow; w.open(null);
  const range = [...document.querySelectorAll(".snd-range")].map((e) => e.value), on = document.querySelector(".snd-switch[aria-label='เสียงเกม']").getAttribute("aria-checked");
  const display = [...document.querySelectorAll("[data-display]")].filter((e) => e.getAttribute("aria-checked") === "false").map((e) => e.dataset.display); w.close();
  const a = s.auto.config; return { sound: on + " " + range.join("/"), hud: s.hud.hudPercent(), display: display.join() || "-", auto: [a.hp, a.mp, a.radius, a.hold, a.loot, a.gear, a.targets.length].join("/") }; })()`) as Promise<Record<string, unknown>>;
/** ปรับผ่านปุ่มจริงของหน้าตั้งค่าและหน้าต่าง AUTO */
async function change(v: { master: number; hud: number; display: string; hp: number; hold?: boolean }) {
  await js(`(() => { const w = __upclass.scene.hud.settingsWindow; w.open(null);
    const put = (e, x) => { e.value = String(x); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
    put(document.querySelector(".snd-range"), ${v.master}); put(document.querySelector(".set-hud-range, input.set-range") ?? w.hud, ${v.hud});
    document.querySelector("[data-display=${v.display}]").click(); w.close(); })()`);
  await js(`(() => { __upclass.scene.auto.openSettings(); const d = document.querySelector("dialog.auto-window");
    const e = d.querySelector("input[name=hp]"); e.value = "${v.hp}"; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true }));
    ${v.hold ? `d.querySelector("input[name=gear]").click();` : ""} d.querySelector(".au-close").click(); })()`);
}
const lost: string[] = [];
async function check(step: string, want: Record<string, unknown>) {
  const got = await now(), bad = Object.keys(want).filter((k) => String(got[k]) !== String(want[k]));
  console.log(bad.length ? "✗" : "✓", step, bad.length ? bad.map((k) => `${k}: ${want[k]} → ${got[k]}`).join(" · ") : "");
  if (bad.length) lost.push(`${step}: ${bad.join()}`);
}
const leave = async (kind: "select-character" | "logout", page: string) => { await js(`window.dispatchEvent(new Event("upclass:${kind}"))`); await until(page, () => js(`location.pathname.includes(${JSON.stringify(page)})`), 20_000); await sleep(500); };

let failed: unknown;
try {
  const one = await signUp("e2e_settings", { main: "Setone" + W, extra: "Settwo" + W }), two = await signUp("e2e_other", { main: "Other" + W });
  await browser("first"); await cookie(one); await open("main");
  const fresh = await now(); console.log("ค่าเริ่มต้น", fresh);
  await change({ master: 35, hud: 70, display: "damageNumbers", hp: 65, hold: true }); await sleep(1500);
  const mine = await now(); console.log("ตั้งแล้ว", mine); await shot("1-set");
  assert.notDeepEqual(mine, fresh);
  const shared = ({ sound, hud, display }: Record<string, unknown>) => ({ sound, hud, display });
  await refresh(); await check("รีเฟรช", mine);
  await closeTab(); await tab(); await open("main"); await check("ปิดแท็บแล้วเปิดใหม่", mine);
  // ปรับแล้วรีเฟรชหรือปิดทันที
  await change({ master: 40, hud: 75, display: "targetRing", hp: 45 }); const quick = await now(); await refresh(); await check("ปรับแล้วรีเฟรชทันที", quick);
  await change({ master: 45, hud: 80, display: "targetRing", hp: 55 }); const quit1 = await now(); await closeTab(); await tab(); await open("main"); await check("ปรับแล้วปิดแท็บทันที", quit1);
  // เปลี่ยนตัวละคร: ค่าของบัญชีตามไป ค่า AUTO เป็นของแต่ละตัว
  await change({ master: 25, hud: 90, display: "targetName", hp: 35 }); const main1 = await now();
  await leave("select-character", "characters"); await open("extra"); await check("เปลี่ยนตัวละคร (ค่าของบัญชี)", shared(main1)); await check("ตัวที่สอง AUTO ของตัวเอง", { auto: fresh.auto });
  await change({ master: 25, hud: 90, display: "playerNames", hp: 20 }); const second = await now();
  await leave("select-character", "characters"); await open("main"); await check("กลับตัวแรก", { ...shared(second), auto: main1.auto });
  // ออกจากระบบแล้วเข้าใหม่
  const last = await now(); await leave("logout", "account");
  Object.assign(one, await accounts.login(one.username, one.password)); await cookie(one); await open("main"); await check("ออกจากระบบแล้วเข้าใหม่", last);
  // บัญชีอื่นในเบราว์เซอร์เดียวกัน
  await leave("logout", "account"); await cookie(two); await open("main"); await check("อีกบัญชีเข้าครั้งแรก เริ่มจากค่าที่เครื่องนี้ใช้อยู่", last);
  await change({ master: 10, hud: 55, display: "dodgeText", hp: 90, hold: true }); const others = await now(); await leave("logout", "account");
  Object.assign(one, await accounts.login(one.username, one.password)); await cookie(one); await open("main"); await check("กลับบัญชีแรก", last);
  // เบราว์เซอร์อื่น เครื่องอื่น แอป Messenger หรือหน้าต่างส่วนตัว = โปรไฟล์ว่าง
  await quit(); await browser("second"); await cookie(one); await open("main"); await check("เบราว์เซอร์ใหม่ที่ว่างเปล่า", last);
  await js("__upclass.scene.hud.settingsWindow.open(null)"); await sleep(700); await shot("2-new-browser"); await js("__upclass.scene.hud.settingsWindow.close()");
  await open("extra"); await check("เบราว์เซอร์ใหม่ ตัวที่สอง", { auto: second.auto });
  Object.assign(two, await accounts.login(two.username, two.password)); await cookie(two); await open("main"); await check("เบราว์เซอร์ใหม่ บัญชีที่สอง", others);
  console.log(lost.length ? `ค่าหาย ${lost.length} จุด` : "ค่าอยู่ครบทุกทาง", `${W}x${H}`, OUT);
  if (!PROBE) assert.deepEqual(errors, []);
} catch (e) { failed = e; console.error("ไม่ผ่าน", e, errors); await shot("99-failed").catch(() => {}); }
finally {
  await quit().catch(() => {});
  fs.rmSync(LOCK, { recursive: true, force: true });
  const soon = (p: Promise<unknown> | undefined) => Promise.race([Promise.resolve(p).catch(() => {}), sleep(8000)]);
  await soon(server.gracefullyShutdown(false));
  accounts.close(); await soon(services.save.close());
  try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch (e) { console.error("ลบเซฟทิ้งไม่ได้", temp, e); }
}
process.exit(failed || (!PROBE && lost.length) ? 1 : 0);
