// จุดเชื่อมแมพ: ตรวจวง ออกตั๋ว แช่ผู้เล่น ต้องเดินออกก่อนเข้าใหม่ จุดมาถึง · เจ้าของไฟล์: ลูกทีม ข
// ผังจริงตอนนี้ to: null ทุกจุด (หัวหน้าเปิดตอน merge) เทสต์นี้จึงสร้างผังที่ต่อกันเอง ไม่พึ่งค่า to ในผังจริง
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01, TOWN_01, TOWN_01_SPOTS, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS, layoutForMap, townFallbackLayout } from "@upclass/shared/data/world.ts";
import { compileCollision, emptyCollisionWorld, isBlocked } from "@upclass/shared/rules/collision.ts";
import { LinkWatcher, arrivalPoint, checkLinks, placeArrival, readTransferTicket } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

const T0 = 5_000_000;

/** ตั้งปลายทางของจุดเชื่อม id ในผัง (null = ปิด) */
function withLink(layout: MapLayout, id: string, to: string | null): MapLayout {
  return { ...layout, links: (layout.links ?? []).map((l) => (l.id === id ? { ...l, to } : l)) };
}
/** ทุ่งที่ประตูเมืองชี้ไปเมือง และเมืองที่ทางใต้ชี้กลับทุ่ง */
const MEADOW_LINKED = withLink(MEADOW_01, "town-gate", TOWN_MAP_ID);
const TOWN_LINKED = withLink(TOWN_01, "meadow", FIRST_MAP.id);
const gate = MEADOW_LINKED.links!.find((l) => l.id === "town-gate")!;
const south = TOWN_LINKED.links!.find((l) => l.id === "meadow")!;
const linkedLayouts = (mapId: string) => (mapId === TOWN_MAP_ID ? TOWN_LINKED : mapId === FIRST_MAP.id ? MEADOW_LINKED : undefined);

test("checkLinks: นับเฉพาะวงที่มีปลายทางและมีห้องรองรับ ขอบวงพอดีนับว่าเข้า", () => {
  const closed = withLink(MEADOW_01, "town-gate", null);
  assert.equal(checkLinks({ x: gate.x, y: gate.y }, closed), null, "to: null = ยังไม่ย้ายใคร");
  assert.equal(checkLinks({ x: gate.x, y: gate.y }, MEADOW_LINKED)?.id, "town-gate");
  assert.equal(checkLinks({ x: gate.x + gate.radius, y: gate.y }, MEADOW_LINKED)?.id, "town-gate");
  assert.equal(checkLinks({ x: gate.x + gate.radius + 1, y: gate.y }, MEADOW_LINKED), null);
  const unknown = withLink(MEADOW_01, "town-gate", "nowhere-99");
  assert.equal(checkLinks({ x: gate.x, y: gate.y }, unknown), null, "ปลายทางที่ไม่มีห้องถูกข้าม");
});

test("จุดมาถึง: arrive ของจุดเชื่อมที่ชี้กลับ ไม่มีจุดชี้กลับใช้จุดเกิด แมพไม่รู้จัก = null", () => {
  assert.deepEqual(arrivalPoint(MEADOW_LINKED, TOWN_MAP_ID), gate.arrive);
  assert.deepEqual(arrivalPoint(TOWN_LINKED, FIRST_MAP.id), south.arrive);
  const closedTown = withLink(TOWN_01, "meadow", null);
  assert.deepEqual(arrivalPoint(closedTown, FIRST_MAP.id), { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
  assert.equal(arrivalPoint(undefined, FIRST_MAP.id), null);
  assert.equal(layoutForMap(TOWN_MAP_ID), TOWN_01, "เมืองใช้ผังจริงของหัวหน้า");
  assert.equal(layoutForMap("nowhere-99"), undefined);
});

test("จุดมาถึงทั้งสองฝั่งเป็นที่ว่างบนผังชนจริง และอยู่นอกวงจุดเชื่อม (ไม่เด้งกลับ)", () => {
  const meadow = compileCollision(MEADOW_01);
  const town = compileCollision(TOWN_01);
  assert.equal(isBlocked(meadow, gate.arrive.x, gate.arrive.y, PLAYER.bodyRadius), false);
  assert.equal(isBlocked(town, south.arrive.x, south.arrive.y, PLAYER.bodyRadius), false);
  assert.ok(Math.hypot(gate.arrive.x - gate.x, gate.arrive.y - gate.y) > gate.radius);
  assert.ok(Math.hypot(south.arrive.x - south.x, south.arrive.y - south.y) > south.radius);
});

test("NPC อยู่ตรง TOWN_01_SPOTS และเมืองไม่มีของกีดขวางย่อขยายตามขนาด", () => {
  assert.deepEqual({ x: NPC_BY_ID.get("guild-clerk")!.x, y: NPC_BY_ID.get("guild-clerk")!.y }, TOWN_01_SPOTS.clerk);
  assert.deepEqual({ x: NPC_BY_ID.get("quest-board")!.x, y: NPC_BY_ID.get("quest-board")!.y }, TOWN_01_SPOTS.board);
  assert.deepEqual({ x: NPC_BY_ID.get("gate-guard-west")!.x, y: NPC_BY_ID.get("gate-guard-west")!.y }, TOWN_01_SPOTS.guardWest);
  assert.deepEqual({ x: NPC_BY_ID.get("gate-guard-east")!.x, y: NPC_BY_ID.get("gate-guard-east")!.y }, TOWN_01_SPOTS.guardEast);
  assert.equal(TALK_RANGE, 140);
  const plain = townFallbackLayout();
  assert.deepEqual([plain.width, plain.height, plain.props.length], [1920, 1080, 0]);
  assert.deepEqual({ x: plain.spawn.x, y: plain.spawn.y }, { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
  const big = townFallbackLayout({ width: 3840, height: 2160 });
  assert.deepEqual(big.links![0]!.arrive, { x: south.arrive.x * 2, y: south.arrive.y * 2 });
});

test("เดินเข้าวงแล้วได้ตั๋ว 1 ใบ แช่ผู้เล่นจนตั๋วหมดอายุ แล้วต้องเดินออกก่อนจึงขอใหม่ได้", () => {
  const desk = new TransferDesk();
  const w = new LinkWatcher(FIRST_MAP.id, MEADOW_LINKED, desk, linkedLayouts);
  const outside = { x: gate.arrive.x, y: gate.arrive.y };
  const inside = { x: gate.x, y: gate.y };
  w.arm("p1", outside);
  assert.equal(w.update("p1", outside, T0), null);
  const ev = w.update("p1", inside, T0 + 50);
  assert.ok(ev);
  assert.equal(ev.toMapId, TOWN_MAP_ID);
  assert.equal(ev.roomName, ROOM_TOWN);
  assert.equal(ev.fromMapId, FIRST_MAP.id);
  assert.equal(ev.linkId, "town-gate");
  assert.equal(ev.expiresAt, T0 + 50 + TRANSFER_TICKET_MS);
  // อยู่ในวงต่อ ไม่ออกตั๋วซ้ำ และถูกแช่
  assert.equal(w.update("p1", inside, T0 + 100), null);
  assert.equal(w.isFrozen("p1", T0 + 100), true);
  assert.deepEqual(w.pendingTransfer("p1", T0 + 100), ev);
  // ตั๋วพาไปจุดลงทางใต้ของลานกิลด์ (จุดเชื่อมที่ชี้กลับทุ่ง)
  const r = desk.redeem({ ticketId: ev.ticket, playerId: "p1", mapId: TOWN_MAP_ID, now: T0 + 200 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.ticket.arrive, south.arrive);
  // หมดอายุแล้วไม่แช่ ยืนในวงต่อก็ไม่ได้ตั๋วใหม่ ต้องออกก่อน
  const later = ev.expiresAt;
  assert.equal(w.isFrozen("p1", later), false);
  assert.equal(w.pendingTransfer("p1", later), null);
  assert.equal(w.update("p1", inside, later), null);
  assert.equal(w.update("p1", outside, later + 50), null);
  assert.ok(w.update("p1", inside, later + 100), "ออกแล้วเข้าใหม่ได้ตั๋วใหม่");
});

test("มาถึงแล้วยืนในวงจุดเชื่อมอยู่ก่อน: ไม่ส่งกลับทันที ต้องเดินออกก่อน", () => {
  const w = new LinkWatcher(FIRST_MAP.id, MEADOW_LINKED, new TransferDesk(), linkedLayouts);
  const inside = { x: gate.x, y: gate.y };
  w.arm("p1", inside);
  assert.equal(w.update("p1", inside, T0), null);
  assert.equal(w.update("p1", { x: gate.arrive.x, y: gate.arrive.y }, T0 + 50), null);
  assert.ok(w.update("p1", inside, T0 + 100));
  // ผู้เล่นที่ไม่เคย arm: เริ่มในวงก็ต้องออกก่อนเช่นกัน
  assert.equal(w.update("p2", inside, T0), null);
  w.forget("p1");
  assert.equal(w.isFrozen("p1", T0 + 100), false);
});

test("placeArrival: ตั๋วถูกต้องได้ที่ว่างใกล้จุดมาถึง ตั๋วผิดได้ null (ใช้จุดเกิดปกติ)", () => {
  const desk = new TransferDesk();
  const world = emptyCollisionWorld(1920, 1080);
  const t = desk.issue({ playerId: "p1", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "x", arrive: { x: 500, y: 600 }, now: T0 });
  const base = { playerId: "p1", mapId: TOWN_MAP_ID, now: T0 + 1, world, radius: PLAYER.bodyRadius, desk };
  assert.deepEqual(placeArrival({ ...base, ticketId: null }), { at: null, result: null });
  assert.deepEqual(placeArrival({ ...base, ticketId: t.id }).at, { x: 500, y: 600 });
  const reused = placeArrival({ ...base, ticketId: t.id });
  assert.equal(reused.at, null);
  assert.deepEqual(reused.result, { ok: false, reason: "used" });
  // จุดมาถึงนอกโลกถูกดึงกลับเข้าขอบ
  const edge = desk.issue({ playerId: "p1", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "x", arrive: { x: 99999, y: -5 }, now: T0 });
  const at = placeArrival({ ...base, ticketId: edge.id }).at!;
  assert.ok(at.x <= 1920 - PLAYER.bodyRadius && at.y >= PLAYER.bodyRadius);
  // ผังชนจริง: จุดลงที่ทับของกีดขวางถูกเลื่อนไปที่ว่าง
  const town = compileCollision(TOWN_01);
  const inWall = desk.issue({ playerId: "p1", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "x", arrive: { x: 960, y: 120 }, now: T0 });
  const moved = placeArrival({ ...base, world: town, ticketId: inWall.id }).at!;
  assert.equal(isBlocked(town, moved.x, moved.y, PLAYER.bodyRadius), false);
});

test("readTransferTicket: รับเฉพาะข้อความยาว 1–64", () => {
  assert.equal(readTransferTicket({ transferTicket: "abc" }), "abc");
  for (const bad of [undefined, null, 5, {}, { transferTicket: 1 }, { transferTicket: "" }, { transferTicket: "x".repeat(65) }]) {
    assert.equal(readTransferTicket(bad), null);
  }
  assert.equal(ROOM_FIELD, "field");
});
