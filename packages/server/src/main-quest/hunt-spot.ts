// (G6.167 แชมป์ 1 ม.ค. 2027) จุดล่าที่เควสนำทางไป: จุดตามข้อมูลเควส หรือกลุ่มมอนชนิดนั้นที่ใกล้ที่สุดเมื่อมอนในแมพถูกวางใหม่
// ข้อมูลเควส (data/main-quests.ts) จำพิกัดมอนตอนออกแบบ · เพิ่มหรือย้ายมอนเมื่อไร AUTO กับปุ่มนำทางยังพาไปเจอมอนจริงเสมอ
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { looseSitesOf } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import { packMembers } from "@upclass/shared/data/field-packs.ts";
import { wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";

export interface HuntTarget { mapId: string; typeId: string; typeIds?: readonly string[]; minLevel: number; maxLevel: number }

/** จุดเดิมยังใช้ได้: มอนของเควสตัวใกล้สุดอยู่ในระยะนี้ และมีอย่างน้อย HUNT_GROUP ตัวในวง HUNT_RING */
export const HUNT_NEAR = 150;
export const HUNT_RING = 500;
export const HUNT_GROUP = 3;
/** ยอมเดินไกลขึ้นเท่านี้ต่อมอนที่ขาดไปหนึ่งตัว */
const DETOUR = 400;

const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

/** บ้านของมอนที่เควสนี้นับ · แมพฟาร์มนับจากฝูงทั้งหมด (รวมจุดเดิมของ Codex ที่ย้ายเข้าฝูง) กับตัวเดี่ยว */
export function huntHomes(target: HuntTarget): { typeId: string; level: number; x: number; y: number }[] {
  const ids = target.typeIds ?? [target.typeId];
  const packs = FARM_PACKS[target.mapId];
  const all = packs
    ? [...packMembers(packs), ...looseSitesOf(target.mapId)].map((s) => ({ typeId: `hollow.${s.key}.${s.level}`, level: s.level, x: s.x, y: s.y }))
    : wildCrowdPlans(target.mapId).map((h) => ({ typeId: h.def.typeId, level: h.def.level ?? 1, x: h.home.x, y: h.home.y }));
  return all.filter((h) => ids.includes(h.typeId) && h.level >= target.minLevel && h.level <= target.maxLevel);
}

export function huntSpot(at: MainQuestPoint, target: HuntTarget): MainQuestPoint {
  const homes = huntHomes(target);
  if (!homes.length) return at;
  const around = (p: { x: number; y: number }) => Math.min(HUNT_GROUP, homes.filter((h) => far(h, p) <= HUNT_RING).length);
  if (around(at) >= HUNT_GROUP && homes.some((h) => far(h, at) <= HUNT_NEAR)) return at;
  const cost = (h: { x: number; y: number }) => far(h, at) + (HUNT_GROUP - around(h)) * DETOUR;
  const best = homes.reduce((a, b) => (cost(b) < cost(a) ? b : a));
  return { ...at, x: best.x, y: best.y };
}
