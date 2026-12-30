// (G5.84 แชมป์ 25 ธ.ค. 2026) หน้าเส้นทางอาชีพจากหน้าสกิล: Novice → Warrior / Archer / Mage · กดอาชีพดูสายถัดไปก่อนตัดสินใจ
// ข้อมูลสายมาจากหน้าเส้นทางอาชีพที่มีอยู่ (warrior-career.ts · archer-career.ts ตามแผน docs/design/03-2-growth-path.md)
// อาชีพที่ยังไม่มีข้อมูลขึ้น "กำลังพัฒนา" ไม่แต่งชื่อหรือคำอธิบายเอง · ตรรกะล้วน ไม่มี DOM
import { CLASS_PROFILES, NOVICE, type FirstClass } from "@upclass/shared/data/novice.ts";

export const IN_DEVELOPMENT = "กำลังพัฒนา";

/** (G5.118 เจ้าของสั่ง 29 ธ.ค. 2026) คลาสสูงสุดที่เล่นได้จริงตอนนี้ · คลาสที่สูงกว่านี้เปิดดูได้ตามปกติ มีป้ายบอกว่ายังไม่เปิด · เปิดคลาส 2 เมื่อไร (G5.11) เปลี่ยนเลขนี้ที่เดียว */
export const OPEN_TIER = 1;
export const classIsOpen = (tier: number): boolean => tier <= OPEN_TIER;
/** ป้ายสั้นบนภาพและหัวคอลัมน์ */
export const NOT_OPEN = "ยังไม่เปิดให้เล่น";
/** บรรทัดเต็มในหน้ารายละเอียด */
export const notOpenText = (tier: number): string => `คลาส ${tier} ${NOT_OPEN} · เปิดดูข้อมูลก่อนได้ตามปกติ`;
/** บรรทัดบนแถบล่างของแผนผังทั้งสาย */
export const NOT_OPEN_MAP = `คลาส ${OPEN_TIER + 1} ขึ้นไป${NOT_OPEN} · กดดูได้ตามปกติ`;

/** อาชีพหนึ่งขั้นในสาย (รูปเดียวกับข้อมูลในหน้าเส้นทางอาชีพเดิม) */
export interface PathJob {
  id: string;
  name: string;
  english: string;
  tier: 1 | 2 | 3;
  from?: string;
  /** คำอธิบายสั้นที่มีในข้อมูล (summary หรือ story) */
  text?: string;
}
export interface PathBranch {
  second: PathJob;
  third?: PathJob;
}
export interface PathClass {
  id: FirstClass;
  name: string;
  english: string;
  text?: string;
  /** คลาส 2 → คลาส 3 ที่มีข้อมูล · ว่าง = กำลังพัฒนา */
  branches: PathBranch[];
}

/** สายถัดไปของคลาส 1: ทุกคลาส 2 ที่ต่อจากคลาส 1 และคลาส 3 ที่ต่อจากคลาส 2 นั้น */
export function classBranches(jobs: readonly PathJob[]): PathBranch[] {
  const root = jobs.find((j) => j.tier === 1);
  if (!root) return [];
  return jobs
    .filter((j) => j.tier === 2 && j.from === root.id)
    .map((second) => {
      const third = jobs.find((j) => j.tier === 3 && j.from === second.id);
      return third ? { second, third } : { second };
    });
}

/** ลำดับบนหน้า (หัวหน้าสั่ง 25 ธ.ค.): Warrior → Archer → Mage → Assassin */
export const PATH_ORDER: readonly FirstClass[] = ["warrior", "archer", "mage", "assassin", "cleric"];

/** อาชีพแรกทั้งสี่ตามลำดับบนหน้า · ไม่มีข้อมูลสาย = ชื่อจาก CLASS_PROFILES และไม่มีสายถัดไป */
export function classPaths(source: Partial<Record<FirstClass, readonly PathJob[]>>): PathClass[] {
  return PATH_ORDER.map((id) => {
    const jobs = source[id] ?? [];
    const root = jobs.find((j) => j.tier === 1);
    const english = root?.english ?? CLASS_PROFILES[id].name;
    const out: PathClass = { id, name: root?.name ?? english, english, branches: classBranches(jobs) };
    if (root?.text) out.text = root.text;
    return out;
  });
}

/** (G5.90) ป้ายของคลาส 1 บนแผนผังภาพ: เป็นอาชีพนี้อยู่ = อาชีพปัจจุบัน · Novice หรืออาชีพแรกอื่น = เลเวลที่เปลี่ยนได้ */
export function firstClassNote(jobId: string | undefined, id: FirstClass): string {
  const other = jobId === "novice" || (jobId !== id && PATH_ORDER.some((p) => p === jobId));
  return other ? "เปลี่ยนได้ที่ Lv. " + NOVICE.changeLevel : "อาชีพปัจจุบัน";
}

/** ปุ่ม "เลือกอาชีพนี้" ตอนนี้: พร้อม · ยังไม่ถึง Lv 10 · ต้องคุยกับครูนาเดียก่อน · มีอาชีพแล้ว */
export type ChooseState = "ready" | "level" | "trainer" | "classed";

export const CHOOSE_NOTE: Record<Exclude<ChooseState, "ready">, string> = {
  level: "ถึง Lv 10 แล้วจึงเลือกอาชีพได้",
  trainer: "ไปคุยกับครูนาเดียที่ลานฝึกในเมืองก่อน แล้วจึงเลือกอาชีพได้",
  classed: "เลือกอาชีพไปแล้ว",
};
