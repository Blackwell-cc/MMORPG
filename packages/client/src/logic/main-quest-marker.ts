// (แชมป์ G10.60 · 23 ธ.ค. 2026) เครื่องหมายจุดหมายเควสหลัก
// (แชมป์ G10.64 · 25 ธ.ค. 2026) เลิกป้ายข้อความลอยทั้งหมด: เจ้าของเจอป้าย "ไค" "ลูน่า" ในเมืองและ "เห็ดปุ๊กปิ๊ก Lv2–3" กลางทุ่ง
// ลอยบนพื้นโดยไม่มีคน · จุดคุยทุกจุดเป็นคนที่ยืนอยู่จริง (npcs.ts) จึงใช้ ! / ? เหนือป้ายชื่อของคนนั้นอย่างเดียว
// จุดที่ไม่ใช่คน (ป้ายไม้ในทุ่ง ทางอ้อม ที่ล่ามอน) ไม่มีป้ายลอย: ใช้ปุ่มนำทาง กรอบเควส และแผนที่ย่อแทน
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import type { QuestMarkKind } from "./tutorial.ts";

/** จุดหมายห่างจากเท้า NPC ไม่เกินนี้ถือว่ายืนตรงตัว NPC (พิกเซลโลก) */
export const ON_NPC = 24;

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
}

/** NPC ที่ยืนตรงจุดหมายนี้ · undefined = จุดหมายไม่ใช่คน */
export function questPointNpc(point: MainQuestPoint, npcs: readonly MarkerNpc[]): string | undefined {
  return npcs.find((n) => n.mapId === point.mapId && Math.hypot(n.x - point.x, n.y - point.y) <= ON_NPC)?.id;
}

/** @param accept เควสหลักรอรับอยู่ (! ทอง) · false = ส่ง/ตรวจ (? เขียว) */
export function mainQuestMarker(point: MainQuestPoint, npcs: readonly MarkerNpc[], accept: boolean): MainQuestMarker {
  const npcId = questPointNpc(point, npcs);
  return npcId ? { mark: { npcId, kind: accept ? "accept" : "report" } } : {};
}
