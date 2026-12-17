// ตัดสินคำขอเพื่อน (G11.17 G11.21 · แชมป์ ทีม E 16 ธ.ค. 2026)
import assert from "node:assert/strict";
import { test } from "node:test";
import { decideFriend, isFriendAction, type FriendPair } from "../../src/rules/friends.ts";

const base: FriendPair = { linked: false, aSent: false, bSent: false, aFriends: 0, bFriends: 0, aOutgoing: 0, bIncoming: 0 };
const limits = { maxFriends: 3, maxOutgoing: 2, maxIncoming: 2 };
const decide = (action: Parameters<typeof decideFriend>[0], pair: Partial<FriendPair> = {}, blocked = false, on = true) =>
  decideFriend(action, { ...base, ...pair }, blocked, on, limits);

test("ขอเป็นเพื่อน: ส่งครั้งแรก · ซ้ำไม่สร้างใหม่ · อีกฝ่ายขอมาก่อน = เป็นเพื่อนทันที · เป็นเพื่อนแล้ว · บล็อก", () => {
  assert.deepEqual(decide("request"), { ok: true, outcome: "sent", ops: [{ op: "send" }] });
  assert.deepEqual(decide("request", { aSent: true }), { ok: true, outcome: "already-sent", ops: [] });
  assert.deepEqual(decide("request", { bSent: true }), { ok: true, outcome: "friends", ops: [{ op: "drop", from: "b" }, { op: "link" }] });
  assert.deepEqual(decide("request", { linked: true }), { ok: false, reason: "already-friends" });
  assert.deepEqual(decide("request", {}, true), { ok: false, reason: "unavailable" }, "ไม่บอกว่าใครบล็อก");
});

test("ขอเป็นเพื่อน: เต็มทุกแบบ", () => {
  assert.deepEqual(decide("request", { aFriends: 3 }), { ok: false, reason: "my-list-full" });
  assert.deepEqual(decide("request", { bFriends: 3 }), { ok: false, reason: "their-list-full" });
  assert.deepEqual(decide("request", { aOutgoing: 2 }), { ok: false, reason: "too-many-requests" });
  assert.deepEqual(decide("request", { bIncoming: 2 }), { ok: false, reason: "their-requests-full" });
  assert.deepEqual(decide("request", { bSent: true, aOutgoing: 2, bIncoming: 2 }).ok, true, "จับคู่คำขอที่มีอยู่ไม่นับเพดานคำขอ");
});

test("ตอบรับ: ต้องมีคำขอเข้า · ลบคำขอทั้งสองทิศแล้วเป็นเพื่อน · เต็ม · บล็อก", () => {
  assert.deepEqual(decide("accept"), { ok: false, reason: "no-request" });
  assert.deepEqual(decide("accept", { linked: true }), { ok: false, reason: "already-friends" });
  assert.deepEqual(decide("accept", { bSent: true }), { ok: true, outcome: "friends", ops: [{ op: "drop", from: "b" }, { op: "link" }] });
  assert.deepEqual(decide("accept", { bSent: true, aSent: true }), { ok: true, outcome: "friends", ops: [{ op: "drop", from: "b" }, { op: "drop", from: "a" }, { op: "link" }] });
  assert.deepEqual(decide("accept", { bSent: true, aFriends: 3 }), { ok: false, reason: "my-list-full" });
  assert.deepEqual(decide("accept", { bSent: true, bFriends: 3 }), { ok: false, reason: "their-list-full" });
  assert.deepEqual(decide("accept", { bSent: true }, true), { ok: false, reason: "unavailable" });
});

test("ปฏิเสธ ยกเลิก ลบ ดาว · ทำได้แม้บล็อกกัน", () => {
  assert.deepEqual(decide("decline", { bSent: true }, true), { ok: true, outcome: "declined", ops: [{ op: "drop", from: "b" }] });
  assert.deepEqual(decide("decline"), { ok: false, reason: "no-request" });
  assert.deepEqual(decide("cancel", { aSent: true }, true), { ok: true, outcome: "cancelled", ops: [{ op: "drop", from: "a" }] });
  assert.deepEqual(decide("cancel", { bSent: true }), { ok: false, reason: "no-request" }, "ยกเลิกได้เฉพาะคำขอที่เราส่ง");
  assert.deepEqual(decide("remove", { linked: true }, true), { ok: true, outcome: "removed", ops: [{ op: "unlink" }] });
  assert.deepEqual(decide("remove"), { ok: false, reason: "not-friends" });
  assert.deepEqual(decide("favorite", { linked: true }), { ok: true, outcome: "starred", ops: [{ op: "star", on: true }] });
  assert.deepEqual(decide("favorite", { linked: true }, false, false), { ok: true, outcome: "unstarred", ops: [{ op: "star", on: false }] });
  assert.deepEqual(decide("favorite"), { ok: false, reason: "not-friends" });
});

test("ชื่อคำสั่งที่รับ", () => {
  for (const a of ["request", "accept", "decline", "cancel", "remove", "favorite"]) assert.ok(isFriendAction(a), a);
  for (const a of ["block", "", 1, null, undefined, "Request"]) assert.equal(isFriendAction(a), false, String(a));
});
