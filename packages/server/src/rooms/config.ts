// ค่าตั้งของห้องแมพ ทดสอบเปลี่ยนได้ก่อนสร้างห้อง เพื่อให้ผลเดิมทุกครั้ง · เจ้าของไฟล์: ลูกทีม ก
// เครื่องผู้เล่นเปลี่ยนค่าเหล่านี้ไม่ได้ (ไม่ได้อ่านจากตัวเลือกตอนเข้าห้อง)

import { FIRST_MAP, RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
import { FIELD_SLIME_COUNT } from "@upclass/shared/data/slime.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";

/** นาฬิกาที่ทดสอบเดินเวลาเอง ใช้คู่กับ FieldRoom.advance() */
export interface ManualClock {
  t: number;
}

export interface FieldRoomConfig {
  /** ตัวสุ่มของห้อง: จุดเกิด การเดินเล่น คริติคอล และของดรอป */
  random: () => number;
  /** ใส่เมื่อทดสอบ: ห้องไม่เดินเวลาเอง ทดสอบเรียก room.advance(ms) แทน */
  manualClock?: ManualClock;
  slimeCount: number;
  /** กำหนดจุดเกิดสไลม์เอง (ทดสอบ) ถ้าไม่ใส่ห้องวางให้ทั่วแมพ */
  slimeSpawns?: readonly Point[];
  /** จุดเกิดผู้เล่น ค่าเริ่มคือกลางแมพ */
  playerSpawn: Point;
  /** สุ่มจุดเกิดผู้เล่นห่างจากจุดเกิดไม่เกินนี้ */
  playerSpawnJitter: number;
  reconnectWindowSeconds: number;
}

function defaults(): FieldRoomConfig {
  return {
    random: Math.random,
    slimeCount: FIELD_SLIME_COUNT,
    playerSpawn: { x: FIRST_MAP.width / 2, y: FIRST_MAP.height / 2 },
    playerSpawnJitter: 100,
    reconnectWindowSeconds: RECONNECT_WINDOW_SECONDS,
  };
}

let overrides: Partial<FieldRoomConfig> = {};

/** ทดสอบเท่านั้น: ห้องที่สร้างหลังจากนี้ใช้ค่าตั้งนี้ */
export function configureFieldRoom(next: Partial<FieldRoomConfig>): void {
  overrides = { ...next };
}

export function resetFieldRoomConfig(): void {
  overrides = {};
}

export function currentFieldRoomConfig(): FieldRoomConfig {
  return { ...defaults(), ...overrides };
}
