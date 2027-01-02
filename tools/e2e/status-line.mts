// (G15.86 owner, 2 Jan 2027) In a real browser: the line above the menu buttons counts everybody in the game, in town and on the meadow.
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/status-line.mts [--client http://127.0.0.1:5290] [--out <folder>]
// Always silent, throwaway save, holds the shared browser lock.
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { FIRST_MAP } from "@upclass/shared";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-status-line-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
async function person(name: string, map: string) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=12 WHERE player_id=?").run(playerId);
  await services.world!.setLastMap(playerId, map);
  return { key, name };
}
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `lead status-line ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function open(name: string, map: string, width: number, height: number, touch: boolean) {
  const me = await person(name, map);
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(me.key)});setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow?.phase==="editing")n.submit();},400);}` });
  const page = await ctx.newPage();
  page.on("pageerror", (e: Error) => check(`${name} no page error`, false, e.message));
  await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
  await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
  for (let i = 0; i < 5; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); }
  return page;
}
const line = (page: any) => page.evaluate("(()=>{const e=document.querySelector('.ahud-perf');return e.hidden?null:e.textContent})()") as Promise<string | null>;
const shows = async (page: any, n: number) => page.waitForFunction(`document.querySelector('.ahud-perf')?.textContent.startsWith('ผู้เล่นออนไลน์ ${n} · เล่นใน 24 ชม. ')`, undefined, { timeout: 12_000 }).then(() => true, () => false);
try {
  const town = await open("LineTown", TOWN_MAP_ID, 1366, 768, false);
  check("alone in town: 1", await shows(town, 1), await line(town));
  const field = await open("LineField", FIRST_MAP.id, 1366, 768, false);
  check("on the meadow: 2 with the one in town", await shows(field, 2), await line(field));
  check("town hears about the newcomer", await shows(town, 2), await line(town));
  const text = await line(field);
  check("players, frame rate, delay and no monsters", /^ผู้เล่นออนไลน์ 2 · เล่นใน 24 ชม. 2 · เฟรมเรต \d+ · หน่วง \d+ ms$/.test(text ?? ""), text);
  await field.screenshot({ path: join(out, "field.png"), clip: { x: 966, y: 468, width: 400, height: 300 } });
  const fits = await field.evaluate("(()=>{const r=document.querySelector('.ahud-perf').getBoundingClientRect();return r.left>0&&r.right<=innerWidth&&r.height<24})()");
  check("one line inside the screen", fits);
  // Long numbers at a small window: the line must stay clear of the skill bar.
  for (const width of [1280, 1024]) {
    await field.setViewportSize({ width, height: 720 });
    await field.waitForTimeout(700);
    const hit = await field.evaluate(`(()=>{const e=document.querySelector('.ahud-perf');if(e.hidden)return 'hidden';e.textContent='ผู้เล่นออนไลน์ 100 · เล่นใน 24 ชม. 1250 · เฟรมเรต 166 · หน่วง 120 ms';const r=e.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),h:Math.round(r.height)}})()`);
    console.log("window", width, JSON.stringify(hit));
    await field.screenshot({ path: join(out, `window-${width}.png`) });
  }
  await field.setViewportSize({ width: 1366, height: 768 });
  for (const [w, h] of [[393, 676], [844, 390]] as const) {
    const phone = await open(`Line${w}`, FIRST_MAP.id, w, h, true);
    await phone.waitForTimeout(800);
    await phone.screenshot({ path: join(out, `phone-${w}.png`) });
    console.log("phone", w, await line(phone));
    await phone.context().close();
  }
  await town.context().close();
  // A seat waits 30 seconds for a reconnect, so a closed page counts until then.
  check("people who left stop counting", await field.waitForFunction("document.querySelector('.ahud-perf').textContent.startsWith('ผู้เล่นออนไลน์ 1 ·')", undefined, { timeout: 50_000 }).then(() => true, () => false), await line(field));
} finally {
  await browser.close();
  db.close();
  await server.gracefullyShutdown(false).catch(() => {});
  rmSync(LOCK, { recursive: true, force: true });
  if (!process.argv.includes("--out")) console.log("pictures", out);
  console.log(failed ? `FAILED ${failed}` : "ALL OK");
  process.exit(failed ? 1 : 0);
}
