// บันทึกข้อความในกล่องแชต · เจ้าของไฟล์: แชมป์ (เดิม r8 13 ธ.ค. · G11.4 แชต A 16 ธ.ค. 2026)
// มีสองแบบ: บรรทัดระบบในเครื่อง (เข้าแมพ ได้ EXP เก็บของ ภารกิจ ขายของ จากเหตุการณ์ที่เซิร์ฟเวอร์ยืนยัน)
// และข้อความผู้เล่น (S2C.chat ที่เซิร์ฟเวอร์ส่งต่อแล้วเท่านั้น ข้อความของเราขึ้นเมื่อเซิร์ฟเวอร์ส่งกลับมา ไม่ขึ้นก่อน)
// แสดง `ชื่อผู้ส่ง: ข้อความ` ตาม G11.14 · ทวิภาคเป็นตัวแสดงผล ไม่ใช่ส่วนของชื่อ · ไม่เก็บลงเครื่อง (รีโหลดแล้วหาย)
import type { ChatChannel, ChatEvent, ChatRejectReason } from "@upclass/shared";
import type { ChatKind, ChatLine } from "../view/renderer.ts";
import { handWords } from "./touch-mode.ts";

/** แท็กหน้าบรรทัดระบบและสีตามแบบ V34 (hud32.mjs: [ระบบ] ทอง [ได้รับ] เขียวมิ้นต์ [ต่อสู้] ทอง) · [ขาย] ใช้สีมิ้นต์แบบของที่ได้ */
export const CHAT_TAGS: Readonly<Record<Exclude<ChatKind, "chat">, { tag: string; color: string }>> = {
  system: { tag: "ระบบ", color: "#ffe1a0" },
  loot: { tag: "ได้รับ", color: "#a0efc6" },
  combat: { tag: "ต่อสู้", color: "#ffe1a0" },
  // (G15.61 แชมป์) ใช้กับซื้อ ขาย ซื้อคืน และปรุงยา เดิมขึ้น "ขาย" ตอนซื้อด้วย
  trade: { tag: "ร้านค้า", color: "#a0efc6" },
};

/** แท็บแชต A (G11.13) · (G11.67 เจ้าของสั่ง 30 ธ.ค. 2026) ทั้งหมด = คนคุยกันเท่านั้น · ระบบ = EXP ของที่ได้ ร้านค้า และทุกบรรทัดที่ไม่ใช่คนพิมพ์ */
export const CHAT_TABS = [
  { id: "all", label: "ทั้งหมด" },
  { id: "world", label: "โลก" },
  { id: "party", label: "ปาร์ตี้" },
  { id: "guild", label: "กิลด์" },
  { id: "whisper", label: "ส่วนตัว" },
  { id: "system", label: "ระบบ" },
] as const;

export type ChatTabId = (typeof CHAT_TABS)[number]["id"];

/** แท็กช่องในแท็บทั้งหมด (โลกไม่มีแท็ก) */
export const CHANNEL_TAG: Readonly<Record<Exclude<ChatChannel, "world">, { tag: string; color: string }>> = {
  party: { tag: "ปาร์ตี้", color: "#91e8c3" },
  guild: { tag: "กิลด์", color: "#e5c179" },
  whisper: { tag: "กระซิบ", color: "#e9b8ff" },
};

/** สีชื่อผู้ส่งตามแบบ A: ตัวเราฟ้า คนอื่นทอง/มิ้นต์ตามรหัส (คนเดิมได้สีเดิมเสมอ) */
export const SELF_COLOR = "#a6d8ff";
const OTHER_COLORS = ["#ffda89", "#91e8c3"] as const;

export function senderColor(fromId: string, selfId: string | undefined): string {
  if (selfId && fromId === selfId) return SELF_COLOR;
  let h = 0;
  for (let i = 0; i < fromId.length; i++) h = (h * 31 + fromId.charCodeAt(i)) >>> 0;
  return OTHER_COLORS[h % OTHER_COLORS.length]!;
}

/** ชั่วโมง:นาที ตามเวลาเครื่อง (เวลาส่งจากเซิร์ฟเวอร์) */
export function chatTime(at: number): string {
  const d = new Date(at);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** ข้อความแสดงในบรรทัด: ชื่อ + ทวิภาค (แยกจากชื่อ) */
export function senderLabel(name: string): string {
  return `${name}:`;
}

export class ChatLog {
  /** (G11.67) เก็บแยกกัน: บรรทัดระบบตอนฟาร์มไม่ดันข้อความคนคุยหายจากประวัติ */
  private readonly talk: ChatLine[] = [];
  private readonly system: ChatLine[] = [];
  private readonly ids = new Set<string>();
  private blocked: ReadonlySet<string> = new Set();

  /** max = จำนวนบรรทัดล่าสุดที่เก็บ ของแต่ละแบบ */
  constructor(private readonly max = 100) {}

  /** เพิ่มบรรทัด (ระบบ: ฉากเรียกครั้งเดียวต่อเหตุการณ์ · ผู้เล่น: ตามรหัสข้อความ ได้ซ้ำไม่ขึ้นซ้ำ) */
  add(line: ChatLine): boolean {
    if (line.kind === "chat") {
      const e = line.chat;
      if (!e || this.ids.has(e.id) || !e.text.trim()) return false;
      this.ids.add(e.id);
      this.talk.push({ kind: "chat", text: e.text, chat: e });
      while (this.talk.length > this.max) this.ids.delete(this.talk.shift()!.chat!.id);
    } else {
      const text = line.text.trim();
      if (!text) return false;
      this.system.push({ kind: line.kind, text });
      while (this.system.length > this.max) this.system.shift();
    }
    return true;
  }

  /** ซ่อนข้อความของคนที่บล็อก (รวมที่ขึ้นไปแล้ว) · ปลดแล้วกลับมาเห็นที่ยังเก็บอยู่ */
  setBlocked(ids: Iterable<string>): void {
    this.blocked = new Set(ids);
  }

  /** บรรทัดล่าสุด n บรรทัดของแท็บนี้ (เก่าไปใหม่) */
  visible(tab: ChatTabId, n: number): ChatLine[] {
    if (tab === "system") return this.system.slice(-n);
    return this.talk.filter(({ chat }) => !!chat && (tab === "all" || chat.channel === tab) && !this.blocked.has(chat.fromId)).slice(-n);
  }

  /** คนที่คุยส่วนตัวด้วยล่าสุด (ไม่ใช่ตัวเรา) */
  lastWhisperPeer(selfId: string | undefined): { playerId: string; name: string } | undefined {
    for (let i = this.talk.length - 1; i >= 0; i--) {
      const e = this.talk[i]!.chat;
      if (e?.channel !== "whisper") continue;
      if (this.blocked.has(e.fromId)) continue;
      if (e.fromId !== selfId) return { playerId: e.fromId, name: e.fromName };
      if (e.toId && e.toName) return { playerId: e.toId, name: e.toName };
    }
    return undefined;
  }

  find(messageId: string): ChatEvent | undefined {
    return this.talk.find((l) => l.chat?.id === messageId)?.chat;
  }

  clearGuild(): void { for(let i=this.talk.length-1;i>=0;i--){const line=this.talk[i];if(line?.chat?.channel==="guild"){this.ids.delete(line.chat.id);this.talk.splice(i,1);}} }
  get size(): number {
    return this.talk.length + this.system.length;
  }
}

/** (G11.58) Safari บนคอมส่ง Enter ที่ยืนยันตัวอักษรหลัง compositionend · มือถือไม่ใช่: แป้น Android จบการผสมก่อน Enter จริงของผู้เล่นพอดี */
export function enterAfterComposition(userAgent: string, touchPoints: number): boolean {
  return !touchPoints && /AppleWebKit/.test(userAgent) && !/Chrome|Chromium|Android/.test(userAgent);
}

/** ข้อความระหว่างผสมตัวอักษร (IME) · lateEnter = เบราว์เซอร์ที่ต้องกันเวลาสั้น ๆ หลังจบการผสมด้วย (enterAfterComposition) */
export function isImeEnter(e: { isComposing?: boolean; keyCode?: number }, composing: boolean, msSinceCompositionEnd: number, lateEnter = false): boolean {
  return composing || e.isComposing === true || e.keyCode === 229 || (lateEnter && msSinceCompositionEnd < 50);
}

/** ช่องที่ช่องพิมพ์จะส่ง ตามแท็บที่เปิด · ทั้งหมด/ระบบ ใช้ช่องที่เลือกไว้ในปุ่มช่อง */
export type ComposerTarget =
  | { channel: "world" | "party" | "guild"; label: string }
  | { channel: "whisper"; to: string; label: string }
  | { channel: "none"; label: string; reason: string };

export function composerTarget(tab: ChatTabId, chosen: "world" | "party" | "whisper" | "guild", peer: { name: string } | undefined, guildAvailable = false): ComposerTarget {
  const pick = tab === "world" || tab === "party" || tab === "whisper" ? tab : tab === "guild" ? "guild" : chosen;
  if (pick === "guild") return guildAvailable ? { channel: "guild", label: "กิลด์" } : { channel: "none", label: "กิลด์", reason: CHAT_TEXT.guildClosed };
  if (pick === "whisper") return peer ? { channel: "whisper", to: peer.name, label: `ถึง ${peer.name}` } : { channel: "none", label: "ส่วนตัว", reason: CHAT_TEXT.noPeer };
  return { channel: pick, label: pick === "world" ? "โลก" : "ปาร์ตี้" };
}

/** ข้อความภาษาไทยของแชต (คำพูดยังรอตรวจคำ) */
export const CHAT_TEXT = {
  placeholder: handWords("กด Enter เพื่อแชต", "แตะเพื่อแชต"),
  typing: handWords("Enter ส่ง · Esc ออก", "พิมพ์ข้อความ"),
  guildClosed: "เข้าร่วมกิลด์เพื่อใช้แชตกิลด์",
  noPeer: "กดชื่อผู้เล่นในแชต แล้วเลือกกระซิบ",
  /** (G11.67) แท็บทั้งหมดยังว่าง: บอกว่า EXP และของที่ได้ย้ายไปไหน */
  noTalk: "ยังไม่มีข้อความคุยกัน · EXP และของที่ได้อยู่ในแท็บระบบ",
  more: "เพิ่มเติม",
  blockedList: "ผู้เล่นที่บล็อก",
  blockedNone: "ยังไม่ได้บล็อกใคร",
  unblock: "ปลดบล็อก",
  whisper: "กระซิบ",
  block: "บล็อกผู้เล่น",
  report: "รายงานข้อความ",
  privateNote: "ข้อความส่วนตัว",
  /** (G11.58) หัวแท็บส่วนตัว: ข้อความที่พิมพ์ไปถึงใคร · ปุ่มเปลี่ยนไปตอบคนที่เพิ่งกระซิบมา */
  sendTo: (name: string) => `ส่งถึง ${name}`,
  answer: (name: string) => `ตอบ ${name}`,
  blockTitle: "บล็อกผู้เล่น",
  blockAsk: (name: string) => `บล็อกข้อความจาก ${name} ไหม?`,
  blockBody: (name: string) => `คุณจะไม่เห็นข้อความจาก ${name} ในทุกช่องแชต\nปลดบล็อกได้ในรายชื่อผู้เล่นที่บล็อกไว้`,
  blockYes: (name: string) => `บล็อก ${name}`,
  cancel: "ยกเลิก",
  reportTitle: "รายงานข้อความ",
  reportReason: "เหตุผล",
  reportBody: "ส่งข้อความที่เลือกพร้อมเหตุผลให้ทีมดูแลตรวจสอบ",
  reportSend: "ส่งรายงาน",
  reportReasons: { spam: "ส่งข้อความซ้ำหรือสแปม", abuse: "คำหยาบหรือคุกคาม", scam: "หลอกลวงหรือโกง", other: "อื่น ๆ" } as Record<string, string>,
  reported: "ส่งรายงานแล้ว ขอบคุณที่ช่วยดูแล",
  reportedAgain: "รายงานข้อความนี้ไปแล้ว",
  reportFailed: "ส่งรายงานไม่สำเร็จ ลองใหม่อีกครั้ง",
  blocked: (name: string) => `บล็อก ${name} แล้ว`,
  unblocked: (name: string) => `ปลดบล็อก ${name} แล้ว`,
  blockFailed: "บล็อกไม่สำเร็จ ลองใหม่อีกครั้ง",
  offline: "ยังไม่ได้เชื่อมต่อ ข้อความยังไม่ถูกส่ง",
  tooLong: (max: number) => `ข้อความยาวเกิน ${max} ตัวอักษร`,
  reasons: {
    "bad-request": "ส่งข้อความไม่สำเร็จ",
    empty: "พิมพ์ข้อความก่อนส่ง",
    "too-long": "ข้อความยาวเกินไป",
    "rate-limited": "ส่งถี่เกินไป รอสักครู่",
    "no-party": "ยังไม่มีปาร์ตี้ ข้อความยังไม่ถูกส่ง",
    "guild-closed": "เข้าร่วมกิลด์เพื่อใช้แชตกิลด์",
    self: "กระซิบหาตัวเองไม่ได้",
    "target-unavailable": "ผู้เล่นนี้ไม่ได้ออนไลน์ หรือรับข้อความไม่ได้ตอนนี้",
    "you-blocked": "คุณบล็อกผู้เล่นนี้อยู่ ปลดบล็อกก่อนจึงกระซิบได้",
    "not-seated": "ยังไม่ได้เชื่อมต่อ ข้อความยังไม่ถูกส่ง",
  } satisfies Record<ChatRejectReason, string>,
} as const;
