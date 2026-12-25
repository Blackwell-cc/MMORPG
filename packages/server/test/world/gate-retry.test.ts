// (G9.98 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ยืนในวงประตูหลังย้ายแมพไม่สำเร็จ หรือหลังยกเลิกเอง
// - ไม่สำเร็จ (ตั๋วหมดอายุ ผู้เล่นยังอยู่ห้องเดิม): ยืนในวงต่อ = ลองใหม่เองหลังพัก GATE_RETRY_MS ไม่ต้องเดินออก
// - ยกเลิกเอง (cancel): ไม่พาไปทันที ต้องเดินออกแล้วเข้าใหม่
// - (ทดสอบ G9.96) GateShort: ห้องทดสอบให้ตัวตรวจประตูเห็นจุดนอกวงระหว่างเดิน หยุดแล้ววางผู้เล่นห่างวงเท่านี้ ครั้งแรกต่อการเข้าห้อง
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP } from "@upclass/shared";
import { MEADOW_01, TOWN_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { TOWN_MAP_ID, TRANSFER_TICKET_MS } from "@upclass/shared/data/world.ts";
import { GATE_RETRY_MS, LinkWatcher } from "../../src/world/links.ts";
import { GateShort } from "../../src/world/gate-short.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

const T0 = 7_000_000;
const withLink = (layout: MapLayout, id: string, to: string | null): MapLayout => ({ ...layout, links: (layout.links ?? []).map((l) => (l.id === id ? { ...l, to } : l)) });
const TOWN_LINKED = withLink(TOWN_01, "meadow-gate", FIRST_MAP.id);
const MEADOW_LINKED = withLink(MEADOW_01, "town-gate", TOWN_MAP_ID);
const gate = TOWN_LINKED.links!.find((l) => l.id === "meadow-gate")!;
const layouts = (mapId: string) => (mapId === TOWN_MAP_ID ? TOWN_LINKED : mapId === FIRST_MAP.id ? MEADOW_LINKED : undefined);
const inside = { x: gate.x, y: gate.y };
const outside = { x: gate.arrive.x, y: gate.arrive.y };

test("G9.98 the move failed (ticket expired while the player is still in this room): standing in the ring, a new ticket comes after a short pause, no walk out", () => {
  const w = new LinkWatcher(TOWN_MAP_ID, TOWN_LINKED, new TransferDesk(), layouts);
  w.arm("p1", outside);
  const first = w.update("p1", inside, T0);
  assert.ok(first);
  const expired = first.expiresAt;
  assert.equal(expired, T0 + TRANSFER_TICKET_MS);
  assert.equal(w.update("p1", inside, expired), null, "หมดอายุ: ยังไม่ออกตั๋วทันที");
  assert.equal(w.isFrozen("p1", expired + 10), false, "เดินได้ระหว่างพัก");
  assert.equal(w.update("p1", inside, expired + GATE_RETRY_MS - 1), null, "ระหว่างพัก");
  const again = w.update("p1", inside, expired + GATE_RETRY_MS);
  assert.ok(again, "พักครบ ยืนในวงต่อ = ลองใหม่");
  assert.notEqual(again.ticket, first.ticket, "ตั๋วใบใหม่");
  assert.equal(again.toMapId, FIRST_MAP.id);
  assert.equal(GATE_RETRY_MS, 2000);
});

test("G9.98 after a failure the player may also step out and back in as before; stepping out ends the pending retry", () => {
  const w = new LinkWatcher(TOWN_MAP_ID, TOWN_LINKED, new TransferDesk(), layouts);
  w.arm("p1", outside);
  const first = w.update("p1", inside, T0)!;
  const expired = first.expiresAt;
  assert.equal(w.update("p1", inside, expired), null);
  assert.equal(w.update("p1", outside, expired + 100), null, "เดินออก");
  assert.ok(w.update("p1", inside, expired + 200), "เข้าใหม่ได้ตั๋วทันที (ไม่ต้องรอพัก)");
});

test("G9.98 the player's own cancel: not taken again straight away, not even after the pause; out and in again = a ticket", () => {
  const w = new LinkWatcher(TOWN_MAP_ID, TOWN_LINKED, new TransferDesk(), layouts);
  w.arm("p1", outside);
  assert.ok(w.update("p1", inside, T0));
  w.cancel("p1");
  assert.equal(w.isFrozen("p1", T0 + 10), false);
  assert.equal(w.update("p1", inside, T0 + 10), null, "ยกเลิกเอง: ไม่พาไปทันที");
  assert.equal(w.update("p1", inside, T0 + 10 + GATE_RETRY_MS + TRANSFER_TICKET_MS), null, "พักนานแค่ไหนก็ไม่พาไปเอง");
  assert.equal(w.update("p1", outside, T0 + 40_000), null);
  assert.ok(w.update("p1", inside, T0 + 40_100), "ออกแล้วเข้าใหม่");
});

test("G9.98 a warp ticket that ran out is not retried at a gate (the gate retry is for gate tickets only)", () => {
  const w = new LinkWatcher(TOWN_MAP_ID, TOWN_LINKED, new TransferDesk(), layouts);
  w.arm("p1", inside);
  const warp = w.warp("p1", FIRST_MAP.id, T0);
  assert.ok(warp);
  const later = warp.expiresAt;
  assert.equal(w.update("p1", inside, later), null);
  assert.equal(w.update("p1", inside, later + GATE_RETRY_MS + 10), null, "วาร์ปหมดอายุในวงประตู: ไม่ออกตั๋วประตูเอง");
});

test("G9.98 arriving inside a ring still does not send the player straight back (no retry without a failed ticket)", () => {
  const w = new LinkWatcher(TOWN_MAP_ID, TOWN_LINKED, new TransferDesk(), layouts);
  w.arm("p1", inside);
  assert.equal(w.update("p1", inside, T0), null);
  assert.equal(w.update("p1", inside, T0 + GATE_RETRY_MS + 10), null);
});

test("G9.98 test room GateShort (G9.96 forced): walking in, the gate sees a point outside the ring; stopping there puts the room position radius + 10 px out; the next walk goes in", () => {
  const short = new GateShort(10, TOWN_LINKED);
  const keep = gate.radius + 10;
  // เดินเข้าหาจุดกลางวงจากทางใต้ (จุดมาถึงอยู่ใต้ประตู)
  const dir = { x: outside.x - gate.x, y: outside.y - gate.y };
  const len = Math.hypot(dir.x, dir.y);
  const at = (d: number) => ({ x: gate.x + (dir.x / len) * d, y: gate.y + (dir.y / len) * d });
  const fromGate = (q: { x: number; y: number }) => Math.hypot(q.x - gate.x, q.y - gate.y);
  const w = new LinkWatcher(TOWN_MAP_ID, TOWN_LINKED, new TransferDesk(), layouts);
  w.arm("p1", outside);
  const walking = at(gate.radius - 20);
  const seen = short.seen("p1", walking, true);
  assert.ok(Math.abs(fromGate(seen) - keep) < 1e-6, "ตัวตรวจประตูเห็นจุดกั้น");
  assert.ok(fromGate(walking) < gate.radius, "ตัวผู้เล่นเดินต่อจริง (เครื่องผู้เล่นเดินถึงปลายทาง)");
  assert.equal(w.update("p1", seen, T0), null, "ไม่ได้ตั๋ว");
  const far = at(keep + 40);
  assert.equal(short.seen("p1", far, true), far, "นอกแถบไม่ยุ่ง");
  const stopped = at(gate.radius - 20);
  assert.equal(short.seen("p1", stopped, false), stopped);
  assert.ok(Math.abs(fromGate(stopped) - keep) < 1e-6, "หยุด = ตำแหน่งของห้องห่างกลางวง รัศมี + 10");
  assert.equal(w.update("p1", stopped, T0 + 50), null);
  const next = at(gate.radius - 5);
  assert.equal(short.seen("p1", next, true), next, "เดินครั้งต่อไปไม่ถูกกั้น");
  assert.ok(w.update("p1", next, T0 + 100), "เข้าวงได้ตั๋ว");
  short.forget("p1");
  assert.notEqual(short.seen("p1", at(gate.radius - 5), true), undefined);
  assert.ok(fromGate(short.seen("p1", at(gate.radius - 5), true)) >= keep - 1e-6, "มาใหม่ (ลืมแล้ว) = กั้นอีกครั้ง");
  const closed = new GateShort(10, withLink(TOWN_01, "meadow-gate", null));
  const q = at(gate.radius - 5);
  assert.equal(closed.seen("p1", q, true), q, "วงที่ไม่มีปลายทางไม่กั้น");
});
