// รายชื่อเพื่อน คำขอ และโปรไฟล์ฝั่งเครื่องผู้เล่น (G11.16 G11.17 G11.19 G11.20 G11.21) · เจ้าของไฟล์: แชมป์ ทีม E (16 ธ.ค. 2026)
// ตรรกะล้วน (ทดสอบได้) · ค่าทั้งหมดมาจากเซิร์ฟเวอร์ (S2C.friends S2C.profileResult) เครื่องนี้แค่เรียง กรอง และแปลงเป็นข้อความ
// ภาพที่ผ่าน: previews/party-hud/friends-A.jpg (G11.18) friends-requests.jpg (G11.20) friends-actions.jpg (G11.21) social.jpg (G11.15)
import { jobAndLevel } from "@upclass/shared/avatar.ts";
import type { FriendFailReason, FriendOutcome, FriendRequestView, FriendsSnapshot, FriendView, ProfileFailReason, ProfileView } from "@upclass/shared";

export type FriendTab = "all" | "favorite" | "requests" | "blocked";

export const FRIENDS_TH = {
  title: "รายชื่อเพื่อน",
  onlineOf: (n: number, total: number) => `ออนไลน์ ${n} / ${total}`,
  tabs: { all: "เพื่อนทั้งหมด", favorite: "คนโปรด", requests: "คำขอ", blocked: "บล็อก" } as Record<FriendTab, string>,
  search: "ค้นหาชื่อเพื่อน",
  add: "เพิ่มเพื่อน",
  addHintEmpty: "พิมพ์ชื่อตัวละครในช่องค้นหา แล้วกดเพิ่มเพื่อน",
  onlineHead: (n: number) => `ออนไลน์ ${n}`,
  offlineHead: (n: number) => `ออฟไลน์ ${n}`,
  favoriteHead: (n: number) => `คนโปรด ${n} คน`,
  incomingHead: (n: number) => `คำขอที่ได้รับ ${n}`,
  outgoingHead: (n: number) => `ส่งแล้ว · รอตอบรับ ${n}`,
  blockedHead: (n: number) => `บล็อกแชตไว้ ${n} คน`,
  viewProfile: "ดูโปรไฟล์",
  accept: "ตอบรับ",
  decline: "ปฏิเสธ",
  cancelRequest: "ยกเลิกคำขอ",
  menu: { profile: "ดูโปรไฟล์", star: "เพิ่มในคนโปรด", unstar: "เอาออกจากคนโปรด", remove: "ลบเพื่อน", block: "บล็อกแชต", unblock: "ปลดบล็อก" },
  whisper: "กระซิบ",
  invite: "เชิญเข้าปาร์ตี้",
  guildInvite: "เชิญเข้ากิลด์",
  more: "เพิ่มเติม",
  close: "ปิด",
  cancel: "ยกเลิก",
  removeTitle: "ลบเพื่อน",
  removeAsk: (name: string) => `ลบ ${name} ออกจากรายชื่อเพื่อน?`,
  removeHint: "คุณทั้งคู่จะไม่อยู่ในรายชื่อเพื่อนของกันและกัน แต่ยังส่งข้อความหากันได้",
  addTitle: "เพิ่มเพื่อน",
  addAsk: (name: string) => `ส่งคำขอเป็นเพื่อนถึง ${name} ไหม?`,
  addHint: (name: string) => `เมื่อ ${name} ตอบรับ คุณจะเห็นกันในรายชื่อเพื่อน`,
  send: "ส่งคำขอ",
  inviteTitle: "เชิญเข้าปาร์ตี้",
  inviteAsk: (name: string) => `ชวน ${name} เข้าปาร์ตี้ของคุณ?`,
  inviteSend: "ส่งคำเชิญ",
  // (G11.62) คนที่มีปาร์ตี้แล้ว
  join: "ขอเข้าร่วมปาร์ตี้",
  joinAsk: (name: string) => `ขอเข้าร่วมปาร์ตี้ของ ${name}?`,
  joinHint: "หัวหน้าปาร์ตี้ต้องกดรับก่อน คุณถึงจะเข้าได้",
  joinFull: "ปาร์ตี้เต็มแล้ว",
  members: (n: number, max: number) => `สมาชิก ${n} / ${max} คน`,
  emptyAll: "ยังไม่มีเพื่อน · พิมพ์ชื่อแล้วกดเพิ่มเพื่อน หรือกดชื่อในแชต",
  emptyFound: "ไม่พบเพื่อนชื่อนี้",
  emptyFavorite: "ยังไม่มีคนโปรด · กด ··· ที่ชื่อเพื่อนแล้วเลือกเพิ่มในคนโปรด",
  emptyRequests: "ไม่มีคำขอค้าง",
  blockNotReady: "บล็อกแชตจะใช้ได้เมื่อระบบแชตเปิด",
  emptyBlocked: "ยังไม่ได้บล็อกใคร",
  unblockHint: "เมื่อปลดบล็อก คุณจะเห็นข้อความใหม่จากผู้เล่นคนนั้นในแชตอีกครั้ง",
  blockedAt: (ago: string) => `บล็อก${ago}`,
  profileTitle: "โปรไฟล์ผู้เล่น",
  online: "ออนไลน์",
  offline: "ออฟไลน์",
  unknown: "—",
  guild: "กิลด์",
  noGuild: "ยังไม่มีกิลด์",
  party: "ปาร์ตี้",
  noParty: "ยังไม่มีปาร์ตี้",
  inParty: (n: number, max: number) => `ในปาร์ตี้ ${n} / ${max} คน`,
  area: "อยู่ที่",
  // (G11.129) อุปกรณ์ที่สวม
  gear: "อุปกรณ์ที่สวม",
  gearSet: (name: string, n: number, need: number) => `เซต: ${name} ${n}/${need} ชิ้น`,
  gearNoSet: "ยังไม่ได้ใส่ไอเทมเซต",
  loading: "กำลังโหลด…",
  friendAlready: "เป็นเพื่อนแล้ว",
  requested: "ส่งคำขอแล้ว",
  answer: "ตอบรับคำขอ",
  needServer: "เพื่อนใช้ได้เมื่อต่อเซิร์ฟเวอร์จริง",
  notConnected: "ยังไม่ได้เชื่อมต่อ ลองอีกครั้ง",
  requestIn: (name: string) => `${name} ส่งคำขอเป็นเพื่อนถึงคุณ`,
  acceptedEvent: (name: string) => `${name} เป็นเพื่อนกับคุณแล้ว`,
};

const OUTCOME_TEXT: Record<FriendOutcome, (name: string) => string> = {
  sent: (n) => `ส่งคำขอเป็นเพื่อนถึง ${n} แล้ว`,
  "already-sent": (n) => `ส่งคำขอถึง ${n} ไว้แล้ว รออีกฝ่ายตอบรับ`,
  friends: (n) => `${n} เป็นเพื่อนกับคุณแล้ว`,
  declined: (n) => `ปฏิเสธคำขอของ ${n} แล้ว`,
  cancelled: (n) => `ยกเลิกคำขอถึง ${n} แล้ว`,
  removed: (n) => `ลบ ${n} ออกจากรายชื่อเพื่อนแล้ว`,
  starred: (n) => `เพิ่ม ${n} ในคนโปรดแล้ว`,
  unstarred: (n) => `เอา ${n} ออกจากคนโปรดแล้ว`,
};

export function friendOutcomeText(outcome: FriendOutcome | undefined, name: string): string {
  return outcome ? OUTCOME_TEXT[outcome](name) : "";
}

const FAIL_TEXT: Record<FriendFailReason, string> = {
  "bad-request": "คำขอไม่ถูกต้อง",
  self: "เพิ่มตัวเองเป็นเพื่อนไม่ได้",
  "not-found": "ไม่พบตัวละครชื่อนี้",
  ambiguous: "มีหลายตัวละครใช้ชื่อนี้ ให้กดชื่อในแชตหรือในปาร์ตี้แทน",
  "already-friends": "เป็นเพื่อนกันอยู่แล้ว",
  "no-request": "คำขอนี้ไม่อยู่แล้ว",
  "not-friends": "ไม่ได้เป็นเพื่อนกันแล้ว",
  "my-list-full": "รายชื่อเพื่อนของคุณเต็มแล้ว",
  "their-list-full": "รายชื่อเพื่อนของอีกฝ่ายเต็มแล้ว",
  "too-many-requests": "ส่งคำขอค้างไว้มากเกินไป รอให้ตอบหรือยกเลิกบางคำขอก่อน",
  "their-requests-full": "อีกฝ่ายมีคำขอรอตอบเต็มแล้ว",
  unavailable: "ส่งคำขอถึงผู้เล่นคนนี้ไม่ได้",
  "unavailable-service": "ระบบเพื่อนยังไม่พร้อม ลองใหม่อีกครั้ง",
};

export function friendFailText(reason: FriendFailReason | undefined): string {
  return (reason && FAIL_TEXT[reason]) || "ทำรายการไม่สำเร็จ";
}

const PROFILE_FAIL: Record<ProfileFailReason, string> = {
  "bad-request": "ดูโปรไฟล์ไม่ได้",
  "not-found": "ไม่พบตัวละครชื่อนี้",
  ambiguous: "มีหลายตัวละครใช้ชื่อนี้ ให้กดชื่อในแชตหรือในปาร์ตี้แทน",
  "too-fast": "ดูโปรไฟล์ถี่เกินไป รอสักครู่",
  "unavailable-service": "ระบบโปรไฟล์ยังไม่พร้อม ลองใหม่อีกครั้ง",
};

export function profileFailText(reason: ProfileFailReason | undefined): string {
  return (reason && PROFILE_FAIL[reason]) || "ดูโปรไฟล์ไม่ได้";
}

/** เวลาที่ผ่านมาแบบภาพ (5 นาทีที่แล้ว · 2 ชม. ที่แล้ว · เมื่อวาน · 3 วันก่อน) · ไม่รู้ = "" */
export function agoText(now: number, at: number | undefined): string {
  if (at === undefined || !Number.isFinite(at) || at <= 0) return "";
  const s = Math.max(0, now - at) / 1000;
  if (s < 60) return "เมื่อสักครู่";
  if (s < 3600) return `${Math.floor(s / 60)} นาทีที่แล้ว`;
  if (s < 86_400) return `${Math.floor(s / 3600)} ชม. ที่แล้ว`;
  if (s < 2 * 86_400) return "เมื่อวาน";
  return `${Math.floor(s / 86_400)} วันก่อน`;
}

/** ชื่อเทียบกันตอนค้นหา (ตัดช่องว่าง NFC ตัวพิมพ์เล็ก) */
export const searchKey = (s: string): string => s.trim().normalize("NFC").toLocaleLowerCase("en");

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "th");

/**
 * รายชื่อตามแท็บ: ออนไลน์ (ดาวก่อน แล้วตามชื่อ) และออฟไลน์ (เห็นล่าสุดก่อน แล้วตามชื่อ)
 * favorite = เฉพาะดาว · query = ชื่อที่มีคำนี้
 */
export function friendLists(snap: FriendsSnapshot | null, tab: FriendTab, query = ""): { online: FriendView[]; offline: FriendView[] } {
  const q = searchKey(query);
  const list = (snap?.friends ?? []).filter((f) => (tab !== "favorite" || f.favorite) && (!q || searchKey(f.name).includes(q)));
  const online = list.filter((f) => f.online).sort((a, b) => Number(b.favorite) - Number(a.favorite) || byName(a, b));
  const offline = list.filter((f) => !f.online).sort((a, b) => (b.lastSeenAt ?? 0) - (a.lastSeenAt ?? 0) || byName(a, b));
  return { online, offline };
}

/** คำขอเรียงใหม่ก่อน */
export function requestLists(snap: FriendsSnapshot | null): { incoming: FriendRequestView[]; outgoing: FriendRequestView[] } {
  const newest = (a: FriendRequestView, b: FriendRequestView) => b.at - a.at || byName(a, b);
  return { incoming: [...(snap?.incoming ?? [])].sort(newest), outgoing: [...(snap?.outgoing ?? [])].sort(newest) };
}

/** ป้ายบนแท็บคำขอ = คำขอเข้าที่ยังไม่ตอบเท่านั้น */
export function requestBadge(snap: FriendsSnapshot | null): number {
  return snap?.incoming.length ?? 0;
}

export function onlineCount(snap: FriendsSnapshot | null): { online: number; total: number } {
  const friends = snap?.friends ?? [];
  return { online: friends.filter((f) => f.online).length, total: friends.length };
}

export type FriendMenuId = "profile" | "star" | "unstar" | "remove" | "block" | "unblock";

/** เมนูสามจุดของเพื่อน (G11.21): ดูโปรไฟล์ ดาว | ลบเพื่อน บล็อกแชต · blocked undefined = ยังไม่มีระบบบล็อก (ไม่แสดง) */
export function friendMenu(f: FriendView, blocked: boolean | undefined): FriendMenuId[] {
  const items: FriendMenuId[] = ["profile", f.favorite ? "unstar" : "star", "remove"];
  if (blocked !== undefined) items.push(blocked ? "unblock" : "block");
  return items;
}

export type ChatNameMenuId = "profile" | "add" | "invite" | "join" | "guild";

/**
 * (G11.39 G11.31) คำสั่งของรายชื่อเพื่อนในเมนูชื่อแชตตามภาพ G11.15: ดูโปรไฟล์ · เพิ่มเพื่อน · เชิญเข้าปาร์ตี้ (ก่อนบล็อกและรายงานของแชต)
 * ชื่อตัวเอง = ไม่มี · เป็นเพื่อนแล้วหรือส่งคำขอค้างอยู่ = ไม่มีเพิ่มเพื่อน · อยู่ปาร์ตี้เดียวกันแล้ว = ไม่มีเชิญ (เซิร์ฟเวอร์ตรวจทีมเต็ม/มีทีมอื่นเอง)
 */
export function chatNameMenu(snap: FriendsSnapshot | null, playerId: string, selfId: string | undefined, inMyParty: boolean, inParty = false, guild = false): ChatNameMenuId[] {
  if (!playerId || playerId === selfId) return [];
  const items: ChatNameMenuId[] = ["profile"];
  const friend = snap?.friends.some((f) => f.playerId === playerId);
  const sent = snap?.outgoing.some((r) => r.playerId === playerId);
  if (!friend && !sent) items.push("add");
  // (G11.62) มีปาร์ตี้อยู่แล้ว = ขอเข้าร่วม แทนเชิญ
  if (!inMyParty) items.push(inParty ? "join" : "invite");
  // (G11.100 เจ้าของสั่ง 31 ธ.ค. 2026) เชิญเข้ากิลด์: เฉพาะเมื่อเรามีสิทธิ์เชิญและเขายังไม่มีกิลด์ (คนเรียกเป็นผู้ตัดสิน)
  if (guild) items.push("guild");
  return items;
}

/** (G11.61) "Archer · Lv. 13" จากหน้าตาที่เซิร์ฟเวอร์ส่ง (shared avatar.ts) · ไม่ได้ส่งมา = "Lv. 13" ห้ามเดาอาชีพ */
export const jobLine = (level: number, avatar?: string): string => jobAndLevel(avatar, level);

/** ปุ่มเพิ่มเพื่อนบนโปรไฟล์ตามความสัมพันธ์ */
export function profileFriendButton(p: ProfileView): { label: string; action: "request" | "accept" | null } {
  switch (p.relation) {
    case "friend":
      return { label: FRIENDS_TH.friendAlready, action: null };
    case "outgoing":
      return { label: FRIENDS_TH.requested, action: null };
    case "incoming":
      return { label: FRIENDS_TH.answer, action: "accept" };
    case "self":
      return { label: FRIENDS_TH.add, action: null };
    default:
      return { label: FRIENDS_TH.add, action: "request" };
  }
}

/** ขนาดแผงในภาพ friends-A (1440 × 810 = จอ 1920 HUD 85% × 0.75) */
export const FRIENDS_PANEL = { width: 423, height: 730, right: 18, top: 40, gap: 8 } as const;

/**
 * ตำแหน่งแผงรายชื่อเพื่อนด้านขวา (แบบ A) · ขยายตามขนาด HUD (css 1 = จอ 1920 HUD 85% → ×4/3 ของภาพ)
 * จอเตี้ยหรือ HUD ใหญ่จนล้น: ย่อให้พอดีจอ · คืนมุมขวาบนและตัวคูณ
 */
export function friendsPanelPlace(width: number, height: number, css: number): { right: number; top: number; zoom: number } {
  const P = FRIENDS_PANEL;
  const zoom = Math.max(0.4, Math.min((css * 4) / 3, (height - 2 * P.gap) / P.height, (width - 2 * P.gap) / P.width));
  const top = Math.max(P.gap, Math.min(P.top * zoom, height - P.gap - P.height * zoom));
  return { right: Math.round(P.right * zoom), top: Math.round(top), zoom };
}

/**
 * ความสัมพันธ์ล่าสุดจากรายชื่อที่เซิร์ฟเวอร์ส่งมา (หน้าต่างโปรไฟล์ที่เปิดค้างอัปเดตปุ่มเพิ่มเพื่อนเองหลังตอบรับ/ยกเลิก)
 * ไม่มีรายชื่อ = ใช้ค่าเดิม
 */
export function relationFromSnapshot(snap: FriendsSnapshot | null, p: Pick<ProfileView, "playerId" | "relation">): ProfileView["relation"] {
  if (!snap || p.relation === "self") return p.relation;
  if (snap.friends.some((f) => f.playerId === p.playerId)) return "friend";
  if (snap.incoming.some((r) => r.playerId === p.playerId)) return "incoming";
  if (snap.outgoing.some((r) => r.playerId === p.playerId)) return "outgoing";
  return "none";
}
