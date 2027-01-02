// (G7.205 แชมป์ 2 ม.ค. 2027) ใส่เครื่องประดับ 2 ชิ้นใน Chrome จริงบนเซฟทิ้ง: ชนิดเดียวกันลงสองช่อง ชิ้นที่สามแทนชิ้นที่อ่อนกว่า ถอดแล้วว่าง เข้าเกมใหม่ยังอยู่
//   (packages/client) node ../../node_modules/vite/bin/vite.js --port 5290 --strictPort --host 127.0.0.1
//   node --import tsx tools/e2e/two-accessories.mts [--client http://127.0.0.1:5290] [--out <โฟลเดอร์>] [--size 393]
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";

const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const opt = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1]! : or; };
const CLIENT = opt("client", "http://127.0.0.1:5290"), ONLY = opt("size", ""), LOCK = "D:/upclass-tmp/browser.lock";
const temp = mkdtempSync(join(tmpdir(), "upclass-two-acc-")), out = opt("out", join(temp, "shots")), file = join(temp, "save.sqlite");
mkdirSync(out, { recursive: true });
let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more); };

setNoviceMode(true);
const services = createDurableServices(file), server = createServer(services), port = await freePort();
await server.listen(port);
const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout=5000");
const grab = () => { try { mkdirSync(LOCK); return true; } catch { return false; } };
while (!grab()) await new Promise((r) => setTimeout(r, 1000));
writeFileSync(join(LOCK, "who"), `lead two-accessories ${new Date().toISOString()}`);
process.on("exit", () => rmSync(LOCK, { recursive: true, force: true }));
const browser = await chromium.launch({ channel: "chrome", args: ["--mute-audio", "--use-angle=d3d11", "--ignore-gpu-blocklist"] });

async function play(width: number, height: number, touch: boolean) {
  const tag = `${width}x${height}`, key = randomUUID(), name = `Rings${width}`, smith = NPC_BY_ID.get("smith")!;
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  db.prepare("UPDATE players SET level=45, job_id='warrior' WHERE player_id=?").run(playerId);
  await services.save.setLastMap(playerId, TOWN_MAP_ID, { x: smith.x, y: smith.y + 66 });
  const ring = (id: string, type: string, grade: string, hp: number) => db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked, quality_json) VALUES (?,?,?,1,?,0,?)")
    .run(`${id}-${width}`, playerId, type, Date.now(), JSON.stringify({ version: 1, instanceId: `piece-${id}-${width}`, grade, options: [{ id: "hp", value: hp }] }));
  ring("a", "acc-frost-salt", "uncommon", 5); ring("b", "acc-frost-salt", "uncommon", 20); ring("c", "acc-frost-salt", "uncommon", 30);
  const worn = () => Object.fromEntries(db.prepare("SELECT slot, stack_id FROM equipped_items WHERE player_id=? AND slot LIKE 'accessory-%'").all(playerId).map((r: any) => [r.slot, r.stack_id.split("-")[0]]));
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  await ctx.addInitScript({ content: `if(location.origin!=="null"){localStorage.setItem(${JSON.stringify("upclass.playerKey." + name)},${JSON.stringify(key)})}setInterval(()=>{const n=globalThis.__upclass?.naming?.();if(n?.flow.phase==="editing")n.submit();},180)` });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20_000);
  page.on("pageerror", (e: Error) => check(`${tag} no page error`, false, e.message));
  const enter = async () => {
    await page.goto(`${CLIENT}/?${new URLSearchParams({ mute: "1", slot: name, name, port: String(port), ...(touch ? { touch: "1" } : {}) })}`, { timeout: 120_000 });
    await page.waitForFunction("globalThis.__upclass?.view()?.status==='connected'&&!!__upclass.scene.selfPos()&&!__upclass.naming?.()?.open&&!__upclass.scene.arrival", undefined, { timeout: 150_000 });
    await page.waitForTimeout(1200);
    await page.evaluate("document.querySelectorAll('.upd-news button,.upd-box button').forEach((b)=>b.click())");
  };
  await enter();
  const wear = async (id: string) => { await page.evaluate(`__upclass.scene.equips.requestEquip(${JSON.stringify(`${id}-${width}`)})`); await page.waitForTimeout(900); };
  await wear("a"); check(`${tag} ชิ้นแรกลงช่อง 1`, JSON.stringify(worn()) === JSON.stringify({ "accessory-1": "a" }), worn());
  await wear("b"); check(`${tag} ชนิดเดียวกันลงช่อง 2`, JSON.stringify(worn()) === JSON.stringify({ "accessory-1": "a", "accessory-2": "b" }), worn());
  await wear("c"); check(`${tag} ชิ้นที่สามแทนชิ้นที่อ่อนกว่า`, JSON.stringify(worn()) === JSON.stringify({ "accessory-1": "c", "accessory-2": "b" }), worn());
  await page.evaluate("document.querySelector('[data-hud=\"portrait\"]')?.click()");
  await page.waitForTimeout(700);
  const slots = await page.evaluate("[...document.querySelectorAll('.v88-equip')].filter((e)=>e.offsetParent&&e.dataset.slot?.startsWith('accessory-')).map((e)=>[e.dataset.slot,e.dataset.item,e.querySelector('.gear-frame')?.dataset.level].join('|'))");
  check(`${tag} หน้าตัวละครเห็นทั้งสองช่อง`, (slots as string[]).filter((s) => s.includes("|acc-frost-salt|Lv.45")).length === 2, slots);
  await page.screenshot({ path: join(out, `${tag}-character.png`) });
  await page.goto("about:blank"); await page.waitForTimeout(1200); await enter();
  check(`${tag} เข้าเกมใหม่ยังใส่ครบ`, (await page.evaluate("__upclass.scene.equipped.filter((e)=>e.slot.startsWith('accessory-')).length")) === 2);
  await page.evaluate("__upclass.scene.link.sendUnequip({ requestId: crypto.randomUUID(), slot: 'accessory-2' })"); await page.waitForTimeout(900);
  check(`${tag} ถอดช่อง 2 ได้ ช่อง 1 ยังอยู่`, JSON.stringify(worn()) === JSON.stringify({ "accessory-1": "c" }), worn());
  await ctx.close();
}
for (const [w, h, t] of [[1366, 768, false], [393, 676, true]] as const) if (!ONLY || String(w) === ONLY) try { await play(w, h, t); } catch (err) { failed++; console.log("FAIL", w, (err as Error).message.split("\n").slice(0, 4).join(" | ")); }
await browser.close();
console.log(failed ? `ไม่ผ่าน ${failed}` : "ผ่านทั้งหมด");
process.exit(failed ? 1 : 0);
