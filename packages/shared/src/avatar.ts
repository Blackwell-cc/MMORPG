// (G11.61 · แชมป์ 30 ธ.ค. 2026 · เจ้าของสั่ง) หน้าตาของผู้เล่นคนหนึ่งในข้อความเดียว: อาชีพ ทรง สีผิว และของที่เห็นบนตัว
// ใช้กับหน้าเพื่อน คำขอ โปรไฟล์ ปาร์ตี้ คำเชิญ แลกของ และประลอง · เซิร์ฟเวอร์เป็นผู้บอก เครื่องผู้เล่นไม่เดาอาชีพ
// รูป: "อาชีพ|ทรง:สีผม:สีผิว|หมวก|เสื้อ|กางเกง|มือขวา|มือซ้าย" · ข้อความเดียวกัน = ภาพเดียวกัน จึงใช้เป็นกุญแจเก็บภาพได้
import { fashionGear, readFashion } from "./fashion.ts";
import { isAppearance } from "./rules/appearance.ts";
import { noviceClassOf } from "./rules/novice.ts";

export type AvatarJob = ReturnType<typeof noviceClassOf>;
export const AVATAR_SLOTS = ["head", "body", "legs", "right-hand", "left-hand"] as const;
export type AvatarSlot = (typeof AVATAR_SLOTS)[number];
export interface Avatar {
  job: AvatarJob;
  look: string;
  gear: Partial<Record<AvatarSlot, string>>;
}

/** ทรงเริ่มต้นเมื่อไม่มีทรงที่บันทึก (เหมือนหน้าเลือกตัวละคร) */
export const DEFAULT_LOOK = "M01:3:0";
/** (G1.41) หน้าที่เกมแสดงให้ตัวละครเก่าที่ไม่มีหน้าในเซฟ ตามอาชีพ · ค่าเดียวกับ syncLook ใน client art/world/world.ts */
// (G7.224) Cleric = ทรงเริ่มต้น: ค่าที่ในฉากใช้อยู่แล้ว (เดิมตารางนี้บอก M08 หน้าต่างกับในฉากจึงไม่ตรงกัน)
export const legacyLook = (job: AvatarJob): string => (job === "archer" ? "F05:3:0" : job === "mage" ? "M08:9:0" : DEFAULT_LOOK);
/**
 * (G7.224 แชมป์ 3 ม.ค. 2027) ทรงที่ต้องวาดของตัวละครหนึ่งตัว: ทรงที่ผู้เล่นเลือก · ไม่มีในเซฟ = ทรงของตัวละครเก่าตามอาชีพ
 * ทุกที่ที่วาดตัวละครใช้ค่านี้ (ในฉาก หน้าแฟชั่น หน้าเลือกตัวละคร เพื่อน โปรไฟล์) จึงเห็นเหมือนกัน
 * ห้องส่ง "" เมื่อไม่มีทรงในเซฟ: ใช้ ?? แทนฟังก์ชันนี้ไม่ได้
 */
export const lookFor = (job: AvatarJob, saved: unknown): string => (isAppearance(saved) ? saved : legacyLook(job));
export const JOB_NAMES: Readonly<Record<AvatarJob, string>> = { novice: "Novice", warrior: "Warrior", mage: "Mage", archer: "Archer", cleric: "Cleric", "soul-binder":"Soul Binder", assassin: "Assassin" };

export function avatarText(job: AvatarJob, look: unknown, worn: (slot: AvatarSlot) => string | undefined): string {
  return [job, lookFor(job, look), ...AVATAR_SLOTS.map((slot) => worn(slot) ?? "")].join("|");
}

/** สถานะผู้เล่นในห้อง (PlayerState) → หน้าตา */
export function avatarOfPlayer(p: {
  appearance?: unknown;
  novice?: boolean;
  assassinTrial?: boolean;
  soulBinder?: boolean;
  clericTrial?: boolean;
  archerTrial?: boolean;
  mageTrial?: boolean;
  gear?: { get(slot: string): string | undefined } | undefined;
  fashion?: string;
}): string {
  const job: AvatarJob = p.novice ? "novice" : p.soulBinder ? "soul-binder" : p.clericTrial ? "cleric" : p.assassinTrial ? "assassin" : p.archerTrial ? "archer" : p.mageTrial ? "mage" : "warrior";
  const gear:Partial<Record<string,string>>={};
  for(const slot of [...AVATAR_SLOTS,"fashion-head","fashion-body","fashion-cape","fashion-accessory"]){const id=p.gear?.get(slot);if(id)gear[slot]=id;}
  const visuallyWorn=fashionGear(gear,readFashion(p.fashion),job);
  return avatarText(job,p.appearance,slot=>visuallyWorn[slot]);
}

/** ข้อความที่อ่านไม่ได้ (เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง) = undefined: หน้าจอไม่บอกอาชีพและไม่เดาภาพ */
export function readAvatar(raw: unknown): Avatar | undefined {
  if (typeof raw !== "string" || raw.length > 400) return undefined;
  const [job, look, ...worn] = raw.split("|");
  if (!job || !Object.hasOwn(JOB_NAMES, job) || !isAppearance(look) || worn.length !== AVATAR_SLOTS.length) return undefined;
  const gear: Avatar["gear"] = {};
  AVATAR_SLOTS.forEach((slot, i) => {
    if (worn[i]) gear[slot] = worn[i];
  });
  return { job: job as AvatarJob, look, gear };
}

/** "Assassin" · ไม่รู้อาชีพ = "" */
export function jobNameOf(raw: unknown): string {
  const a = readAvatar(raw);
  return a ? JOB_NAMES[a.job] : "";
}

/** "Assassin · Lv. 11" · ไม่รู้อาชีพ = "Lv. 11" */
export function jobAndLevel(raw: unknown, level: number): string {
  const job = jobNameOf(raw);
  return job ? `${job} · Lv. ${level}` : `Lv. ${level}`;
}
