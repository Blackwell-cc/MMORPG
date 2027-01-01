// ตารางปาร์ตี้ (G11.2 G11.3 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// **ตัวเลขทุกตัวเป็นค่าทดลอง ยังไม่อนุมัติ** ปรับได้ที่นี่ที่เดียว เซิร์ฟเวอร์และเครื่องผู้เล่นอ่านตารางเดียวกัน
// ที่มา: docs/design/03-6-social.md (สูงสุด 5 คน ×1.1 กองกลางเป็นค่าทดลอง) · coord/visual-handoff-auto.md (G12.5 G11.10 G11.11)
// ชื่อกติกาภาษาไทยตามภาพที่เจ้าของอนุมัติ previews/auto-settings/b-party/sharing.png

/** วิธีแบ่ง EXP: เท่ากัน / ตามส่วนร่วม / ผู้สังหารได้ทั้งหมด */
export const PARTY_EXP_MODES = ["equal", "contribution", "killer"] as const;
export type PartyExpMode = (typeof PARTY_EXP_MODES)[number];

/** วิธีแบ่งของดรอป: ของใครของมัน / ใครเก็บก่อนได้ก่อน / สุ่มผู้รับ / แบ่งเท่ากัน */
export const PARTY_LOOT_MODES = ["personal", "first-come", "random", "equal"] as const;
export type PartyLootMode = (typeof PARTY_LOOT_MODES)[number];

/**
 * (G5.209 เจ้าของสั่ง 1 ม.ค. 2027) บัฟที่ใช้ร่วมกันถึงเพื่อนในปาร์ตี้ที่ยืนห่างไม่เกินนี้และไม่มีของบัง
 * ใช้กับเกราะปฐพี พรแห่งวารี (Cleric) และปีกหนุนศร (Archer) · ท่าที่มีวงของตัวเอง (วิหาร มหาธารา ธงชัย) ใช้วงนั้น
 */
export const PARTY_BUFF_REACH = 500;

export const PARTY = {
  /** สมาชิกสูงสุดรวมหัวหน้า (03-6 ข้อเสนอที่เจ้าของรับ) */
  maxMembers: 5,
  /** คำเชิญหมดอายุ (ค่าทดลอง) */
  inviteTtlMs: 60_000,
  /** (G11.115 เจ้าของสั่ง 1 ม.ค. 2027) สมาชิกที่ออกจากเกมยังมีที่ในปาร์ตี้นานเท่านี้ แล้วถูกนำออก · พักข้ามคืนแล้วกลับมาด้วยตัวไหนก็ได้ */
  offlineKeepMs: 24 * 60 * 60_000,
  /**
   * (G11.115) ออฟไลน์นานกว่านี้ต้องไม่ขวางใคร: ปาร์ตี้เต็มแล้วคนใหม่รับที่นั่งของคนที่ออฟไลน์นานสุด
   * กรอบปาร์ตี้บนจอซ่อนแถว (หน้าต่างปาร์ตี้ยังแสดง) และปาร์ตี้ที่เหลือคนนี้คนเดียวปิด
   */
  offlineYieldMs: 10 * 60_000,
  /** หัวหน้าหลุดนานเท่านี้ ตำแหน่งย้ายไปสมาชิกที่ออนไลน์คนแรกตามลำดับเข้า · นานพอให้เลือกตัวละครใหม่ (G11.115) */
  leaderHandoffMs: 3 * 60_000,
  /** (G11.116) หน้าค้นหาปาร์ตี้ที่เปิดอยู่ขอรายชื่อใหม่ทุกเท่านี้ · เซิร์ฟเวอร์ตอบไม่ถี่กว่า browseGapMs และไม่เกิน browseMax แถว */
  browseMs: 3_000,
  browseGapMs: 300,
  browseMax: 40,
  /** (G11.63) เปิดสองตัวของบัญชีเดียวกันสองหน้าต่าง: ตัวในปาร์ตี้หายไปนานเท่านี้ อีกตัวจึงรับที่ต่อ */
  twinSeatMs: 60_000,
  /** (G11.115) หลังเปิดเซิร์ฟเวอร์: บัญชีมีตัวเดียวในเกม เล่นมานานเท่านี้แล้วรับที่ของตัวเดิมได้ */
  restoredSwitchMs: 10_000,
  /** ย้ายแมพ: ไม่มีห้องถือตัวละครไม่เกินเท่านี้ยังนับว่าออนไลน์ (กำลังเดินทาง) ไม่ขึ้นออฟไลน์กะพริบ */
  travelGraceMs: 8_000,
  /** ส่งค่าสมาชิก (HP MP เลเวล สถานะ) ให้ทุกคนไม่ถี่กว่านี้ (ค่าทดลอง) */
  syncMs: 250,
  /** จำผลคำขอปาร์ตี้ล่าสุดต่อผู้เล่นเท่านี้รายการ (requestId เดิมได้ผลเดิม ไม่ทำซ้ำ) */
  requestMemory: 32,
  /** ชื่อตัวละครที่ใช้ชวนยาวไม่เกินเท่านี้ (code point) */
  nameMaxLength: 32,
  exp: {
    /** ค่าเริ่มต้นตามกติกาเดิม: EXP เท่ากัน */
    defaultMode: "equal" as PartyExpMode,
    /**
     * ตัวคูณกองกลางของส่วนที่ปาร์ตี้ได้ ตามจำนวนสมาชิกที่มีสิทธิ์ (ช่อง 0 = 1 คน) · 03-6 ×1.1 เป็นค่าทดลอง
     * เล่นด้วยกันคุ้มกว่าคนเดียวเล็กน้อย (เสาหลักข้อ 5) · ยังไม่ปรับตามส่วนต่างเลเวล (03-6 คำถามที่ 1 ข้อ ก รอระบบเลเวลมอน)
     */
    poolBonus: [1, 1.1, 1.1, 1.1, 1.1],
  },
  loot: {
    /** ค่าเริ่มต้นตามกติกาเดิม: ของใครของมัน */
    defaultMode: "personal" as PartyLootMode,
    /**
     * ของใครของมัน: สมาชิกที่มีสิทธิ์แต่ละคนสุ่มตารางดรอปของตัวเอง โอกาสแต่ละแถว × ค่านี้ตามจำนวนคน (ช่อง 0 = 1 คน)
     * รวมทั้งทีมได้ของราว 1.1 เท่าของคนเดียว (2 × 0.55) ไม่ใช่คูณตามจำนวนคน (ค่าทดลอง)
     */
    personalChance: [1, 0.55, 0.37, 0.28, 0.22],
  },
  /** ติดตามสมาชิก: เดินเข้าหาจนห่างไม่เกินเท่านี้ (หน่วยโลก) แล้วหยุดรอ · เครื่องผู้เล่นเดินเอง เซิร์ฟเวอร์ตรวจการเดินตามปกติ */
  followGap: 90,
} as const;

/**
 * (G11.117 เจ้าของสั่ง 1 ม.ค. 2027) EXP ที่เพื่อนตีมาแบ่งกันเมื่อ
 * 1) อยู่แมพเดียวกันและห่างจากมอนที่ตายไม่เกิน reach (ราวหนึ่งจอครึ่ง) · คนที่ตีมอนตัวนั้นเองได้ส่วนของตัวเองเสมอ
 * 2) เลเวลห่างจากคนที่ตีไม่มาก: ห่างไม่เกิน fullGap ได้เต็ม · เกินแล้วลดเลเวลละ stepPct · ห่างมากจนเหลือ 0 = ไม่ได้ส่วนที่เพื่อนตี
 * ส่วนที่ถูกลดกลับไปเป็นของคนที่ตี ไม่หายไปไหน · ตัวเลขเป็นค่าเริ่มต้นของทีม เจ้าของยังไม่ได้กำหนด
 */
export const PARTY_SHARE = { reach: 900, fullGap: 5, stepPct: 10 } as const;

/** เปอร์เซ็นต์ของส่วนแบ่ง EXP ที่คนเลเวล a ได้จากมอนที่คนเลเวล b ตี (สลับกันได้ผลเท่ากัน) */
export function partySharePct(a: number, b: number): number {
  return Math.max(0, Math.min(100, 100 - (Math.abs(a - b) - PARTY_SHARE.fullGap) * PARTY_SHARE.stepPct));
}

/** เลเวลห่างตั้งแต่เท่านี้ไม่ได้ EXP จากเพื่อนเลย */
export const PARTY_SHARE_NONE_GAP = PARTY_SHARE.fullGap + 100 / PARTY_SHARE.stepPct;

/**
 * (G11.118 เจ้าของสั่ง 1 ม.ค. 2027) บัฟตามจำนวนสมาชิกที่ออนไลน์อยู่ (แมพไหนก็ได้)
 * ครบ 4 คน: น้ำหนักกระเป๋า +5% · ครบ 5 คน: โอกาสดรอปไอเทม +5% เพิ่มอีกอย่าง
 */
export const PARTY_BONUSES = [
  { members: 4, kind: "carry", pct: 5, name: "น้ำหนักกระเป๋า +5%" },
  { members: 5, kind: "drop", pct: 5, name: "โอกาสดรอปไอเทม +5%" },
] as const;

export interface PartyBonus {
  carryPct: number;
  dropPct: number;
}

/** บัฟของปาร์ตี้ที่มีสมาชิกออนไลน์เท่านี้คน */
export function partyBonus(online: number): PartyBonus {
  const of = (kind: (typeof PARTY_BONUSES)[number]["kind"]) => PARTY_BONUSES.reduce((sum, b) => (b.kind === kind && online >= b.members ? sum + b.pct : sum), 0);
  return { carryPct: of("carry"), dropPct: of("drop") };
}

/** ชื่อกติกาภาษาไทยตามภาพอนุมัติ (sharing.png) */
export const PARTY_EXP_LABEL: Readonly<Record<PartyExpMode, { name: string; hint: string }>> = {
  equal: { name: "แบ่งเท่ากัน", hint: "สมาชิกที่มีสิทธิ์ได้รับ EXP คนละส่วนเท่ากัน" },
  contribution: { name: "ตามส่วนร่วม", hint: "นับทั้งการโจมตี การป้องกัน และการช่วยเพื่อน" },
  killer: { name: "แยกตามผู้สังหาร", hint: "คนที่กำจัดมอนสเตอร์ได้รับ EXP ของตัวนั้น" },
};

export const PARTY_LOOT_LABEL: Readonly<Record<PartyLootMode, { name: string; hint: string }>> = {
  personal: { name: "ของใครของมัน", hint: "แต่ละคนเห็นและเก็บเฉพาะของที่สุ่มให้ตัวเอง" },
  "first-come": { name: "ใครเก็บก่อนได้ก่อน", hint: "ทุกคนเห็นของกองเดียวกัน ใครหยิบก่อนจะได้ไป" },
  random: { name: "สุ่มผู้รับ", hint: "สุ่มผู้รับใหม่ทีละชิ้นจากสมาชิกที่มีสิทธิ์" },
  equal: { name: "แบ่งเท่ากัน", hint: "หารจำนวนของที่ซ้อนได้ ของชิ้นเดียวให้วนคิวรับ" },
};

export function isPartyExpMode(v: unknown): v is PartyExpMode {
  return typeof v === "string" && (PARTY_EXP_MODES as readonly string[]).includes(v);
}

export function isPartyLootMode(v: unknown): v is PartyLootMode {
  return typeof v === "string" && (PARTY_LOOT_MODES as readonly string[]).includes(v);
}

/** ค่าในตารางตามจำนวนคน (1..max) · เกินตารางใช้ช่องสุดท้าย */
export function byPartySize(table: readonly number[], members: number): number {
  if (table.length === 0) return 1;
  const i = Math.min(table.length - 1, Math.max(0, Math.floor(members) - 1));
  return table[i]!;
}
