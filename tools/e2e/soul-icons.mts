// (G7.217 แชมป์ ทีม H 2 ม.ค. 2027) ไอคอนของ Soul Binder ในกระเป๋า: ภาพครบ และไม่โหลดภาพชุดใหญ่ของตัวละคร
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5315 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/soul-icons.mts [--client http://127.0.0.1:5315] [--out <โฟลเดอร์>] [--label after] [--look]
// --look = วัดและถ่ายภาพอย่างเดียว ไม่ตัดสิน · เงียบเสมอ · ถือล็อก D:/upclass-tmp/browser.lock · เซฟชั่วคราวของตัวเอง
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { SOUL_GEAR } from "@upclass/shared/data/soul-gear.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5315"), LABEL = opt("label", "after"), LOOK = process.argv.includes("--look"), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-soul-icons-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok && !LOOK) failed++; console.log(ok ? "ok  " : LOOK ? "--  " : "FAIL", what, JSON.stringify(more)); };

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port, "127.0.0.1");
const db = new DatabaseSync(file, { timeout: 5000 });
let made = 0;
async function person(name: string, job: string, gear: readonly string[], worn: readonly (readonly [string, string])[]) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=50, job_level=40 WHERE player_id=?").run(playerId); // the class change reads the saved level
  if (!(await services.save.changeFirstClass({ playerId, jobId: job, level: 50 } as never)).ok) throw new Error("class " + job);
  db.prepare("UPDATE players SET level=50, name_chosen=1, name_key=? WHERE player_id=?").run(playerNameKey(name), playerId);
  for (const table of ["item_stacks", "equipped_items"]) db.prepare(`DELETE FROM ${table} WHERE player_id=?`).run(playerId);
  db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, "starter-kit:class-kit:v1", Date.now());
  for (const type of gear) db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?,?,?,1,?)").run(`soul-${++made}`, playerId, type, made);
  for (const [slot, type] of worn) db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, created_at, equipped_at) VALUES (?,?,?,?,1,1)").run(playerId, slot, `soul-${++made}`, type);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, { x: 1200, y: 900 });
  return { key, name };
}
const sets = [...new Set(SOUL_GEAR.map((g) => g.id.split("-")[2]!))], pieces = (...names: string[]) => SOUL_GEAR.filter((g) => names.includes(g.id.split("-")[2]!));
const holder = pieces("requiem", "kite", "solar", "plum").map((g) => g.id);

const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `team H soul-icons ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
for (const bad of ["uncaughtException", "unhandledRejection"]) process.on(bad, (e) => { console.error(e); process.exit(1); }); // never keep the lock after an error
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function play(who: { key: string; name: string }, [width, height, touch]: readonly [number, number, boolean], want: readonly string[], big: boolean) {
  const tag = `${who.name} ${width}x${height}`, ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `globalThis.__name=(f)=>f;if(location.origin!=="null")localStorage.setItem(${JSON.stringify("upclass.playerKey." + who.name)},${JSON.stringify(who.key)})` });
  const page = await ctx.newPage(), got = { rig: 0, small: 0, rigBytes: 0, smallBytes: 0 };
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  page.on("response", async (r: { url(): string; body(): Promise<Buffer> }) => {
    const rig = /\/art\/soul\/images\/.*\.png/.test(r.url()), small = r.url().includes("/art/soul-gear/");
    if (!rig && !small) return;
    const size = (await r.body().catch(() => Buffer.alloc(0))).length;
    got[rig ? "rig" : "small"]++; got[rig ? "rigBytes" : "smallBytes"] += size;
  });
  await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: who.name, name: who.name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
  await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
  await page.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const b = page.locator(".un-window .un-go").first(); if (!(await b.isVisible().catch(() => false))) break; await b.click(); await page.waitForTimeout(400); }
  const started = Date.now();
  await page.evaluate("__upclass.scene.hud.v88.open('bag')");
  const look = () => page.evaluate(`[...document.querySelectorAll('.v88-slot[data-item^="sb-gear-"] .ui-item')].map((e) => ({ id: e.closest('[data-item]').dataset.item, src: e.src.slice(0, 200).replace(location.origin, ''), ready: e.complete && e.naturalWidth > 0, w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }))`) as Promise<{ id: string; src: string; ready: boolean; w: number; h: number }[]>;
  let seen = await look();
  while (Date.now() - started < 30_000 && (seen.length < want.length || seen.some((s) => !s.ready))) { await page.waitForTimeout(50); seen = await look(); }
  const ms = Date.now() - started;
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(out, `${LABEL}-${who.name}-${width}-bag.png`) });
  check(`${tag} every piece in the bag has its picture`, want.every((id) => seen.some((s) => s.id === id && s.ready && s.w > 20 && s.w === s.h)), { want: want.length, seen: seen.length, ms, sizes: [...new Set(seen.map((s) => `${s.w}x${s.h}`))] });
  check(`${tag} the pictures are the small files`, seen.every((s) => s.src === `/art/soul-gear/${s.id}.png`), seen[0]?.src.slice(0, 60));
  await page.evaluate("__upclass.scene.hud.v88.close()"); await page.waitForTimeout(400);
  await page.evaluate("__upclass.scene.hud.v88.open('character')"); await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, `${LABEL}-${who.name}-${width}-character.png`) });
  const mb = (n: number) => Math.round(n / 1e5) / 10;
  check(`${tag} ${big ? "a Soul Binder still loads the body" : "the big set is not loaded"}`, big ? got.rig > 0 : got.rig === 0, { bigFiles: got.rig, bigMB: mb(got.rigBytes), smallFiles: got.small, smallMB: mb(got.smallBytes) });
  await ctx.close();
}

try {
  check("sets known", sets.length === 13, sets);
  const warrior = await person("IconHolder", "warrior", [ITEM.starterSword, ...holder], [["right-hand", ITEM.starterSword]]);
  const binder = await person("IconBinder", "soul-binder", pieces("bud", "hart").map((g) => g.id), pieces("requiem").map((g) => [g.slot, g.id] as const));
  for (const size of [[1366, 768, false], [393, 676, true]] as const) await play(warrior, size, holder, false);
  await play(binder, [1366, 768, false], pieces("bud", "hart").map((g) => g.id), true);
} finally {
  await browser.close();
  await server.gracefullyShutdown(false);
  db.close();
}
console.log(failed ? `${failed} failed` : "all good", out);
process.exit(failed ? 1 : 0);
