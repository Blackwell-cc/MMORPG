// หน้าต่างสกิลแบบ B (G4.6 · แชมป์ 15 ธ.ค. 2026) · ผังตาม previews/skills/design/outputs/v47-skill-layout-B-lv5.png
// ภาพต้นฉบับเรนเดอร์ที่ 1800 × 1080 · หน่วยผัง 1440 × 810 = พิกเซลในภาพ × 0.8 (README ของ Codex)
// V47 แบบ B ครบ 16 ช่อง ตำแหน่งเว้นพื้นที่ใต้ชื่อให้ป้ายประเภท
// ระดับ แต้ม และเงื่อนไขมาจาก S2C.growth เท่านั้น · ที่นี่แค่ตัดสินว่าปุ่มอัปกดได้ไหม ด้วยกติกาเดียวกับ decideLearn

import { SKILL_BY_ID, SKILLS, type SkillDef, type SkillKind } from "@upclass/shared/data/growth.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import type { NoviceLineId } from "./novice-tree.ts";

export type SkillLineId = "blade" | "shield" | "heart" | NoviceLineId;

/** (G5.82) สกิลของรหัสนี้ในหน้าต่างสกิล: Warrior หรือ Novice (รหัส novice.* ไม่ชนกับ warrior.*) */
export function skillDef(id: string): SkillDef | undefined {
  return SKILL_BY_ID.get(id) ?? NOVICE_SKILL_BOOK.get(id);
}

/** 3 สายตามภาพ V47 (หัวสายมีไอคอนเล็ก + ชื่อ + เรียนแล้ว/ทั้งหมด) · y = กึ่งกลางหัวสาย เทียบกระดาน */
export const SKILL_LINES: ReadonlyArray<{ id: SkillLineId; y: number }> = [
  { id: "blade", y: 32 },
  { id: "shield", y: 209 },
  { id: "heart", y: 390 },
];

/**
 * ช่องสกิล: กึ่งกลาง (x, y) ในหน่วยผังเทียบมุมซ้ายบนของกระดานผัง (แผงซ้าย)
 * วัดจากภาพ V47 B (พิกเซล × 0.8 ลบมุมกระดาน 22, 99 px)
 */
export const SKILL_NODES: Readonly<Record<string, { line: SkillLineId; x: number; y: number }>> = {
  "warrior.thrust": { line: "blade", x: 89, y: 81 },
  "warrior.skill1": { line: "blade", x: 281, y: 81 },
  "warrior.cleave": { line: "blade", x: 473, y: 35 },
  "warrior.bash": { line: "shield", x: 89, y: 257 },
  "warrior.guard": { line: "shield", x: 281, y: 214 },
  "warrior.riposte": { line: "shield", x: 281, y: 302 },
  "warrior.rally": { line: "shield", x: 473, y: 214 },
  "warrior.pace": { line: "shield", x: 473, y: 302 },
  "warrior.steadfast": { line: "heart", x: 89, y: 434 },
  "warrior.breather": { line: "heart", x: 281, y: 393 },
  "warrior.edge": { line: "blade", x: 473, y: 125 },
  "warrior.storm": { line: "blade", x: 665, y: 35 },
  "warrior.quake": { line: "shield", x: 665, y: 214 },
  "warrior.heart": { line: "heart", x: 281, y: 482 },
  "warrior.valor": { line: "heart", x: 665, y: 482 },
  "warrior.hunt": { line: "heart", x: 473, y: 393 },
};

/**
 * หน้าต่างและส่วนย่อย (หน่วยผัง) · ไม่รวมแถบลัดด้านล่างของภาพ: ใช้แถบลัดจริงของ HUD ใต้หน้าต่าง (ลากสกิลไปวางได้)
 * ขอบล่าง 693 หน่วย: ที่จอ 1366 × 768 ช่องลัด 1–8 เริ่มที่ y ≈ 674 px (= 711 หน่วย) หน้าต่างต้องจบก่อน (e2e ข้อ 4k ตรวจ)
 */
export const SKILL_WINDOW = {
  frame: [88, 13, 1264, 680],
  head: 64,
  board: [18, 79, 745, 584],
  detail: [778, 79, 467, 584],
  node: 50,
  icon: 44,
  /** แถบคำอธิบายใต้ผัง (y เทียบกระดาน) */
  legend: 546,
} as const;

/** ระดับปัจจุบัน: จากเซิร์ฟเวอร์ · ยังไม่รู้ = ระดับเริ่มต้นของตาราง */
export function rankOf(ranks: Readonly<Record<string, number>> | undefined, id: string): number {
  const r = ranks?.[id];
  return typeof r === "number" && Number.isFinite(r) ? r : (skillDef(id)?.startRank ?? 0);
}

/**
 * ทำไมอัประดับถัดไปไม่ได้ (ลำดับเดียวกับ decideLearn) · undefined = อัปได้
 * not-in-game = ยังไม่มีท่าในเกม (เซิร์ฟเวอร์ตอบ skill-not-ready)
 */
export type LearnBlock = "unknown" | "not-in-game" | "max" | "needs" | "no-points" | "no-data";

export function learnBlock(id: string, ranks: Readonly<Record<string, number>> | undefined, points: number | undefined): LearnBlock | undefined {
  const def = skillDef(id);
  if (!def) return "unknown";
  if (!def.inGame) return "not-in-game";
  if (!ranks || typeof points !== "number") return "no-data";
  if (rankOf(ranks, id) >= def.maxRank) return "max";
  if (def.needs && rankOf(ranks, def.needs.skillId) < def.needs.rank) return "needs";
  if (points < 1) return "no-points";
  return undefined;
}

/** สถานะช่องตามคำอธิบายใต้ผัง V47: เรียนแล้ว · เรียนได้ · ยังไม่ครบเงื่อนไข · (เพิ่ม) ยังไม่มีท่าในเกม */
export type NodeState = "learned" | "ready" | "locked" | "not-in-game";

export function nodeState(id: string, ranks: Readonly<Record<string, number>> | undefined, points: number | undefined): NodeState {
  const def = skillDef(id);
  if (!def || !def.inGame) return "not-in-game";
  if (rankOf(ranks, id) > 0) return "learned";
  const reason = learnBlock(id, ranks, points);
  return !reason || reason === "no-points" ? "ready" : "locked";
}

/** เส้นเงื่อนไข: จากสกิลที่ต้องมีก่อน → สกิลนี้ พร้อมระดับที่ต้องมี · met = ครบแล้ว (เส้นทึบ) */
export interface SkillLink {
  from: string;
  to: string;
  rank: number;
  met: boolean;
}

export function skillLinks(ranks: Readonly<Record<string, number>> | undefined): SkillLink[] {
  return SKILLS.filter((s) => s.needs && SKILL_NODES[s.id] && SKILL_NODES[s.needs.skillId]).map((s) => ({
    from: s.needs!.skillId,
    to: s.id,
    rank: s.needs!.rank,
    met: rankOf(ranks, s.needs!.skillId) >= s.needs!.rank,
  }));
}

/** หัวสาย "เรียนแล้ว / ทั้งหมด" (นับเฉพาะสกิลในตารางเกม) */
export function lineCount(
  line: SkillLineId,
  ranks: Readonly<Record<string, number>> | undefined,
  nodes: Readonly<Record<string, { line: SkillLineId }>> = SKILL_NODES,
): { learned: number; total: number } {
  const ids = Object.entries(nodes)
    .filter(([, n]) => n.line === line)
    .map(([id]) => id);
  return { learned: ids.filter((id) => rankOf(ranks, id) > 0).length, total: ids.length };
}

/** ห่วงโซ่เงื่อนไขของสกิล (เก่าสุดก่อน) จบที่ตัวเอง · ใช้ทำแถว "ผ่านแล้ว → ครบแล้ว → เรียนได้" ในแผงขวา */
export function needChain(id: string): Array<{ skillId: string; rank: number }> {
  const out: Array<{ skillId: string; rank: number }> = [];
  let cur: SkillDef | undefined = skillDef(id);
  const seen = new Set<string>();
  while (cur?.needs && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.unshift({ skillId: cur.needs.skillId, rank: cur.needs.rank });
    cur = skillDef(cur.needs.skillId);
  }
  return out;
}

/** ข้อความ learnSkills: ระดับเป้าหมาย (ไม่ใช่จำนวนที่เพิ่ม) · อัปทีละ 1 ระดับตามปุ่มของ V47 */
export function nextRankRequest(id: string, ranks: Readonly<Record<string, number>> | undefined): Record<string, number> {
  return { [id]: rankOf(ranks, id) + 1 };
}

export const KIND_ORDER: readonly SkillKind[] = ["active", "buff", "passive"];
