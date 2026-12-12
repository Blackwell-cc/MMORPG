// กติกาเข้าห้องแมพ ทะเบียนตัวละคร และการอ่านคำตอบให้ไปห้องอื่น (ไม่เปิดเซิร์ฟเวอร์) · เจ้าของไฟล์: ลูกทีม ข
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP, JOIN_REDIRECT_CODE, ROOM_FIELD, readJoinRedirect, type JoinRedirect } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { setServices } from "../../src/services.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { admitToMap, entryMapFor } from "../../src/world/entry.ts";
import { PresenceBoard, assertNotElsewhere, joinRedirect, type Seat } from "../../src/world/presence.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";
import { worldStore } from "../../src/world/world-services.ts";

const T0 = 7_000_000;

afterEach(() => setServices(createMemoryServices()));

function seat(playerId: string, roomId: string, mapId = FIRST_MAP.id, onRelease: () => void = () => {}): Seat {
  return { playerId, mapId, roomId, roomName: mapId === FIRST_MAP.id ? ROOM_FIELD : ROOM_TOWN, release: async () => onRelease() };
}

/** ข้อผิดพลาดที่ admitToMap โยน อ่านกลับเป็น JoinRedirect (แบบเดียวกับที่เครื่องผู้เล่นได้) */
async function redirectOf(p: Promise<unknown>): Promise<JoinRedirect | null> {
  try {
    await p;
    return null;
  } catch (err) {
    const r = readJoinRedirect(err);
    if (!r) throw err;
    return r;
  }
}

test("entryMapFor: ตัวละครใหม่ = ทุ่ง · แมพที่มีห้อง = แมพนั้น · แมพที่ไม่มีห้องแล้ว = เมือง", () => {
  assert.equal(entryMapFor(null), FIRST_MAP.id);
  assert.equal(entryMapFor(FIRST_MAP.id), FIRST_MAP.id);
  assert.equal(entryMapFor(TOWN_MAP_ID), TOWN_MAP_ID);
  assert.equal(entryMapFor("old-map-9"), TOWN_MAP_ID);
  assert.equal(entryMapFor(""), TOWN_MAP_ID);
});

test("readJoinRedirect: อ่านได้เฉพาะรหัสและรูปแบบที่ถูก ที่เหลือ = null", () => {
  const r: JoinRedirect = { reason: "wrong-map", mapId: TOWN_MAP_ID, roomName: ROOM_TOWN };
  const err = joinRedirect(r);
  assert.equal((err as { code: number }).code, JOIN_REDIRECT_CODE);
  assert.deepEqual(readJoinRedirect(err), r);
  assert.deepEqual(readJoinRedirect({ code: JOIN_REDIRECT_CODE, message: JSON.stringify(r) }), r);
  for (const bad of [
    null,
    undefined,
    "wrong-map",
    { code: 4216, message: JSON.stringify(r) },
    { code: JOIN_REDIRECT_CODE, message: "not json" },
    { code: JOIN_REDIRECT_CODE, message: JSON.stringify({ ...r, reason: "teleport" }) },
    { code: JOIN_REDIRECT_CODE, message: JSON.stringify({ reason: "wrong-map", mapId: 5, roomName: "town" }) },
  ]) {
    assert.equal(readJoinRedirect(bad), null, JSON.stringify(bad));
  }
});

test("PresenceBoard: ห้องเดียวต่อตัวละคร · ห้องเดิมลงซ้ำได้ · ห้องเก่าลบที่นั่งของห้องใหม่ไม่ได้ · ปล่อยแล้วลบเสมอ", async () => {
  const board = new PresenceBoard();
  board.sit(seat("p1", "room-a"));
  board.sit(seat("p1", "room-a"));
  assert.throws(() => board.sit(seat("p1", "room-b")), /ยังอยู่ห้อง room-a/);
  assert.throws(() => assertNotElsewhere("p1", "room-b", board), (e) => readJoinRedirect(e)?.reason === "in-other-room");
  assert.doesNotThrow(() => assertNotElsewhere("p1", "room-a", board));
  assert.doesNotThrow(() => assertNotElsewhere("p2", "room-b", board));

  board.stand("p1", "room-b");
  assert.equal(board.where("p1")?.roomId, "room-a", "ห้องอื่นลบไม่ได้");
  board.stand("p1", "room-a");
  assert.equal(board.where("p1"), undefined);

  board.sit(seat("p1", "room-a"));
  board.sit(seat("p2", "room-a"));
  board.sit(seat("p3", "room-b"));
  board.standRoom("room-a");
  assert.deepEqual([board.where("p1"), board.where("p2"), board.where("p3")?.roomId], [undefined, undefined, "room-b"]);

  // ห้องปล่อยแล้วล้ม: ที่นั่งก็ถูกลบ ไม่ติดค้าง
  board.sit({ ...seat("p4", "room-c"), release: async () => Promise.reject(new Error("boom")) });
  await assert.rejects(board.release("p4"), /boom/);
  assert.equal(board.where("p4"), undefined);
});

test("admitToMap: อยู่ห้องอื่น ปล่อยเฉพาะเมื่อมีตั๋วจากแมพนั้นมาแมพนี้ ไม่งั้น in-other-room", async () => {
  const desk = new TransferDesk();
  const board = new PresenceBoard();
  let released = 0;
  board.sit(seat("p1", "field-1", FIRST_MAP.id, () => released++));
  const base = { playerId: "p1", mapId: TOWN_MAP_ID, roomId: "town-1", now: T0 + 1, desk, presence: board };
  const inField: JoinRedirect = { reason: "in-other-room", mapId: FIRST_MAP.id, roomName: ROOM_FIELD };

  assert.deepEqual(await redirectOf(admitToMap({ ...base, ticketId: null })), inField);
  // ตั๋วของคนอื่น / ผิดแมพ / มาจากแมพอื่น: ไม่ปล่อย
  const other = desk.issue({ playerId: "p2", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "g", arrive: null, now: T0 });
  assert.deepEqual(await redirectOf(admitToMap({ ...base, ticketId: other.id })), inField);
  const wrongFrom = desk.issue({ playerId: "p1", fromMapId: "cave-9", toMapId: TOWN_MAP_ID, linkId: "g", arrive: null, now: T0 });
  assert.deepEqual(await redirectOf(admitToMap({ ...base, ticketId: wrongFrom.id })), inField);
  assert.equal(released, 0);

  // ตั๋วถูกต้อง: ห้องเก่าปล่อย คืน true (ให้โหลดตัวละครใหม่) และตั๋วยังไม่ถูกใช้
  const good = desk.issue({ playerId: "p1", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "g", arrive: null, now: T0 });
  assert.equal(await admitToMap({ ...base, ticketId: good.id }), true);
  assert.equal(released, 1);
  assert.equal(board.where("p1"), undefined);
  assert.equal(desk.redeem({ ticketId: good.id, playerId: "p1", mapId: TOWN_MAP_ID, now: T0 + 2 }).ok, true);
});

test("admitToMap: อยู่ห้องนี้แล้วผ่าน · ตั๋วถูกต้องผ่าน · ไม่มีตั๋วต้องเป็นแมพล่าสุด", async () => {
  const services = createMemoryServices();
  setServices(services);
  const desk = new TransferDesk();
  const board = new PresenceBoard();
  const { playerId } = await services.save.loadOrCreatePlayer("entry-key", "E");
  const field = { playerId, mapId: FIRST_MAP.id, roomId: "field-1", now: T0, desk, presence: board, ticketId: null };
  const town = { ...field, mapId: TOWN_MAP_ID, roomId: "town-1" };

  // ตัวละครใหม่: ทุ่งผ่าน เมืองถูกส่งไปทุ่ง
  assert.equal(await admitToMap(field), false);
  assert.deepEqual(await redirectOf(admitToMap(town)), { reason: "wrong-map", mapId: FIRST_MAP.id, roomName: ROOM_FIELD });

  // แมพล่าสุดเมือง: ทุ่งถูกส่งไปเมือง · มีตั๋วมาทุ่งที่ถูกต้องผ่าน
  await worldStore().setLastMap(playerId, TOWN_MAP_ID);
  assert.deepEqual(await redirectOf(admitToMap(field)), { reason: "wrong-map", mapId: TOWN_MAP_ID, roomName: ROOM_TOWN });
  const ticket = desk.issue({ playerId, fromMapId: TOWN_MAP_ID, toMapId: FIRST_MAP.id, linkId: "s", arrive: null, now: T0 - 1 });
  assert.equal(await admitToMap({ ...field, ticketId: ticket.id }), false);
  // ตั๋วหมดอายุไม่ช่วย
  assert.deepEqual(await redirectOf(admitToMap({ ...field, ticketId: ticket.id, now: ticket.expiresAt })), {
    reason: "wrong-map",
    mapId: TOWN_MAP_ID,
    roomName: ROOM_TOWN,
  });

  // อยู่ห้องทุ่งนี้อยู่แล้ว (หลุดแล้วเปิดหน้าใหม่): ผ่านโดยไม่ดูแมพล่าสุด
  board.sit(seat(playerId, "field-1"));
  assert.equal(await admitToMap(field), false);
});

test("TransferDesk.check: กติกาเดียวกับ redeem แต่ไม่ใช้ตั๋ว ไม่ลบตั๋วหมดอายุ", () => {
  const desk = new TransferDesk();
  const t = desk.issue({ playerId: "p1", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "g", arrive: { x: 1, y: 2 }, now: T0 });
  const q = { ticketId: t.id, playerId: "p1", mapId: TOWN_MAP_ID, now: T0 + 1 };
  assert.equal(desk.check(q).ok, true);
  assert.equal(desk.check(q).ok, true, "ตรวจซ้ำได้ ไม่ถูกใช้");
  assert.deepEqual(desk.check({ ...q, playerId: "p2" }), { ok: false, reason: "not-yours" });
  assert.deepEqual(desk.check({ ...q, mapId: FIRST_MAP.id }), { ok: false, reason: "wrong-map" });
  assert.deepEqual(desk.check({ ...q, ticketId: 5 }), { ok: false, reason: "unknown" });
  const checked = desk.check(q);
  if (checked.ok) checked.ticket.usedAt = 1;
  assert.equal(desk.redeem(q).ok, true, "แก้สำเนาที่ได้จาก check ไม่มีผล");
  assert.deepEqual(desk.check(q), { ok: false, reason: "used" });
  // หมดอายุ: check ตอบ expired และไม่ลบ · redeem ตอบ expired แล้วลบ
  const t2 = desk.issue({ playerId: "p3", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "g", arrive: null, now: T0 });
  const late = { ticketId: t2.id, playerId: "p3", mapId: TOWN_MAP_ID, now: t2.expiresAt };
  const before = desk.size;
  assert.deepEqual(desk.check(late), { ok: false, reason: "expired" });
  assert.equal(desk.size, before);
  assert.deepEqual(desk.redeem(late), { ok: false, reason: "expired" });
  assert.ok(desk.size < before);
});
