import { AUTO_FLAGS, AUTO_RADIUS } from "@upclass/shared/player-settings.ts";
import { FIELD_MONSTER_TYPE_IDS } from "@upclass/shared/data/slime.ts";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { autoStopWeight, bagWeight } from "@upclass/shared/rules/bag-weight.ts";
import { bagLimit } from "./bag-room.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { CONSUMABLES, type ConsumableDef } from "@upclass/shared/data/consumables.ts";
import { CONTACT_RADIUS } from "./walk-pickup.ts";
import { SHOT_INSIDE, STOP_INSIDE } from "./archer-reach.ts";
import { ARCHER_RANGE, BRAND, PIERCE, RAIN, SEED, TEMPEST, THORNS, VOLLEY } from "@upclass/shared/data/archer.ts";
import { DAGGERS } from "@upclass/shared/data/assassin.ts";
import { castableSkills, skillOf, SUPPORT_SKILLS } from "@upclass/shared/data/class-books.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import type { FirstClass } from "@upclass/shared/data/novice.ts";
import { MAGE_RANGE } from "@upclass/shared/data/mage.ts";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { NOVICE_SKILL_BOOK, NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { HOTBAR_KEYS, type HotbarLayout } from "./hotbar-items.ts";
import { STEP_BACK, STEP_BACK_ID, lootHeld, stepBackPoint, type StepBack } from "./auto-step-back.ts";
import { BOSS_IN_ID, BOSS_STAND, backInside, isFieldBoss } from "./auto-boss.ts";
import { questCounts, type QuestHunt } from "./quest-hunt.ts";
import { skillMoveOf } from "./novice-tree.ts";
import { LOOT_AFTER, lootPhase, type LootPhase } from "./auto-loot-after.ts";

export type Point = { x: number; y: number };
export type AutoChoice = {
  targets: string[]; skills: string[]; basic: boolean; fair: boolean;
  radius: number; roam: boolean; back: boolean; loot: boolean; gear: boolean;
  hp: number; mp: number; follow: boolean; leave: boolean;
  /** (G12.27) false = เก็บทันทีที่ตก (แบบเดิม) · true = ตีมอนใกล้ตัวให้หมดก่อน แล้วค่อยเดินเก็บรวดเดียว */
  lootAfter: boolean;
  /** (G12.30) พื้นที่ล่าแบบที่ 3 "ยืนอยู่กับที่": ไม่เดินเลย ตีเฉพาะตัวที่ถึงจากที่ยืน · เปิดอยู่ roam และ follow เป็น false เสมอ */
  hold: boolean;
};
/** สกิลของรหัสนี้ทุกอาชีพ (G5.128 ตารางกลาง data/class-books.ts) · ไม่มี = undefined */
export const skillDef = skillOf;
/** สกิลทำดาเมจที่ AUTO ใช้ได้: กดใช้ มีในเกมแล้ว ไม่ใช่บัฟ/พาสซีฟ/คำราม และไม่ใช่เวทเสริม (โล่ เร่ง ฯลฯ) ของ Mage */
export function isHuntSkill(id: string): boolean {
  const def = skillDef(id);
  // (G2.12 G5.128) ท่าช่วยเหลือ (พักหายใจลึก ฮีล โล่ วิหารของ Cleric) ไม่ใช่ท่าตีมอน
  return !!def?.inGame && def.kind === "active" && id !== "warrior.rally" && !SUPPORT_SKILLS.has(id);
}
/** (G12.23) บัฟที่ AUTO ร่ายเองได้ทุกอาชีพ: ท่าชนิดบัฟ และท่าช่วยเหลือ · ร่ายเมื่อไรอยู่ที่ auto-buff.ts */
export function isAutoBuff(id: string): boolean {
  const def = skillDef(id);
  return !!def?.inGame && (def.kind === "buff" || SUPPORT_SKILLS.has(id));
}
/** (G12.30) ท่าที่พาตัวเราเคลื่อนไปด้วย (แทงเปิดทาง กระแทกโล่ โล่ผลัก เงาลอบเชือด): "ยืนอยู่กับที่" ไม่ใช้ */
export const movesCaster = (id: string) => id === DAGGERS.lunge.id || !!getMove(skillMoveOf(id))?.travel;
/** ติ๊กให้ AUTO ใช้ได้ไหม: ท่าโจมตีและบัฟของทุกอาชีพ (Warrior รวมคำราม) · ไม่รวมสกิลติดตัว และเวทกดเองของ Mage (Slow Field, Reveal) */
export const autoSkillOk = (id: string) => isAutoBuff(id) || (SKILL_BY_ID.has(id) ? SKILL_BY_ID.get(id)!.kind !== "passive" : isHuntSkill(id));
/** ระดับที่ใช้ตัดสินว่าเรียนแล้ว: เซิร์ฟเวอร์ยังไม่ส่ง Warrior = ยังไม่เรียน · Mage Archer = ระดับเริ่มของท่า
 * (G12.32) รู้ระดับแล้วแต่ไม่มีสกิล Novice ในนั้น = เปลี่ยนอาชีพแล้ว ใช้ไม่ได้ (ฟันฉับที่ค้างบนแถบถูกปฏิเสธทุกครั้ง AUTO จึงยืนให้ตี) */
export const autoSkillRank = (id: string, ranks: Readonly<Record<string, number>> | undefined) =>
  ranks?.[id] ?? (SKILL_BY_ID.has(id) || (ranks && NOVICE_SKILL_BOOK.has(id)) ? 0 : skillDef(id)?.startRank ?? 0);
/**
 * (G12.14 แชมป์) ท่าโจมตีของ Archer ที่ AUTO ใช้ (ติ๊กไว้ให้) · (G12.36) ลำดับในรายการไม่ใช่ลำดับที่ใช้แล้ว ดู skill-turns.ts
 * (ศรพายุเวหา หนามบานสะพรั่ง ศรตีตรา ฝนศรสีชาด ศรผ่าแนว สามศรไล่เงา G5.109) แล้วท่าไม่มีคูลดาวน์ (ศรฝังเมล็ด)
 * บัฟ (ปีกหนุนศร เพลิงส่งท้าย รากโอบกาย) แยกไปที่ autoBuffs (G12.23)
 */
export const ARCHER_HUNT_SKILLS: readonly string[] = [TEMPEST.id, THORNS.id, BRAND.id, RAIN.id, PIERCE.id, VOLLEY.id, SEED.id];
/** ท่าที่หน้าต่าง AUTO รุ่นก่อน 5 ให้ Archer ติ๊กได้ (ปุ่ม 1 2 ตายตัว) */
const ARCHER_V4_SKILLS: readonly string[] = [PIERCE.id, VOLLEY.id];

/** (G2.12) ท่าตีมอนของ Novice ที่ AUTO ใช้ได้: ฟันฉับ โล่ผลัก */
function noviceHuntSkills(): string[] {
  return NOVICE_SKILLS.filter((s) => isHuntSkill(s.id)).map((s) => s.id);
}
/** (G5.121 G5.128) ทุกท่าของอาชีพนี้ที่ AUTO ใช้ได้ รวมบัฟและฮีล (อาชีพใหม่ติ๊กไว้ให้ทั้งหมด เจ้าของสั่ง 30 ธ.ค.) */
const autoSkillsOf = (job: FirstClass): string[] => castableSkills(job).map((s) => s.id).filter((id) => autoSkillOk(id));
/** ค่าเริ่มต้น: ใช้สกิลทำดาเมจทุกตัวที่เรียนแล้วและวางบนแถบลัด (huntingSkills กรองให้อีกชั้น) · ไม่รวมบัฟ/พาสซีฟ/คำราม */
export const AUTO_DEFAULT_SKILLS = [
  ...[...SKILL_BY_ID.values()].filter(s => s.inGame && s.kind === "active" && s.id !== "warrior.rally").map(s => s.id).slice(0, 8),
  // (21 ธ.ค.) สกิล Archer และ Mage ที่ AUTO ใช้ได้ ติ๊กไว้ให้ก่อน เหมือนสกิล Warrior
  ...ARCHER_HUNT_SKILLS,
  ...MAGE_SKILLS.filter(s => isHuntSkill(s.id)).map(s => s.id),
  // (G2.12 เจ้าของสั่ง 25 ธ.ค.) AUTO ของ Novice ใช้ฟันฉับ (และโล่ผลักเมื่อเรียนแล้ว)
  ...noviceHuntSkills(),
  ...autoSkillsOf("assassin"),
  ...autoSkillsOf("cleric"),
  ...autoSkillsOf("soul-binder"),
];
export const AUTO_DEFAULT: AutoChoice = {
  // (G12.9) ค่าเริ่มต้นติ๊กมอนทุกชนิดในแมพ = ตีทุกตัว
  targets: [...FIELD_MONSTER_TYPE_IDS], skills: [...AUTO_DEFAULT_SKILLS], basic: true, fair: true,
  radius: 15, roam: false, back: true, loot: true, gear: true, hp: 55, mp: 30,
  follow: false, leave: true, lootAfter: false, hold: false,
};
/** ระยะล่าที่เลือกได้ (เมตร) */
export { AUTO_RADIUS };
// ระยะทดลองสำหรับทุ่งใบอ่อน ปรับได้โดยไม่กระทบระยะโจมตีจริง
export const FIELD_UNITS_PER_METRE = 64;
/**
 * (G12.17) ตีเป้าที่สู้อยู่ให้จบได้ไกลจากวงล่าไม่เกินเท่านี้ (5 เมตร) เฉพาะตอนที่เดินกลับวงแล้วจะมีลำธารคั่นกับเป้า
 * (ข้ามน้ำกลับ = เซิร์ฟเวอร์คืนเลือดมอนเต็ม ไม่มีวันฆ่าได้) · ไกลกว่านี้ทิ้งเป้าแล้วกลับวงตามเดิม
 */
export const AUTO_FINISH_MARGIN = 5 * FIELD_UNITS_PER_METRE;
/**
 * (G12.29 เจ้าของสั่ง 30 ธ.ค. 2026) สู้กลับมอนที่กำลังตีเรา แม้ไม่ติ๊กชนิดนั้นหรือเปิด "ไม่แย่งมอน"
 * ออกนอกวงล่าได้ไม่เกิน THREAT_MARGIN (5 เมตร) และห่างตัวเราไม่เกิน THREAT_REACH: มันเลิกตีแล้วเดินหนี ไม่ไล่ตามไปไกล
 */
export const THREAT_MARGIN = 5 * FIELD_UNITS_PER_METRE;
export const THREAT_REACH = 600;

/** (G18.69) จุดเกิดมอนจากห้อง (S2C.monsterSitesResult) · id = "site:<ลำดับ>" คงที่ตลอดห้อง */
export type AutoSite = Point & { id: string; typeId: string };
export const autoSites = (raw: readonly (readonly [string, number, number])[]): AutoSite[] =>
  raw.map(([typeId, x, y], i) => ({ id: `site:${i}`, typeId, x, y }));
/** (G18.69) เดินอิสระแล้วไม่เห็นเป้า: เดินไปหยุดห่างจุดเกิดราวนี้ · ถึงในระยะ SITE_WAIT แล้วยืนรอ (มอนที่จุดนั้นตายอยู่ ไม่เดินสลับไปจุดอื่น) */
export const SITE_GAP = 90;
export const SITE_WAIT = 160;
/**
 * (G18.73 แชมป์ E 23 ธ.ค. · หัวหน้าอนุมัติ) ยืนรอที่จุดเกิดนานเท่านี้โดยไม่มีอะไรให้ตี = เลิกรอจุดนี้ แล้วข้ามไป SITE_SKIP_MS
 * (D เห็น AUTO เดินอิสระยืนรอจุดที่ผู้เล่นอื่นกำลังล่า: มอนเกิดใหม่โดนคนนั้นตีก่อนทุกตัว · สวิตช์ปิดเครื่องรู้มอนทั้งแมพจึงไปฝูงอื่นเอง)
 * จุดเกิดมีเฉพาะห้องที่ส่งมอนใกล้ตัว (สวิตช์ปิด ห้องไม่ส่งจุดเกิด) AUTO ที่ออนไลน์อยู่ตอนนี้จึงไม่เปลี่ยน
 */
export const SITE_GIVE_UP_MS = 5000;
export const SITE_SKIP_MS = 15_000;
/** (G18.73) ผู้เล่นอื่นที่ห่างจุดเกิดไม่เกินนี้และใกล้กว่าเรา = จุดนั้นมีคนดูแลแล้ว (ราวที่เขาเห็นมอนตรงนั้น) · ไกลกว่านี้ไม่นับ แมพคนแน่นจึงยังมีจุดว่าง */
export const SITE_CLAIM = 1200;
/** (G18.73) จุดนี้มีผู้เล่นอื่นใกล้กว่าเรา (ระยะเท่ากัน รหัสน้อยกว่าได้) · ใช้ทั้ง AUTO และทดสอบ */
export function siteTaken(me: Point & { id: string }, others: readonly (Point & { id: string })[], s: Point): boolean {
  const mine = distance(me, s);
  return others.some((o) => {
    const d = distance(o, s);
    return d <= SITE_CLAIM && (d < mine - 1 || (Math.abs(d - mine) <= 1 && o.id < me.id));
  });
}
/** (G18.73) นับเวลายืนรอที่จุดเกิด · give = จุดที่ควรข้าม · waitAt ไม่มี = ไม่ได้ยืนรอที่จุดใด */
export function siteWait(order: HuntOrder, waitAt: number | undefined, now: number): { waitAt?: number; give?: string } {
  if (order.kind !== "wait" || !order.site) return {};
  const at = waitAt ?? now;
  return now - at >= SITE_GIVE_UP_MS ? { give: order.site } : { waitAt: at };
}
/**
 * (G18.69) พื้นที่ล่าที่ส่งให้ห้อง (C2S.autoArea): แบบรัศมีเท่านั้น (รวมติดตามสมาชิก) · เดินอิสระ หรือยืนอยู่กับที่ (G12.30) = ไม่ส่ง
 * ห้องที่ส่งเฉพาะมอนใกล้ตัวจะส่งมอนในวงนี้ด้วย AUTO จึงเห็นทั้งวงแม้วงกว้างกว่าจอ
 */
export function autoArea(config: AutoChoice, anchor: Point): { x: number; y: number; r: number } | undefined {
  return config.roam || config.hold ? undefined : { x: Math.round(anchor.x), y: Math.round(anchor.y), r: config.radius * FIELD_UNITS_PER_METRE };
}
/** ส่งพื้นที่ใหม่เมื่อจุดเริ่มขยับเกิน 150 หรือรัศมีเปลี่ยน */
export function areaMoved(a: { x: number; y: number; r: number } | undefined, b: { x: number; y: number; r: number } | undefined): boolean {
  if (!a || !b) return a !== b;
  return a.r !== b.r || Math.hypot(a.x - b.x, a.y - b.y) > 150;
}
/** (G18.69) ตั้งพื้นที่ใหม่ห่างกันอย่างน้อยเท่านี้ (ห้องรับทุก 500 ms) */
export const AREA_GAP_MS = 1000;
/**
 * (G18.69) พื้นที่ล่าที่ห้องรู้ล่าสุด: ส่งเมื่อพื้นที่ขยับ (areaMoved) ไม่ถี่กว่า AREA_GAP_MS · ปิดส่งทันที
 * ส่งไม่ได้ (หลุด ย้ายห้องอยู่) = ถือว่ายังไม่ส่ง ลองใหม่รอบหน้า
 */
export class AreaSync {
  private sent: { x: number; y: number; r: number } | undefined;
  private at = Number.NEGATIVE_INFINITY;
  /** (G18.73) ห้องอาจไม่มีพื้นที่นี้แล้ว (ห้องใหม่ ห้องย้ายตัวเรา): ส่งซ้ำรอบหน้าแม้ไม่ขยับ */
  private stale = false;
  /** ห้องยังมีพื้นที่ของเราอยู่ (ต้องส่งปิดเมื่อ AUTO หยุด) */
  get on(): boolean { return this.sent !== undefined; }
  /** (G18.73) ส่งพื้นที่เดิมอีกครั้งที่ push ถัดไป (ยังเคารพช่วงห่าง AREA_GAP_MS) */
  invalidate(): void { this.stale = true; }
  /** keepAlive (G18.73 ห้องส่งเฉพาะมอนใกล้ตัว) = พื้นที่ที่ไม่เปลี่ยนส่งซ้ำทุก AREA_REFRESH_MS · ห้องปฏิเสธเงียบ ๆ ได้ (ไกลจุดเริ่ม ถี่เกิน) */
  push(next: { x: number; y: number; r: number } | undefined, now: number, send: (area: { x: number; y: number; r: number } | undefined) => boolean, keepAlive = false): void {
    if (!next && !this.sent) this.stale = false;
    const due = keepAlive && !!next && !!this.sent && now - this.at >= AREA_REFRESH_MS;
    if (!areaMoved(this.sent, next) && !(this.stale && next) && !due) return;
    if (next && now - this.at < AREA_GAP_MS) return;
    if (!send(next)) return;
    this.sent = next;
    this.at = now;
    this.stale = false;
  }
}
/** (G18.73) ส่งพื้นที่ที่ไม่เปลี่ยนซ้ำทุกเท่านี้ (เฉพาะห้องที่ส่งมอนใกล้ตัว) */
export const AREA_REFRESH_MS = 5000;
/** (G18.73) ตำแหน่งเปลี่ยนเกินเท่านี้ระหว่างรอบตัดสินใจของ AUTO (140 ms) = ห้องย้ายตัวเรา (เดินหรือพุ่งไม่ถึง) */
export const AUTO_JUMP = 600;
/** (G18.73) ห้องรับจุดเริ่มที่ห่างตัวไม่เกินนี้ (near-monsters.ts NEAR.auto.anchorMax) */
export const AUTO_ANCHOR_MAX = 2500;
/**
 * (G18.73) ห้องย้ายตัวเราระหว่าง AUTO · near = ห้องส่งเฉพาะมอนใกล้ตัว (และไม่ได้ติดตามสมาชิก):
 * ห่างจุดเริ่มเกิน AUTO_ANCHOR_MAX = ใช้ตำแหน่งใหม่เป็นจุดเริ่ม (ห้องไม่รับพื้นที่ที่ไกลตัว เครื่องจึงไม่รู้มอนในวงเดิม)
 * สวิตช์ปิด = จุดเริ่มเดิม (เครื่องรู้มอนทั้งแมพ เหมือนก่อนแก้)
 */
export function autoJump(prev: Point | undefined, me: Point, origin: Point, near: boolean): { moved: boolean; origin: Point } {
  const moved = !!prev && distance(prev, me) >= AUTO_JUMP;
  return moved && near && distance(me, origin) > AUTO_ANCHOR_MAX ? { moved, origin: { x: me.x, y: me.y } } : { moved, origin };
}
/**
 * (G18.73) ชนิดมอนที่เลือกเป็นเป้าได้ในแมพที่ไม่ใช่ทุ่งแรก: ที่เครื่องรู้ + จุดเกิดจากห้อง
 * จุดเกิดยังไม่มา (ห้องส่งเฉพาะมอนใกล้ตัว เพิ่งเข้าห้อง) = เก็บชนิดที่บันทึกไว้ด้วย ไม่ตัดทิ้งทั้งรอบล่าและค่าที่บันทึก
 */
export function huntTypes(known: Iterable<string>, sites: Iterable<string>, sitesReady: boolean, saved: unknown, valid: (id: string) => boolean): string[] {
  const ids = new Set<string>([...known, ...sites]);
  const targets = !sitesReady && saved && typeof saved === "object" ? (saved as { targets?: unknown }).targets : undefined;
  if (Array.isArray(targets)) for (const id of targets) if (typeof id === "string" && valid(id)) ids.add(id);
  return [...ids];
}

/** (G12.9) รุ่นของค่าที่บันทึกในเครื่อง · ค่าที่ไม่มีรุ่นบันทึกก่อน G12.9 */
export const AUTO_SAVE_VERSION = 9;
/** ค่าเริ่มต้นเดิมก่อน G12.9 (2 ชนิดแรก) ไม่มีใครเลือกเอง */
const OLD_DEFAULT_TARGETS = ["slime.leaf", "puffcap.sleepy"];
/** ค่าที่เขียนลงเครื่อง: ใส่รุ่นไว้ เพื่อให้ค่าที่เลือกเองหลัง G12.9 ไม่ถูกแปลงซ้ำ */
export function autoSaved(config: AutoChoice): AutoChoice & { v: number } {
  return { ...config, v: AUTO_SAVE_VERSION };
}
/** อ่านค่าจากเครื่อง (ใช้ตอนโหลดเท่านั้น): ค่าเริ่มต้นเดิม (สไลม์ + เห็ด) ที่บันทึกก่อน G12.9 ไม่มีใครเลือกเอง จึงเป็นทุกตัว */
export function autoLoad(saved: unknown, allowed: readonly string[] = FIELD_MONSTER_TYPE_IDS): AutoChoice {
  const config = autoChoice(saved, allowed);
  const old = saved && typeof saved === "object" ? saved as Record<string, unknown> : undefined;
  if (old && old.v === undefined && Array.isArray(old.targets) && old.targets.length === OLD_DEFAULT_TARGETS.length &&
      config.targets.join() === OLD_DEFAULT_TARGETS.join()) config.targets = [...allowed];
  // รุ่นก่อน 3 ค่าเริ่มต้นไม่ติ๊กสกิล: บัญชีเดิมที่สกิลว่างจึงได้ค่าเริ่มต้นใหม่ (ใช้สกิลทำดาเมจ) · รุ่น 3 ขึ้นไปที่ว่างคือเลือกเอง
  const version = old && typeof old.v === "number" ? old.v : 0;
  if (version < 3 && config.skills.length === 0) config.skills = [...AUTO_DEFAULT_SKILLS];
  // รุ่นก่อน 4 Archer และ Mage ยังเลือกสกิลใน AUTO ไม่ได้ ค่าเดิมจึงไม่มีสกิลของสองอาชีพนี้: เติมให้ติ๊กไว้ก่อน (เอาออกเองได้)
  else if (version < 4) config.skills = [...new Set([...config.skills, ...AUTO_DEFAULT_SKILLS.filter(id => !SKILL_BY_ID.has(id))])];
  // (G12.14) รุ่นก่อน 5 หน้าต่าง AUTO ของ Archer มีแค่ศรผ่าแนวกับสามศรไล่เงา และหน้าต่างอาชีพอื่นทิ้งสกิล Archer ทั้งหมด:
  // ติ๊กท่าโจมตีใหม่ครั้งเดียว · เซฟที่มีสองท่าเดิมอยู่ = Archer เลือกเองแล้ว เติมเฉพาะท่าใหม่ · ว่าง = ผู้เล่นเลือกเอง ไม่เติม
  else if (version < 5 && config.skills.length) {
    const archerChose = config.skills.some(id => ARCHER_V4_SKILLS.includes(id));
    config.skills = [...new Set([...config.skills, ...ARCHER_HUNT_SKILLS.filter(id => !archerChose || !ARCHER_V4_SKILLS.includes(id))])];
  }
  // (G2.12) รุ่นก่อน 6 ยังไม่มีสกิล Novice ใน AUTO: ติ๊กฟันฉับ โล่ผลัก ให้ครั้งเดียว (Novice เก่าที่แถบเปลี่ยนเป็นฟันฉับใช้ AUTO ต่อได้)
  if (version < 6 && config.skills.length) config.skills = [...new Set([...config.skills, ...noviceHuntSkills()])];
  // (G5.121) รุ่นก่อน 7 AUTO ไม่รู้จักสกิล Assassin เลย: ติ๊กให้ครั้งเดียว
  if (version < 7 && config.skills.length) config.skills = [...new Set([...config.skills, ...autoSkillsOf("assassin")])];
  // (G12.30) รุ่นก่อน 8 ไม่มี "ยืนอยู่กับที่": autoChoice ให้เป็นปิด พื้นที่ล่าเดิมของผู้เล่นไม่เปลี่ยน
  // (G5.128) รุ่นก่อน 9 AUTO ไม่รู้จักสกิล Cleric เลย: ติ๊กให้ครั้งเดียว (รุ่น 8 เป็นของงานโดนตีแล้วสู้กลับ)
  if (version < 9 && config.skills.length) config.skills = [...new Set([...config.skills, ...autoSkillsOf("cleric")])];
  return config;
}

/** allowed = ชนิดมอนที่เลือกเป็นเป้าได้ในแมพนั้น (ค่าเริ่ม = มอนทุ่งใบอ่อน) · ไม่เลือกเองเลย = ติ๊กทุกชนิดของแมพ */
export function autoChoice(value: unknown, allowed: readonly string[] = FIELD_MONSTER_TYPE_IDS): AutoChoice {
  const result = structuredClone(AUTO_DEFAULT);
  result.targets = [...allowed];
  if (!value || typeof value !== "object") return result;
  const input = value as Record<string, unknown>;
  for (const k of ["hp","mp","radius"] as const) {
    const n = input[k];
    if (typeof n === "number" && n % 5 === 0 && (k === "radius" ? n >= AUTO_RADIUS.min && n <= AUTO_RADIUS.max : n >= 0 && n <= 95)) result[k] = n;
  }
  for (const k of AUTO_FLAGS) {
    if (typeof input[k] === "boolean") result[k] = input[k];
  }
  if (result.hold) result.roam = result.follow = false;
  // (G12.9) ไม่จำกัดจำนวน · ค่าเก่าที่บันทึกไว้ (สูงสุด 4 ชนิด) ใช้ตามเดิม · ว่างหรือไม่มีชนิดที่รู้จัก = ทุกตัว
  if (Array.isArray(input.targets)) {
    const picked = allowed.filter(id => (input.targets as unknown[]).includes(id));
    if (picked.length) result.targets = picked;
  }
  if (Array.isArray(input.skills)) result.skills = [...new Set(input.skills.filter((id): id is string =>
    typeof id === "string" && !!skillDef(id)?.inGame && skillDef(id)?.kind !== "passive"))].slice(0,80);
  return result;
}

/**
 * สกิลที่ AUTO ใช้ได้ตามลำดับความสำคัญ · ทุกอาชีพ = สกิลบนแถบลัดที่ติ๊กไว้และเรียนแล้ว · เรียงตามช่อง (หน้า 1 แล้วหน้า 2)
 * ท่าไหนออกก่อนตัดสินที่ skill-turns.ts (G12.36 ท่าที่ไม่ได้ใช้นานสุดก่อน)
 * ระดับที่เซิร์ฟเวอร์ยังไม่ส่ง: Warrior นับเป็นยังไม่เรียน · Mage Archer ใช้ระดับเริ่มของสกิลนั้น
 */
export function huntingSkills(config: AutoChoice, slots: HotbarLayout, ranks: Record<string,number> | undefined) {
  return tickedSkills(config, slots, ranks).filter(id => (!isAutoBuff(id) || id === "soul.edge") && !(config.hold && movesCaster(id)));
}
/** (G12.23) บัฟที่ติ๊กไว้ เรียนแล้ว และอยู่บนแถบลัด เรียงตามช่อง · ไม่นับเป็นท่าตีมอน */
export function autoBuffs(config: AutoChoice, slots: HotbarLayout, ranks: Record<string,number> | undefined) {
  return tickedSkills(config, slots, ranks).filter(id => id !== "soul.edge" && isAutoBuff(id));
}
function tickedSkills(config: AutoChoice, slots: HotbarLayout, ranks: Record<string,number> | undefined) {
  // (G12.36) ตามช่องจริง หน้า 1 (1–9 แล้ว 0) แล้วหน้า 2 · Object.values เอาช่อง 0 ขึ้นก่อน
  const ids = HOTBAR_KEYS.flatMap(k => { const e = slots[k]; return e?.kind === "skill" ? [e.id] : []; });
  return [...new Set(ids)].filter(id => config.skills.includes(id) && autoSkillOk(id) && autoSkillRank(id, ranks) > 0);
}

export function canHunt(config: AutoChoice, usable: string[]): string | undefined {
  if (!config.targets.length) return "เลือกมอนสเตอร์อย่างน้อย 1 ชนิด";
  if (!config.basic && !usable.some(isHuntSkill)) return "เลือกโจมตีธรรมดาหรือสกิลทำดาเมจที่ใช้ได้";
}

/**
 * ยาที่ AUTO ใช้ · ต่ำกว่าเส้นที่ตั้ง (HP ก่อน แล้ว MP) = ใช้ 1 ขวด (คูลดาวน์และการส่งอยู่ที่ potion-control เหมือนเดิม)
 * (G6.86 แชมป์ D 23 ธ.ค.) ขนาด: ขวดเล็กสุดที่มีและฟื้นกลับถึงเส้นได้ · ไม่มีขวดไหนถึง = ขวดใหญ่สุดที่มี
 * (ทุกขนาดใช้คูลดาวน์ร่วม: ดื่มขวดเล็กตอน HP ต่ำมากเสียการฟื้นไปทั้งรอบ) · ปริมาณฟื้นอ่านจากตารางของใช้ (potions) ไม่เขียนตัวเลขเอง
 */
export function huntSupplies(
  config:AutoChoice, me:{hp:number;maxHp:number}, mp:number | undefined, maxMp:number,
  bag:Iterable<{itemTypeId:string;qty:number}>,
  potions: Readonly<Record<string, ConsumableDef>> = CONSUMABLES,
): {stop?:string; use?:string} {
  const stacks = [...bag].filter(i => i.itemTypeId !== ITEM.coin && i.qty > 0);
  // (G12.33) กระเป๋าใกล้เต็มก็ยังบอกยาที่ควรใช้: AUTO สู้ตัวที่ตีเราให้จบก่อนหยุด
  const stop = bagWeight(stacks) >= autoStopWeight(bagLimit()) ? {stop:"กระเป๋าใกล้เต็ม"} : {};
  const hpSizes: string[] = [ITEM.hpPotionS, ITEM.hpPotionM, ITEM.hpPotionL];
  // (G12.28) HP ต่ำแต่ยา HP หมด = ดูมานาต่อ (เดิมไม่กินมานาอีกเลย)
  const hp = me.hp * 100 < me.maxHp * config.hp && stacks.some(i => hpSizes.includes(i.itemTypeId));
  if (!hp && !(mp !== undefined && mp * 100 < maxMp * config.mp)) return stop;
  const items = hp ? hpSizes : [ITEM.mpPotionS, ITEM.mpPotionM, ITEM.mpPotionL];
  const amount = (id: string) => (hp ? potions[id]?.heal : potions[id]?.mp) ?? 0;
  // ที่มีในกระเป๋า เรียงจากฟื้นน้อยไปมาก (เท่ากัน = เล็ก กลาง ใหญ่ ตามเดิม)
  const owned = items.filter(id => stacks.some(i => i.itemTypeId === id)).sort((a, b) => amount(a) - amount(b));
  const now = hp ? me.hp : mp!, max = hp ? me.maxHp : maxMp, line = hp ? config.hp : config.mp;
  const use = owned.find(id => (now + amount(id)) * 100 >= max * line) ?? owned[owned.length - 1];
  // (G12.10) ยามานาหมดไม่หยุด: ตีธรรมดาต่อ หรือรอมานาถ้าปิดตีธรรมดา
  // (เจ้าของสั่ง 21 ธ.ค.) ยา HP หมดก็ไม่หยุด: ล่าต่อจนกว่าตัวละครจะล้ม (tick หยุดเองเมื่อ hp <= 0)
  return use ? {...stop, use} : stop;
}

type Mob = Point & { id: string; typeId: string; level?: number | undefined; hp: number; maxHp: number; shield?: number; shieldMax?: number; mode?: string };
type Drop = Point & { id: string; gear: boolean; left?: number };
type PlanInput = {
  /** (G12.22) ตัวเราบนจอ (นำหน้าตำแหน่งที่ห้องรู้เล็กน้อย) ใช้เลือกของที่จะเดินไปเก็บ · ไม่ส่งมา = me */
  feet?: Point | undefined;
  /** (G5.120) ระยะตีของ Assassin · ไม่ใส่ = ดาบ */
  melee?: number | undefined;
  me: Point; anchor: Point; mage: boolean; archer?: boolean; archerReach?: number; focus?: string | undefined; config: AutoChoice;
  mobs: Mob[]; drops: Drop[]; ready: {id:string; reach:number}[];
  avoid: (id:string) => boolean; clear: (p:Point) => boolean;
  /** (G12.17) เส้นตรง a→b ผ่านลำธารไหม · แมพไม่มีลำธาร = ไม่ส่งมา */
  water?: ((a:Point, b:Point) => boolean) | undefined;
  /** (G18.69) จุดเกิดมอนของแมพ · site = จุดที่กำลังเดินไปหรือยืนรอ (ไม่เปลี่ยนจุดจนกว่าจะเห็นเป้าหรือจุดนั้นเดินไปไม่ได้) */
  sites?: readonly AutoSite[]; site?: string | undefined;
  /** (G18.73) จุดนี้อยู่ในกล่องใกล้ตัวของเราไหม (มอนที่ว่างอยู่ตรงนั้นเครื่องเห็นแล้ว) · ไม่ส่งมา = ไม่รู้ */
  seen?: ((p: Point) => boolean) | undefined;
  /** (G18.73) ผู้เล่นอื่นอยู่ใกล้จุดนี้กว่าเรา (ระยะเท่ากันตัดสินด้วยรหัส) = ปล่อยให้คนนั้น · สองคนเดินอิสระจึงแยกจุดกัน */
  taken?: ((s: AutoSite) => boolean) | undefined;
  /** มอนที่ถูกตีไปแล้วนี้มีผู้เล่นอื่นกำลังสู้อยู่ด้วยไหม · ไม่ส่งมา = นับว่ามี (ข้ามทุกตัวที่ไม่เต็ม เหมือนเดิม) */
  contested?: (m:Mob) => boolean;
  /** (G6.85) Archer และ Mage: ถอยนาน ๆ ครั้งเมื่อ HP ต่ำและมอนไล่หลายตัว (auto-step-back.ts) · ไม่ส่งมา = ไม่ถอย */
  stepBack?: StepBack | undefined;
  /** (G12.20) เป้าล่าของเควสหลักที่ตามอยู่ · มีในวงและติ๊กชนิดนั้นไว้ = ตีก่อนตัวใกล้สุด · ไม่ส่งมา = เลือกตัวใกล้สุดเหมือนเดิม */
  quest?: QuestHunt | undefined;
  /** (G12.27) รอบก่อนกำลังเดินเก็บอยู่แบบไหน (HuntOrder.loot) · เริ่มเก็บแล้วเก็บต่อจนหมดแถวนั้น */
  collecting?: LootPhase | undefined;
  /** (G12.29) มอนตัวนี้กำลังตีเราอยู่ไหม (ThreatWatch) · ไม่ส่งมา = ไม่มีตัวไหน */
  threat?: ((id: string) => boolean) | undefined;
  /** (G12.33) สู้เฉพาะตัวที่ตีเรา (และตัวที่ตีค้างอยู่) ไม่หาเป้าใหม่ ไม่เก็บของ ไม่เดินกลับจุดเริ่ม · ไม่มีใครตีแล้ว = wait */
  defend?: boolean | undefined;
  /** (G12.35) กำลังจะหยุด: ไม่ตีบอสแม้ติ๊กไว้ (เดินออกจากลานก่อน logic/auto-boss.ts) */
  skipBoss?: boolean | undefined;
  /** (G12.42) บอสที่ AUTO เว้นอยู่เพราะเพิ่งทำเราล้มซ้ำ: ไม่เริ่มตีเอง ตัวที่ตีเราก่อนยังสวนกลับ */
  spare?: ((typeId: string) => boolean) | undefined;
  /** (G12.35) กลางลานของบอสตัวนี้: สู้จากในลานเท่านั้น (BOSS_STAND) */
  arena?: ((m: Mob) => Point) | undefined;
  /** (G12.35) ลานบอสที่กำลังเลี่ยง: ไม่เลือกมอน ของ หรือจุดเกิดในนั้น · ตัวที่ตีเราและเอื้อมถึงจากที่ยืนยังตีได้ */
  off?: ((p: Point) => boolean) | undefined;
};
/**
 * (G12.37 เจ้าของสั่ง 31 ธ.ค. 2026) AUTO ไม่หยุดเพราะใกล้ประตูย้ายแมพแล้ว (เดิมเฉียดครั้งเดียวก็หยุดถาวร และกดเริ่มที่ประตูแล้วดับทันที)
 * แทนด้วยสองข้อ: ไม่เดินไปหาอะไรที่อยู่ในวงประตู (ทางเดินเลี่ยงวงอยู่แล้วใน click-move.ts) และใกล้ประตูไม่ใช้ท่าที่พุ่ง
 * stand ต้องไม่น้อยกว่าขอบเผื่อของ click-move (รัศมีตัว + ringMargin) ไม่งั้นทางเดินถือว่าวงประตูเป็นที่หมาย · dash = ระยะพุ่งไกลสุดเผื่อแล้ว
 */
export const GATE_KEEP = { stand: 40, dash: 260 } as const;
export type Gate = Point & { radius: number };
export const byGate = (gates: readonly Gate[], p: Point, pad: number): boolean => gates.some(g => distance(g,p) < g.radius + pad);
/** ต้องเดินเข้าวงประตูจึงจะถึง: ข้าม · reach = ตีถึงจากที่ยืนอยู่ ไม่ต้องเดิน */
export const behindGate = (gates: readonly Gate[], me: Point, p: Point, reach = 0): boolean => byGate(gates, p, GATE_KEEP.stand) && distance(me,p) > reach;
/** ท่าที่ใช้ได้ใกล้ประตู: ตัดท่าที่พุ่ง · เหลือตีไม่ได้เลย (ปิดตีธรรมดาและติ๊กแต่ท่าพุ่ง) = ใช้ตามที่ติ๊ก ไม่ยืนนิ่ง */
export function gateSkills(skills: string[], basic: boolean): string[] {
  const still = skills.filter(id => !movesCaster(id));
  return basic || still.some(isHuntSkill) ? still : skills;
}
/** (G12.33) ค่าที่ใช้ตอนสู้ตัวที่ตีเราอย่างเดียว: ตีธรรมดาได้เสมอ · still = ไม่เดิน (ใกล้ประตูย้ายแผนที่) */
export function defendChoice(config: AutoChoice, still = false): AutoChoice {
  return { ...config, basic: true, follow: false, hold: config.hold || still };
}
/**
 * (G12.31) ค่าที่ใช้จริงในรอบที่เปิดเองเมื่อนำทางเควสถึงจุดล่า: ล่ามอนของเควสด้วยแม้ไม่ได้ติ๊ก และไม่ตามเพื่อน (นำทางเควส = เลิกติดตามแล้ว)
 * ใช้เฉพาะรอบนั้น ไม่เขียนทับค่าที่ผู้เล่นบันทึกไว้
 */
export function questChoice(config: AutoChoice, hunt: Pick<QuestHunt, "typeId" | "typeIds"> | undefined): AutoChoice {
  return hunt ? { ...config, follow: false, targets: [...new Set([...config.targets, ...(hunt.typeIds ?? [hunt.typeId])])] } : config;
}
export type HuntOrder =
  | {kind:"pickup"; id:string}
  /** loot (G12.27) = เดินไปเก็บของในโหมดตีให้หมดก่อน */
  | {kind:"approach"; id:string; point:Point; gap:number; loot?: LootPhase}
  | {kind:"attack"; target:Mob; skill?:string}
  /** (G12.23) ร่ายบัฟใส่ตัวเอง (AutoControl เลือกจาก dueBuff ไม่ได้มาจาก huntOrder) · ally (G5.128) = ผู้รับฮีล (รหัสห้อง) */
  | {kind:"buff"; skill:string; ally?:string}
  | {kind:"wait"; site?: string};
export function distance(a: Point, b: Point) { return Math.hypot(a.x-b.x, a.y-b.y); }

/** Choose an input only. The normal movement, action and pickup paths own all requests. */
export function huntOrder(input: PlanInput): HuntOrder {
  const { me, anchor, mage, config, focus, ready, clear, avoid } = input;
  const radius = config.radius * FIELD_UNITS_PER_METRE;
  // (G12.30) ยืนอยู่กับที่ไม่มีวง: ตัวที่ตีถึงจากที่ยืนเท่านั้น (inReach ด้านล่าง)
  const inside = (p: Point) => config.roam || config.hold || distance(anchor,p) <= radius;
  const nearest = (a:Point,b:Point) => distance(me,a)-distance(me,b);
  // (G12.26) Archer: เป้าใหม่เริ่มยิงที่เกือบสุดระยะของบัฟตอนนี้ เป้าที่ยิงอยู่ยิงต่อจนสุดระยะ (เดิมหัก 20 เสมอ)
  const full = input.archerReach ?? ARCHER_RANGE;
  const reach = input.archer ? full - SHOT_INSIDE : mage ? MAGE_RANGE - 20 : input.melee ?? 132;
  // (G12.17) เป้าที่สู้อยู่ (เสียเลือดหรือโล่แล้ว ยังอยู่ในระยะตี) หลุดวงไปไม่เกิน AUTO_FINISH_MARGIN
  // และวงอยู่อีกฝั่งน้ำ: ตีให้จบก่อน ไม่เดินข้ามน้ำกลับ (ข้ามแล้วเซิร์ฟเวอร์คืนเลือดเต็ม) · ฆ่าแล้วค่อยกลับวง
  const finishing = (m: Mob) => !!input.water && m.id === focus && distance(me,m) <= reach &&
    (m.hp < m.maxHp || (m.shield ?? 0) < (m.shieldMax ?? 0)) &&
    distance(anchor,m) <= radius + AUTO_FINISH_MARGIN && input.water(anchor,m);
  const feet = input.feet ?? me;
  const off = (p: Point) => !!input.off?.(p);
  const drop = input.drops.filter(d => !off(d) && inside(d) && !avoid(d.id) && (d.gear ? config.gear : config.loot)).sort((a,b) => distance(feet,a)-distance(feet,b))[0];
  if (drop && distance(feet, drop) <= CONTACT_RADIUS) return { kind:"pickup", id:drop.id };
  // (G6.85) ถอยก่อนเลือกเป้า: ถอยค้างอยู่ = เดินต่อ · ไม่งั้นดูว่าควรเริ่มถอยไหม (ในวงล่า หรือใกล้สมาชิกที่ติดตาม)
  if (input.stepBack && !config.hold) {
    const area = {anchor, radius: config.roam && !config.follow ? undefined : radius};
    const goal = input.stepBack.goal ?? stepBackPoint(me, input.mobs, area, input.stepBack);
    if (goal) return {kind:"approach", id:STEP_BACK_ID, point:goal, gap:STEP_BACK.gap};
  }
  const wounded = (m: Mob) => m.hp < m.maxHp || (m.shield ?? 0) < (m.shieldMax ?? 0);
  // (G12.29) ตัวที่กำลังตีเรา: ไม่ดูชนิดที่ติ๊กและ "ไม่แย่งมอน" · บอสทุ่งดู bossOk ด้านล่าง
  const threat = (m: Mob) => !!input.threat?.(m.id) && distance(me,m) <= THREAT_REACH && (config.roam || config.hold || distance(anchor,m) <= radius + THREAT_MARGIN);
  // (G12.26) Archer วัดจากตัวบนจอ: ตำแหน่งที่ห้องส่งมาช้ากว่า ทำให้เดินเลยเข้าไปใกล้เกินระยะบัฟ (ลูกแรกรอห้องตามมาถึงที่ฉาก rangedInput)
  const range = (m: Mob) => distance(input.archer ? feet : me,m);
  const limitOf = (m: Mob) => input.archer && m.id === focus ? full : reach;
  // Warrior: ระยะของท่าเอง · Archer และ Mage: สกิลทุกท่ายิงได้ในระยะเดียวกับการยิงธรรมดา
  // (G12.35) บอสอยู่ชิดขอบลาน: ท่าพุ่งพาไปโผล่นอกลาน ตีไม่เข้า จึงใช้ท่าอื่น
  const atEdge = (m: Mob) => { const home = isFieldBoss(m.typeId) ? input.arena?.(m) : undefined; return !!home && distance(m,home) > BOSS_STAND.dash; };
  const skillFor = (m: Mob) => (atEdge(m) ? ready.filter(s => !movesCaster(s.id)) : ready).find(s => range(m) <= (input.archer || mage ? Math.min(s.reach,limitOf(m)) : input.melee ? s.reach - 10 : Math.max(s.reach - 18,reach)));
  const inReach = (m: Mob) => ((config.basic && range(m) <= limitOf(m)) || !!skillFor(m)) && clear(m);
  // (G12.35) บอสทุ่ง: ตีเมื่อติ๊กไว้ แม้มีคนอื่นสู้อยู่ (บอสเป็นของทุกคน "ไม่แย่งมอน" ไม่นับ) · ไม่ติ๊ก = เดินออกจากลาน เว้นแต่ยืนอยู่กับที่ซึ่งเดินไม่ได้ จึงตีกลับ
  const boss = (m: Mob) => isFieldBoss(m.typeId);
  const bossOk = (m: Mob) => !boss(m) || (!input.skipBoss && (!input.spare?.(m.typeId) || threat(m)) && (config.targets.includes(m.typeId) || (config.hold && threat(m))));
  const candidates = input.mobs.filter(m => m.hp > 0 && !avoid(m.id) && (!config.hold || inReach(m)) && (!off(m) || (threat(m) && inReach(m))) && bossOk(m) &&
    (threat(m) || (input.defend ? m.id === focus && wounded(m) && distance(me,m) <= THREAT_REACH : (inside(m) || finishing(m)) && config.targets.includes(m.typeId) && (!config.fair || boss(m) || m.id === focus || !wounded(m) || !(input.contested?.(m) ?? true)))));
  const hitting = candidates.filter(threat).sort(nearest);
  // (G12.29) ลำดับ: ตัวที่ตีอยู่และเลือดลดแล้ว ตีให้จบ → (G12.35) บอสที่ติ๊กไว้ → ตัวที่กำลังตีเรา ใกล้สุดก่อน (ตีตัวหนึ่งในนั้นอยู่แล้ว ไม่สลับไปมา)
  // (บอสมาไม่กี่นาที มอนทั่วไปรุมเรื่อย ๆ: รอให้หมดก่อน = 5 นาทีได้ตีบอสครึ่งเดียว)
  // → ตัวที่เล็งไว้เดิม → (G12.20) มอนที่นับให้เควส (ในวงและชนิดที่ติ๊ก) → ตัวใกล้สุดเหมือนเดิม
  const held = candidates.find(m => m.id === focus);
  const mob = (held && (wounded(held) || threat(held)) ? held : candidates.filter(boss).sort(nearest)[0] ?? hitting[0]) ?? held ??
    candidates.filter(m => questCounts(input.quest, m)).sort(nearest)[0] ?? candidates.sort(nearest)[0];
  // (G6.85) พักหลังถอยและยังมีมอนไล่อยู่: ไม่เดินไปเก็บของ (ยิงต่อก่อน) · ของในระยะเก็บด้านบนยังเก็บได้
  // (G12.29) มีตัวตีเราอยู่: ไม่เดินไปเก็บของเช่นกัน · (G12.30) ยืนอยู่กับที่ก็ไม่เดินเก็บ
  const calm = !hitting.length && !config.hold;
  if (calm && config.lootAfter) {
    // (G12.27) ตีมอนที่ AUTO ตีได้และอยู่ใกล้ให้หมดก่อน แล้วเดินเก็บรวดเดียว · ตัวที่กำลังตีอยู่ตีให้จบเสมอ
    const wanted = input.drops.filter(d => !off(d) && inside(d) && !avoid(d.id) && (d.gear ? config.gear : config.loot) && distance(me,d) < LOOT_AFTER.reach);
    const fight = candidates.some(m => distance(me,m) <= LOOT_AFTER.near);
    const phase = !mob || mob.id !== focus ? lootPhase(input.collecting, fight, wanted) : undefined;
    if (phase && !lootHeld(me, input.mobs, input.stepBack)) {
      // ของใกล้หายก่อน แล้วชิ้นใกล้เท้าสุด
      const urgent = wanted.filter(d => (d.left ?? Infinity) <= LOOT_AFTER.hurryMs);
      const next = (urgent.length ? urgent : wanted).sort((a,b) => distance(feet,a)-distance(feet,b))[0]!;
      return {kind:"approach",id:next.id,point:next,gap:CONTACT_RADIUS * .6,loot:phase};
    }
  }
  else if (calm && drop && (!mob || mob.id !== focus) && distance(me,drop) < (input.archer ? Math.max(500,full) : 500) && !lootHeld(me, input.mobs, input.stepBack))
    return {kind:"approach",id:drop.id, point:drop,gap:CONTACT_RADIUS * .6};
  if (!mob) {
    if (config.hold || input.defend) return {kind:"wait"};
    // (G18.69) เดินอิสระ (ไม่ได้ติดตามสมาชิก) แล้วไม่เห็นเป้า: ไปจุดเกิดของชนิดที่ติ๊กไว้ที่ใกล้สุด แล้วยืนรอที่นั่น
    // แบบรัศมีไม่ออกนอกวง (ห้องส่งมอนทั้งวงให้อยู่แล้ว) · ติดตามสมาชิกอยู่กับสมาชิกก่อน · จุดที่เดินไปไม่ได้ = avoid
    if (config.roam && !config.follow && input.sites?.length) {
      const ok = (s: AutoSite) => config.targets.includes(s.typeId) && !avoid(s.id) && !off(s);
      // (G18.73) จุดที่ว่าง (ไม่มีใครใกล้กว่าเรา) และอยู่นอกกล่องของเรามาก่อน: จุดในกล่องที่มีมอนว่างเราเห็นอยู่แล้ว
      const free = (s: AutoSite) => ok(s) && !input.taken?.(s);
      const unseen = (s: AutoSite) => !input.seen?.(s);
      const pick = (f: (s: AutoSite) => boolean) => input.sites!.filter(f).sort(nearest)[0];
      // ทุกจุดมีคนดูแลหรือข้ามไว้: ยืนรอที่เดิม (ไม่เดินตามไปจุดของคนอื่น) จนมีจุดว่างหรือมอนเดินเข้ามา
      const site = input.sites.find(s => s.id === input.site && free(s)) ?? pick(s => free(s) && unseen(s)) ?? pick(free);
      if (site) return distance(me,site) > SITE_WAIT ? {kind:"approach",id:site.id,point:site,gap:SITE_GAP} : {kind:"wait",site:site.id};
    }
    if (!config.roam && config.back && distance(me,anchor) > 55) return {kind:"approach",id:"home",point:anchor,gap:30};
    return {kind:"wait"};
  }
  const inward = boss(mob) && !config.hold && !input.spare?.(mob.typeId) && input.arena && !avoid(BOSS_IN_ID) ? backInside(me, input.arena(mob)) : undefined;
  if (inward) return {kind:"approach",id:BOSS_IN_ID,point:inward,gap:20};
  const open = clear(mob);
  if (open) {
    const skill = skillFor(mob);
    if (skill) return {kind:"attack",target:mob,skill:skill.id};
  }
  if (range(mob) <= limitOf(mob) && open) return config.basic ? {kind:"attack",target:mob} : {kind:"wait"};
  if (config.hold) return {kind:"wait"};
  return {kind:"approach",id:mob.id,point:mob,gap:open ? (input.archer ? reach - STOP_INSIDE : reach * .78) : 24};
}
