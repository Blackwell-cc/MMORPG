// ข้อความปาร์ตี้ (G11.2 G11.3 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ชื่อข้อความอยู่ใน protocol.ts (C2S.party* S2C.party*) · รูปข้อมูลอยู่ที่นี่
// เซิร์ฟเวอร์ตัดสินทุกอย่าง: สมาชิก หัวหน้า คำเชิญ กติกา และส่วนแบ่ง · เครื่องผู้เล่นแสดงตามที่ได้รับเท่านั้น
// ทุกคำขอมี requestId · requestId เดิมได้ผลเดิม (S2C.partyResult) ไม่ทำซ้ำ
import type { PartyExpMode, PartyLootMode } from "./data/party.ts";

export type { PartyExpMode, PartyLootMode } from "./data/party.ts";

/** C2S.partyCreate · ตั้งปาร์ตี้ 1 คน (เราเป็นหัวหน้า) */
export interface PartyCreateMessage {
  requestId: string;
}

/** C2S.partyInvite · หัวหน้า (หรือคนที่ยังไม่มีปาร์ตี้) ชวนผู้เล่นที่ออนไลน์ ด้วยรหัส (คลิกตัวละครในแมพ) หรือชื่อตัวละคร */
export interface PartyInviteMessage {
  requestId: string;
  targetId?: string;
  targetName?: string;
}

/** (G11.62) C2S.partyAsk · ขอเข้าร่วมปาร์ตี้ของผู้เล่นคนนี้ (สมาชิกคนใดก็ได้) · หัวหน้าปาร์ตี้เป็นคนตอบด้วย C2S.partyAnswer */
export interface PartyAskMessage {
  requestId: string;
  targetId?: string;
  targetName?: string;
  /** (G11.116) เลือกจากรายชื่อปาร์ตี้ที่เปิดรับ (แทน targetId/targetName) */
  partyId?: string;
}

/** (G11.116) closed = ไม่อยู่ในรายชื่อ · ask = หัวหน้าต้องกดรับ · open = เข้าได้เลย */
export type PartyListing = "closed" | "ask" | "open";

export const isPartyListing = (v: unknown): v is PartyListing => v === "closed" || v === "ask" || v === "open";

/** (G11.116) C2S.partyListing · หัวหน้าเท่านั้น · เปลี่ยนหัวหน้าแล้วกลับเป็น closed */
export interface PartyListingMessage {
  requestId: string;
  listing: PartyListing;
}

/** (G11.116) หนึ่งแถวในรายชื่อปาร์ตี้ที่เปิดรับ */
export interface PartyListRow {
  partyId: string;
  leaderName: string;
  leaderLevel: number;
  leaderAvatar?: string;
  /** แมพของหัวหน้า ว่าง = ไม่รู้ */
  mapId: string;
  size: number;
  max: number;
  minLevel: number;
  maxLevel: number;
  exp: PartyExpMode;
  loot: PartyLootMode;
  listing: "ask" | "open";
  /** เราขอไว้แล้ว รอหัวหน้ากดรับ */
  asked?: true;
}

/** S2C.partyList */
export interface PartyListEvent {
  parties: PartyListRow[];
}

/**
 * C2S.partyAnswer · ตอบคำเชิญ หรือหัวหน้าตอบคำขอเข้าร่วม (G11.62)
 * rulesVersion = รุ่นกติกาที่เห็นบนหน้าคำเชิญ · ไม่ตรงกับปัจจุบัน = ไม่รับ ("rules-changed") แล้วส่งคำเชิญที่อัปเดตใหม่ให้ดูก่อน
 */
export interface PartyAnswerMessage {
  requestId: string;
  inviteId: string;
  accept: boolean;
  rulesVersion?: number;
}

/** C2S.partyLeave · ออกจากปาร์ตี้ (หัวหน้าออก = ตำแหน่งไปสมาชิกถัดไป) */
export interface PartyLeaveMessage {
  requestId: string;
}

/** C2S.partyKick (เชิญออก) และ C2S.partyLead (โอนหัวหน้า) · หัวหน้าเท่านั้น · ระบุผู้เล่นด้วยรหัสถาวร ไม่ใช่ลำดับแถว */
export interface PartyTargetMessage {
  requestId: string;
  targetId: string;
}

/** C2S.partyFollow · ติดตามสมาชิก (null = หยุด) · สถานะชั่วคราว ยกเลิกเมื่อฝ่ายใดออกจากทีม */
export interface PartyFollowMessage {
  requestId: string;
  targetId: string | null;
}

/** C2S.partyRules · หัวหน้าตั้งกติกา EXP และของแยกกัน มีผลตั้งแต่มอนตัวถัดไป · rulesVersion = รุ่นที่แก้จาก (ไม่ตรง = "rules-changed") */
export interface PartyRulesMessage {
  requestId: string;
  exp: PartyExpMode;
  loot: PartyLootMode;
  rulesVersion: number;
}

export type PartyAction = "create" | "invite" | "ask" | "answer" | "leave" | "kick" | "lead" | "follow" | "rules" | "listing";

export type PartyFailReason =
  | "bad-request"
  | "in-party"
  | "not-in-party"
  | "not-leader"
  | "not-member"
  | "self"
  | "full"
  | "not-online"
  | "unknown-player"
  | "ambiguous-name"
  | "target-in-party"
  /** (G11.62) ขอเข้าร่วมคนที่ไม่มีปาร์ตี้แล้ว · ขอปาร์ตี้นี้ไปแล้ว · ปาร์ตี้นี้มีคนรอคำตอบเต็มแล้ว */
  | "target-no-party"
  | "already-asked"
  | "asks-full"
  /** (G11.116) ปาร์ตี้ในรายชื่อปิดรับหรือไม่มีแล้ว */
  | "not-listed"
  | "already-invited"
  | "invite-gone"
  | "invite-expired"
  | "rules-changed"
  | "other-map";

/** S2C.partyResult · ผลของคำขอ 1 รายการ */
export interface PartyResult {
  requestId: string;
  action: PartyAction;
  ok: boolean;
  reason?: PartyFailReason;
  /** "ask" ที่ได้เข้าปาร์ตี้ทันที ไม่ต้องรอหัวหน้ากดรับ */
  joined?: true;
}

export interface PartyRulesView {
  exp: PartyExpMode;
  loot: PartyLootMode;
  /** เพิ่มทุกครั้งที่หัวหน้าเปลี่ยนกติกา */
  version: number;
}

export interface PartyMemberView {
  playerId: string;
  name: string;
  level: number;
  jobLevel: number;
  /** (G11.61) อาชีพ ทรง และชุดจริงของคนนี้ (avatar.ts) · เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง */
  avatar?: string;
  /** -1 = ยังไม่รู้ (ไม่อยู่ในห้องใด) */
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  /** แมพล่าสุดที่เห็น ว่าง = ไม่รู้ */
  mapId: string;
  online: boolean;
  /** (G11.115) ออฟไลน์นานกว่า PARTY.offlineYieldMs: กรอบบนจอไม่แสดง และที่นั่งนี้คนใหม่รับได้ · ไม่ใช่ = ไม่ส่ง */
  longOffline?: true;
  /** ล้มอยู่ (HP 0) */
  down: boolean;
  /**
   * เวลาเซิร์ฟเวอร์ที่ล้ม (0 = ไม่ได้ล้ม) · ไม่เลือกลุก = กลับเมืองเองที่ downAt + DEATH.autoTownMs (G3.7)
   * ยังไม่มีระบบเพื่อนชุบในทุ่ง จึงเป็นเวลารอฟื้นเอง ไม่ใช่เวลารอเพื่อนชุบ
   */
  downAt: number;
  leader: boolean;
  /** รหัสผู้เล่นที่คนนี้กำลังติดตาม ว่าง = ไม่ได้ติดตาม */
  following: string;
  /** ลำดับเข้า (เรียงแถวตามนี้) */
  joinedAt: number;
}

/** S2C.party · ปาร์ตี้ของเราทั้งก้อน (ส่งเมื่อเปลี่ยน) · party = null เมื่อไม่มีปาร์ตี้ */
export interface PartySnapshot {
  party: PartyView | null;
}

export interface PartyView {
  partyId: string;
  leaderId: string;
  max: number;
  rules: PartyRulesView;
  /** (G11.116) เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง */
  listing?: PartyListing;
  members: PartyMemberView[];
  /** คำเชิญที่ยังรอตอบ (ชื่อผู้ถูกชวน) */
  pending: { inviteId: string; name: string; expiresAt: number }[];
}

/** คำเชิญที่ส่งถึงเรา (S2C.partyInvites ทั้งรายการเมื่อเปลี่ยน) */
export interface PartyInviteView {
  inviteId: string;
  /** (G11.62) true = คนนี้ขอเข้าร่วมปาร์ตี้ของเรา (ส่งถึงหัวหน้าเท่านั้น) · ไม่มี = เขาชวนเรา */
  ask?: true;
  fromId: string;
  fromName: string;
  fromLevel: number;
  /** (G11.61) อาชีพ ทรง และชุดจริงของคนนี้ (avatar.ts) · เซิร์ฟเวอร์รุ่นเก่าไม่ส่ง */
  fromAvatar?: string;
  /** แมพของผู้ชวน ว่าง = ไม่รู้ */
  mapId: string;
  /** ชื่อสมาชิกตอนนี้ (รวมผู้ชวน) */
  members: string[];
  max: number;
  rules: PartyRulesView;
  /** เวลาเซิร์ฟเวอร์ (Date.now ของเซิร์ฟเวอร์) */
  expiresAt: number;
}

export interface PartyInvitesEvent {
  invites: PartyInviteView[];
}

export type PartyEventKind = "joined" | "left" | "kicked" | "leader" | "rules" | "declined" | "expired" | "disbanded" | "removed-offline" | "ask-declined" | "ask-expired" | "ask-full" | "switched";

/** S2C.partyEvent · เหตุการณ์สั้นสำหรับข้อความแจ้ง (สถานะจริงอยู่ใน S2C.party) */
export interface PartyEvent {
  kind: PartyEventKind;
  /** ชื่อคนที่เกิดเหตุการณ์ (คนเข้า ออก ถูกเชิญออก หัวหน้าใหม่ คนที่ปฏิเสธ) */
  name: string;
  /** true = เหตุการณ์เกิดกับเราเอง (เราถูกเชิญออก เราเป็นหัวหน้าใหม่) */
  you?: boolean;
  /** (G11.63) "switched": ชื่อตัวละครเดิมของบัญชีเดียวกัน (name = ตัวใหม่) */
  from?: string;
}
