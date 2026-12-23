// (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026 เจ้าของสั่ง) ลบตัวละครแบบเก็บข้อมูล ไม่เปลี่ยนโครงเซฟ (รุ่น 13)
// - player_key เปลี่ยนเป็นป้าย deleted.<เวลา ms>.<กุญแจเดิม> และ name_key ว่าง: ช่องตัวละครกับชื่อว่างให้สร้างใหม่ได้
// - ของ เลเวล ภารกิจ ประวัติ อยู่กับ player_id เดิมทั้งหมด · ตัวละครใหม่ในช่องเดิมได้ player_id ใหม่ (เริ่มใหม่หมด)
// - เพื่อนและคำขอเป็นเพื่อนทั้งสองฝั่งถูกลบในรายการเดียวกัน · ค้นชื่อ บัตรผู้เล่น และรายการบล็อกไม่เห็นตัวละครที่ลบ (friend-sql.ts)
// - กู้คืนด้วย tools/restore-character.mts ตอนเซิร์ฟเวอร์ปิดเท่านั้น (เพื่อนที่ลบไปไม่กลับมา)

export const DELETED_KEY_PREFIX = "deleted.";

/** เงื่อนไข SQL: แถว players นี้ยังไม่ถูกลบ (ใช้กับตาราง players ที่ไม่มีชื่อย่อ หรือส่งชื่อย่อ) */
export function liveSql(alias = ""): string {
  return `${alias ? alias + "." : ""}player_key NOT LIKE '${DELETED_KEY_PREFIX}%'`;
}

/** ป้ายของตัวละครที่ลบ · กุญแจเดิมอยู่ท้ายป้าย (กู้คืนใช้) */
export function tombstoneKey(now: number, playerKey: string): string {
  if (!Number.isSafeInteger(now) || now < 0) throw new RangeError("now ต้องเป็นจำนวนเต็มบวก");
  if (playerKey.startsWith(DELETED_KEY_PREFIX)) throw new RangeError("ตัวละครนี้ถูกลบแล้ว");
  return `${DELETED_KEY_PREFIX}${now}.${playerKey}`;
}

/** อ่านป้าย · ไม่ใช่ป้าย = undefined */
export function parseTombstone(key: string): { deletedAt: number; playerKey: string } | undefined {
  const m = /^deleted\.(\d+)\.(.+)$/s.exec(key);
  return m ? { deletedAt: Number(m[1]), playerKey: m[2]! } : undefined;
}

export interface DeleteCharacterInput {
  playerId: string;
  /** กุญแจที่ช่องตัวละครชี้อยู่ตอนนี้ (ไม่ตรง = ไม่ลบ) */
  playerKey: string;
  now: number;
}

export interface CharacterDeleter {
  /**
   * ลบตัวละครในรายการเดียว (รอดิสก์): ป้ายแทนกุญแจ ล้าง name_key ลบเพื่อนและคำขอทั้งสองฝั่ง
   * false = ไม่มีตัวละครนี้ด้วยกุญแจนี้แล้ว (ลบไปแล้ว หรือช่องเปลี่ยน) ไม่เขียนอะไร
   */
  deleteCharacter(input: DeleteCharacterInput): Promise<boolean>;
}
