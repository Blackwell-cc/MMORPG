// (G7.219 G7.220 G7.221 แชมป์ 2 ม.ค. 2027) สองหน้าต่างจริง: Soul Binder เปลี่ยนของในเกมแล้วภาพเปลี่ยนทั้งจอเราและจอเพื่อน
// หน้าและผมเป็นของผู้เล่นเสมอ · หน้าแฟชั่นและช่องคลาส 1 เป็น Soul Binder
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/soul-look.mts [--client http://127.0.0.1:5290] [--out <folder>]
// เซฟชั่วคราวในเครื่อง เงียบเสมอ ถือล็อกเบราว์เซอร์กลาง
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { EXP_TO_NEXT } from "@upclass/shared/data/progression.ts";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { growthLedger, SKILL_TREE_REFUND } from "../../packages/server/src/growth/room-growth.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "../../packages/server/src/server-switches.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]!; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), MAP = opt("map", "meadow-01"), LOCK = "D:/upclass-tmp/browser.lock";
if (/:5173|:2567|:809\d|:8080/.test(CLIENT)) throw new Error("พอร์ตของเจ้าของหรือเกมจริง");
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await sleep(1000);
writeFileSync(join(LOCK, "who"), `soul-look ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const temp = mkdtempSync(join(tmpdir(), "soul-look-")), file = join(temp, "save.sqlite"), out = opt("out", join(temp, "shots"));
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, JSON.stringify(more)); };

applyServerSwitches(serverSwitchesFromEnv());
setNoviceMode(true);
const services = createDurableServices(file) as any, rooms: any[] = [];
const server = createServer(services, { wrapRoom: ((Base: any) => class extends Base { async onCreate(o: unknown) { await super.onCreate(o); rooms.push(this); } }) as any });
const port = await freePort();
await server.listen(port, "127.0.0.1");
const db = new DatabaseSync(file, { timeout: 5000 }), now = Date.now(), LEVEL = 40;
async function seed(name: string, job: string, x: number, y: number) {
  const key = randomUUID(), { playerId } = await services.save.loadOrCreatePlayer(key, name);
  await services.save.applyKillReward({ playerId, rewardId: "level", expGained: EXP_TO_NEXT.slice(0, LEVEL - 1).reduce((a, b) => a + b, 0), newLevel: LEVEL, newExp: 0 });
  if (!(await services.save.changeFirstClass({ playerId, jobId: job, level: LEVEL } as never)).ok) throw new Error("เปลี่ยนอาชีพไม่ได้");
  db.prepare("UPDATE players SET name_chosen=1, name_key=?, job_level=40 WHERE player_id=?").run(playerNameKey(name), playerId);
  await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
  db.prepare("DELETE FROM skill_ranks WHERE player_id=?").run(playerId);
  for (const s of (CLASS_SKILLS as any)[job].book.values()) db.prepare("INSERT INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)").run(playerId, s.id, Math.min(5, s.maxRank), now);
  for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  await services.save.setLastMap(playerId, MAP, { x, y });
  return { key, name, playerId };
}
const { MAP_LAYOUTS } = await import("@upclass/shared/data/maps.ts"), spawn = (MAP_LAYOUTS as any)[MAP].spawn;
const binder = await seed("SoulOne", "soul-binder", spawn.x, spawn.y), friend = await seed("WatcherTwo", "warrior", spawn.x + 130, spawn.y + 40);

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const live = (id: string) => rooms.flatMap((r) => [...(r.runtimes?.values() ?? [])].map((rt: any) => ({ room: r, rt }))).filter((x) => x.rt.playerId === id).at(-1)!;
const errors: string[] = [];
async function open(p: { key: string; name: string }) {
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  page.setDefaultTimeout(40_000);
  page.on("pageerror", (e: Error) => errors.push(p.name + ": " + e.message));
  await page.addInitScript({ content: `globalThis.__name=(f)=>f;localStorage.setItem(${JSON.stringify("upclass.playerKey." + p.name)},${JSON.stringify(p.key)});` });
  await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: p.name, name: p.name, port: String(port) })}`, { timeout: 120_000 });
  await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.scene.arrival", undefined, { timeout: 90_000 });
  await sleep(2500);
  for (let i = 0; i < 4 && await page.locator(".un-window .un-go").count(); i++) { await page.locator(".un-window .un-go").first().click(); await sleep(500); }
  return page;
}
/** ของที่สลับทีละขั้นในเกมจริง: ชุดประจำอาชีพ ของแฟชั่น ชุดอื่นของอาชีพ และของดรอปทั่วไป */
const Q = "sb-gear-requiem-", SOLAR = "sb-gear-solar-";
const STEPS: [string, string[], string[]][] = [
  ["1-class-set", [Q + "scythe", Q + "lantern", Q + "head", Q + "body", Q + "legs"], []],
  ["2-antlers", ["fashion.new-year-antlers"], []],
  ["3-crown", ["fashion.soul-crown"], []],
  ["4-no-head", [], ["fashion-head", "head"]],
  ["5-solar-set", ["head", "body", "legs", "scythe", "lantern"].map((p) => SOLAR + p), []],
  ["6-drops", ["hat.leather-cap", "wt-coat", "wt-legs"], []],
  ["7-drops-antlers", ["fashion.new-year-antlers", "hw-fin-collar", "hw-burr-knees"], []],
  ["8-hood-over-drops", [Q + "head", "top.azure-wolf-outfit"], ["fashion-head"]],
  ["9-nothing", [], ["head", "body", "legs"]],
];
const LOOKS = opt("look", "F01:5:0").split(",");
for (const p of [binder, friend]) db.prepare("INSERT OR REPLACE INTO player_appearance(player_id,look) VALUES(?,?)").run(p.playerId, p === binder ? LOOKS[0]! : "M01:3:0");
const stack = (type: string) => binder.key.slice(0, 8) + ":" + type;
db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(binder.playerId);
for (const type of new Set(STEPS.flatMap((s) => s[1]))) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,1,?)").run(stack(type), binder.playerId, type, now);
try {
  const a = await open(binder), b = await open(friend);
  const worn = () => (db.prepare("SELECT item_type_id i FROM equipped_items WHERE player_id=?").all(binder.playerId) as any[]).map((r) => r.i as string);
  // ตัวเรายืนกลางจอของเรา · ในจอเพื่อนอยู่ซ้ายบนของกลางจอ
  const shots: Record<string, string> = {};
  const snap = async (name: string, portrait = true) => {
    for (const [who, page, clip] of [["me", a, { x: 543, y: 200, width: 280, height: 300 }], ["friend", b, { x: 330, y: 150, width: 420, height: 300 }]] as const) {
      const png = await page.screenshot({ path: join(out, `${name}-${who}.png`), clip }) as Buffer;
      if (who === "me" && portrait) shots[name] = await a.evaluate("__upclass.scene.world.outfitPortrait?.()?.url ?? ''") as string;
      if (png.length < 2000) check(name + " picture", false);
    }
  };
  for (const [name, on, off] of STEPS) {
    for (const slot of off) { if (await a.evaluate(`__upclass.scene.equipped.some((e)=>e.slot===${JSON.stringify(slot)})`)) { await a.evaluate(`__upclass.scene.link.sendUnequip({requestId:crypto.randomUUID(),slot:${JSON.stringify(slot)}})`); await sleep(500); } }
    for (const type of on) { await a.evaluate(`__upclass.scene.equips.requestEquip(${JSON.stringify(stack(type))})`); await sleep(650); }
    const have = worn();
    check(name + " worn", on.every((t) => have.includes(t)), on.filter((t) => !have.includes(t)));
    await sleep(1800);
    await snap(name);
    // ท่าฟันและเดิน: ผม ของบนหัว และแขนต้องติดตัว
    if (/2|5|7/.test(name[0]!)) {
      await a.evaluate("__upclass.scene.link.sendAttack({requestId:crypto.randomUUID(),kind:'basic',aimX:__upclass.scene.selfPos().x+80,aimY:__upclass.scene.selfPos().y})");
      await sleep(190); await snap(name + "-swing", false); await sleep(900);
      await a.keyboard.down("a"); await sleep(420); await snap(name + "-walk", false); await a.keyboard.up("a"); await a.keyboard.down("d"); await sleep(420); await a.keyboard.up("d"); await sleep(500);
    }
  }
  const names = STEPS.map((s) => s[0]);
  check("every step has a portrait", names.every((n) => shots[n]!.length > 1000), names.filter((n) => shots[n]!.length <= 1000));
  check("the look changes at every step", new Set(Object.values(shots)).size === names.length, names.length - new Set(Object.values(shots)).size);
  // หน้าแฟชั่น: ตัวใหญ่และช่องคลาส 1
  for (const type of ["fashion.new-year-antlers", Q + "body", Q + "legs"]) { await a.evaluate(`__upclass.scene.equips.requestEquip(${JSON.stringify(stack(type))})`); await sleep(650); }
  await a.keyboard.press("c"); await sleep(900);
  await a.getByText("แฟชั่น", { exact: true }).first().click(); await sleep(2500);
  await a.locator(".vf-layout").screenshot({ path: join(out, "fashion-page.png") });
  await a.locator(".vf-preset").first().click(); await sleep(1500);
  await a.locator(".vf-layout").screenshot({ path: join(out, "fashion-class1.png") });
  check("no page errors", errors.length === 0, errors.slice(0, 4));
} catch (e) { failed++; console.log("FAIL", String(e).slice(0, 500)); }
await browser.close();
console.log("pictures", out, failed ? "SOUL_LOOK_FAIL" : "SOUL_LOOK_OK");
process.exit(failed ? 1 : 0);
