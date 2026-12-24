// (G10.62 แชมป์) จบเควสหลักตอนสุดท้ายแล้ว กล่องเควสบอกเป้าถัดไปแทนคำว่า "สำเร็จแล้ว"
// Novice ต่ำกว่า Lv 10 = ล่าให้ถึง Lv 10 · Novice Lv 10 = เลือกอาชีพ (C) · มีอาชีพแล้ว = แมพที่มอนเลเวลพอดีตัว
// ไคลเอนต์ล้วน ไม่บันทึกอะไร · จุดหมายใช้จุดเกิดมอนและจุดเกิดของแมพที่มีอยู่แล้ว
import { MAIN_QUEST_SITES, type MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { AMBER_TYPES, CAMP_TYPES, FOREST_TYPES, MILL_TYPES, STAIRS_TYPES, TOWER_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { AMBER_ROOT, CARAVAN_CAMP, FOREST_STAIRS, HOLLOWWOOD_01, WATCHTOWER, WINDMILL_BLUFF } from "@upclass/shared/data/maps.ts";
import { layoutForMap, roomForMap } from "@upclass/shared/data/world.ts";
import { FIRST_MAP } from "@upclass/shared";
import type { QuestLine } from "../view/renderer.ts";
import { CLASS_CHOICE_LEVEL } from "./novice-choice.ts";

export type NextGoal = { line: QuestLine; target?: MainQuestPoint; openCharacter?: true };

/** แมพที่มีมอน กับช่วงเลเวลของมอนในแมพ (ทุ่งใบอ่อนจากจุดเกิดตามเลเวล แมพป่าจากชนิดของ Codex) */
export type FarmMap = { mapId: string; min: number; max: number; x: number; y: number };
const span = (raw: (number | undefined)[]) => { const levels = raw.filter((n): n is number => typeof n === "number"); return { min: Math.min(...levels), max: Math.max(...levels) }; };
const farm = (layout: { id: string; spawn: { x: number; y: number } }, levels: (number | undefined)[]): FarmMap =>
  ({ mapId: layout.id, ...span(levels), x: layout.spawn.x, y: layout.spawn.y });
export const FARM_MAPS: readonly FarmMap[] = [
  farm({ id: FIRST_MAP.id, spawn: layoutForMap(FIRST_MAP.id)?.spawn ?? { x: FIRST_MAP.width / 2, y: FIRST_MAP.height / 2 } }, MAIN_QUEST_SITES.map(s => s.level)),
  farm(HOLLOWWOOD_01, FOREST_TYPES.map(t => t.level)),
  farm(FOREST_STAIRS, STAIRS_TYPES.map(t => t.level)),
  farm(WATCHTOWER, TOWER_TYPES.map(t => t.level)),
  farm(CARAVAN_CAMP, CAMP_TYPES.map(t => t.level)),
  farm(WINDMILL_BLUFF, MILL_TYPES.map(t => t.level)),
  farm(AMBER_ROOT, AMBER_TYPES.map(t => t.level)),
];

/** จุดเกิดในทุ่งใบอ่อนที่มอนเลเวลเท่าเรา (ได้ EXP เต็ม ไม่แรงเกินตัว) · ไม่มีเท่ากัน = ตัวที่สูงสุดที่ไม่เกินเรา */
export function meadowSpot(level: number): (typeof MAIN_QUEST_SITES)[number] | undefined {
  const ok = MAIN_QUEST_SITES.filter(s => s.level <= level);
  const best = Math.max(...ok.map(s => s.level));
  return ok.find(s => s.level === best) ?? MAIN_QUEST_SITES[0];
}

/** แมพที่เปิดอยู่และมีมอนเลเวลครอบเรา · หลายแมพ = แมพที่มอนเริ่มสูงสุด (แมพใหม่กว่า) · ไม่มี = แมพที่ใกล้เลเวลที่สุด */
export function farmFor(level: number, open: (mapId: string) => boolean = id => !!roomForMap(id)): FarmMap | undefined {
  const maps = FARM_MAPS.filter(m => open(m.mapId));
  const fit = maps.filter(m => m.min <= level && level <= m.max).sort((a, b) => b.min - a.min)[0];
  if (fit) return fit;
  const gap = (m: FarmMap) => level < m.min ? m.min - level : level - m.max;
  return [...maps].sort((a, b) => gap(a) - gap(b))[0];
}

/** แมพถัดไปที่ต้องผ่านจาก here ไป to (ผ่านประตูที่เปิดสองทาง) · อยู่แมพนั้นแล้วหรือไปไม่ได้ = undefined */
export function nextHop(here: string, to: string, links: (mapId: string) => readonly (string | null)[] = id =>
  roomForMap(id) ? (layoutForMap(id)?.links ?? []).map(l => l.to) : []): string | undefined {
  if (here === to) return undefined;
  const back = new Map<string, string>([[here, here]]);
  const queue = [here];
  while (queue.length) {
    const at = queue.shift()!;
    for (const next of links(at)) {
      if (!next || back.has(next) || !links(next).includes(at)) continue;
      back.set(next, at);
      if (next === to) {
        let step = next;
        while (back.get(step) !== here) step = back.get(step)!;
        return step;
      }
      queue.push(next);
    }
  }
  return undefined;
}

/** จุดล่าในทุ่งที่มอนเลเวลพอดีตัว (ป้ายบนแผนที่บอกเลเวล) */
function meadowTarget(level: number): MainQuestPoint | undefined {
  const spot = meadowSpot(level);
  return spot && { id: "next:" + spot.id, mapId: FIRST_MAP.id, x: spot.x, y: spot.y, label: `จุดล่า Lv ${spot.level}` };
}

const line = (key: string, objective: string, progress: number, goal: number): QuestLine =>
  ({ questId: "next:" + key, title: "ก้าวต่อไป", objective, progress, goal, completed: false });

/** เป้าถัดไปหลังเควสหลักตอนสุดท้าย */
export function nextGoal(input: { novice: boolean; level: number; mapName: (mapId: string) => string; open?: (mapId: string) => boolean }): NextGoal {
  const { novice, level, mapName } = input;
  if (novice && level < CLASS_CHOICE_LEVEL) {
    const result: NextGoal = { line: line("novice-level", `ล่ามอนในทุ่งให้ถึง Lv ${CLASS_CHOICE_LEVEL}`, level, CLASS_CHOICE_LEVEL) };
    const target = meadowTarget(level);
    if (target) result.target = target;
    return result;
  }
  if (novice) return { line: line("choose-class", "กด C แล้วกดปุ่ม “เลือกอาชีพ”", 0, 1), openCharacter: true };
  const map = farmFor(level, input.open);
  if (!map) return { line: line("farm", "ล่ามอนที่เลเวลใกล้ตัวเพื่อเก็บเลเวล", 0, 1) };
  return {
    line: line("farm:" + map.mapId, `ไปล่าที่${mapName(map.mapId)} (มอน Lv ${map.min}–${map.max})`, 0, 1),
    target: (map.mapId === FIRST_MAP.id ? meadowTarget(level) : undefined) ?? { id: "next:" + map.mapId, mapId: map.mapId, x: map.x, y: map.y, label: mapName(map.mapId) },
  };
}
