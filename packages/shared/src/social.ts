// ข้อความเพื่อนและโปรไฟล์ (G11.16 G11.17 G11.19 G11.20 G11.21) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ชื่อข้อความอยู่ใน protocol.ts (C2S.friend C2S.profile · S2C.friends S2C.friendResult S2C.friendEvent S2C.profile) · รูปข้อมูลอยู่ที่นี่
// เซิร์ฟเวอร์ตัดสินและบันทึกทุกอย่าง (ฐานข้อมูลรุ่นใหม่หลัง 10: friend_links friend_requests) · เครื่องผู้เล่นแสดงตามที่ได้รับเท่านั้น
// ทุกคำขอมี requestId · requestId เดิมได้ผลเดิม ไม่ทำซ้ำ · ส่งคำขอซ้ำถึงคนเดิมไม่สร้างคำขอเพิ่ม
import type { Quality } from "./data/meadow-quality.ts";
import type { EquipSlot } from "./protocol.ts";

/**
 * request = ขอเป็นเพื่อน (อีกฝ่ายขอเรามาก่อนแล้ว = เป็นเพื่อนทันที) · accept / decline = ตอบคำขอที่ได้รับ · cancel = ยกเลิกคำขอที่เราส่ง
 * remove = ลบเพื่อนทั้งสองฝั่ง (ดาวที่ติดไว้หายไปด้วย ไม่บล็อกแชต) · favorite = ติดหรือเอาดาวออก (on)
 */
export type FriendAction = "request" | "accept" | "decline" | "cancel" | "remove" | "favorite";

/**
 * C2S.friend · targetId (จากชื่อในแชต แถวปาร์ตี้ รายชื่อเพื่อน) หรือ targetName (พิมพ์ชื่อในช่องเพิ่มเพื่อน)
 * on ใช้กับ favorite เท่านั้น
 */
export interface FriendMessage {
  requestId: string;
  action: FriendAction;
  targetId?: string;
  targetName?: string;
  on?: boolean;
}

export type FriendFailReason =
  | "bad-request"
  | "self"
  | "not-found"
  /** ชื่อนี้มีหลายตัวละคร (ชื่ออัตโนมัติก่อน G1.2) ให้เลือกจากชื่อในแชตหรือแถวแทน */
  | "ambiguous"
  | "already-friends"
  | "no-request"
  | "not-friends"
  | "my-list-full"
  | "their-list-full"
  | "too-many-requests"
  | "their-requests-full"
  /** บล็อกกันอยู่ (ไม่บอกว่าใครบล็อกใคร) */
  | "unavailable"
  | "unavailable-service";

/** sent ส่งคำขอแล้ว · already-sent เคยส่งแล้ว (ไม่สร้างใหม่) · friends เป็นเพื่อนแล้ว · ที่เหลือตามชื่อ */
export type FriendOutcome = "sent" | "already-sent" | "friends" | "declined" | "cancelled" | "removed" | "starred" | "unstarred";

/** S2C.friendResult · ตอบคนส่งเท่านั้น */
export interface FriendResult {
  requestId: string;
  action: FriendAction;
  ok: boolean;
  outcome?: FriendOutcome;
  reason?: FriendFailReason;
  /** อีกฝ่าย (เมื่อหาเจอ) */
  targetId?: string;
  name?: string;
}

/** เพื่อน 1 คนในรายชื่อ · ค่าที่ไม่มีหรือไม่อนุญาตให้เห็นไม่ส่งมา (เครื่องผู้เล่นซ่อนช่องนั้น ห้ามเดา) */
export interface FriendView {
  playerId: string;
  name: string;
  level: number;
  /** (G11.61) อาชีพ ทรง และชุดจริงของคนนี้ (avatar.ts) · เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง */
  avatar?: string;
  online: boolean;
  /** ดาวของเรา (แยกรายผู้ใช้) */
  favorite: boolean;
  /** เป็นเพื่อนกันตั้งแต่ (ms) */
  since: number;
  /** ออนไลน์และอนุญาต: แมพที่อยู่ตอนนี้ */
  mapId?: string;
  /** (G11.62) ออนไลน์และมีปาร์ตี้: ปุ่มชวนเป็น "ขอเข้าร่วมปาร์ตี้" */
  inParty?: true;
  /** ยังไม่มีระบบเซิร์ฟเวอร์และช่อง: ไม่ส่ง */
  server?: string;
  channel?: number;
  /** ออฟไลน์: เวลาที่เห็นล่าสุด (ms) · ไม่รู้ = ไม่ส่ง */
  lastSeenAt?: number;
}

/** คำขอ 1 รายการ · คำขอเข้า = คนที่ขอเรา · คำขอออก = คนที่เราขอ */
export interface FriendRequestView {
  playerId: string;
  name: string;
  level: number;
  /** (G11.61) อาชีพ ทรง และชุดจริงของคนนี้ (avatar.ts) · เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง */
  avatar?: string;
  /** เวลาที่ส่ง (ms) */
  at: number;
}

/** S2C.friends · ทั้งก้อน ส่งเมื่อเปลี่ยนและเมื่อได้ที่นั่งใหม่ (ย้ายแมพ เชื่อมใหม่) */
export interface FriendsSnapshot {
  friends: FriendView[];
  incoming: FriendRequestView[];
  outgoing: FriendRequestView[];
  maxFriends: number;
}

/** S2C.friendEvent · ข้อความแจ้งสั้น (คำขอใหม่ คำขอของเราได้รับการตอบรับ) */
export interface FriendEvent {
  kind: "request-in" | "accepted";
  playerId: string;
  name: string;
}

/** C2S.profile · ดูโปรไฟล์จากรหัส (ชื่อในแชต แถวปาร์ตี้ รายชื่อเพื่อน คำขอ) หรือชื่อ */
export interface ProfileMessage {
  requestId: string;
  targetId?: string;
  targetName?: string;
}

export type ProfileFailReason = "bad-request" | "not-found" | "ambiguous" | "too-fast" | "unavailable-service";

/** self = ตัวเอง · friend = เพื่อนกัน · incoming = เขาขอเรามา · outgoing = เราขอเขาไป · none = ยังไม่รู้จัก */
export type ProfileRelation = "self" | "friend" | "incoming" | "outgoing" | "none";

/**
 * (G11.129) ของ 1 ชิ้นที่เจ้าของโปรไฟล์สวมอยู่ · เท่าที่คนอื่นเห็นได้เท่านั้น
 * ไม่มีรหัสกอง รหัสชิ้น (Quality.instanceId) สถานะล็อก ของในกระเป๋า หรือเงิน
 */
export interface ProfileGear {
  slot: EquipSlot;
  itemTypeId: string;
  quality?: Pick<Quality, "grade" | "options">;
  forgeLevel?: number;
}

/**
 * โปรไฟล์ที่เปิดเผยได้ · ทุกคนเห็นชื่อ เลเวล เลเวลอาชีพ และความสัมพันธ์
 * online / party ไม่ส่งเมื่อเจ้าของโปรไฟล์บล็อกเรา · mapId เฉพาะเพื่อนที่ออนไลน์และไม่บล็อกกัน
 * guild: ข้อมูลกิลด์สาธารณะ หรือ null เมื่อยังไม่มีกิลด์
 */
export interface ProfileView {
  playerId: string;
  name: string;
  level: number;
  /** (G11.61) อาชีพ ทรง และชุดจริงของคนนี้ (avatar.ts) · เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง */
  avatar?: string;
  jobLevel?: number;
  online?: boolean;
  /** ออนไลน์อยู่ในปาร์ตี้ = จำนวนสมาชิกและสูงสุด · ไม่อยู่ = null */
  party?: { size: number; max: number } | null;
  guild: { id: string; name: string; level: number } | null;
  relation: ProfileRelation;
  mapId?: string;
  /**
   * (G11.129) อุปกรณ์ที่สวมอยู่ ตามลำดับ EQUIP_SLOTS ไม่รวมช่องแฟชั่น · ช่องที่ไม่มีในรายการ = ว่าง
   * ไม่ส่งเมื่อเจ้าของโปรไฟล์บล็อกเรา หรืออ่านไม่ได้ (เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง)
   */
  gear?: ProfileGear[];
}

/** S2C.profile */
export interface ProfileResult {
  requestId: string;
  ok: boolean;
  reason?: ProfileFailReason;
  profile?: ProfileView;
}
