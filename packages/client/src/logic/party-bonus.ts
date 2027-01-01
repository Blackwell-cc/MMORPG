// (G11.117 G11.118 เจ้าของสั่ง 1 ม.ค. 2027) ป้ายบนจอของการแบ่ง EXP ตามเลเวลและระยะ และบัฟปาร์ตี้ครบ 4 คน 5 คน · แชมป์ ทีม G
// ตัวเลขทุกตัวอ่านจาก shared/data/party.ts · เซิร์ฟเวอร์ตัดสินจริงตอนมอนตาย (วัดจากจุดที่มอนตาย) จอนี้บอกล่วงหน้าจากระยะระหว่างคนสองคน
// ป้ายพูดถึง EXP จากมอนที่เพื่อนตีเท่านั้น: มอนที่ตีเองได้ส่วนของตัวเองเสมอ
import type { PartyView } from "@upclass/shared";
import { PARTY_BONUSES, PARTY_SHARE, PARTY_SHARE_NONE_GAP, partySharePct, type PartyExpMode } from "@upclass/shared/data/party.ts";
import { PARTY_HUD, type MemberRow, type Vec } from "./party.ts";

export interface ShareNote {
  /** ส่วนแบ่ง EXP จากมอนที่คนนี้ตี ตอนนี้ (0–100) */
  pct: number;
  text: string;
  /** อธิบายเต็มตอนชี้ */
  hint: string;
}

const reachMeters = Math.round(PARTY_SHARE.reach / PARTY_HUD.unitsPerMeter);

export const BONUS_TH = {
  title: "บัฟปาร์ตี้",
  own: "มอนที่คุณตีเองได้ EXP ตามปกติ",
  full: "แบ่ง EXP เต็ม",
  none: "ไม่แบ่ง EXP",
  part: (pct: number) => `แบ่ง EXP ${pct}%`,
  gap: (n: number) => `เลเวลห่าง ${n}`,
  away: "คนละแผนที่",
  far: "ไกลเกินไป",
  nearer: `เข้าใกล้กันไม่เกิน ${reachMeters} ม. จึงแบ่ง EXP มอนที่เพื่อนตี`,
  got: "ได้แล้ว",
  more: (n: number) => `ขาดอีก ${n} คน`,
  /** คนในปาร์ตี้ครบแล้วแต่บางคนออฟไลน์ */
  waiting: (n: number) => `รอออนไลน์อีก ${n} คน`,
  online: (n: number) => `ออนไลน์ ${n} คน`,
  next: (members: number, name: string) => `ครบ ${members} คน: ${name}`,
} as const;

/** ตอนนี้แบ่ง EXP กับคนนี้ได้แค่ไหน · ตัวเอง ออฟไลน์ หรือกติกาที่ไม่ได้แบ่งเท่ากัน = ไม่มีป้าย */
export function shareNote(mode: PartyExpMode, selfLevel: number | undefined, row: Pick<MemberRow, "self" | "online" | "here" | "level">, at: { self?: Vec | undefined; mate?: Vec | undefined }): ShareNote | undefined {
  if (mode !== "equal" || row.self || !row.online || selfLevel === undefined) return undefined;
  const pct = partySharePct(selfLevel, row.level);
  const gap = BONUS_TH.gap(Math.abs(selfLevel - row.level));
  const none = (why: string, hint: string): ShareNote => ({ pct: 0, text: `${BONUS_TH.none} · ${why}`, hint: `${hint}\n${BONUS_TH.own}` });
  // เลเวลก่อนระยะ: ห่างมากแล้ว เดินเข้าใกล้ก็ไม่ช่วย
  if (pct <= 0) return none(gap, `เลเวลห่างกันตั้งแต่ ${PARTY_SHARE_NONE_GAP} ไม่แบ่ง EXP มอนที่เพื่อนตี`);
  if (!row.here) return none(BONUS_TH.away, BONUS_TH.nearer);
  if (at.self && at.mate && Math.hypot(at.mate.x - at.self.x, at.mate.y - at.self.y) > PARTY_SHARE.reach) return none(BONUS_TH.far, BONUS_TH.nearer);
  return pct < 100
    ? { pct, text: `${BONUS_TH.part(pct)} · ${gap}`, hint: `ส่วนแบ่ง EXP จากมอนที่คนนี้ตี เลเวลห่างเกิน ${PARTY_SHARE.fullGap} ลดเลเวลละ ${PARTY_SHARE.stepPct}%\n${BONUS_TH.own}` }
    : { pct, text: BONUS_TH.full, hint: `ได้ส่วนแบ่ง EXP จากมอนที่คนนี้ตีเต็มส่วน\n${BONUS_TH.own}` };
}

/** ใส่ป้ายให้ทุกแถวของปาร์ตี้ */
export function withShare(rows: readonly MemberRow[], view: PartyView, selfPos: Vec | undefined, posOf: (playerId: string) => Vec | undefined): MemberRow[] {
  const level = rows.find((r) => r.self)?.level;
  return rows.map((row) => {
    const share = shareNote(view.rules.exp, level, row, { self: selfPos, mate: row.here ? posOf(row.playerId) : undefined });
    return share ? { ...row, share } : row;
  });
}

/** บรรทัดกติกาใต้ตัวอย่างในกล่องแบ่ง EXP */
export function shareRule(mode: PartyExpMode): string {
  return mode === "contribution"
    ? "ได้ EXP เฉพาะมอนที่ตัวเองช่วยตี เลเวลที่ห่างกันไม่มีผล"
    : `EXP มอนที่เพื่อนตี: อยู่ใกล้กันไม่เกิน ${reachMeters} ม. และเลเวลห่างไม่ถึง ${PARTY_SHARE_NONE_GAP} (ห่างเกิน ${PARTY_SHARE.fullGap} ลดเลเวลละ ${PARTY_SHARE.stepPct}%)`;
}

export interface BonusRow {
  kind: (typeof PARTY_BONUSES)[number]["kind"];
  name: string;
  on: boolean;
  /** "ได้แล้ว" / "ขาดอีก 1 คน" */
  text: string;
}

export const onlineCount = (view: PartyView | null): number => view?.members.filter((m) => m.online).length ?? 0;

/** บัฟทุกขั้นของปาร์ตี้ (ได้แล้วหรือขาดอีกกี่คน) */
export function bonusRows(members: number, online: number): BonusRow[] {
  return PARTY_BONUSES.map((b) => {
    const on = online >= b.members;
    const text = on ? BONUS_TH.got : members >= b.members ? BONUS_TH.waiting(b.members - online) : BONUS_TH.more(b.members - online);
    return { kind: b.kind, name: b.name, on, text };
  });
}

/** คำอธิบายไอคอนบัฟปาร์ตี้ในแถบบัฟ · ยังไม่ได้บัฟ = ไม่มีไอคอน */
export function bonusTip(online: number): string | undefined {
  const on = PARTY_BONUSES.filter((b) => online >= b.members);
  if (on.length === 0) return undefined;
  const next = PARTY_BONUSES.find((b) => online < b.members);
  return [`${BONUS_TH.title} · ${BONUS_TH.online(online)}`, ...on.map((b) => b.name), ...(next ? [BONUS_TH.next(next.members, next.name)] : [])].join("\n");
}
