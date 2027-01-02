// ชนิดของ soul-timing.mjs (Codex): ระยะและเวลาของท่า Soul Binder ที่เซิร์ฟเวอร์ใช้ตัดสิน
export const ranges: Readonly<Record<string, number>>;
export const castMs: Readonly<Record<string, number>>;
export function recoveryMs(id: string): number;
/** (G5.249) ตัวคูณความเร็วตีปกติของคมเคียวทมิฬ และความเร็วเดินของวัฏจักร ตามระดับ */
export function edgeRate(rank: number): number;
export function cycleWalk(rank: number): number;
