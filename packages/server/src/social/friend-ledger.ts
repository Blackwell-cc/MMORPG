// ที่บันทึกเพื่อนและคำขอ (G11.17 G11.19 G11.21 · แชมป์ ทีม E 16 ธ.ค. 2026 · ฐานข้อมูลรุ่น 11)
// ตัวจริง: SQLite (persistence/friend-sql.ts ผ่าน SqliteSaveBackend) · ตัวในหน่วยความจำ: testing/memory-friends.ts
// ทั้งสองตัดสินด้วย decideFriend (shared/rules/friends.ts) ผลจึงตรงกัน · บริการ (social-service.ts) ตรวจผู้ส่ง เป้าหมาย และการบล็อกก่อนเรียก
import type { FriendAction } from "@upclass/shared";
import type { FriendStep } from "@upclass/shared/rules/friends.ts";

export interface FriendLink {
  friendId: string;
  /** ดาวของเจ้าของแถว */
  favorite: boolean;
  /** เป็นเพื่อนกันตั้งแต่ (ms) */
  since: number;
}

export interface PendingRequest {
  /** อีกฝ่าย (คำขอเข้า = คนขอ · คำขอออก = คนที่เราขอ) */
  playerId: string;
  at: number;
}

/** ความสัมพันธ์ทั้งหมดของผู้เล่น 1 คน เรียงตามเวลา */
export interface FriendGraph {
  friends: FriendLink[];
  incoming: PendingRequest[];
  outgoing: PendingRequest[];
}

/** ข้อมูลสาธารณะจากตัวละครที่บันทึก (คนที่ไม่ได้อยู่ในห้องไหน) */
export interface PlayerCard {
  playerId: string;
  name: string;
  level: number;
  /** บันทึกล่าสุดของตัวละคร (ms) ใช้เป็นเวลาที่เห็นล่าสุดเมื่อเซิร์ฟเวอร์ไม่เห็นเอง */
  lastActiveAt: number;
}

export interface FriendCommit {
  playerId: string;
  targetId: string;
  action: FriendAction;
  /** favorite เท่านั้น */
  on?: boolean;
  /** ฝั่งใดฝั่งหนึ่งบล็อกอีกฝั่ง (บริการถาม G11.5 มาแล้ว) */
  blocked: boolean;
  now: number;
}

export type NameLookup = { playerId: string } | "ambiguous" | undefined;

/** ทุก commit อ่านสถานะคู่ ตัดสิน และเขียนในรายการเดียว ไม่สำเร็จไม่เขียนอะไร · ผู้เล่นที่ไม่มีในฐานข้อมูล = not-found */
export interface FriendLedger {
  friendGraph(playerId: string): Promise<FriendGraph>;
  commitFriend(input: FriendCommit): Promise<FriendStep>;
  /** เฉพาะรหัสที่มีจริง (ลำดับไม่แน่นอน) */
  playerCards(ids: readonly string[]): Promise<PlayerCard[]>;
  /** ชื่อที่ตั้งเอง (G1.2) เทียบด้วยกุญแจชื่อ · ชื่ออัตโนมัติเดิมเทียบตรงตัว ซ้ำหลายคน = "ambiguous" */
  findPlayerByName(name: string): Promise<NameLookup>;
}
