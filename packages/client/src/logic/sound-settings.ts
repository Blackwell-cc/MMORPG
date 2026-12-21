import { startMuted } from "./debug-flags.ts";

// ค่าเสียงของผู้เล่น (G15.5 หน้าตั้งค่าเสียงแบบ B) · เจ้าของไฟล์: แชมป์ (ลูกทีม ค)
// เก็บในเครื่องนี้เท่านั้น (localStorage) ไม่ส่งไปเซิร์ฟเวอร์ ไม่แตะข้อมูลตัวละคร
// สวิตช์เปิด/ปิดแยกจากระดับเสียง: ปิดแล้วเปิดใหม่ได้ระดับเดิม · ?mute=1 (ทดสอบ) เงียบเสมอโดยไม่แตะค่าที่บันทึก

/** กลุ่มเสียงที่ปรับแยกได้ (แบบ B): ต่อสู้และสกิล · ฝีเท้า · เก็บของและเลเวลอัป */
export type SoundGroup = "combat" | "steps" | "pickup";
export const SOUND_GROUPS: readonly SoundGroup[] = ["combat", "steps", "pickup"];

export interface SoundSettings {
  on: boolean;
  master: number;
  combat: number;
  steps: number;
  pickup: number;
}

/** ค่าเริ่มต้น (แชมป์เลือก ตามที่ handoff ให้เลือก): ฝีเท้าเบาลงเพราะดังถี่ระหว่างเดินฟาร์ม */
export const SOUND_DEFAULTS: Readonly<SoundSettings> = { on: true, master: 80, combat: 100, steps: 50, pickup: 100 };

export const SOUND_KEY = "upclass.sound";

function level(v: unknown, fallback: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** อ่านค่าที่บันทึก: เสีย/ไม่ครบ/เกินช่วง ใช้ค่าเริ่มต้นหรือบีบเข้า 0–100 ทีละช่อง */
export function parseSoundSettings(raw: string | null | undefined): SoundSettings {
  let o: Record<string, unknown> = {};
  if (raw) {
    try {
      const v: unknown = JSON.parse(raw);
      if (v && typeof v === "object" && !Array.isArray(v)) o = v as Record<string, unknown>;
    } catch {
      // ค่าเสีย ใช้ค่าเริ่มต้น
    }
  }
  return {
    on: typeof o.on === "boolean" ? o.on : SOUND_DEFAULTS.on,
    master: level(o.master, SOUND_DEFAULTS.master),
    combat: level(o.combat, SOUND_DEFAULTS.combat),
    steps: level(o.steps, SOUND_DEFAULTS.steps),
    pickup: level(o.pickup, SOUND_DEFAULTS.pickup),
  };
}

/**
 * เสียงแต่ละชนิด (ชื่อใน playWarriorSound ของ Codex) อยู่กลุ่มไหน
 * ต่อสู้และสกิลรวมเสียงโจมตีของมอน (slamWind/slamLand) และเสียงท่าใหม่ที่ยังไม่รู้จัก (G5.19) · ฝีเท้า = step
 * เก็บของและเลเวลอัป = collect (เก็บ) softDrop (ของตก) levelUp
 */
export function soundGroup(kind: string): SoundGroup {
  if (kind === "step") return "steps";
  if (kind === "collect" || kind === "softDrop" || kind === "levelUp") return "pickup";
  // (G16.40) เสียงร้านค้า ยา ภารกิจ ทำไม่ได้ วาร์ป อยู่กลุ่มเดียวกับเก็บของ · Dash อยู่กลุ่มต่อสู้
  if (kind === "buy" || kind === "sell" || kind === "potion" || kind === "quest" || kind === "deny" || kind === "warp") return "pickup";
  // (G16.43) เสียงคุย รับภารกิจ กดปุ่มในหน้าคุย กลุ่มเดียวกับเก็บของ
  if (kind === "talk" || kind === "questAccept" || kind === "click") return "pickup";
  if (kind === "uiOpen" || kind === "uiClose" || kind === "uiTab" || kind === "equip") return "pickup";
  return "combat";
}

/** เสียงตัวอย่างสั้นของปุ่มลองฟัง ตามกลุ่มที่ปรับล่าสุด (เสียงรวม = ตีปกติ) */
export const PREVIEW_CUE: Readonly<Record<SoundGroup | "master", { kind: string; index: number }>> = {
  master: { kind: "basicHit", index: 0 },
  combat: { kind: "basicHit", index: 1 },
  steps: { kind: "step", index: 0 },
  pickup: { kind: "collect", index: 0 },
};

/** ระดับจริงของกลุ่ม 0–1 (ปิดสวิตช์ = 0 แต่ค่าที่ตั้งยังอยู่) */
export function groupVolume(s: SoundSettings, group: SoundGroup): number {
  return s.on ? (s.master / 100) * (s[group] / 100) : 0;
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

/**
 * จุดควบคุมระดับเสียงเดียวของเกม: หน้าตั้งค่าเขียน ตัววาดโลก (world.ts) ฟังแล้วปรับระดับของกลุ่ม
 * ลองฟังไม่ส่งคำสั่งเกม: เรียกตัวเล่นเสียงที่โลกลงทะเบียนไว้เท่านั้น
 */
export class SoundStore {
  private value: SoundSettings;
  private readonly listeners = new Set<(s: SoundSettings) => void>();
  private player: ((group: SoundGroup | "master") => void) | undefined;
  /** กลุ่มที่ปรับล่าสุด (ปุ่มลองฟังใช้) */
  lastGroup: SoundGroup | "master" = "master";

  constructor(
    private readonly storage: Storage | undefined,
    /** ?mute=1: เงียบทั้งเกมระหว่างทดสอบ ไม่ขึ้นกับสวิตช์ */
    readonly testMute = false,
  ) {
    let raw: string | null = null;
    try {
      raw = storage?.getItem(SOUND_KEY) ?? null;
    } catch {
      // อ่านไม่ได้ (โหมดส่วนตัว) ใช้ค่าเริ่มต้น
    }
    this.value = parseSoundSettings(raw);
  }

  get(): SoundSettings {
    return { ...this.value };
  }

  /** เสียงดังได้จริงไหม (ทั้งสวิตช์ผู้เล่นและ ?mute=1) */
  get audible(): boolean {
    return this.value.on && !this.testMute;
  }

  set(patch: Partial<SoundSettings>): void {
    const next = parseSoundSettings(JSON.stringify({ ...this.value, ...patch }));
    for (const g of ["master", ...SOUND_GROUPS] as const) if (patch[g] !== undefined) this.lastGroup = g;
    if (sameSettings(next, this.value)) return;
    this.value = next;
    try {
      this.storage?.setItem(SOUND_KEY, JSON.stringify(next));
    } catch {
      // เก็บไม่ได้ ใช้ค่านี้เฉพาะรอบนี้
    }
    for (const f of this.listeners) f(this.get());
  }

  reset(): void {
    this.lastGroup = "master";
    this.set({ ...SOUND_DEFAULTS });
  }

  subscribe(f: (s: SoundSettings) => void): () => void {
    this.listeners.add(f);
    return () => this.listeners.delete(f);
  }

  /** ตัววาดโลกลงทะเบียนตัวเล่นเสียงตัวอย่าง (คืนฟังก์ชันยกเลิก) */
  setPlayer(f: (group: SoundGroup | "master") => void): () => void {
    this.player = f;
    return () => {
      if (this.player === f) this.player = undefined;
    };
  }

  /** ลองฟังกลุ่มที่ปรับล่าสุด · คืน false เมื่อไม่มีเสียงให้เล่น (ปิดอยู่ ?mute=1 หรือยังไม่มีฉากเกม) */
  preview(): boolean {
    if (!this.audible || !this.player) return false;
    this.player(this.lastGroup);
    return true;
  }
}

function sameSettings(a: SoundSettings, b: SoundSettings): boolean {
  return a.on === b.on && a.master === b.master && a.combat === b.combat && a.steps === b.steps && a.pickup === b.pickup;
}

function deviceStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/** ค่าเสียงของเครื่องนี้ ใช้ร่วมกันทั้งหน้าตั้งค่าและตัววาดโลก */
export const soundSettings = new SoundStore(deviceStorage(), typeof location !== "undefined" && startMuted(location.search));
