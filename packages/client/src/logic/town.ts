import { marketDistance, WORLD_MARKET_NPC, WORLD_MARKET_ANCHOR, WORLD_MARKET_HEIGHT, WORLD_MARKET_WIDTH } from "@upclass/shared/data/world-market-site.ts";
// ตรรกะเมืองฝั่งผู้เล่น (ไม่มีภาพ ทดสอบได้) · เจ้าของไฟล์: ลูกทีม ค (12 ธันวาคม 2026 ฉากลานกิลด์ v68)
// - เลือก NPC ที่กด E แล้วจะคุย (ใกล้ที่สุดในระยะคุย) และ NPC ที่ถูกคลิก
// - แปลงความคืบหน้าภารกิจจากเซิร์ฟเวอร์เป็นบรรทัดในตัวติดตาม
// ทุกอย่างที่นี่เป็นแค่ "จะขออะไร" เซิร์ฟเวอร์ตรวจระยะ ชนิด NPC และนับภารกิจเอง

import type { QuestRecord } from "@upclass/shared";
import { propDefsOf, type MapLayout } from "@upclass/shared/data/maps.ts";
import { npcsOnMap, TALK_RANGE, type NpcDef } from "@upclass/shared/data/npcs.ts";
import { QUESTS, type QuestDef } from "@upclass/shared/data/quests.ts";
import { ROOM_TOWN, roomForMap } from "@upclass/shared/data/world.ts";

export interface Point {
  x: number;
  y: number;
}

/** แมพนี้เป็นเมือง (ห้อง town) ไม่มีการต่อสู้ ไม่มีของบนพื้น */
export function isTownMap(mapId: string): boolean {
  return roomForMap(mapId) === ROOM_TOWN;
}

/** NPC ของแมพนี้ (ข้อมูลกลาง ไม่อยู่ในสถานะห้อง) */
export function townNpcs(mapId: string): NpcDef[] {
  return npcsOnMap(mapId);
}

export const interactive = (n: NpcDef): boolean => n.role === "talk" || n.role === "board";

/**
 * ระยะที่ฝั่งเกมถือว่า "คุยได้" สั้นกว่าระยะของเซิร์ฟเวอร์เล็กน้อย
 * ตำแหน่งที่ทายไว้ของเราอาจนำตำแหน่งบนเซิร์ฟเวอร์อยู่ไม่กี่พิกเซล จะได้ไม่กดแล้วโดนปฏิเสธว่าไกลเกิน
 */
export const TALK_RANGE_CLIENT = TALK_RANGE - 12;

/** NPC ที่โต้ตอบได้ที่ใกล้ตัวเราที่สุดภายในระยะ ไม่มี = undefined */
export function nearestInteractable(npcs: readonly NpcDef[], me: Point | undefined, range = TALK_RANGE_CLIENT): NpcDef | undefined {
  if (!me) return undefined;
  let best: NpcDef | undefined;
  let bestD = Infinity;
  for (const n of npcs) {
    if (!interactive(n)) continue;
    const d = n.id===WORLD_MARKET_NPC ? marketDistance(me) : Math.hypot(n.x - me.x, n.y - me.y);
    if (d <= range && d < bestD) {
      best = n;
      bestD = d;
    }
  }
  return best;
}

export function withinTalkRange(n: Point, me: Point | undefined, range = TALK_RANGE_CLIENT): boolean {
  return me !== undefined && ("id" in n && n.id===WORLD_MARKET_NPC ? marketDistance(me) : Math.hypot(n.x - me.x, n.y - me.y)) <= range;
}

export interface ClickBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** ความสูงคนในเมือง (v69 manifest.cast worldHeight) ใช้เป็นกรอบคลิกของ NPC */
export const NPC_CLICK_HEIGHT = 125;
const NPC_CLICK_HALF_WIDTH = 42;

/**
 * กรอบคลิกของ NPC ในพิกัดโลก
 * - คน: กล่องรอบตัวจากเท้าขึ้นไปเท่าความสูงตัว
 * - กระดาน: กว้างเท่าขอบชนของชิ้นกระดานในผัง (v69: ของประกอบ board) สูงจากขอบล่างขึ้นไปถึงยอดภาพ (height ของชิ้น)
 *   และป้ายชื่อเหนือภาพ (เผื่อ 50) · ไม่มีผังใช้กล่องเหนือโคน
 */
export function clickBox(n: NpcDef, layout: MapLayout | undefined): ClickBox {
  if(n.id===WORLD_MARKET_NPC)return {x0:WORLD_MARKET_ANCHOR.x-WORLD_MARKET_WIDTH/2,y0:WORLD_MARKET_ANCHOR.y-WORLD_MARKET_HEIGHT-25,x1:WORLD_MARKET_ANCHOR.x+WORLD_MARKET_WIDTH/2,y1:WORLD_MARKET_ANCHOR.y+8};
  if (n.role === "board") {
    const placed = layout?.props.find((p) => (p.id === "board" || p.id === `town.${n.id}`) && Math.hypot(p.x - n.x, p.y - n.y) < 200);
    const rect = placed && layout ? propDefsOf(layout)[placed.id]?.colliders.find((c) => c.shape === "rect") : undefined;
    if (placed && layout && rect && rect.shape === "rect") {
      const cx = placed.x + rect.dx;
      const cy = placed.y + rect.dy;
      // ขอบชน v69 เป็นแถบบางที่โคน (30) ภาพสูง 181: คลิกตรงไหนของภาพหรือป้ายชื่อเหนือภาพก็เปิดได้
      const height = propDefsOf(layout)[placed.id]?.height ?? 0;
      return { x0: cx - rect.w / 2, y0: Math.min(cy - rect.h / 2 - 70, placed.y - height - 50), x1: cx + rect.w / 2, y1: cy + rect.h / 2 };
    }
    return { x0: n.x - 100, y0: n.y - 250, x1: n.x + 100, y1: n.y };
  }
  return { x0: n.x - NPC_CLICK_HALF_WIDTH, y0: n.y - NPC_CLICK_HEIGHT, x1: n.x + NPC_CLICK_HALF_WIDTH, y1: n.y + 8 };
}

/** NPC ที่โต้ตอบได้ที่อยู่ใต้ตำแหน่งที่คลิก (พิกัดโลก) ซ้อนกันเลือกตัวที่เท้าอยู่ล่างสุด (วาดอยู่หน้าสุด) */
export function npcAt(npcs: readonly NpcDef[], p: Point, layout: MapLayout | undefined): NpcDef | undefined {
  let best: NpcDef | undefined;
  for (const n of npcs) {
    if (!interactive(n)) continue;
    const b = clickBox(n, layout);
    if (p.x < b.x0 || p.x > b.x1 || p.y < b.y0 || p.y > b.y1) continue;
    if (!best || n.y > best.y) best = n;
  }
  return best;
}

/** บรรทัดในตัวติดตามภารกิจ เรียงตาม QUESTS ภารกิจที่เซิร์ฟเวอร์ยังไม่ส่งมาแสดง 0/goal */
export interface TrackerLine {
  questId: string;
  title: string;
  objective: string;
  progress: number;
  goal: number;
  completed: boolean;
}

export function questLines(records: readonly QuestRecord[], defs: readonly QuestDef[] = QUESTS): TrackerLine[] {
  const byId = new Map(records.map((r) => [r.questId, r]));
  return defs.map((q) => {
    const r = byId.get(q.id);
    const goal = r?.goal ?? q.goal;
    const progress = Math.max(0, Math.min(goal, r?.progress ?? 0));
    return { questId: q.id, title: q.title, objective: q.objective, progress, goal, completed: r?.completed ?? false };
  });
}

/** ภารกิจที่เพิ่งสำเร็จระหว่างสองชุด (ใช้แจ้งเตือนครั้งเดียว) */
export function newlyCompleted(before: readonly TrackerLine[], after: readonly TrackerLine[]): TrackerLine[] {
  const was = new Map(before.map((l) => [l.questId, l.completed]));
  return after.filter((l) => l.completed && was.get(l.questId) === false);
}
