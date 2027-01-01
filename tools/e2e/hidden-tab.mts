// (G12.47 แชมป์) สลับไปแท็บอื่นแล้วเกมต้องเล่นต่อ: เดินผ่านประตู จอโหลด AUTO ล่า สายหลุดแล้วต่อใหม่ ทั้งหมดตอนแท็บเกมถูกซ่อน
//   node --import tsx tools/e2e/hidden-tab.mts <โฟลเดอร์ภาพ> [นาทีที่ให้ล่าเบื้องหลัง]
// เซฟทิ้ง เครื่องนี้เท่านั้น เงียบเสมอ · คุย CDP กับ Chrome ตรง ๆ: Playwright ทำให้ทุกแท็บเหมือนอยู่หน้าเสมอ จึงลองแท็บที่ซ่อนไม่ได้
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
if (process.env.UPCLASS_ENV === "production") throw Error("Disposable local test only");
Object.assign(process.env, { UPCLASS_TUTORIAL: "1", UPCLASS_COMBAT_STATS: "0", UPCLASS_CHECKPOINT_WORKER: "0" });
const shots = process.argv[2] ?? os.tmpdir(), minutes = Number(process.argv[3] ?? 1);
const [{ createDurableServices }, { createServer }, { applyServerSwitches, serverSwitchesFromEnv }, { EXP_TO_NEXT }, vite, { default: config }] = await Promise.all([
  import("../../packages/server/src/persistence/index.ts"),
  import("../../packages/server/src/app.ts"),
  import("../../packages/server/src/server-switches.ts"),
  import("../../packages/shared/src/data/progression.ts"),
  import("vite"),
  import("../../packages/client/vite.config.ts"),
]);
applyServerSwitches(serverSwitchesFromEnv());
const out = path.join(os.tmpdir(), "upclass-hidden-tab");
fs.mkdirSync(out, { recursive: true });
const services = createDurableServices(path.join(out, Date.now() + ".sqlite"));
const key = "hidden-" + Date.now(), level = 30;
const id = (await services.save.loadOrCreatePlayer(key, "ทดลองซ่อน")).playerId;
await services.world.setLastMap(id, "town-01");
await services.save.applyKillReward({ playerId: id, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, level - 1).reduce((a, b) => a + b, 0), newLevel: level, newExp: 0 });
const server = createServer(services);
await server.listen(2903, "127.0.0.1");
const web = await vite.createServer({
  ...config, configFile: false, root: path.join(root, "packages/client"), cacheDir: path.join(out, "vite"),
  server: { host: "127.0.0.1", port: 5290, strictPort: true, fs: { allow: [root] } },
});
await web.listen();

// Chrome หน่วงตัวจับเวลาของแท็บที่ซ่อนเหลือนาทีละครั้งหลัง 5 นาที · ที่นี่ให้เริ่มหลัง 10 วินาที ไม่ต้องรอนาน
const profile = fs.mkdtempSync(path.join(out, "chrome-"));
const chrome = spawn(process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profile, "--no-first-run", "--no-default-browser-check", "--mute-audio", "--enable-features=IntensiveWakeUpThrottling:grace_period_seconds/10", "--window-size=1366,768", "about:blank"],
  { windowsHide: true, stdio: "ignore" });
const portFile = path.join(profile, "DevToolsActivePort");
for (let i = 0; i < 150 && !fs.existsSync(portFile); i++) await new Promise((ok) => setTimeout(ok, 100));
const debug = "http://127.0.0.1:" + fs.readFileSync(portFile, "utf8").split("\n")[0];
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const errors: string[] = [];
async function tab(target: { webSocketDebuggerUrl: string }) {
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map<number, (m: any) => void>();
  let n = 0;
  await new Promise((ok) => (ws.onopen = ok));
  ws.onmessage = (e) => {
    const m = JSON.parse(String(e.data));
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
    if (m.method === "Runtime.exceptionThrown") errors.push(String(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 300));
  };
  const send = (method: string, params = {}) => new Promise<any>((ok, no) => {
    waiting.set(++n, (m) => (m.error ? no(Error(method + ": " + m.error.message)) : ok(m.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const run = async <T>(code: string): Promise<T> => {
    const r = await send("Runtime.evaluate", { expression: code, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, run, evaluate: <T>(f: () => T) => run<T>(`(${f})()`) };
}
const game = await tab((await (await fetch(debug + "/json/list")).json()).find((t: any) => t.type === "page"));
let failed = 0;
const check = (what: string, ok: boolean, detail: unknown = "") => { if (!ok) failed++; console.log(ok ? "PASS" : "FAIL", what, JSON.stringify(detail)); };
const picture = async (name: string) => fs.writeFileSync(path.join(shots, name), Buffer.from((await game.send("Page.captureScreenshot", { format: "png" })).data, "base64"));
for (const on of ["Runtime.enable", "Page.enable", "Performance.enable"]) await game.send(on);
await game.send("Page.addScriptToEvaluateOnNewDocument", { source: `
  localStorage.setItem("upclass.playerKey", ${JSON.stringify(key)});
  setInterval(() => { const n = globalThis.__upclass?.naming?.(); if (n?.flow.phase === "editing") n.submit(); }, 150);
  const start = AudioBufferSourceNode.prototype.start;
  globalThis.pageTicks = 0; setInterval(() => globalThis.pageTicks++, 500);
  globalThis.sounds = 0; globalThis.__name ??= (f) => f;
  AudioBufferSourceNode.prototype.start = function (...a) { globalThis.sounds++; return start.apply(this, a); };` });
const read = () => game.evaluate(() => {
  const s = (globalThis as any).__upclass.scene, p = s.link.state?.players?.get(s.link.sessionId);
  return { hidden: document.hidden, map: s.mapId, moving: s.transferTo, link: s.link.status, auto: s.auto.active, hp: p?.hp, level: p?.level, exp: p?.exp,
    lastHit: Math.round((s.swingLog.filter((a: any) => a.own).at(-1)?.at ?? 0) / 1000), now: Math.round(performance.now() / 1000), loot: s.pickupLog.filter((a: any) => a.ok).length, x: Math.round(p?.x), y: Math.round(p?.y), sounds: (globalThis as any).sounds, pageTicks: (globalThis as any).pageTicks };
});
type Read = Awaited<ReturnType<typeof read>>;
const until = async (what: string, ok: (r: Read) => boolean, maxMs: number) => {
  const from = Date.now();
  let r = await read();
  while (!ok(r) && Date.now() - from < maxMs) { await pause(250); r = await read(); }
  check(what, ok(r), { ...r, seconds: (Date.now() - from) / 1000 });
  return r;
};
const cost = async () => Object.fromEntries((await game.send("Performance.getMetrics")).metrics.map((m: any) => [m.name, m.value]));
try {
  await game.send("Page.navigate", { url: "http://127.0.0.1:5290/?port=2903&play=warrior" });
  for (let i = 0; i < 480 && !(await game.run("!!globalThis.__upclass?.scene?.mapId && !document.querySelector('#arrival')").catch(() => false)); i++) await pause(250);
  await pause(1500);
  await game.evaluate(() => document.querySelectorAll<HTMLElement>(".un-close,.gn-close").forEach((e) => e.click()));
  console.log("arrived", JSON.stringify(await read()));
  await game.evaluate(() => { const s = (globalThis as any).__upclass.scene; s.autoWalk.startAutoWalk({ kind: "gate", mapId: s.mapId, toMapId: "meadow-01" }); });
  await pause(600);
  const other = await (await fetch(debug + "/json/new?about:blank", { method: "PUT" })).json();
  await fetch(debug + "/json/activate/" + other.id);
  await pause(300);
  const walk = await read();
  check("the game tab is hidden", walk.hidden, walk);
  await until("walks to the gate and into the next map while hidden", (r) => r.map === "meadow-01" && !r.moving, 90000);
  console.log("loading screen seconds", await game.run("(() => { const t = __upclass.scene.transferLog.at(-1); return (t.arrivedAt - t.at) / 1000; })()"));
  await game.evaluate(() => document.querySelector<HTMLElement>('[data-hunt="toggle"]')!.click());
  const hunt = await until("AUTO starts while hidden", (r) => r.auto, 5000);
  const before = await cost();
  const rounds = Math.max(1, Math.round(minutes * 2));
  for (let i = 0; i < rounds; i++) {
    await pause(30000);
    const r = await read();
    console.log("hunting", (i + 1) / 2, "min", JSON.stringify(r));
    if (!r.auto) break;
  }
  const after = await cost(), now = await read();
  check("AUTO hunts while hidden", now.auto && now.now - now.lastHit < 12 && now.loot > hunt.loot, { from: hunt, to: now });
  check("no fight sounds from a hidden tab", now.sounds - hunt.sounds < 5, now.sounds - hunt.sounds);
  const span = after.Timestamp - before.Timestamp;
  console.log("cost hidden", JSON.stringify({ seconds: Math.round(span), cpuPct: Math.round((100 * (after.TaskDuration - before.TaskDuration)) / span), heapMB: [before, after].map((m) => Math.round(m.JSHeapUsedSize / 1e6)) }));
  await game.evaluate(() => (globalThis as any).__upclass.link.debugDrop());
  await until("the line drops", (r) => r.link !== "connected", 3000);
  await until("the line comes back and AUTO goes on", (r) => r.link === "connected" && r.auto, 20000);
  const again = await read();
  await until("AUTO hits again after the drop", (r) => r.auto && r.lastHit > again.now, 20000);
  await game.send("Page.bringToFront");
  await pause(1200);
  const back = await read();
  check("back in the game with AUTO still on", !back.hidden && back.auto, back);
  await picture("hidden-back.png");
} catch (e) {
  failed++;
  console.log("FAIL", String(e).slice(0, 400));
  await picture("hidden-fail.png").catch(() => {});
}
check("no page errors", errors.length === 0, errors.slice(0, 3));
void game.send("Browser.close").catch(() => {});
await new Promise((ok) => { chrome.once("exit", ok); setTimeout(ok, 3000); });
fs.rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
console.log(failed ? "HIDDEN_TAB_FAILED " + failed : "HIDDEN_TAB_OK");
process.exit(failed ? 1 : 0);
