// (G10.62 แชมป์) จบเควสหลักตอนสุดท้ายแล้ว กล่องเควสบอกเป้าถัดไปแทนคำว่า "สำเร็จแล้ว"
// Novice ต่ำกว่า Lv 10 = ล่าให้ถึง Lv 10 · Novice Lv 10 = เลือกอาชีพ (C) · มีอาชีพแล้ว = แมพที่มอนเลเวลพอดีตัว
// ไคลเอนต์ล้วน ไม่บันทึกอะไร · จุดหมายใช้จุดเกิดมอนและจุดเกิดของแมพที่มีอยู่แล้ว
// (G10.68 แชมป์ 25 ธ.ค.) กล่องบอกครบในครั้งเดียว (about) และตัวเลขอยู่ในแถวล่าง (parts)
import { MAIN_QUEST_SITES, type MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { MEADOW_QUEST_SITE_AT } from "@upclass/shared/data/meadow-packs.ts";
import { AMBER_TYPES, CAMP_TYPES, FOREST_TYPES, MILL_TYPES, STAIRS_TYPES, TOWER_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { layoutForMap, roomForMap } from "@upclass/shared/data/world.ts";
import { FIRST_MAP } from "@upclass/shared";
import type { QuestLine, QuestPart } from "../view/renderer.ts";
import { calmRoute } from "./calm-route.ts";
import { mapLevels } from "./map-levels.ts";
import { CLASS_PATH_ABOUT } from "./class-path-control.ts";
import { CLASS_CHOICE_LEVEL } from "./novice-choice.ts";

export type NextGoal = { line: QuestLine; target?: MainQuestPoint; openCharacter?: true };
/** (G10.68) รหัสกล่อง "ก้าวต่อไป · เลือกอาชีพ" (ฉากซ่อนเมื่อกล่องเลือกเส้นทางอาชีพขึ้นอยู่แล้ว) */
export const NEXT_CHOOSE_CLASS = "next:choose-class";

/** แมพที่มีมอน กับช่วงเลเวลของมอนในแมพ (ทุ่งใบอ่อนจากจุดเกิดตามเลเวล แมพป่าจากชนิดของ Codex) */
export type FarmMap = { mapId: string; min: number; max: number };
const span = (raw: (number | undefined)[]) => { const levels = raw.filter((n): n is number => typeof n === "number"); return { min: Math.min(...levels), max: Math.max(...levels) }; };
const farm = (mapId: string, levels: (number | undefined)[]): FarmMap => ({ mapId, ...span(levels) });
/** จุดเกิดของแมพ อ่านตอนใช้: ไม่ import ผังตรง ๆ ผังแมพที่ปิดสวิตช์จะได้ไม่ติดไปกับไฟล์เกม (bundle-locked-maps.test.ts) */
const spawnOf = (mapId: string): { x: number; y: number } => { const s = layoutForMap(mapId)?.spawn; return { x: s?.x ?? FIRST_MAP.width / 2, y: s?.y ?? FIRST_MAP.height / 2 }; };
export const FARM_MAPS: readonly FarmMap[] = [
  farm(FIRST_MAP.id, MAIN_QUEST_SITES.map(s => s.level)),
  farm("hollowwood-01", FOREST_TYPES.map(t => t.level)),
  farm("forest-stairs-01", STAIRS_TYPES.map(t => t.level)),
  farm("watchtower-01", TOWER_TYPES.map(t => t.level)),
  farm("caravan-camp-01", CAMP_TYPES.map(t => t.level)),
  farm("windmill-bluff-01", MILL_TYPES.map(t => t.level)),
  farm("amber-root-01", AMBER_TYPES.map(t => t.level)),
];

/** จุดเกิดในทุ่งใบอ่อนที่มอนเลเวลเท่าเรา (ได้ EXP เต็ม ไม่แรงเกินตัว) · ไม่มีเท่ากัน = ตัวที่สูงสุดที่ไม่เกินเรา */
export function meadowSpot(level: number): { id: string; key: string; level: number; x: number; y: number } | undefined {
  const ok = MAIN_QUEST_SITES.filter(s => s.level <= level);
  const best = Math.max(...ok.map(s => s.level));
  const site = ok.find(s => s.level === best) ?? MAIN_QUEST_SITES[0];
  // (G6.92) จุดเควสย้ายเข้ากลุ่มแล้ว: ตำแหน่งที่มอนอยู่จริง
  return site && { ...site, ...MEADOW_QUEST_SITE_AT[site.id] };
}

/** แมพที่เปิดอยู่และมีมอนเลเวลครอบเรา · หลายแมพ = แมพที่มอนเริ่มสูงสุด (แมพใหม่กว่า) · ไม่มี = แมพที่ใกล้เลเวลที่สุด */
export function farmFor(level: number, open: (mapId: string) => boolean = id => !!roomForMap(id)): FarmMap | undefined {
  const maps = FARM_MAPS.filter(m => open(m.mapId));
  const fit = maps.filter(m => m.min <= level && level <= m.max).sort((a, b) => b.min - a.min)[0];
  if (fit) return fit;
  const gap = (m: FarmMap) => level < m.min ? m.min - level : level - m.max;
  return [...maps].sort((a, b) => gap(a) - gap(b))[0];
}

/** แมพถัดไปที่ต้องผ่านจาก here ไป to (ผ่านประตูที่เปิดสองทาง) · อยู่แมพนั้นแล้วหรือไปไม่ได้ = undefined
 *  (G9.114) ประตูเท่ากันหลายทาง = ทางที่มอนเลเวลต่ำกว่า */
export function nextHop(here: string, to: string, links: (mapId: string) => readonly (string | null)[] = id =>
  roomForMap(id) ? (layoutForMap(id)?.links ?? []).map(l => l.to) : []): string | undefined {
  return calmRoute(here, to, at => links(at).filter((next): next is string => !!next && links(next).includes(at)), id => mapLevels(id)?.[1] ?? 0)[1];
}

/** จุดล่าในทุ่งที่มอนเลเวลพอดีตัว (ป้ายบนแผนที่บอกเลเวล) */
function meadowTarget(level: number): MainQuestPoint | undefined {
  const spot = meadowSpot(level);
  return spot && { id: "next:" + spot.id, mapId: FIRST_MAP.id, x: spot.x, y: spot.y, label: `จุดล่า Lv ${spot.level}` };
}

const line = (key: string, objective: string, progress: number, goal: number, about: string, parts: QuestPart[] = []): QuestLine =>
  ({ questId: "next:" + key, title: "ก้าวต่อไป", objective, progress, goal, completed: false, about, ...(parts.length ? { parts } : {}) });

/** (G10.68) ข้อความกรอบของเป้าถัดไป */
export const NEXT_ABOUT = {
  level: `ล่ามอนในทุ่งใบอ่อนให้ถึง Lv ${CLASS_CHOICE_LEVEL} แล้วไปหาครูนาเดียที่ลานฝึกเพื่อเลือกอาชีพแรก`,
  choose: CLASS_PATH_ABOUT,
  farm: (map: string, min: number, max: number) => `ไปล่ามอนที่${map} (Lv ${min}–${max}) เหมาะกับเลเวลตอนนี้ เก็บ EXP ให้เก่งขึ้น`,
  story: (map: string, title: string, level: number) => `ล่ามอนที่${map} หรือทำเควสแมพในสมุดเควส ถึง Lv ${level} แล้วรับเควสหลัก "${title}" ได้ที่หน้ากิลด์`,
  near: "ล่ามอนที่เลเวลใกล้ตัว เก็บ EXP ให้เก่งขึ้น",
} as const;

/** เป้าถัดไปหลังเควสหลักตอนสุดท้าย */
export function nextGoal(input: { novice: boolean; level: number; mapName: (mapId: string) => string; open?: (mapId: string) => boolean; story?: { title: string; level: number } }): NextGoal {
  const { novice, level, mapName, story } = input;
  if (novice && level < CLASS_CHOICE_LEVEL) {
    const result: NextGoal = { line: line("novice-level", `ล่ามอนในทุ่งให้ถึง Lv ${CLASS_CHOICE_LEVEL}`, level, CLASS_CHOICE_LEVEL, NEXT_ABOUT.level,
      [{ label: "Lv", progress: level, goal: CLASS_CHOICE_LEVEL, done: false, now: true }]) };
    const target = meadowTarget(level);
    if (target) result.target = target;
    return result;
  }
  if (novice) return { line: line("choose-class", "ไปคุยกับครูนาเดียที่ลานฝึกในเมือง", 0, 1, NEXT_ABOUT.choose, [{ label: "เลือกอาชีพ", done: false, now: true }]), openCharacter: true };
  const map = farmFor(level, input.open);
  if (!map) return { line: line("farm", "ล่ามอนที่เลเวลใกล้ตัวเพื่อเก็บเลเวล", 0, 1, NEXT_ABOUT.near) };
  const place = mapName(map.mapId);
  // (G10.86) เควสหลักตอนต่อไปรอเลเวล: บอกเลเวลกับชื่อตอน แล้วพาไปแมพที่เหมาะ
  const wait = story && level < story.level ? story : undefined;
  return {
    line: wait ? line("story-level", `ล่ามอนให้ถึง Lv ${wait.level} แล้วรับเควสหลักต่อ`, level, wait.level, NEXT_ABOUT.story(place, wait.title, wait.level),
      [{ label: "Lv", progress: level, goal: wait.level, done: false, now: true }]) : line("farm:" + map.mapId, `ไปล่าที่${mapName(map.mapId)} (มอน Lv ${map.min}–${map.max})`, 0, 1, NEXT_ABOUT.farm(mapName(map.mapId), map.min, map.max)),
    target: (map.mapId === FIRST_MAP.id ? meadowTarget(level) : undefined) ?? { id: "next:" + map.mapId, mapId: map.mapId, ...spawnOf(map.mapId), label: mapName(map.mapId) },
  };
}
