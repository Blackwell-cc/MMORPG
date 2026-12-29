// (G2.26 แชมป์ 29 ธ.ค. 2026 เจ้าของสั่ง) แถบลัดที่เซิร์ฟเวอร์จำให้ทีละตัวละคร
// เดิมจำในเบราว์เซอร์อย่างเดียว: เปลี่ยนลิงก์ เครื่อง หรือเปิดในแอปแชต แถบกลับเป็นค่าเริ่มต้น (ยาขวดเล็ก)
// เซิร์ฟเวอร์ไม่ใช้ค่านี้ตัดสินอะไรในเกม แค่เก็บและส่งคืน · สกิลและยายังตรวจทุกครั้งที่กดใช้

/** อาชีพของแถบ · base = Novice และ Warrior */
export const HOTBAR_JOBS = ["base", "archer", "mage", "assassin"] as const;
export type HotbarSaveJob = (typeof HOTBAR_JOBS)[number];

export interface HotbarSave {
  job: HotbarSaveJob;
  /** ช่อง 1–8 ที่มีของ */
  slots: Partial<Record<string, { kind: "item" | "skill"; id: string }>>;
  /** ยาเริ่มต้นที่เคยลงแถบแล้ว (ผู้เล่นเอาออก = ไม่ลงให้อีก) */
  starter?: string[];
}

/** S2C.hotbar · ไม่มี layout = เซิร์ฟเวอร์ยังไม่เคยจำ (หน้าเกมส่งแถบตอนนี้มาเก็บ) */
export interface HotbarEvent { layout?: HotbarSave }

const KEY = /^[1-8]$/;
const ID = /^[a-z0-9][a-z0-9._-]{0,47}$/i;

/** อ่านแถบที่ส่งมา: เก็บเฉพาะรูปที่ถูก · ผิดรูปทั้งก้อน = undefined */
export function cleanHotbar(raw: unknown): HotbarSave | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { job, slots, starter } = raw as Record<string, unknown>;
  if (!HOTBAR_JOBS.includes(job as HotbarSaveJob) || !slots || typeof slots !== "object" || Array.isArray(slots)) return undefined;
  const out: HotbarSave = { job: job as HotbarSaveJob, slots: {} };
  for (const key of ["1", "2", "3", "4", "5", "6", "7", "8"]) {
    const e = Object.hasOwn(slots, key) && KEY.test(key) ? (slots as Record<string, unknown>)[key] : undefined;
    if (!e || typeof e !== "object") continue;
    const { kind, id } = e as Record<string, unknown>;
    if ((kind === "item" || kind === "skill") && typeof id === "string" && ID.test(id)) out.slots[key] = { kind, id };
  }
  if (Array.isArray(starter)) out.starter = [...new Set(starter.filter((id): id is string => typeof id === "string" && ID.test(id)))].slice(0, 6);
  return out;
}
