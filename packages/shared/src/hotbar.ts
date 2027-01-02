// (G2.26 แชมป์ 29 ธ.ค. 2026 เจ้าของสั่ง) แถบลัดที่เซิร์ฟเวอร์จำให้ทีละตัวละคร
// เดิมจำในเบราว์เซอร์อย่างเดียว: เปลี่ยนลิงก์ เครื่อง หรือเปิดในแอปแชต แถบกลับเป็นค่าเริ่มต้น (ยาขวดเล็ก)
// เซิร์ฟเวอร์ไม่ใช้ค่านี้ตัดสินอะไรในเกม แค่เก็บและส่งคืน · สกิลและยายังตรวจทุกครั้งที่กดใช้

/** (G2.27 เจ้าของสั่ง 30 ธ.ค. 2026) ปุ่มของ 10 ช่องต่อหน้า เรียงตามแป้นพิมพ์ */
export const BAR_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"] as const;
export type BarKey = (typeof BAR_KEYS)[number];
/** หน้า 1 = 0 · หน้า 2 = 1 */
export const BAR_PAGES = [0, 1] as const;
export type BarPage = (typeof BAR_PAGES)[number];
/** ช่องหนึ่งช่อง: หน้า 1 ใช้เลขปุ่มเหมือนเดิม ("1"–"0") หน้า 2 มี b นำหน้า ("b1"–"b0") */
export type HotbarSlotKey = BarKey | `b${BarKey}`;

export function barSlot(page: BarPage, key: BarKey): HotbarSlotKey {
  return page === 1 ? `b${key}` : key;
}
/** ทุกช่องสองหน้า หน้า 1 ก่อน */
export const HOTBAR_SLOTS: readonly HotbarSlotKey[] = BAR_PAGES.flatMap((page) => BAR_KEYS.map((key) => barSlot(page, key)));
export function barKeyOf(slot: string): BarKey {
  return slot.slice(-1) as BarKey;
}
export function barPageOf(slot: string): BarPage {
  return slot.length > 1 ? 1 : 0;
}

/** อาชีพของแถบ · base = Novice และ Warrior */
export const HOTBAR_JOBS = ["base", "archer", "mage", "assassin", "cleric", "soul-binder"] as const;
export type HotbarSaveJob = (typeof HOTBAR_JOBS)[number];

export interface HotbarSave {
  job: HotbarSaveJob;
  /** ช่องที่มีของ (HOTBAR_SLOTS) · รุ่นก่อน G2.27 มีแค่ 1–8 */
  slots: Partial<Record<string, { kind: "item" | "skill"; id: string }>>;
  /** ยาเริ่มต้นที่เคยลงแถบแล้ว (ผู้เล่นเอาออก = ไม่ลงให้อีก) */
  starter?: string[];
  /** หน้าที่เปิดค้างไว้ · ไม่มี = หน้า 1 */
  page?: BarPage;
}

/** S2C.hotbar · ไม่มี layout = เซิร์ฟเวอร์ยังไม่เคยจำ (หน้าเกมส่งแถบตอนนี้มาเก็บ) */
export interface HotbarEvent { layout?: HotbarSave }

const ID = /^[a-z0-9][a-z0-9._-]{0,47}$/i;

/** อ่านแถบที่ส่งมา: เก็บเฉพาะรูปที่ถูก · ผิดรูปทั้งก้อน = undefined */
export function cleanHotbar(raw: unknown): HotbarSave | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const { job, slots, starter, page } = raw as Record<string, unknown>;
  if (!HOTBAR_JOBS.includes(job as HotbarSaveJob) || !slots || typeof slots !== "object" || Array.isArray(slots)) return undefined;
  const out: HotbarSave = { job: job as HotbarSaveJob, slots: {} };
  for (const key of HOTBAR_SLOTS) {
    const e = Object.hasOwn(slots, key) ? (slots as Record<string, unknown>)[key] : undefined;
    if (!e || typeof e !== "object") continue;
    const { kind, id } = e as Record<string, unknown>;
    if ((kind === "item" || kind === "skill") && typeof id === "string" && ID.test(id)) out.slots[key] = { kind, id };
  }
  if (Array.isArray(starter)) out.starter = [...new Set(starter.filter((id): id is string => typeof id === "string" && ID.test(id)))].slice(0, 6);
  if (page === 1) out.page = 1;
  return out;
}
