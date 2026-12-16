// สวิตช์การแสดงผลของผู้เล่น (G15.16 ตั้งค่าแบบ A หมวดหน้าจอและการเล่น G15.17) · เจ้าของไฟล์: แชมป์
// เก็บในเครื่องนี้เท่านั้น (localStorage) ไม่ส่งไปเซิร์ฟเวอร์ · เปลี่ยนแค่สิ่งที่วาด ไม่ตัดสินเป้าหมาย การโดน หรือผลหลบ
// ตัววาดโลก (art/world/world.ts) อ่านค่าทุกเฟรม เปลี่ยนแล้วเห็นผลทันทีไม่ต้องโหลดหน้าใหม่

/**
 * playerNames = ป้ายชื่อผู้เล่นเหนือหัว · damageNumbers = เลขดาเมจและเลขโล่
 * targetName = ชื่อมอนที่เลือกเหนือหลอดเลือด · targetRing = วงแหวนใต้มอนที่เลือก · dodgeText = คำว่า "หลบ" เหนือตัวเมื่อหลบได้
 */
export type DisplayKey = "playerNames" | "damageNumbers" | "targetName" | "targetRing" | "dodgeText";
export const DISPLAY_KEYS: readonly DisplayKey[] = ["playerNames", "damageNumbers", "targetName", "targetRing", "dodgeText"];

export type DisplaySettings = Record<DisplayKey, boolean>;

/** ค่าเริ่มต้นเปิดทุกอย่าง (เหมือนก่อนมีสวิตช์) */
export const DISPLAY_DEFAULTS: Readonly<DisplaySettings> = { playerNames: true, damageNumbers: true, targetName: true, targetRing: true, dodgeText: true };

export const DISPLAY_STORAGE_KEY = "upclass.display";

/** อ่านค่าที่บันทึก: เสียหรือไม่ครบใช้ค่าเริ่มต้นทีละช่อง (รับเฉพาะ true/false) */
export function parseDisplaySettings(raw: string | null | undefined): DisplaySettings {
  let o: Record<string, unknown> = {};
  if (raw) {
    try {
      const v: unknown = JSON.parse(raw);
      if (v && typeof v === "object" && !Array.isArray(v)) o = v as Record<string, unknown>;
    } catch {
      // ค่าเสีย ใช้ค่าเริ่มต้น
    }
  }
  const out = { ...DISPLAY_DEFAULTS };
  for (const k of DISPLAY_KEYS) if (typeof o[k] === "boolean") out[k] = o[k];
  return out;
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

export class DisplayStore {
  private value: DisplaySettings;
  private readonly listeners = new Set<(s: DisplaySettings) => void>();

  constructor(private readonly storage: Storage | undefined) {
    let raw: string | null = null;
    try {
      raw = storage?.getItem(DISPLAY_STORAGE_KEY) ?? null;
    } catch {
      // อ่านไม่ได้ (โหมดส่วนตัว) ใช้ค่าเริ่มต้น
    }
    this.value = parseDisplaySettings(raw);
  }

  get(): DisplaySettings {
    return { ...this.value };
  }

  /** ค่าเดียว (ตัววาดโลกเรียกทุกเฟรม ไม่สร้างก้อนใหม่) */
  on(key: DisplayKey): boolean {
    return this.value[key];
  }

  set(patch: Partial<DisplaySettings>): void {
    const next = parseDisplaySettings(JSON.stringify({ ...this.value, ...patch }));
    if (DISPLAY_KEYS.every((k) => next[k] === this.value[k])) return;
    this.value = next;
    try {
      this.storage?.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // เก็บไม่ได้ ใช้ค่านี้เฉพาะรอบนี้
    }
    for (const f of this.listeners) f(this.get());
  }

  reset(): void {
    this.set({ ...DISPLAY_DEFAULTS });
  }

  subscribe(f: (s: DisplaySettings) => void): () => void {
    this.listeners.add(f);
    return () => this.listeners.delete(f);
  }
}

function deviceStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/** ค่าการแสดงผลของเครื่องนี้ ใช้ร่วมกันทั้งหน้าตั้งค่าและตัววาดโลก */
export const displaySettings = new DisplayStore(deviceStorage());
