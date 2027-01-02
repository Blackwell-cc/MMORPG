import { requireGameHands } from "./items/equipment-service.ts";
// (G7.104 แชมป์ 22 ธ.ค. 2026) สวิตช์เกมจาก env ชุดเดียวสำหรับทุกเซิร์ฟเวอร์
// เซิร์ฟเวอร์จริง (src/index.ts) เซิร์ฟเวอร์ e2e (tools/e2e/test-server.mts) และ playtest (tools/archer-playtest.mts tools/oak-playtest.mts)
// อ่านและตั้งค่าผ่านไฟล์นี้ที่เดียว เดิมเซิร์ฟเวอร์ทดสอบตั้งแค่ setCombatStats จึงไม่ตรงเซิร์ฟเวอร์จริง:
// ไม่ตั้ง UPCLASS_COMBAT_STATS = ผลอุปกรณ์เปิด (npm run dev) · =0 = ปิด (ออนไลน์วันนี้ =0 + Novice + บัญชี)
import { combatStatsFromEnv, setClassTrial, setCombatStats, setGearEffects } from "./growth/combat-stats.ts";
import { enableAccountNoviceMode } from "./growth/novice-mode.ts";
import { messageLimitFromEnv, type MessageLimit } from "./rooms/message-limit.ts";

export interface ServerSwitches {
  /** UPCLASS_NOVICE_ENTRY=1: ตัวละครใหม่เป็น Novice ผ่านบัญชี (ต้องมีบัญชี) */
  readonly noviceEntry: boolean;
  /** UPCLASS_ACCOUNTS=1: สมัคร/เข้าสู่ระบบ (ต้องมี UPCLASS_ACCOUNT_ORIGIN) */
  readonly accounts: boolean;
  /** ที่มาของหน้าเกมที่ส่งคำขอบัญชีได้ · มีค่าเฉพาะเมื่อเปิดบัญชี */
  readonly accountOrigin: string | undefined;
  /** UPCLASS_COMBAT_STATS=1 (หรือ true): ค่าพลัง G4.20 */
  readonly combatStats: boolean;
  /** ผลอุปกรณ์และสูตร progression: ไม่ตั้ง UPCLASS_COMBAT_STATS หรือตั้งเป็นค่าเปิด · =0 = ปิด */
  readonly gearEffects: boolean;
  /** UPCLASS_CLASS_BALANCE=1: งบคลาสทดลอง (มีผลเมื่อผลอุปกรณ์เปิด) */
  readonly classBalance: boolean;
  /**
   * (G18.74) UPCLASS_MESSAGE_LIMIT: ข้อความต่อผู้เล่น (rooms/message-limit.ts) · ไม่ตั้ง = 200 ต่อวินาที ถัง 1000 · off = ปิด
   * ห้องอ่านค่าเองตอนสร้าง (rooms/config.ts town/config.ts) · อ่านที่นี่ด้วยให้ค่าผิดรูปหยุดเซิร์ฟเวอร์ตั้งแต่เปิด
   */
  readonly messageLimit: MessageLimit;
}

/** อ่านสวิตช์ (ไม่ตั้งค่าอะไร) · ค่าที่ขัดกันโยนข้อผิดพลาดตั้งแต่เปิดเซิร์ฟเวอร์ */
export function serverSwitchesFromEnv(env: NodeJS.ProcessEnv = process.env): ServerSwitches {
  const noviceEntry = env.UPCLASS_NOVICE_ENTRY === "1";
  const accounts = env.UPCLASS_ACCOUNTS === "1";
  if (noviceEntry && !accounts) throw new Error("Novice entry requires accounts");
  const accountOrigin = accounts ? env.UPCLASS_ACCOUNT_ORIGIN : undefined;
  if (accounts && !accountOrigin) throw new Error("UPCLASS_ACCOUNT_ORIGIN is required with UPCLASS_ACCOUNTS");
  const combatStats = combatStatsFromEnv(env);
  return {
    noviceEntry,
    accounts,
    accountOrigin,
    combatStats,
    gearEffects: env.UPCLASS_COMBAT_STATS === undefined || combatStats,
    classBalance: env.UPCLASS_CLASS_BALANCE === "1",
    messageLimit: messageLimitFromEnv(env),
  };
}

/**
 * ตั้งสวิตช์ของเกม (ค่าพลัง ผลอุปกรณ์ คลาสทดลอง โหมด Novice) · เรียกครั้งเดียวก่อนสร้างห้อง
 * enableAccountNoviceMode ตรวจ process.env ซ้ำอีกชั้น (ต้องมีบัญชี ที่มา และ HTTPS ในโหมดจริง)
 */
export function applyServerSwitches(sw: ServerSwitches): void {
  requireGameHands();
  if (sw.noviceEntry) enableAccountNoviceMode();
  setCombatStats(sw.combatStats);
  setClassTrial(sw.classBalance);
  setGearEffects(sw.gearEffects);
}

/** บรรทัดสรุปสำหรับ log ตอนเปิดเซิร์ฟเวอร์ทดสอบ: รอบไหนรันโหมดอะไร */
export function describeServerSwitches(sw: ServerSwitches): string {
  const on = (v: boolean) => (v ? "เปิด" : "ปิด");
  return `ผลอุปกรณ์ ${on(sw.gearEffects)} · ค่าพลัง G4.20 ${on(sw.combatStats)} · งบคลาส ${on(sw.classBalance)} · บัญชี ${on(sw.accounts)} · Novice ${on(sw.noviceEntry)}`;
}
