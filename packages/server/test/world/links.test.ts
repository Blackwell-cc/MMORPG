import { PINES_OPEN, CRYSTAL_OPEN, AMBER_OPEN, CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/meadow-gates.ts";
// จุดเชื่อมแมพ: ตรวจวง ออกตั๋ว แช่ผู้เล่น ต้องเดินออกก่อนเข้าใหม่ จุดมาถึง · เจ้าของไฟล์: ลูกทีม ข
// ผังจริงเปิดแล้ว (ทุ่ง town-gate ↔ เมือง v69 meadow-gate) · เทสต์ยังตั้ง to เองด้วย withLink เพื่อลองปิด/ชี้ผิดได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01, TOWN_01, TOWN_01_SPOTS, type MapLayout } from "@upclass/shared/data/maps.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID, TRANSFER_TICKET_MS, layoutForMap, townFallbackLayout } from "@upclass/shared/data/world.ts";
import { compileCollision, emptyCollisionWorld, isBlocked } from "@upclass/shared/rules/collision.ts";
import { GATE_RETRY_MS, LinkWatcher, arrivalPoint, checkLinks, placeArrival, readTransferTicket } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

const T0 = 5_000_000;

/** ตั้งปลายทางของจุดเชื่อม id ในผัง (null = ปิด) */
function withLink(layout: MapLayout, id: string, to: string | null): MapLayout {
  return { ...layout, links: (layout.links ?? []).map((l) => (l.id === id ? { ...l, to } : l)) };
}
/** ทุ่งที่ประตูเมืองชี้ไปเมือง และเมือง v69 ที่ประตูตะวันออกเฉียงเหนือชี้กลับทุ่ง */
const MEADOW_LINKED = withLink(MEADOW_01, "town-gate", TOWN_MAP_ID);
const TOWN_LINKED = withLink(TOWN_01, "meadow-gate", FIRST_MAP.id);
const gate = MEADOW_LINKED.links!.find((l) => l.id === "town-gate")!;
/** ประตูเมือง v69 ทางไปทุ่ง (มาจากทุ่งลงที่ arrive ใต้ประตู) */
const townGate = TOWN_LINKED.links!.find((l) => l.id === "meadow-gate")!;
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
  assert.deepEqual(arrivalPoint(TOWN_LINKED, FIRST_MAP.id), townGate.arrive);
  const closedTown = withLink(TOWN_01, "meadow-gate", null);
  assert.deepEqual(arrivalPoint(closedTown, FIRST_MAP.id), { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
  assert.equal(arrivalPoint(undefined, FIRST_MAP.id), null);
  assert.equal(layoutForMap(TOWN_MAP_ID), TOWN_01, "เมืองใช้ผังจริงของหัวหน้า");
  // ผังจริงเปิดแล้วทั้งสองฝั่ง: จุดมาถึงจากผังจริงตรงกับที่ตั้งเอง
  assert.deepEqual(arrivalPoint(TOWN_01, FIRST_MAP.id), townGate.arrive);
  assert.deepEqual(arrivalPoint(MEADOW_01, TOWN_MAP_ID), gate.arrive);
  assert.deepEqual(TOWN_01.links!.map((l) => l.id), ["meadow-gate", "amber-gate", "camp-gate", "steps-gate"]);
  assert.deepEqual(TOWN_01.links!.filter(l=>l.to!==null).map((l) => l.id), AMBER_OPEN ? ["meadow-gate","amber-gate","camp-gate","steps-gate"] : CAMP_OPEN ? ["meadow-gate","camp-gate","steps-gate"] : WEST_OPEN ? ["meadow-gate","steps-gate"] : ["meadow-gate"], "ทางออกใต้ของลานกิลด์ v68 ยกเลิกแล้ว");
  assert.equal(layoutForMap("nowhere-99"), undefined);
});

test("จุดมาถึงทั้งสองฝั่งเป็นที่ว่างบนผังชนจริง และอยู่นอกวงจุดเชื่อม (ไม่เด้งกลับ)", () => {
  const meadow = compileCollision(MEADOW_01);
  const town = compileCollision(TOWN_01);
  assert.equal(isBlocked(meadow, gate.arrive.x, gate.arrive.y, PLAYER.bodyRadius), false);
  assert.equal(isBlocked(town, townGate.arrive.x, townGate.arrive.y, PLAYER.bodyRadius), false);
  assert.ok(Math.hypot(gate.arrive.x - gate.x, gate.arrive.y - gate.y) > gate.radius);
  assert.ok(Math.hypot(townGate.arrive.x - townGate.x, townGate.arrive.y - townGate.y) > townGate.radius);
  // จุดเกิดของเมือง (ตัวละครที่บันทึกว่าอยู่เมืองแต่ไม่มีตั๋ว) ว่างบนผังชนจริง
  assert.equal(isBlocked(town, TOWN_01.spawn.x, TOWN_01.spawn.y, PLAYER.bodyRadius), false);
});

test("NPC อยู่ตรง TOWN_01_SPOTS (เจ้าหน้าที่ กระดาน ยามหน้ากิลด์ ยามประตูเมือง) และเมืองไม่มีของกีดขวางย่อขยายตามขนาด", () => {
  const where = (id: string) => ({ x: NPC_BY_ID.get(id)!.x, y: NPC_BY_ID.get(id)!.y });
  assert.deepEqual(where("guild-clerk"), TOWN_01_SPOTS.clerk);
  assert.deepEqual(where("quest-board"), TOWN_01_SPOTS.board);
  assert.deepEqual(where("gate-guard-west"), TOWN_01_SPOTS.guardWest);
  assert.deepEqual(where("gate-guard-east"), TOWN_01_SPOTS.guardEast);
  assert.deepEqual(where("town-gate-guard-west"), TOWN_01_SPOTS.gateGuardWest);
  assert.deepEqual(where("town-gate-guard-east"), TOWN_01_SPOTS.gateGuardEast);
  assert.equal(TALK_RANGE, 140);
  // เมืองไม่มีของกีดขวาง (ใช้เมื่อไม่มีผัง) ย่อจากเมืองจริงตามสัดส่วน จุดต่าง ๆ จึงอยู่ตำแหน่งเดียวกันเมื่อเทียบขนาด
  const plain = townFallbackLayout();
  assert.deepEqual([plain.width, plain.height, plain.props.length], [TOWN_01.width, TOWN_01.height, 0]);
  assert.deepEqual({ x: plain.spawn.x, y: plain.spawn.y }, { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y });
  const scale = (p: { x: number; y: number }, w: number, h: number) => ({ x: Math.round((p.x * w) / TOWN_01.width), y: Math.round((p.y * h) / TOWN_01.height) });
  const big = townFallbackLayout({ width: 3840, height: 2160 });
  assert.deepEqual(big.links![0]!.arrive, scale(townGate.arrive, 3840, 2160));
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
  // ตั๋วพาไปจุดลงใต้ประตูเมือง v69 (จุดเชื่อมที่ชี้กลับทุ่ง)
  const r = desk.redeem({ ticketId: ev.ticket, playerId: "p1", mapId: TOWN_MAP_ID, now: T0 + 200 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.ok && r.ticket.arrive, townGate.arrive);
  // หมดอายุแล้วไม่แช่ ยืนในวงต่อไม่ได้ตั๋วใหม่ทันที · ออกแล้วเข้าใหม่ได้ตั๋วใหม่ (G9.98: ยืนต่อจนพักครบก็ลองใหม่ ดู gate-retry.test.ts)
  const later = ev.expiresAt;
  assert.equal(w.isFrozen("p1", later), false);
  assert.equal(w.pendingTransfer("p1", later), null);
  assert.equal(w.update("p1", inside, later), null);
  assert.ok(GATE_RETRY_MS > 100);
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
  // ผังชนจริง: จุดลงที่ทับของกีดขวางถูกเลื่อนไปที่ว่าง (หาจุดยึดของประกอบชิ้นแรกที่ทับขอบชนในเมือง v69)
  const town = compileCollision(TOWN_01);
  const blockedSpot = TOWN_01.props.find((p) => isBlocked(town, p.x, p.y, PLAYER.bodyRadius))!;
  assert.ok(blockedSpot, "เมืองมีของกีดขวางจริง");
  const inWall = desk.issue({ playerId: "p1", fromMapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "x", arrive: { x: blockedSpot.x, y: blockedSpot.y }, now: T0 });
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

test("G9.29 · southern return is active, field gates follow their switches, dungeon stays closed", () => {
  const field = compileCollision(MEADOW_01);
  const links = MEADOW_01.links!;
  assert.deepEqual(links.map(l => [l.id, l.x, l.y, l.to]), [
    ["town-gate", 5500, 3990, TOWN_MAP_ID],
    ["reserve-gate", 6620, 650, PINES_OPEN ? "bell-pines-01" : null],
    ["hollow-gate", 280, 2160, HOLLOWWOOD_OPEN ? "hollowwood-01" : null],
    ["crystal-gate", 7410, 2100, CRYSTAL_OPEN ? "crystal-cavern-01" : null],
    ["cave", 960, 762, null],
  ]);
  for(const link of links) {
    assert.equal(isBlocked(field,link.x,link.y,link.radius),false,link.id);
    assert.equal(checkLinks(link,MEADOW_01)?.id ?? null,link.to ? link.id : null);
    assert.equal(checkLinks(link.arrive,MEADOW_01),null);
  }
  assert.equal(checkLinks({x:6620,y:560},MEADOW_01),null);
  assert.deepEqual(arrivalPoint(MEADOW_01,TOWN_MAP_ID),{x:5500,y:3808});
  assert.deepEqual(arrivalPoint(TOWN_01,MEADOW_01.id),{x:6060,y:785});
});
