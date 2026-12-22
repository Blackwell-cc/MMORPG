// (แชมป์ G10.60 · 23 ธ.ค. 2026) ป้ายจุดหมายเควสหลักไม่ทับตัว NPC
// เดิมป้ายวาดเหนือจุดหมาย 36 พิกเซลเสมอ จุดของมีนาจึงได้ป้ายชื่อซ้ำทับกลางตัว (เห็นทุกครั้งหลังจบบทสอน)
// จุดหมายที่ยืนตรง NPC ที่มีป้ายชื่อในฉาก: ป้ายที่ซ้ำชื่อ NPC ไม่วาด ใช้ ! / ? เหนือป้ายชื่อแทน (หน้าตาเดียวกับบทสอน G10.19)
// ป้ายที่บอกสิ่งอื่น (เช่น "ต้นฉบับรายงาน") ยกขึ้นเหนือป้ายชื่อและเครื่องหมาย · จุดที่ไม่มี NPC หรือ NPC ไม่มีป้าย คงที่เดิม
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import type { QuestMarkKind } from "./tutorial.ts";

/** จุดหมายห่างจากเท้า NPC ไม่เกินนี้ถือว่ายืนตรงตัว NPC (พิกเซลโลก) */
export const ON_NPC = 24;
/** ป้ายของจุดหมายที่ไม่มี NPC: เหนือจุดเท่าเดิม (พิกเซลโลก) */
export const MARKER_LIFT = 36;
/** ช่องว่างใต้ป้ายจุดหมายถึงขอบบนของป้ายชื่อหรือ ! / ? (พิกเซลโลก) */
export const ABOVE_PLATE = 6;

export interface MarkerNpc {
  readonly id: string;
  readonly mapId: string;
  readonly x: number;
  readonly y: number;
  /** ชื่อบนป้าย "ชื่อ · หน้าที่" */
  readonly name: string;
}

export interface MainQuestMarker {
  /** ! (รับได้) / ? (อย่างอื่น) เหนือป้ายชื่อ NPC · คลิกแล้วเหมือนกดคุยเควสหลัก */
  mark?: { npcId: string; kind: QuestMarkKind };
  /** ป้ายข้อความ จุดยึดกลางล่าง · undefined = ไม่วาด */
  text?: { x: number; y: number; label: string };
}

const head = (label: string): string => label.split(" · ")[0]!.trim();

/**
 * @param accept เควสหลักรอรับอยู่ (! ทอง) · false = ส่ง/ตรวจ (? เขียว)
 * @param plateTop ขอบบนของป้ายชื่อ NPC รวม ! / ? ในพิกัดโลก · undefined = NPC นี้ไม่มีป้าย
 */
export function mainQuestMarker(
  point: MainQuestPoint,
  npcs: readonly MarkerNpc[],
  accept: boolean,
  plateTop: (npcId: string) => number | undefined,
): MainQuestMarker {
  const plain = { x: point.x, y: point.y - MARKER_LIFT, label: point.label };
  const npc = npcs.find((n) => n.mapId === point.mapId && Math.hypot(n.x - point.x, n.y - point.y) <= ON_NPC);
  if (!npc) return { text: plain };
  const mark = { npcId: npc.id, kind: (accept ? "accept" : "report") as QuestMarkKind };
  const top = plateTop(npc.id);
  if (top === undefined) return { mark, text: plain };
  if (head(point.label) === head(npc.name)) return { mark };
  return { mark, text: { x: point.x, y: top - ABOVE_PLATE, label: point.label } };
}
