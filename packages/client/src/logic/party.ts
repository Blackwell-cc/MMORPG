// ปาร์ตี้ฝั่งเครื่องผู้เล่น: ข้อความไทยและการแปลงสถานะปาร์ตี้เป็นสิ่งที่ต้องวาด (G11.2 G11.12) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ไม่ตัดสินผลใด ๆ เอง: สมาชิก หัวหน้า กติกา HP MP แผนที่ ล้ม มาจากเซิร์ฟเวอร์ (S2C.party) ทั้งหมด
// ระยะและทิศคิดจากตำแหน่งในสถานะห้อง (เซิร์ฟเวอร์ส่ง) เฉพาะสมาชิกที่อยู่แมพเดียวกัน ไม่เดาระยะข้ามแมพ (Codex G11.12)
// ชื่อคำในหน้าจอตามภาพที่เจ้าของอนุมัติ: previews/auto-settings/b-party/{roster,sharing}.png และ previews/party-actions/*.png
import { jobAndLevel } from "@upclass/shared/avatar.ts";
import { LOOT_PRIORITY_MS, type PartyEvent, type PartyFailReason, type PartyMemberView, type PartyView } from "@upclass/shared";
import { PARTY, PARTY_EXP_LABEL, PARTY_LOOT_LABEL, partySharePct, type PartyExpMode, type PartyLootMode } from "@upclass/shared/data/party.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { blockRects, hudLayout } from "../art/hud/v34-layout.ts";
import { touchHud, touchInsets } from "./touch-hud.ts";
import type { ShareNote } from "./party-bonus.ts";

/** ค่าทดลองของกรอบปาร์ตี้ (ยังไม่อนุมัติ) */
/**
 * กรอบสมาชิก HUD C ซ้าย (previews/party-hud/C-left.jpg) ขนาดตอน HUD 85% บนจอ 1920×1080 · คูณด้วย L.css ตามขนาด HUD
 * more = ความสูงบรรทัด "+N" ใต้แถวสุดท้ายเมื่อแสดงไม่ครบ
 */
export const PARTY_FRAME = { width: 296, title: 46, row: 112, compact: 66, foot: 5, gapTop: 22, gapChat: 12, more: 24 } as const;

/** (G15.51) กรอบสมาชิกบนจอสัมผัส: px จอจริง (สไตล์อยู่ใน ui/mobile.css) · (G15.56) จอตั้งเรียงลงชิดซ้าย จอนอนเรียงขวาแถวล่าง (หัว 44 คนละ 46 +N 24) */
export const PARTY_TOUCH = { title: 44, row: 44, more: 20, headW: 44, chipW: 46, moreW: 24 } as const;

/** ขอบล่างของปุ่มรับชุดบัฟในพิกัดกรอบตัวละคร (top 226 สูง 52) บวกช่องว่าง */
export const PARTY_GIFT_BOTTOM = 286;

export interface PartyFramePlace {
  /** จอสัมผัส: ความกว้างจริง ไม่ย่อด้วยสเกล */
  width?: number;
  /** มุมซ้ายบนบนจอ (พิกเซล) */
  x: number;
  y: number;
  /** สเกลของกรอบ = L.css ของ HUD */
  scale: number;
  /** แถวเต็มไม่พอที่ = แถวย่อ */
  compact: boolean;
  /** จำนวนแถวที่แสดง (ที่เหลือบอก +N) */
  fit: number;
  /** ขอบล่างของกรอบบนจอ รวมบรรทัด +N */
  bottom: number;
  /** ขอบล่างกล่องสถานะ และขอบบนแชทของ HUD (ใช้ตรวจว่าไม่ทับ) */
  statusBottom: number;
  chatTop: number;
}

/**
 * ตำแหน่งกรอบสมาชิกใต้กรอบตัวละคร ไม่ทับแชท · ใช้ได้ทุกขนาด HUD (ช่วงที่ตั้งค่าได้ 50–110% ตาม claude/settings-a)
 * แถวเต็มพอ = แสดงครบ · ไม่พอ = แถวย่อ · ยังไม่พอ = แสดงเท่าที่พอแล้วบอก +N (อย่างน้อย 1 แถว)
 */
export function partyFramePlace(width: number, height: number, percent: number, count: number, giftButton = false): PartyFramePlace {
  const F = PARTY_FRAME;
  const inset = touchInsets();
  if (inset) {
    // (G15.51) จอสัมผัส: แถวย่อในช่องที่ผัง touch-hud เว้นไว้ · ที่เหลือบอก +N
    const T = touchHud(width, height, percent, inset);
    const M = PARTY_TOUCH;
    if (T.partyRow) {
      const every = M.headW + count * M.chipW <= T.party.w;
      const chips = every ? count : Math.max(0, Math.min(count - 1, Math.floor((T.party.w - M.headW - M.moreW) / M.chipW)));
      return { x: Math.round(T.party.x), y: Math.round(T.party.y), scale: 1, compact: true, fit: chips, bottom: T.party.y + M.row, statusBottom: T.status.y + T.status.h, chatTop: height, width: Math.round(T.party.w) };
    }
    const all = M.title + count * M.row <= T.party.h;
    const fitT = all ? count : Math.max(0, Math.min(count - 1, Math.floor((T.party.h - M.title - M.more) / M.row)));
    const bottom = T.party.y + M.title + fitT * M.row + (fitT < count ? M.more : 0);
    return { x: Math.round(T.party.x), y: Math.round(T.party.y), scale: 1, compact: true, fit: fitT, bottom, statusBottom: T.status.y + T.status.h, chatTop: T.loot.y, width: Math.round(T.party.w) };
  }
  const L = hudLayout(width, height, percent);
  const r = blockRects(width, height, percent);
  const s = L.css;
  const statusBottom = r.status.y + r.status.h;
  // (G11.64) ปุ่ม "รับชุดบัฟ" (ui/boost-strip.ts) อยู่ใต้กรอบตัวละคร: ยังไม่กดรับ = กรอบปาร์ตี้ลงไปอยู่ใต้ปุ่ม
  const top = Math.max(statusBottom + F.gapTop * s, giftButton ? r.status.y + PARTY_GIFT_BOTTOM * L.canvas : 0);
  const room = (r.chat.y - F.gapChat * s - top) / s;
  const need = (rowH: number) => F.title + F.foot + count * rowH;
  const compact = need(F.row) > room;
  const rowH = compact ? F.compact : F.row;
  const fit = need(rowH) <= room ? count : Math.max(Math.min(count, 1), Math.min(count, Math.floor((room - F.title - F.foot - F.more) / rowH)));
  const frameH = F.title + F.foot + fit * rowH + (fit < count ? F.more : 0);
  return { x: Math.round(L.margin + s), y: Math.round(top), scale: s, compact, fit, bottom: top + frameH * s, statusBottom, chatTop: r.chat.y };
}

export const PARTY_HUD = {
  /** หน่วยโลกต่อ 1 เมตรที่แสดง · เทียบจากภาพ C-left ของ Codex (ห่างราว 340 หน่วย = 7–8 ม.) */
  unitsPerMeter: 50,
  /** HP ไม่เกินสัดส่วนนี้ขึ้น "HP ต่ำ" */
  lowHp: 0.3,
} as const;

export const PARTY_TH = {
  menu: "ปาร์ตี้",
  windowTitle: "ปาร์ตี้ของฉัน",
  members: "สมาชิกปาร์ตี้",
  count: (n: number, max: number) => `${n} / ${max} คน`,
  free: (n: number) => `ว่างอีก ${n} ตำแหน่ง`,
  meet: "จุดนัดพบ",
  sameArea: (n: number) => `อยู่ในพื้นที่เดียวกันทั้ง ${n} คน`,
  splitArea: (here: number, n: number) => `อยู่พื้นที่เดียวกับคุณ ${here} จาก ${n} คน`,
  channel: "ช่อง 1",
  inviteHead: "ชวนเพื่อนเข้าปาร์ตี้",
  invitePlaceholder: "พิมพ์ชื่อตัวละคร",
  inviteSend: "ส่งคำเชิญ",
  seatsLeft: (n: number) => `เหลือที่ว่างสำหรับเพื่อนอีก ${n} คน`,
  pending: (names: string) => `รอตอบ: ${names}`,
  rules: "กติกาปาร์ตี้",
  exp: "EXP",
  loot: "ของดรอป",
  rulesButton: "ตั้งค่าการแบ่ง EXP และของดรอป",
  /** (G11.65) ลูกปาร์ตี้ดูได้อย่างเดียว */
  rulesView: "ดูการแบ่ง EXP และของดรอป",
  rulesReadOnly: "หัวหน้าปาร์ตี้เป็นคนเปลี่ยนได้คนเดียว",
  leaderSets: "หัวหน้าปาร์ตี้เป็นผู้ตั้งกติกา",
  create: "ตั้งปาร์ตี้",
  leave: "ออกจากปาร์ตี้",
  close: "ปิด",
  noParty: "ยังไม่มีปาร์ตี้ · เลือกปาร์ตี้ที่เปิดรับ หรือตั้งปาร์ตี้เอง",
  // (G11.116) ค้นหาปาร์ตี้
  finder: "ปาร์ตี้ที่เปิดรับ",
  finderCount: (n: number) => `${n} ปาร์ตี้`,
  finderLoading: "กำลังค้นหาปาร์ตี้…",
  finderEmpty: "ตอนนี้ยังไม่มีปาร์ตี้ที่เปิดรับ\nกด “ตั้งปาร์ตี้” แล้วเปิดรับคนเองได้",
  levels: (min: number, max: number) => `สมาชิก Lv. ${min === max ? min : `${min}–${max}`}`,
  levelGap: (pct: number) => (pct > 0 ? `เลเวลห่าง EXP ที่แบ่งกันเหลือ ${pct}%` : "เลเวลห่างเกินไป ไม่ได้ EXP จากกัน"),
  join: { ask: "ขอเข้าร่วม", open: "เข้าร่วมเลย" },
  joinWaiting: "รอหัวหน้ากดรับ",
  listingHead: "ให้คนอื่นหาปาร์ตี้นี้เจอ",
  listing: { closed: "ปิด", ask: "ต้องกดรับก่อน", open: "เปิดรับเลย" },
  listingSet: {
    closed: "ปิดรับแล้ว คนอื่นไม่เห็นปาร์ตี้นี้ในรายชื่อ",
    ask: "เปิดรับแล้ว คนที่สนใจส่งคำขอมาให้คุณกดรับ",
    open: "เปิดรับแล้ว คนอื่นเข้าปาร์ตี้ได้เลย",
  },
  pickMember: "เลือกสมาชิกเพื่อดูคำสั่ง",
  you: "คุณ",
  leader: "หัวหน้า",
  youLeader: "คุณ · หัวหน้า",
  following: "กำลังติดตาม",
  // (G11.61) "Archer · Lv. 13" จากหน้าตาที่เซิร์ฟเวอร์ส่ง (shared avatar.ts) · ไม่ได้ส่งมา = "Lv. 13" ห้ามเดาอาชีพ
  job: (row: { level: number; avatar?: string }) => jobAndLevel(row.avatar, row.level),
  menuFollow: "ติดตามสมาชิก",
  menuUnfollow: "หยุดติดตาม",
  menuLead: "โอนหัวหน้าปาร์ตี้",
  menuKick: "เชิญออกจากกลุ่ม",
  menuProfile: "ดูโปรไฟล์",
  friends: "รายชื่อเพื่อน",
  confirmLead: (name: string) => `โอนตำแหน่งให้ ${name} ใช่ไหม?`,
  confirmLeadHint: "คุณจะเป็นสมาชิกธรรมดา หัวหน้าคนใหม่ตั้งกติกาและชวนเพื่อนได้",
  confirmKick: (name: string) => `เชิญ ${name} ออกจากกลุ่มใช่ไหม?`,
  confirmKickHint: (left: number, max: number) => `สมาชิกจะเหลือ ${left} จาก ${max} คน`,
  confirmLeave: "ออกจากปาร์ตี้ใช่ไหม?",
  confirmLeaveHint: "ส่วนแบ่ง EXP และของจะกลับเป็นของคนเดียว",
  yes: "ยืนยัน",
  cancel: "ยกเลิก",
  inviteTitle: "คำเชิญเข้าปาร์ตี้",
  inviteFrom: (name: string) => `${name} ชวนคุณเข้าปาร์ตี้`,
  inviteMembers: (n: number, max: number) => `สมาชิก ${n} / ${max} คน`,
  // เขียนเต็ม: "วิ" ตัวเล็กในกล่องคำขออ่านเป็นเลข 5
  inviteLeft: (s: number) => `หมดเวลาใน ${s} วินาที`,
  decline: "ปฏิเสธ",
  accept: "เข้าร่วมปาร์ตี้",
  // (G11.62) คำขอเข้าร่วมที่หัวหน้าเห็น และข้อความของคนขอ
  askTitle: "คำขอเข้าร่วมปาร์ตี้",
  askFrom: (name: string) => `${name} ขอเข้าร่วมปาร์ตี้ของคุณ`,
  askAccept: "รับเข้าปาร์ตี้",
  askSent: (name: string) => `ส่งคำขอถึงปาร์ตี้ของ ${name} แล้ว รอหัวหน้ากดรับ`,
  askBusy: "คุณอยู่ในปาร์ตี้แล้ว ออกจากปาร์ตี้เดิมก่อน แล้วค่อยขอเข้าร่วม",
  followBanner: (name: string) => `กำลังติดตาม ${name}`,
  followHint: "ขยับตัวละครเองเพื่อหยุดติดตาม",
  followStop: "หยุดติดตาม",
  sharingTitle: "แบ่ง EXP และของดรอป",
  sharingExp: "การแบ่ง EXP",
  sharingLoot: "การแบ่งของดรอป",
  sharingExample: "ตัวอย่าง",
  sharingApply: "ใช้กติกานี้",
  sharingTrial: "ช่วงทดลอง ตัวเลขอาจปรับได้",
  hudTitle: "ปาร์ตี้",
  hudCollapse: "ย่อกรอบปาร์ตี้",
  hudExpand: "ขยายกรอบปาร์ตี้",
  offline: "ออฟไลน์",
  lowHp: "HP ต่ำ",
  reviving: (s: number) => (s > 0 ? `รอฟื้น ${s} วิ` : "กำลังกลับเมือง…"),
  meters: (m: number) => `${m} ม.`,
  needServer: "ปาร์ตี้ใช้ได้เมื่อต่อเซิร์ฟเวอร์",
} as const;

const FAIL_TEXT: Record<PartyFailReason, string> = {
  "bad-request": "คำขอไม่ถูกต้อง",
  "in-party": "คุณอยู่ในปาร์ตี้แล้ว",
  "not-in-party": "คุณยังไม่มีปาร์ตี้",
  "not-leader": "เฉพาะหัวหน้าปาร์ตี้ทำได้",
  "not-member": "คนนี้ไม่ได้อยู่ในปาร์ตี้แล้ว",
  self: "เลือกตัวเองไม่ได้",
  full: "ปาร์ตี้เต็มแล้ว (รวมคำเชิญที่รอตอบ)",
  "not-online": "ไม่พบผู้เล่นชื่อนี้ที่ออนไลน์อยู่",
  "unknown-player": "ไม่พบผู้เล่นชื่อนี้",
  "ambiguous-name": "มีผู้เล่นชื่อนี้มากกว่าหนึ่งคน",
  "target-in-party": "ผู้เล่นคนนี้อยู่ในปาร์ตี้อื่นแล้ว",
  "target-no-party": "ผู้เล่นคนนี้ไม่มีปาร์ตี้แล้ว ชวนเข้าปาร์ตี้ของคุณแทนได้",
  "already-asked": "ขอเข้าร่วมปาร์ตี้นี้ไปแล้ว รอสักครู่แล้วค่อยขอใหม่",
  "asks-full": "มีคนรอเข้าปาร์ตี้นี้หลายคนแล้ว ลองใหม่อีกครั้ง",
  "not-listed": "ปาร์ตี้นี้ไม่ได้เปิดรับแล้ว เลือกปาร์ตี้อื่นในรายชื่อ",
  "already-invited": "ชวนคนนี้ไปแล้ว รอคำตอบอยู่",
  "invite-gone": "คำเชิญนี้ใช้ไม่ได้แล้ว",
  "invite-expired": "คำเชิญหมดเวลาแล้ว",
  "rules-changed": "หัวหน้าเพิ่งเปลี่ยนกติกา ดูกติกาใหม่แล้วตอบอีกครั้ง",
  "other-map": "ติดตามได้เฉพาะสมาชิกที่อยู่พื้นที่เดียวกัน",
};

export function partyFailText(reason: PartyFailReason | undefined): string {
  return (reason && FAIL_TEXT[reason]) || "ทำไม่สำเร็จ ลองอีกครั้ง";
}

/** ข้อความแชทระบบของเหตุการณ์ปาร์ตี้ (S2C.partyEvent) */
export function partyEventText(e: PartyEvent): string {
  switch (e.kind) {
    case "joined":
      return e.you ? `คุณเข้าปาร์ตี้ของ ${e.name} แล้ว` : `${e.name} เข้าปาร์ตี้แล้ว`;
    case "left":
      return e.you ? "คุณออกจากปาร์ตี้แล้ว" : `${e.name} ออกจากปาร์ตี้`;
    case "kicked":
      return e.you ? "คุณถูกเชิญออกจากปาร์ตี้" : `${e.name} ถูกเชิญออกจากปาร์ตี้`;
    case "leader":
      return e.you ? "คุณเป็นหัวหน้าปาร์ตี้แล้ว" : `${e.name} เป็นหัวหน้าปาร์ตี้แล้ว`;
    case "rules":
      return `${e.name} เปลี่ยนกติกาการแบ่ง EXP และของดรอป`;
    case "declined":
      return `${e.name} ปฏิเสธคำเชิญ`;
    case "expired":
      return `คำเชิญถึง ${e.name} หมดเวลา`;
    case "disbanded":
      return "ปาร์ตี้ถูกยุบแล้ว";
    case "ask-declined":
      return `${e.name} ไม่รับคำขอเข้าร่วมปาร์ตี้`;
    case "ask-expired":
      return `ปาร์ตี้ของ ${e.name} ไม่ได้ตอบคำขอเข้าร่วม`;
    case "ask-full":
      return `ปาร์ตี้ของ ${e.name} เต็มแล้ว`;
    case "switched":
      return e.you ? `${e.name} อยู่ในปาร์ตี้เดิมต่อจาก ${e.from ?? "ตัวละครเดิม"}` : `${e.from ?? "สมาชิก"} เปลี่ยนตัวละครเป็น ${e.name}`;
    case "removed-offline":
      return e.you ? "คุณออฟไลน์นานเกินไป จึงออกจากปาร์ตี้" : `${e.name} ออฟไลน์นานเกินไป จึงออกจากปาร์ตี้`;
    default:
      return "";
  }
}

export const expModeName = (m: PartyExpMode): string => PARTY_EXP_LABEL[m]?.name ?? m;
export const lootModeName = (m: PartyLootMode): string => PARTY_LOOT_LABEL[m]?.name ?? m;

/** ตัวอย่างใต้ตัวเลือกกติกา (คิดจากตาราง data/party.ts เสมอ ไม่เขียนตัวเลขซ้ำ) */
/**
 * (G11.65) กล่องกติกาเปิดอยู่แล้วข้อมูลปาร์ตี้ใหม่มาถึง (มาทุกครั้งที่เลือดหรือตำแหน่งใครเปลี่ยน)
 * close = ไม่มีปาร์ตี้แล้วหรือสิทธิ์ตั้งกติกาเปลี่ยน · show = ลูกปาร์ตี้ แสดงกติกาล่าสุด · keep = หัวหน้ากำลังเลือก ไม่ทับ
 */
export function sharingNext(openedAsLeader: boolean, inParty: boolean, leaderNow: boolean): "close" | "show" | "keep" {
  if (!inParty || openedAsLeader !== leaderNow) return "close";
  return leaderNow ? "keep" : "show";
}

/** (G11.116) คำเตือนในรายชื่อปาร์ตี้ตามกติกา G11.117 · ว่าง = แบ่งกันได้เต็ม หรือปาร์ตี้แบ่งตามส่วนร่วม (แต่ละคนได้ตามที่ตัวเองตี) */
export function levelGapText(mine: number | undefined, row: { leaderLevel: number; exp: PartyExpMode }): string {
  const pct = mine === undefined || row.exp === "contribution" ? 100 : partySharePct(mine, row.leaderLevel);
  return pct < 100 ? PARTY_TH.levelGap(pct) : "";
}

export function sharingExample(exp: PartyExpMode, loot: PartyLootMode): string {
  const bonus = PARTY.exp.poolBonus[1] ?? 1;
  const pool = Math.floor(100 * bonus);
  const expLine =
    exp === "equal"
      ? `มอน 100 EXP ตีกัน 2 คน: กองกลาง ×${bonus} = ${pool} ได้คนละ ${Math.floor(pool / 2)}`
      : exp === "contribution"
        ? `มอน 100 EXP ตีกัน 2 คน 70/30: กองกลาง ${pool} ได้ ${Math.round(pool * 0.7)} และ ${pool - Math.round(pool * 0.7)}`
        : `มอน 100 EXP ตีกัน 2 คน: คนตีปิดได้ ${pool} อีกคนได้ 0`;
  const chance = PARTY.loot.personalChance[1] ?? 1;
  const lootLine =
    loot === "personal"
      ? `ของ 2 คน: แต่ละคนสุ่มของตัวเอง โอกาส ×${chance} เห็นเฉพาะของตัวเอง`
      : loot === "first-come"
        ? `ของกองเดียวกัน สมาชิกทุกคนเก็บได้ทันที คนนอกรอ ${Math.round(LOOT_PRIORITY_MS / 1000)} วิ`
        : loot === "random"
          ? "แต่ละกองสุ่มเจ้าของ 1 คน เป็นของคนนั้นจนของหาย"
          : "เยลลี่ 3 ชิ้น 2 คน: คนละ 1 เศษ 1 วนคิว · ของชิ้นเดียววนคิว";
  return `${expLine}\n${lootLine}`;
}

export interface Vec {
  x: number;
  y: number;
}

/** ลูกศร 8 ทิศจากเราไปหาเพื่อน (แกน y ชี้ลงตามจอ) */
export function arrowFor(dx: number, dy: number): string {
  if (!(Math.abs(dx) + Math.abs(dy) > 0)) return "•";
  const arrows = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
  const a = Math.atan2(dy, dx);
  const i = ((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8;
  return arrows[i]!;
}

export function metersBetween(a: Vec, b: Vec): number {
  return Math.max(0, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / PARTY_HUD.unitsPerMeter));
}

/** วินาทีที่เหลือก่อนกลับไปเกิดที่เมืองเอง (G3.7: downAt + DEATH.autoTownMs) ปัดขึ้น */
export function reviveSeconds(downAt: number, serverNow: number): number {
  if (!(downAt > 0)) return 0;
  return Math.max(0, Math.ceil((downAt + DEATH.autoTownMs - serverNow) / 1000));
}

export type MemberStateKind = "leader" | "down" | "low" | "offline" | "away" | "following" | "none";

export interface MemberRow {
  playerId: string;
  name: string;
  level: number;
  /** (G11.61) อาชีพ ทรง และชุดจริง (shared avatar.ts) */
  avatar?: string;
  leader: boolean;
  self: boolean;
  online: boolean;
  /** (G11.115) ออฟไลน์นาน: ไม่แสดงในกรอบบนจอ */
  longOffline: boolean;
  /** อยู่แมพเดียวกับเรา */
  here: boolean;
  mapId: string;
  hp: number;
  maxHp: number;
  /** 0..1 · ไม่รู้ = -1 */
  hpFrac: number;
  mp: number;
  maxMp: number;
  mpFrac: number;
  state: { kind: MemberStateKind; text: string };
  /** ทิศและระยะ เฉพาะคนที่อยู่แมพเดียวกันและเห็นตำแหน่ง */
  range?: { arrow: string; meters: number };
  /** (G11.117) แบ่ง EXP กับคนนี้ได้แค่ไหนตอนนี้ (logic/party-bonus.ts) */
  share?: ShareNote;
  following: string;
}

export interface RowContext {
  selfId: string | undefined;
  mapId: string;
  serverNow: number;
  selfPos: Vec | undefined;
  /** ตำแหน่งเพื่อนในห้องนี้ (จากสถานะห้อง) */
  posOf(playerId: string): Vec | undefined;
  mapName(mapId: string): string;
}

const frac = (v: number, max: number): number => (max > 0 && v >= 0 ? Math.max(0, Math.min(1, v / max)) : -1);

/** แถวสมาชิกพร้อมสถานะที่ต้องแสดง เรียงตามลำดับเข้า (หัวหน้าไม่ย้ายขึ้นบน ตามภาพ C-left) */
export function memberRows(view: PartyView, ctx: RowContext): MemberRow[] {
  return view.members.map((m) => memberRow(m, view, ctx));
}

export function memberRow(m: PartyMemberView, view: PartyView, ctx: RowContext): MemberRow {
  const here = m.online && m.mapId === ctx.mapId;
  const self = m.playerId === ctx.selfId;
  const hpFrac = frac(m.hp, m.maxHp);
  let state: MemberRow["state"];
  if (!m.online) state = { kind: "offline", text: PARTY_TH.offline };
  else if (m.down) state = { kind: "down", text: PARTY_TH.reviving(reviveSeconds(m.downAt, ctx.serverNow)) };
  else if (!here) state = { kind: "away", text: m.mapId ? ctx.mapName(m.mapId) : PARTY_TH.offline };
  else if (hpFrac >= 0 && hpFrac <= PARTY_HUD.lowHp) state = { kind: "low", text: PARTY_TH.lowHp };
  else if (m.playerId === view.leaderId) state = { kind: "leader", text: PARTY_TH.leader };
  else if (m.following) state = { kind: "following", text: PARTY_TH.following };
  else state = { kind: "none", text: "" };
  const row: MemberRow = {
    playerId: m.playerId,
    name: m.name,
    level: m.level,
    ...(m.avatar ? { avatar: m.avatar } : {}),
    leader: m.playerId === view.leaderId,
    self,
    online: m.online,
    longOffline: !!m.longOffline,
    here,
    mapId: m.mapId,
    hp: m.hp,
    maxHp: m.maxHp,
    hpFrac,
    mp: m.mp,
    maxMp: m.maxMp,
    mpFrac: frac(m.mp, m.maxMp),
    state,
    following: m.following,
  };
  if (here && !self && ctx.selfPos) {
    const p = ctx.posOf(m.playerId);
    if (p) row.range = { arrow: arrowFor(p.x - ctx.selfPos.x, p.y - ctx.selfPos.y), meters: metersBetween(ctx.selfPos, p) };
  }
  return row;
}

/** แถวในกรอบบนจอ: คนอื่นที่ไม่ได้ออฟไลน์นาน (G11.115) · ตัวเราอยู่ในกรอบหลักซ้ายบนแล้ว */
export const hudRows = (rows: readonly MemberRow[]): MemberRow[] => rows.filter((r) => !r.self && !r.longOffline);

/** (G11.115) ที่นั่งที่ใช้อยู่จริง: ที่ของคนออฟไลน์นานคนใหม่รับได้ (เซิร์ฟเวอร์ตัดสินอีกครั้ง) */
export function seatsTaken(view: PartyView): number {
  return view.members.filter((m) => !m.longOffline).length;
}

/** ตัวเลข HP/MP บนแถบ: "200/215" · ไม่รู้ค่า = "—" */
export function barText(v: number, max: number): string {
  return max > 0 && v >= 0 ? `${Math.round(v)}/${Math.round(max)}` : "—";
}

export function pct(f: number): string {
  return f >= 0 ? `${Math.round(f * 100)}%` : "—";
}

/** ใครทำอะไรได้ในเมนูสมาชิก (ตรวจซ้ำที่เซิร์ฟเวอร์เสมอ) */
export function memberActions(view: PartyView, selfId: string | undefined, target: MemberRow): { follow: boolean; unfollow: boolean; lead: boolean; kick: boolean } {
  const me = view.members.find((m) => m.playerId === selfId);
  const iLead = view.leaderId === selfId;
  const isSelf = target.playerId === selfId;
  return {
    follow: !isSelf && target.here && me?.following !== target.playerId,
    unfollow: !isSelf && me?.following === target.playerId,
    lead: iLead && !isSelf && target.online,
    kick: iLead && !isSelf,
  };
}
