// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) ตัวละครบอทแบบผู้เล่นจริงสำหรับวัดโหลด: ทุกอาชีพสลับกัน เลเวลตามแมพ มีสเตตัส สกิล อุปกรณ์ และยา
// เขียนลงเซฟทิ้งได้ก่อนเปิดเซิร์ฟเวอร์ (โปรเซสแยก) แล้วจดรหัสให้ bots.mts --people · บอทเปล่าเลเวลสูงไม่มีของล้ม 3 ครั้งต่อนาที วัดแล้วไม่เหมือนคนเล่น
//   node --import tsx tools/load/seed-bots.mts --save <ไฟล์ทิ้งได้บน C> --out people.json --bots 200 --town 0.12 --field-map mapA,mapB,...
import { randomBytes, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { skillRanksOf } from "@upclass/shared/rules/growth.ts";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { mapMonsters } from "../../packages/client/src/logic/map-drops.ts";
import { SKILL_TREE_REFUND, growthLedger } from "../../packages/server/src/growth/room-growth.ts";
import { setNoviceMode } from "../../packages/server/src/growth/novice-mode.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { setServices } from "../../packages/server/src/services.ts";
import { buildFor } from "../../packages/server/test/rooms/auto-player.ts";
import { spreadSpot } from "./spread.mts";
import { mapSlot, slotPlace } from "./start-maps.mts";

export type BotPerson = { index: number; key: string; name: string; job: NoviceClass; level: number; ranks: Record<string, number> };
const JOBS: readonly NoviceClass[] = ["warrior", "archer", "mage", "assassin", "cleric"];

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const save = opt("save", ""), out = opt("out", "");
const maps = opt("field-map", "meadow-01").split(",");
const total = Number(opt("bots", "30")), towns = Math.round(total * Number(opt("town", "0.12")));
if (!save || !out) {
  console.error("ต้องมี --save และ --out");
  process.exit(2);
}
/** เลเวลของคนที่ล่าแมพนี้: กลางช่วงมอนของแมพบวก 2 (เพดานเกมตอนนี้ 50) */
function levelFor(mapId: string): number {
  const levels = mapMonsters(mapId).flatMap((m) => [...m.levels]);
  if (!levels.length) return 10;
  return Math.max(10, Math.min(50, Math.round((Math.min(...levels) + Math.max(...levels)) / 2) + 2));
}
setNoviceMode(true);
const services = createDurableServices(path.resolve(save));
setServices(services);
const db = new DatabaseSync(path.resolve(save), { timeout: 5000 });
const people: BotPerson[] = [];
const builds = new Map<string, ReturnType<typeof buildFor>>();
const tag = randomBytes(3).toString("hex");
for (let index = 1; index <= total; index++) {
  const town = index <= towns;
  const map = town ? TOWN_MAP_ID : maps[mapSlot(index, maps.length)]!;
  const level = town ? 30 : levelFor(map), job = JOBS[Math.floor(index / maps.length + index) % JOBS.length]!;
  const b = builds.get(`${job}:${level}`) ?? buildFor(job, level);
  builds.set(`${job}:${level}`, b);
  const key = `load-${tag}-${index}-${randomBytes(8).toString("hex")}`, name = `${town ? "botT" : "botF"}${tag.slice(0, 3)}${index}`, now = Date.now();
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  const n = (k: string) => b.stats[k] ?? 0;
  const jobLevel = Math.min(50, 1 + Object.values(b.skills).reduce((s, v) => s + v, 0));
  db.prepare("UPDATE players SET level=?, exp=0, job_id=?, job_level=?, job_exp=0, str_added=?, agi_added=?, dex_added=?, vit_added=?, int_added=? WHERE player_id=?").run(level, job, jobLevel, n("str"), n("agi"), n("dex"), n("vit"), n("int"), playerId);
  await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
  for (const [id, rank] of Object.entries(b.skills)) db.prepare("INSERT INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)").run(playerId, id, rank, now);
  db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  for (const [slot, item] of b.gear) db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,locked,created_at,equipped_at) VALUES(?,?,?,?,0,?,?)").run(playerId, slot, `${key}-${slot}`, item, now, now);
  for (const [item, qty] of [[ITEM.hpPotionM, 90], [ITEM.mpPotionM, 90]] as const) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(randomUUID(), playerId, item, qty, now);
  for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  const place = slotPlace(index, towns, total, maps.length);
  const spot = town ? undefined : spreadSpot(map, place.ordinal, place.count);
  await services.world.setLastMap(playerId, map, spot);
  people.push({ index, key, name, job, level, ranks: { ...skillRanksOf(b.skills, CLASS_SKILLS[job].book.values()) } });
}
db.close();
await services.save.close();
writeFileSync(out, JSON.stringify(people));
console.log(JSON.stringify({ ev: "seed-bots", bots: people.length, levels: Object.fromEntries(maps.map((m) => [m, levelFor(m)])) }));
process.exit(0);
