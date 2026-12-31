// เพื่อนฝั่งเครื่องผู้เล่น (G11.16 G11.17 G11.19 G11.21 แชมป์ ทีม E): เรียง กรอง เวลา เมนู ความสัมพันธ์ ข้อความ ขนาดแผง
import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarText } from "@upclass/shared/avatar.ts";
import type { FriendsSnapshot, FriendView, ProfileView } from "@upclass/shared";
import {
  agoText,
  chatNameMenu,
  friendFailText,
  friendLists,
  friendMenu,
  friendOutcomeText,
  friendsPanelPlace,
  FRIENDS_PANEL,
  FRIENDS_TH,
  jobLine,
  onlineCount,
  profileFailText,
  profileFriendButton,
  relationFromSnapshot,
  requestBadge,
  requestLists,
} from "../src/logic/friends.ts";

const f = (playerId: string, name: string, extra: Partial<FriendView> = {}): FriendView => ({
  playerId,
  name,
  level: 5,
  online: false,
  favorite: false,
  since: 1,
  ...extra,
});

const snap: FriendsSnapshot = {
  friends: [
    f("p1", "Zed", { online: true }),
    f("p2", "Ann", { online: true, favorite: true }),
    f("p3", "Bob", { online: true }),
    f("p4", "Old", { lastSeenAt: 1000 }),
    f("p5", "New", { lastSeenAt: 5000, favorite: true }),
  ],
  incoming: [
    { playerId: "i1", name: "Kai", level: 3, at: 10 },
    { playerId: "i2", name: "Lin", level: 4, at: 30 },
  ],
  outgoing: [{ playerId: "o1", name: "Mo", level: 9, at: 20 }],
  maxFriends: 50,
};

test("friendLists: ออนไลน์ดาวก่อนแล้วตามชื่อ · ออฟไลน์เห็นล่าสุดก่อน · คนโปรด · ค้นหาไม่สนตัวพิมพ์", () => {
  const all = friendLists(snap, "all");
  assert.deepEqual(all.online.map((x) => x.name), ["Ann", "Bob", "Zed"]);
  assert.deepEqual(all.offline.map((x) => x.name), ["New", "Old"]);
  const fav = friendLists(snap, "favorite");
  assert.deepEqual([...fav.online, ...fav.offline].map((x) => x.name), ["Ann", "New"]);
  const found = friendLists(snap, "all", "  bO ");
  assert.deepEqual(found.online.map((x) => x.name), ["Bob"]);
  assert.deepEqual(friendLists(null, "all"), { online: [], offline: [] });
});

test("requestLists / requestBadge / onlineCount: คำขอใหม่ก่อน · ป้ายนับคำขอเข้าเท่านั้น", () => {
  const r = requestLists(snap);
  assert.deepEqual(r.incoming.map((x) => x.name), ["Lin", "Kai"]);
  assert.deepEqual(r.outgoing.map((x) => x.name), ["Mo"]);
  assert.equal(requestBadge(snap), 2);
  assert.equal(requestBadge(null), 0);
  assert.deepEqual(onlineCount(snap), { online: 3, total: 5 });
});

test("agoText: นาที ชั่วโมง เมื่อวาน วัน · ไม่รู้เวลา = ว่าง", () => {
  const now = 10 * 86_400_000;
  assert.equal(agoText(now, now - 20_000), "เมื่อสักครู่");
  assert.equal(agoText(now, now - 5 * 60_000), "5 นาทีที่แล้ว");
  assert.equal(agoText(now, now - 2 * 3_600_000), "2 ชม. ที่แล้ว");
  assert.equal(agoText(now, now - 30 * 3_600_000), "เมื่อวาน");
  assert.equal(agoText(now, now - 3 * 86_400_000), "3 วันก่อน");
  assert.equal(agoText(now, now + 60_000), "เมื่อสักครู่", "นาฬิกาเหลื่อมไม่ติดลบ");
  assert.equal(agoText(now, undefined), "");
  assert.equal(agoText(now, 0), "");
});

test("friendMenu: ดาวสลับตามสถานะ · ไม่มีระบบบล็อก = ไม่มีปุ่มบล็อก", () => {
  assert.deepEqual(friendMenu(f("a", "A"), undefined), ["profile", "star", "remove"]);
  assert.deepEqual(friendMenu(f("a", "A", { favorite: true }), false), ["profile", "unstar", "remove", "block"]);
  assert.deepEqual(friendMenu(f("a", "A"), true), ["profile", "star", "remove", "unblock"]);
});

test("profileFriendButton และ relationFromSnapshot: ปุ่มตามความสัมพันธ์ล่าสุดจากรายชื่อ", () => {
  const p = (relation: ProfileView["relation"], playerId = "x"): ProfileView => ({ playerId, name: "X", level: 1, guild: null, relation });
  assert.deepEqual(profileFriendButton(p("none")), { label: "เพิ่มเพื่อน", action: "request" });
  assert.deepEqual(profileFriendButton(p("incoming")), { label: "ตอบรับคำขอ", action: "accept" });
  assert.equal(profileFriendButton(p("friend")).action, null);
  assert.equal(profileFriendButton(p("outgoing")).action, null);
  assert.equal(profileFriendButton(p("self")).action, null);
  assert.equal(relationFromSnapshot(snap, p("none", "p1")), "friend");
  assert.equal(relationFromSnapshot(snap, p("none", "i1")), "incoming");
  assert.equal(relationFromSnapshot(snap, p("none", "o1")), "outgoing");
  assert.equal(relationFromSnapshot(snap, p("friend", "gone")), "none", "ลบเพื่อนแล้วปุ่มกลับเป็นเพิ่มเพื่อน");
  assert.equal(relationFromSnapshot(snap, p("self", "p1")), "self");
  assert.equal(relationFromSnapshot(null, p("outgoing")), "outgoing");
});

test("ข้อความผลและเหตุผลภาษาไทยครบทุกแบบ · ไม่รู้เหตุผล = ข้อความกลาง", () => {
  assert.equal(friendOutcomeText("sent", "Rin"), "ส่งคำขอเป็นเพื่อนถึง Rin แล้ว");
  assert.equal(friendOutcomeText(undefined, "Rin"), "");
  for (const reason of [
    "bad-request",
    "self",
    "not-found",
    "ambiguous",
    "already-friends",
    "no-request",
    "not-friends",
    "my-list-full",
    "their-list-full",
    "too-many-requests",
    "their-requests-full",
    "unavailable",
    "unavailable-service",
  ] as const) {
    assert.match(friendFailText(reason), /[ก-๙]/, reason);
  }
  assert.equal(friendFailText(undefined), "ทำรายการไม่สำเร็จ");
  assert.equal(profileFailText("too-fast"), "ดูโปรไฟล์ถี่เกินไป รอสักครู่");
  assert.equal(profileFailText(undefined), "ดูโปรไฟล์ไม่ได้");
});

test("friendsPanelPlace: 1920 HUD 85% = ×4/3 ของภาพ · จอเตี้ยย่อให้พอดี ไม่ล้นจอ", () => {
  const big = friendsPanelPlace(1920, 1080, 1);
  assert.ok(Math.abs(big.zoom - 4 / 3) < 1e-9);
  assert.ok(big.top + FRIENDS_PANEL.height * big.zoom <= 1080);
  const small = friendsPanelPlace(1366, 768, 1.1);
  assert.ok(small.zoom < 1.1 * (4 / 3));
  assert.ok(small.top + FRIENDS_PANEL.height * small.zoom <= 768 - FRIENDS_PANEL.gap + 1e-6);
  assert.ok(small.top >= FRIENDS_PANEL.gap);
});

test("(G11.61) เพื่อน คำขอ และโปรไฟล์บอกอาชีพจริงกับเลเวล · ไม่รู้อาชีพ = เลเวลอย่างเดียว ไม่เดาว่าเป็นนักรบ", () => {
  assert.equal(jobLine(12), "Lv. 12");
  assert.equal(jobLine(12, "ninja|M01:3:0|||||"), "Lv. 12");
  assert.equal(jobLine(13, avatarText("archer", "F02:6:1", () => undefined)), "Archer · Lv. 13");
  assert.equal(jobLine(15, avatarText("assassin", "M03:1:0", () => undefined)), "Assassin · Lv. 15");
  assert.doesNotMatch(jobLine(12) + JSON.stringify(FRIENDS_TH), /นักรบ/);
});

test("chatNameMenu (G11.39 G11.31): เมนูชื่อแชต ดูโปรไฟล์ทุกคน · เพิ่มเพื่อนเฉพาะคนที่ยังไม่เป็นเพื่อนและไม่ได้ส่งคำขอค้าง · เชิญเมื่อยังไม่อยู่ปาร์ตี้เดียวกัน · ตัวเองไม่มี", () => {
  const friend = snap.friends[0]!.playerId;
  assert.deepEqual(chatNameMenu(snap, "stranger", "me", false), ["profile", "add", "invite"]);
  assert.deepEqual(chatNameMenu(snap, friend, "me", false), ["profile", "invite"], "เป็นเพื่อนแล้ว");
  assert.deepEqual(chatNameMenu(snap, "o1", "me", false), ["profile", "invite"], "ส่งคำขอค้างอยู่");
  assert.deepEqual(chatNameMenu(snap, friend, "me", true), ["profile"], "อยู่ปาร์ตี้เดียวกันแล้ว");
  assert.deepEqual(chatNameMenu(snap, "me", "me", false), [], "ชื่อตัวเอง");
  assert.deepEqual(chatNameMenu(snap, "stranger", "me", false, true), ["profile", "add", "join"], "(G11.62) มีปาร์ตี้แล้ว = ขอเข้าร่วม แทนเชิญ");
  assert.deepEqual(chatNameMenu(snap, friend, "me", true, true), ["profile"], "(G11.62) ปาร์ตี้เดียวกัน = ไม่มีทั้งสองอย่าง");
  assert.deepEqual(chatNameMenu(snap, "stranger", "me", false, false, true), ["profile", "add", "invite", "guild"], "(G11.100) มีสิทธิ์เชิญเข้ากิลด์");
  assert.deepEqual(chatNameMenu(snap, friend, "me", true, true, true), ["profile", "guild"], "(G11.100) อยู่ปาร์ตี้เดียวกันก็เชิญเข้ากิลด์ได้");
  assert.deepEqual(chatNameMenu(snap, "me", "me", false, false, true), [], "(G11.100) ตัวเองเชิญตัวเองไม่ได้");
  assert.deepEqual(chatNameMenu(null, "x", undefined, false), ["profile", "add", "invite"], "รายชื่อยังไม่มา = แสดงครบ เซิร์ฟเวอร์ตัดสินเอง");
});
