// (G4.20 · แชมป์ ทีม H 19 ธ.ค. 2026) ค่าพลังต่อสู้ของสาย Warrior: พลังโจมตี (ATK) ป้องกัน (DEF) โจมตีเวท (MATK) ป้องกันเวท (MDEF) HP
// **ทุกตัวเลขในไฟล์นี้เป็นข้อเสนอ รอเจ้าของดูตารางใน coord/warrior-stats-proposal.md** · เซิร์ฟเวอร์ใช้กับการต่อสู้จริงเมื่อเปิด UPCLASS_COMBAT_STATS=1 เท่านั้น
// สูตรอยู่ใน rules/derived-stats.ts · ตารางเทียบคิดจากโค้ดจริงด้วย tools/warrior-stats-table.mts
//
// หลักคิด (โครงจากเกมแนวเดียวกัน ตัวเลขเป็นของเราเอง):
// - ค่าพลัง = ค่าของอาชีพตามเลเวล + สเตตัส + อุปกรณ์ (G7.13 ยังไม่มีค่า จึงเป็น 0)
// - ตัวละคร Lv 1 ที่ยังไม่ลงแต้ม = "ตัวอ้างอิง" · ตัวเลขดาเมจในตารางท่าและตารางมอนหมายถึงผลกับตัวอ้างอิงนี้
//   ดาเมจจริง = ดาเมจท่า × ATK ÷ ATK ตัวอ้างอิง · ดาเมจที่รับ = ดาเมจมอน × (K + DEF ตัวอ้างอิง) ÷ (K + DEF)
//   เลเวล 1 ที่ยังไม่ลงแต้มจึงได้ตัวเลขเท่าเกมวันนี้ทุกตัว
// - สเตตัสหนึ่งแต้มให้ค่าคงที่ (STR +1 ATK · VIT +2 HP) = +2% ของตัวอ้างอิงที่ Lv 1 เท่าแบบ ข ของ G4.5
//   เลเวลสูงขึ้นค่าฐานโตขึ้น เปอร์เซ็นต์ต่อแต้มจึงค่อย ๆ ลดลง ไม่พุ่งแบบคูณเปอร์เซ็นต์ล้วน
// - อาชีพให้ค่าเพิ่มต่อเลเวลต่างกัน และให้โบนัสทันทีตอนเปลี่ยนอาชีพ (สายดาบเน้นโจมตี สายพาลาดินเน้นป้องกันและเวทแสง)

/** ค่าพลังห้าค่าที่สูตรคิด */
export interface CombatStatBlock {
  atk: number;
  def: number;
  matk: number;
  mdef: number;
  hp: number;
}

/** การเติบโตของอาชีพหนึ่งขั้นในสาย Warrior */
export interface JobStatGrowth {
  /** รหัสอาชีพ (ตรงกับ GrowthSnapshot.jobId) */
  id: string;
  name: string;
  english: string;
  /** 0 ฮันเตอร์ฝึกหัด · 1 คลาส 1 · 2 คลาส 2 (แตกสาย) · 3 คลาส 3 ไฮคลาส */
  tier: 0 | 1 | 2 | 3;
  /** อาชีพก่อนหน้า · null = อาชีพเริ่มต้น */
  from: string | null;
  /** เพิ่มต่อเลเวลตัวละคร 1 ขั้น ในช่วงเลเวลของขั้นอาชีพนี้ (ช่วงเลเวลอยู่ใน JOB_LEVEL_BANDS) */
  perLevel: CombatStatBlock;
  /** ได้ทันทีเมื่อเปลี่ยนเป็นอาชีพนี้ (อาชีพเริ่มต้น = 0) */
  onChange: CombatStatBlock;
  /** ชื่อและรหัสยังเป็นตัวอย่าง V52 ของ Codex (packages/client/src/ui/warrior-career.ts) ไม่ใช่อาชีพที่มีในเกม */
  placeholder: boolean;
}

const zero: CombatStatBlock = { atk: 0, def: 0, matk: 0, mdef: 0, hp: 0 };
const block = (atk: number, def: number, matk: number, mdef: number, hp: number): CombatStatBlock => ({ atk, def, matk, mdef, hp });

/**
 * ช่วงเลเวลตัวละครของแต่ละขั้นอาชีพ ตามเอกสาร docs/design/03-2-growth-path.md (ตกลงแล้ว: เปลี่ยนอาชีพที่เลเวล 10, 50, 80)
 * เลเวลในช่วงนั้นเพิ่มค่าตามอาชีพขั้นนั้น · ถ้ายังไม่ได้เปลี่ยนอาชีพ ใช้อัตราของอาชีพที่เป็นอยู่ (เปลี่ยนช้าไม่เสียอะไร คิดใหม่ทั้งหมดตอนเปลี่ยน)
 */
export const JOB_LEVEL_BANDS: readonly { tier: 0 | 1 | 2 | 3; upTo: number }[] = [
  { tier: 0, upTo: 10 },
  { tier: 1, upTo: 50 },
  { tier: 2, upTo: 80 },
  { tier: 3, upTo: Infinity },
];

/** รหัสอาชีพเริ่มต้น (ตรงกับ GROWTH.job.startJobId) */
export const TRAINEE_JOB_ID = "hunter-trainee";

/**
 * สาย Warrior ทั้งหมด · ข้อเสนอทีม H รอเจ้าของ
 * ฮันเตอร์ฝึกหัด: ATK +3 และ HP +12 ต่อเลเวล เท่าตัวคูณดาเมจ (+6%) และ HP ตามเลเวลของเกมวันนี้ (data/progression.ts)
 */
export const WARRIOR_LINE: readonly JobStatGrowth[] = [
  { id: TRAINEE_JOB_ID, name: "ฮันเตอร์ฝึกหัด", english: "Hunter Trainee", tier: 0, from: null, perLevel: block(3, 1, 1, 1, 12), onChange: zero, placeholder: false },
  { id: "warrior", name: "นักรบ", english: "Warrior", tier: 1, from: TRAINEE_JOB_ID, perLevel: block(4, 1.5, 1, 1, 20), onChange: block(5, 3, 0, 0, 20), placeholder: true },
  { id: "blade", name: "อัศวินคมดาบ", english: "Blade Knight", tier: 2, from: "warrior", perLevel: block(6, 1.5, 1, 1, 24), onChange: block(15, 0, 0, 0, 40), placeholder: true },
  { id: "paladin", name: "พาลาดิน", english: "Paladin", tier: 2, from: "warrior", perLevel: block(4, 2.5, 2, 2, 32), onChange: block(5, 10, 10, 5, 80), placeholder: true },
  { id: "master", name: "จ้าวคมดาบ", english: "Swordmaster", tier: 3, from: "blade", perLevel: block(7, 2, 1, 1.5, 28), onChange: block(25, 5, 0, 0, 60), placeholder: true },
  { id: "royal", name: "พาลาดินหลวง", english: "Royal Paladin", tier: 3, from: "paladin", perLevel: block(5, 3, 3, 3, 40), onChange: block(10, 15, 15, 10, 120), placeholder: true },
];

export const WARRIOR_LINE_BY_ID: ReadonlyMap<string, JobStatGrowth> = new Map(WARRIOR_LINE.map((j) => [j.id, j]));

/** ค่าคงที่ของสูตร · ข้อเสนอทีม H รอเจ้าของ */
export const COMBAT_STATS = {
  /**
   * ค่าของอาชีพที่เลเวล 1 ก่อนบวกสเตตัส · เลือกให้ตัวอ้างอิง (สเตตัสเริ่มต้น STR 18 VIT 14 INT 3) ได้
   * ATK 50 · DEF 10 · MATK 10 · MDEF 10 · HP 100 (= HP เลเวล 1 ของเกมวันนี้)
   */
  base: block(32, 3, 4, 0, 72),
  /** ผลของสเตตัสต่อแต้ม (นับสเตตัสทั้งหมด รวมค่าเริ่มต้น) */
  perStat: {
    /** พลัง → ATK */
    strAtk: 1,
    /** อึด → DEF */
    vitDef: 0.5,
    /** อึด → HP */
    vitHp: 2,
    /** อึด → MDEF */
    vitMdef: 0.5,
    /** ปัญญา → MATK */
    intMatk: 2,
    /** ปัญญา → MDEF */
    intMdef: 1,
  },
  /**
   * ค่าคงที่ของการลดดาเมจ: ดาเมจที่รับ ∝ K ÷ (K + DEF) · DEF เท่า K = รับดาเมจครึ่งเดียวของคนที่ DEF 0
   * ใช้แบบหาร (ไม่ใช่ลบตรง ๆ) เพื่อไม่ให้ดาเมจเหลือ 1 เมื่อ DEF สูง และไม่ต้องตั้งมอนใหม่ทุกครั้งที่ DEF ขยับ
   */
  defenseK: 100,
} as const;
