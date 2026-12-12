// จุดเชื่อมแมพ: ตรวจวง ออกตั๋ว แช่ผู้เล่น ต้องเดินออกก่อนเข้าใหม่ จุดมาถึง · เจ้าของไฟล์: ลูกทีม ข
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS, layoutForMap, townFallbackLayout } from "@upclass/shared/data/world.ts";
import { compileCollision, emptyCollisionWorld, isBlocked } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { LinkWatcher, arrivalPoint, checkLinks, placeArrival, readTransferTicket } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

const T0 = 5_000_000;

/** ทุ่งจำลองที่ประตูเมืองชี้ไปเมืองแล้ว (ของจริงหัวหน้าจะตั้ง to ใน maps.ts) */
const MEADOW_LINKED: MapLayout = {
  ...MEADOW_01,
  links: (MEADOW_01.links ?? []).map((l) => (l.id === "town-gate" ? { ...l, to: TOWN_MAP_ID } : l)),
};
const gate = MEADOW_LINKED.links!.find((l) => l.id === "town-gate")!;

test("checkLinks: เฉพาะวงที่มีปลายทาง · ผัง v64 ตอนนี้ทุกจุด to: null จึงยังไม่ย้ายใคร", () => {
  for (const l of MEADOW_01.links ?? []) assert.equal(checkLinks({ x: l.x, y: l.y }, MEADOW_01), null);
  assert.equal(checkLinks({ x: gate.x, y: gate.y }, MEADOW_LINKED)?.id, "town-gate");
  assert.equal(checkLinks({ x: gate.x + gate.radius, y: gate.y }, MEADOW_LINKED)?.id, "town-gate", "ขอบวงพอดีนับว่าเข้า");
  assert.equal(checkLinks({ x: gate.x + gate.radius + 1, y: gate.y }, MEADOW_LINKED), null);
  // ปลายทางที่ไม่มีห้องรองรับถูกข้าม
  const unknown: Pick<MapLayout, "links"> = { links: [{ ...gate, to: "nowhere-99" }] };
  assert.equal(checkLinks({ x: gate.x, y: gate.y }, unknown), null);
});

test("จุดมาถึง: ใช้ arrive ของจุดเชื่อมที่ชี้กลับ ไม่มีก็ใช้จุดเกิด แมพไม่รู้จัก = null", () => {
  assert.deepEqual(arrivalPoint(MEADOW_LINKED, TOWN_MAP_ID), gate.arrive);
  assert.deepEqual(arrivalPoint(MEADOW_01, TOWN_MAP_ID), { x: MEADOW_01.spawn.x, y: MEADOW_01.spawn.y });
  const town = townFallbackLayout();
  const exit = town.links!.find((l) => l.to === FIRST_MAP.id)!;
  assert.deepEqual(arrivalPoint(town, FIRST_MAP.id), exit.arrive);
  assert.equal(arrivalPoint(undefined, FIRST_MAP.id), null);
  assert.equal(layoutForMap(TOWN_MAP_ID)?.width, 2212);
  assert.equal(layoutForMap("nowhere-99"), undefined);
});

test("เมืองสำรอง: จุดมาถึงอยู่นอกวงประตู (ไม่เด้งกลับทันที) และขนาดตั้งได้", () => {
  const town = townFallbackLayout();
  const exit = town.links![0]!;
  assert.ok(Math.hypot(exit.arrive.x - exit.x, exit.arrive.y - exit.y) > exit.radius);
  assert.ok(Math.hypot(town.spawn.x - exit.x, town.spawn.y - exit.y) > exit.radius);
  const big = townFallbackLayout({ width: 4424, height: 2488 });
  assert.equal(big.width, 4424);
  assert.deepEqual(big.links![0]!.arrive, { x: exit.arrive.x * 2, y: exit.arrive.y * 2 });
  // ทุ่ง v64: จุดมาถึงของประตูเมืองเป็นที่ว่างจริงบนผังชน
  const world = compileCollision(MEADOW_01);
  assert.equal(isBlocked(world, gate.arrive.x, gate.arrive.y, PLAYER.bodyRadius), false);
  assert.ok(Math.hypot(gate.arrive.x - gate.x, gate.arrive.y - gate.y) > gate.radius);
});

test("เดินเข้าวงแล้วได้ตั๋ว 1 ใบ แช่ผู้เล่นจนตั๋วหมดอายุ แล้วต้องเดินออกก่อนจึงขอใหม่ได้", () => {
  const desk = new TransferDesk();
  const w = new LinkWatcher(FIRST_MAP.id, MEADOW_LINKED, desk);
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
  // ตั๋วพาไปที่จุดมาถึงของเมือง (ประตูเมืองที่ชี้กลับทุ่ง)
  const town = townFallbackLayout();
  const r = desk.redeem({ ticketId: ev.ticket, playerId: "p1", mapId: TOWN_MAP_ID, now: T0 + 200 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.ticket.arrive, town.links![0]!.arrive);
  // หมดอายุแล้วไม่แช่ ยืนในวงต่อก็ไม่ได้ตั๋วใหม่ ต้องออกก่อน
  const later = ev.expiresAt;
  assert.equal(w.isFrozen("p1", later), false);
  assert.equal(w.pendingTransfer("p1", later), null);
  assert.equal(w.update("p1", inside, later), null);
  assert.equal(w.update("p1", outside, later + 50), null);
  assert.ok(w.update("p1", inside, later + 100), "ออกแล้วเข้าใหม่ได้ตั๋วใหม่");
});

test("มาถึงแล้วยืนในวงจุดเชื่อมอยู่ก่อน: ไม่ส่งกลับทันที ต้องเดินออกก่อน", () => {
  const w = new LinkWatcher(FIRST_MAP.id, MEADOW_LINKED, new TransferDesk());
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
  const world = emptyCollisionWorld(2212, 1244);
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
  assert.ok(at.x <= 2212 - PLAYER.bodyRadius && at.y >= PLAYER.bodyRadius);
});

test("readTransferTicket: รับเฉพาะข้อความยาว 1–64", () => {
  assert.equal(readTransferTicket({ transferTicket: "abc" }), "abc");
  for (const bad of [undefined, null, 5, {}, { transferTicket: 1 }, { transferTicket: "" }, { transferTicket: "x".repeat(65) }]) {
    assert.equal(readTransferTicket(bad), null);
  }
  assert.equal(ROOM_FIELD, "field");
});
