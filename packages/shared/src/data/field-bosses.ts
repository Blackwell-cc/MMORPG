import {LOTUS_COMBAT,LOTUS_LOOT,LOTUS_OPEN,LOTUS_HOME} from "./pollen-lotus.ts";
import {GEODE_COMBAT,GEODE_LOOT,GEODE_OPEN,GEODE_HOME} from "./crystal-geode.ts";
import {COBRA_COMBAT,COBRA_LOOT,COBRA_OPEN,COBRA_HOME} from "./amber-cobra.ts";
import {MARSHAL_COMBAT,MARSHAL_LOOT,MARSHAL_OPEN,MARSHAL_HOME} from "./mill-marshal.ts";
import {BELL_COMBAT,BELL_LOOT,BELL_OPEN,BELL_HOME} from "./bell-bison.ts";
// (G12.35 แชมป์ 31 ธ.ค. 2026) ทะเบียนบอสทุ่งที่เดียวของทั้งเกม: อยู่แมพไหน ลานตรงไหน ตัวใหญ่แค่ไหนบนจอ ให้ของอะไร
// ห้องบนเซิร์ฟเวอร์ (rooms/oakheart.ts) AUTO การคลิก หลอดเลือด และหน้าที่มาของไอเทม อ่านจากที่นี่
// เพิ่มบอสใหม่: ใส่ boss:true ใน MONSTER_TYPES (slime.ts) แล้วเพิ่ม 1 แถวที่นี่ · ลืมแถว = เทสต์ client/test/auto-boss.test.ts แดง
import { FURNACE_LOOT } from "./furnace-gear.ts";
import { BOAR_COMBAT, BOAR_HOME } from "./furnace-boar.ts";
import { GUARDIAN_COMBAT, GUARDIAN_HOME, GUARDIAN_LOOT } from "./guardian.ts";
import { OAK_COMBAT, OAK_LOOT } from "./oakheart.ts";
import { QUEEN_COMBAT, QUEEN_HOME, QUEEN_LOOT } from "./queen.ts";
import { DEW_OPEN, DEW_COMBAT, DEW_LOOT } from "./dewdrop.ts";
import { PINE_OPEN,PINE_COMBAT,PINE_LOOT } from "./twinpine.ts";
import { WASP_COMBAT, WASP_LOOT, WASP_OPEN } from "./glasswing.ts";
import { BASTION_OPEN,BASTION_COMBAT,BASTION_LOOT } from "./bastion.ts";
import { LOTUS_BOSS, GEODE_BOSS, COBRA_BOSS, MARSHAL_BOSS, BELL_BOSS, BASTION_BOSS, PINE_BOSS, WASP_BOSS, DEW_BOSS, BOAR_BOSS, GUARDIAN_BOSS, MONSTER_TYPES, OAK_BOSS, QUEEN_BOSS, type MonsterTypeDef } from "./slime.ts";
import { QUEEN_OPEN } from "./west-access.ts";

type Spot = { readonly x: number; readonly y: number };
export interface FieldBossDef {
  type: MonsterTypeDef;
  mapId: string;
  /** กลางลานที่บอสเกิดได้ · บอสเล็งคนที่ห่างจุดนี้ไม่เกิน BOSS_ARENA */
  homes: readonly Spot[];
  defense: number;
  loot: readonly { readonly id: string; readonly qty: number; readonly chancePct: number }[];
  /** ตัวบอสบนจอ เป็นวงรีสำหรับคลิก (หน่วยโลก): ครึ่งกว้าง ครึ่งสูง และกลางตัวสูงจากเท้า */
  body: { readonly rx: number; readonly ry: number; readonly up: number };
  /** ท่าล้มนานเท่านี้ก่อนตัวหายจากจอ (ms) */
  fallMs: number;
  open: boolean;
  /** (G11.123) เกิดใหม่ตามเวลาแน่นอน (ms หลังล้ม) · ไม่ใส่ = สุ่มเกิด ใบปราบบอสของกิลด์จึงไม่นับเป็นเหตุให้ออกใบ */
  everyMs?: number;
  /** (G6.198 เจ้าของเลือก 1 ม.ค. 2027) ดาเมจที่บอสตีผู้เล่น เป็น % ของเลขในท่า ก่อนหักป้องกัน · ไม่ใส่ = 100 */
  hitPct?: number;
}

/** บอสเล็งคน และให้รางวัลคน ที่ห่างกลางลานไม่เกินนี้ */
export const BOSS_ARENA = 800;
/** (G6.198) บอสรองรายชั่วโมงตีแรงขึ้นครึ่งหนึ่ง · บอสใหญ่คงเดิม เพราะท่าแรงสุดล้มคนเลเวลใกล้กันในครั้งเดียวอยู่แล้ว */
const MINI_HIT_PCT = 150;
/** (G6.204 G6.218 G6.224) กระทิง งูเห่า และปูมีเลขในท่าสูงกว่าตัวอื่น ×1.5 ล้มคนเลเวลเท่ากันในทีเดียว · ×1.25 ให้ท่าแรงสุดราว 4 ใน 5 ของเลือดเท่าบอสรองตัวอื่น */
const STRONG_MINI_HIT_PCT = 125;

export const LOTUS_FIELD:FieldBossDef={
  type:LOTUS_BOSS,mapId:"pollen-bells-01",homes:[LOTUS_HOME,{x:700,y:2300},{x:1500,y:650},{x:600,y:1650},{x:1200,y:2950}],
  defense:LOTUS_COMBAT.defense,loot:LOTUS_LOOT,body:{rx:137,ry:121,up:112},fallMs:1200,open:LOTUS_OPEN,everyMs:LOTUS_COMBAT.respawnMs,hitPct:MINI_HIT_PCT
};
export const GEODE_FIELD:FieldBossDef={
  type:GEODE_BOSS,mapId:"crystal-cavern-01",homes:[GEODE_HOME,{x:3750,y:1050},{x:4700,y:1650},{x:2500,y:800},{x:1700,y:2450}],
  defense:GEODE_COMBAT.defense,loot:GEODE_LOOT,body:{rx:145,ry:123,up:110},fallMs:1200,open:GEODE_OPEN,everyMs:GEODE_COMBAT.respawnMs,hitPct:STRONG_MINI_HIT_PCT
};
export const COBRA_FIELD:FieldBossDef={
  type:COBRA_BOSS,mapId:"amber-root-01",homes:[COBRA_HOME,{x:2250,y:3650},{x:1050,y:1200},{x:7650,y:1350},{x:3750,y:1850}],
  defense:COBRA_COMBAT.defense,loot:COBRA_LOOT,body:{rx:126,ry:141,up:130},fallMs:1200,open:COBRA_OPEN,everyMs:COBRA_COMBAT.respawnMs,hitPct:STRONG_MINI_HIT_PCT
};
export const MARSHAL_FIELD:FieldBossDef={
  type:MARSHAL_BOSS,mapId:"windmill-bluff-01",homes:[MARSHAL_HOME,{x:4700,y:700},{x:3375,y:2125},{x:975,y:725},{x:825,y:2350}],
  defense:MARSHAL_COMBAT.defense,loot:MARSHAL_LOOT,body:{rx:137,ry:151,up:146},fallMs:1200,open:MARSHAL_OPEN,everyMs:MARSHAL_COMBAT.respawnMs,hitPct:MINI_HIT_PCT
};
export const BELL_FIELD:FieldBossDef={
  type:BELL_BOSS,mapId:"caravan-camp-01",homes:[BELL_HOME,{x:5200,y:3850},{x:6800,y:850},{x:1500,y:3950},{x:5400,y:1050}],
  defense:BELL_COMBAT.defense,loot:BELL_LOOT,body:{rx:154,ry:150,up:138},fallMs:1200,open:BELL_OPEN,everyMs:BELL_COMBAT.respawnMs,hitPct:STRONG_MINI_HIT_PCT,
};
export const BASTION_FIELD:FieldBossDef={
  type:BASTION_BOSS,mapId:"watchtower-01",homes:[{x:3420,y:1060},{x:3830,y:2250},{x:3245,y:445}],defense:BASTION_COMBAT.defense,
  loot:BASTION_LOOT,body:{rx:143,ry:144,up:142},fallMs:1190,open:BASTION_OPEN,everyMs:BASTION_COMBAT.respawnMs,hitPct:MINI_HIT_PCT,
};
export const PINE_FIELD:FieldBossDef={
  type:PINE_BOSS,mapId:"forest-stairs-01",homes:[{x:4620,y:1940},{x:3860,y:600},{x:4320,y:2500},{x:1600,y:1240},{x:4220,y:1480}],defense:PINE_COMBAT.defense,
  loot:PINE_LOOT,body:{rx:127,ry:133,up:137},fallMs:1150,open:PINE_OPEN,everyMs:PINE_COMBAT.respawnMs,hitPct:MINI_HIT_PCT,
};
export const WASP_FIELD:FieldBossDef={
  type:WASP_BOSS,mapId:"hollowwood-01",homes:[{x:6020,y:2340},{x:4640,y:940},{x:2080,y:3640},{x:5020,y:2200},{x:5120,y:3780}],defense:WASP_COMBAT.defense,
  loot:WASP_LOOT,body:{rx:82,ry:74,up:92},fallMs:1100,open:WASP_OPEN,everyMs:WASP_COMBAT.respawnMs,hitPct:MINI_HIT_PCT,
};
export const DEW_FIELD: FieldBossDef = {
  type: DEW_BOSS, mapId:"meadow-01", homes:[{x:4040,y:760},{x:2680,y:3580},{x:2580,y:500},{x:5500,y:1040},{x:5280,y:2220}], defense: DEW_COMBAT.defense,
  loot: DEW_LOOT, body:{rx:69,ry:58,up:55}, fallMs:1100, open:DEW_OPEN, everyMs:DEW_COMBAT.respawnMs, hitPct:MINI_HIT_PCT,
};
export const OAK_FIELD: FieldBossDef = {
  type: OAK_BOSS, mapId: "meadow-01", homes: [{ x: 895, y: 1830 }, { x: 1120, y: 2140 }, { x: 1330, y: 1640 }],
  defense: OAK_COMBAT.defense, loot: OAK_LOOT, body: { rx: 165, ry: 129, up: 121 }, fallMs: 1100, open: true,
};
export const GUARDIAN_FIELD: FieldBossDef = {
  type: GUARDIAN_BOSS, mapId: "hollowwood-01", homes: [GUARDIAN_HOME],
  defense: GUARDIAN_COMBAT.defense, loot: GUARDIAN_LOOT, body: { rx: 177, ry: 173, up: 156 }, fallMs: 1100, open: true,
};
export const QUEEN_FIELD: FieldBossDef = {
  type: QUEEN_BOSS, mapId: "forest-stairs-01", homes: [QUEEN_HOME],
  defense: QUEEN_COMBAT.defense, loot: QUEEN_LOOT, body: { rx: 120, ry: 190, up: 185 }, fallMs: 3050, open: QUEEN_OPEN,
};
export const BOAR_FIELD: FieldBossDef = {
  type: BOAR_BOSS, mapId: "watchtower-01", homes: [BOAR_HOME],
  defense: BOAR_COMBAT.defense, loot: FURNACE_LOOT, body: { rx: 186, ry: 171, up: 155 }, fallMs: 1100, open: true,
};

/** บอสทุ่งทุกตัว รวมตัวที่ยังไม่เปิด (open) */
export const FIELD_BOSSES: readonly FieldBossDef[] = [OAK_FIELD, GUARDIAN_FIELD, QUEEN_FIELD, BOAR_FIELD, DEW_FIELD, WASP_FIELD, PINE_FIELD, BASTION_FIELD, BELL_FIELD, MARSHAL_FIELD, COBRA_FIELD, GEODE_FIELD, LOTUS_FIELD];
const BY_ID = new Map(FIELD_BOSSES.map((b) => [b.type.typeId, b]));
export const fieldBoss = (typeId: string): FieldBossDef | undefined => BY_ID.get(typeId);
/** (G12.35 G6.155) จุดนี้อยู่บนตัวบอสไหม · dx dy = เท้าบอส − จุดที่คลิกหรือเล็ง (จอและเซิร์ฟเวอร์ใช้ตัวเดียวกัน) */
export function onBossBody(id: string, dx: number, dy: number): boolean {
  const body = fieldBoss(id)?.body;
  return !!body && Math.hypot(dx / body.rx, (dy - body.up) / body.ry) < 1;
}
/** ธงบอสในข้อมูลมอนนับด้วย: บอสที่เพิ่งเพิ่มและยังไม่มีแถวในทะเบียน AUTO ก็รู้ว่าเป็นบอส */
export const isFieldBoss = (typeId: string): boolean => BY_ID.has(typeId) || !!MONSTER_TYPES[typeId]?.boss;
/** รหัสบอสที่เปิดแล้วของแมพนี้ (บอสเกิดนาน ๆ ครั้ง หน้าตั้งค่า AUTO ต้องมีให้ติ๊กแม้ตอนนี้ไม่อยู่) */
export const bossTypesOf = (mapId: string): string[] => FIELD_BOSSES.filter((b) => b.open && b.mapId === mapId).map((b) => b.type.typeId);

const HIT_PCT: ReadonlyMap<string, number> = new Map(FIELD_BOSSES.map((b) => [b.type.typeId, b.hitPct ?? 100]));
/** (G6.198) ดาเมจที่ผู้เล่นจะโดนจากมอนตัวนี้ ก่อนหักป้องกัน · มอนทั่วไปและบอสใหญ่ = เท่าเลขในท่า */
export const hitFromMonster = (damage: number, typeId?: string): number => damage * (HIT_PCT.get(typeId ?? "") ?? 100) / 100;
