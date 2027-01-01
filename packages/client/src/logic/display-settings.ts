// สวิตช์การแสดงผลของผู้เล่น (G15.16 ตั้งค่าแบบ A หมวดหน้าจอและการเล่น G15.17) · เจ้าของไฟล์: แชมป์
// (G15.70) อยู่กับบัญชีของผู้เล่น สำเนาในเครื่องนี้ (logic/player-storage.ts) · เปลี่ยนแค่สิ่งที่วาด ไม่ตัดสินเป้าหมาย การโดน หรือผลหลบ
// ตัววาดโลก (art/world/world.ts) อ่านค่าทุกเฟรม เปลี่ยนแล้วเห็นผลทันทีไม่ต้องโหลดหน้าใหม่

import { cleanDisplay, DISPLAY_DEFAULTS, DISPLAY_KEYS, readJson, type DisplayKey, type DisplaySettings } from "@upclass/shared/player-settings.ts";
import { playerStorage, SETTING_KEYS } from "./player-storage.ts";

/**
 * playerNames = ป้ายชื่อผู้เล่นเหนือหัว · damageNumbers = เลขดาเมจและเลขโล่
 * targetName = ชื่อมอนทุกตัวเหนือหลอดเลือด · targetRing = วงแหวนใต้มอนที่เลือก · dodgeText = คำว่า "หลบ" เหนือตัวเมื่อหลบได้
 */
export { DISPLAY_DEFAULTS, DISPLAY_KEYS, type DisplayKey, type DisplaySettings };

export const DISPLAY_STORAGE_KEY = SETTING_KEYS.display;

/** อ่านค่าที่บันทึก: เสียหรือไม่ครบใช้ค่าเริ่มต้นทีละช่อง (รับเฉพาะ true/false) */
export function parseDisplaySettings(raw: string | null | undefined): DisplaySettings {
  return cleanDisplay(readJson(raw));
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

  /** (G15.70) ค่าของบัญชีเพิ่งมาจากเซิร์ฟเวอร์: อ่านจากที่เก็บใหม่ */
  reload(): void {
    const next = parseDisplaySettings(this.storage?.getItem(DISPLAY_STORAGE_KEY));
    if (DISPLAY_KEYS.every((k) => next[k] === this.value[k])) return;
    this.value = next;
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

/** ค่าการแสดงผลของผู้เล่น ใช้ร่วมกันทั้งหน้าตั้งค่าและตัววาดโลก */
export const displaySettings = new DisplayStore(playerStorage);
playerStorage.onApplied(DISPLAY_STORAGE_KEY, () => displaySettings.reload());
