// ตั๋วย้ายแมพ: ใช้ครั้งเดียว หมดอายุ ส่งซ้ำ ของคนอื่น ผิดแมพ · เจ้าของไฟล์: ลูกทีม ข
import { test } from "node:test";
import assert from "node:assert/strict";
import { TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

const T0 = 1_000_000;
const issue = (desk: TransferDesk, playerId = "p1", now = T0) =>
  desk.issue({ playerId, fromMapId: "meadow-01", toMapId: "town-01", linkId: "town-gate", arrive: { x: 100, y: 200 }, now });

test("ตั๋วใช้ได้ครั้งเดียว: ใช้ซ้ำ (ส่งคำขอเข้าห้องซ้ำ) ได้ used ไม่ได้จุดมาถึงอีก", () => {
  const desk = new TransferDesk();
  const t = issue(desk);
  const first = desk.redeem({ ticketId: t.id, playerId: "p1", mapId: "town-01", now: T0 + 10 });
  assert.equal(first.ok, true);
  assert.deepEqual(first.ok && first.ticket.arrive, { x: 100, y: 200 });
  const again = desk.redeem({ ticketId: t.id, playerId: "p1", mapId: "town-01", now: T0 + 20 });
  assert.deepEqual(again, { ok: false, reason: "used" });
});

test("ตั๋วหมดอายุที่ 30 วินาทีพอดี ก่อนหน้านั้น 1 ms ยังใช้ได้", () => {
  assert.equal(TRANSFER_TICKET_MS, 30_000);
  const desk = new TransferDesk();
  const a = issue(desk, "p1");
  const b = issue(desk, "p2");
  assert.equal(desk.redeem({ ticketId: a.id, playerId: "p1", mapId: "town-01", now: T0 + TRANSFER_TICKET_MS - 1 }).ok, true);
  assert.deepEqual(desk.redeem({ ticketId: b.id, playerId: "p2", mapId: "town-01", now: T0 + TRANSFER_TICKET_MS }), {
    ok: false,
    reason: "expired",
  });
  // ตั๋วหมดอายุถูกลบ ไม่ค้างในหน่วยความจำ
  assert.equal(desk.size, 0);
});

test("ตั๋วของคนอื่นใช้ไม่ได้ และไม่ทำให้ตั๋วหาย เจ้าของตัวจริงยังใช้ได้", () => {
  const desk = new TransferDesk();
  const t = issue(desk, "owner");
  assert.deepEqual(desk.redeem({ ticketId: t.id, playerId: "thief", mapId: "town-01", now: T0 + 5 }), {
    ok: false,
    reason: "not-yours",
  });
  assert.equal(desk.redeem({ ticketId: t.id, playerId: "owner", mapId: "town-01", now: T0 + 6 }).ok, true);
});

test("ตั๋วผิดแมพใช้ไม่ได้ (และยังใช้กับแมพที่ถูกได้) ตั๋วที่ไม่รู้จักหรือผิดรูปแบบตอบ unknown", () => {
  const desk = new TransferDesk();
  const t = issue(desk);
  assert.deepEqual(desk.redeem({ ticketId: t.id, playerId: "p1", mapId: "meadow-01", now: T0 + 1 }), {
    ok: false,
    reason: "wrong-map",
  });
  assert.equal(desk.redeem({ ticketId: t.id, playerId: "p1", mapId: "town-01", now: T0 + 2 }).ok, true);
  for (const bad of ["nope", "", 42, null, undefined, "x".repeat(65)]) {
    assert.deepEqual(desk.redeem({ ticketId: bad, playerId: "p1", mapId: "town-01", now: T0 + 3 }), {
      ok: false,
      reason: "unknown",
    });
  }
});

test("ออกตั๋วใหม่ให้คนเดิมแล้วตั๋วเก่ายกเลิก (คนหนึ่งมีตั๋วค้างได้ใบเดียว)", () => {
  const desk = new TransferDesk();
  const old = issue(desk, "p1", T0);
  const fresh = issue(desk, "p1", T0 + 100);
  assert.notEqual(old.id, fresh.id);
  assert.deepEqual(desk.redeem({ ticketId: old.id, playerId: "p1", mapId: "town-01", now: T0 + 200 }), {
    ok: false,
    reason: "unknown",
  });
  assert.equal(desk.redeem({ ticketId: fresh.id, playerId: "p1", mapId: "town-01", now: T0 + 200 }).ok, true);
  assert.equal(desk.size, 1, "เหลือแค่ตั๋วที่ใช้แล้ว (จำไว้ตอบ used จนหมดอายุ)");
  desk.prune(T0 + 100 + TRANSFER_TICKET_MS);
  assert.equal(desk.size, 0);
});

test("ยกเลิกตั๋วของผู้เล่น และค่าที่ไม่ถูกต้องตอนออกตั๋วถูกปฏิเสธ", () => {
  const desk = new TransferDesk();
  const t = issue(desk, "p1");
  desk.revoke("p1");
  assert.deepEqual(desk.redeem({ ticketId: t.id, playerId: "p1", mapId: "town-01", now: T0 + 1 }), {
    ok: false,
    reason: "unknown",
  });
  assert.throws(() => desk.issue({ playerId: "", fromMapId: "a", toMapId: "b", linkId: "l", arrive: null, now: T0 }), TypeError);
  assert.throws(() => desk.issue({ playerId: "p", fromMapId: "a", toMapId: "b", linkId: "l", arrive: null, now: NaN }), TypeError);
  assert.throws(() => new TransferDesk(0), RangeError);
});

test("ตั๋วที่คืนออกไปเป็นสำเนา แก้จากข้างนอกแล้วตั๋วในโต๊ะไม่เปลี่ยน", () => {
  const desk = new TransferDesk();
  const t = issue(desk);
  t.arrive!.x = -1;
  t.playerId = "someone-else";
  const r = desk.redeem({ ticketId: t.id, playerId: "p1", mapId: "town-01", now: T0 + 1 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.ticket.arrive, { x: 100, y: 200 });
});
