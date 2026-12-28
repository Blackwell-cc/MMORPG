// (G8.18) วาร์ปจากหน้าแผนที่โลก: หักเหรียญ 100 แล้วได้ตั๋ว · เงินไม่พอไม่เสียอะไร · กดซ้ำไม่หักซ้ำ
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP } from "@upclass/shared";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { WARP_COST, parseWarp } from "@upclass/shared/data/warp.ts";
import { setServices, type ServerServices } from "../../src/services.ts";
import { LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";
import { performWarp } from "../../src/world/warp.ts";
import { worldStore } from "../../src/world/world-services.ts";

const NOW = 9_000_000;
const watcher = (mapId: string, layout: typeof MEADOW_01) => new LinkWatcher(mapId, layout, new TransferDesk());

function withCoins(start: number) {
  const bank = { coins: start, charges: 0 };
  // performWarp ใช้แค่ services.warp จึงใส่แค่ช่องนั้น
  setServices({ warp: { chargeCoins: async (_p: string, n: number) => { if (bank.coins < n) return false; bank.coins -= n; bank.charges++; return true; } } } as unknown as ServerServices);
  return { bank, restore: () => {} };
}

test("parseWarp ตรวจรูปข้อความ", () => {
  assert.deepEqual(parseWarp({ requestId: "r1", toMapId: "town-01" }), { requestId: "r1", toMapId: "town-01" });
  for (const bad of [null, "x", {}, { requestId: "", toMapId: "a" }, { requestId: "r", toMapId: "" }, { requestId: "r", toMapId: 5 }, { requestId: "r".repeat(129), toMapId: "a" }])
    assert.equal(parseWarp(bad), undefined);
});

test("วาร์ปจากทุ่งไปเมือง: หัก 100 เหรียญ ออกตั๋วไปจุดเกิดเมือง ผู้เล่นยืนรอ", async () => {
  const { bank, restore } = withCoins(250);
  try {
    const exits = watcher(FIRST_MAP.id, MEADOW_01);
    const out = await performWarp({ raw: { requestId: "w1", toMapId: TOWN_MAP_ID }, playerId: "p1", alive: true, exits, now: NOW });
    assert.deepEqual(out.result, { requestId: "w1", ok: true, cost: WARP_COST });
    assert.equal(WARP_COST, 100);
    assert.equal(bank.coins, 150);
    assert.equal(out.transfer?.toMapId, TOWN_MAP_ID);
    assert.equal(out.transfer?.linkId, "warp");
    assert.equal(exits.isFrozen("p1", NOW + 1), true);
  } finally { restore(); }
});

test("เงินไม่พอ: ไม่หัก ไม่ติดตั๋วค้าง กดใหม่ได้", async () => {
  const { bank, restore } = withCoins(99);
  try {
    const exits = watcher(FIRST_MAP.id, MEADOW_01);
    const out = await performWarp({ raw: { requestId: "w1", toMapId: TOWN_MAP_ID }, playerId: "p1", alive: true, exits, now: NOW });
    assert.equal(out.result.ok, false);
    assert.equal(out.result.reason, "coins");
    assert.equal(out.result.cost, 0);
    assert.equal(out.transfer, undefined);
    assert.equal(bank.coins, 99);
    assert.equal(exits.isFrozen("p1", NOW + 1), false);
    bank.coins = 100;
    const again = await performWarp({ raw: { requestId: "w2", toMapId: TOWN_MAP_ID }, playerId: "p1", alive: true, exits, now: NOW + 5 });
    assert.equal(again.result.ok, true);
    assert.equal(bank.coins, 0);
  } finally { restore(); }
});

test("คำขอชนกันสองครั้งหักครั้งเดียว · แมพเดียวกัน แมพที่ไม่มี และตัวละครล้มถูกปฏิเสธโดยไม่หัก", async () => {
  const { bank, restore } = withCoins(1000);
  try {
    const exits = watcher(FIRST_MAP.id, MEADOW_01);
    const [a, b] = await Promise.all([
      performWarp({ raw: { requestId: "a", toMapId: TOWN_MAP_ID }, playerId: "p1", alive: true, exits, now: NOW }),
      performWarp({ raw: { requestId: "b", toMapId: TOWN_MAP_ID }, playerId: "p1", alive: true, exits, now: NOW }),
    ]);
    assert.deepEqual([a.result.ok, b.result.ok].sort(), [false, true]);
    assert.equal([a, b].find((o) => !o.result.ok)?.result.reason, "busy");
    assert.equal(bank.charges, 1);
    const fresh = watcher(FIRST_MAP.id, MEADOW_01);
    const reasons = await Promise.all([
      performWarp({ raw: { requestId: "s", toMapId: FIRST_MAP.id }, playerId: "p2", alive: true, exits: fresh, now: NOW }),
      performWarp({ raw: { requestId: "n", toMapId: "no-such-map" }, playerId: "p2", alive: true, exits: fresh, now: NOW }),
      performWarp({ raw: { requestId: "d", toMapId: TOWN_MAP_ID }, playerId: "p2", alive: false, exits: fresh, now: NOW }),
      performWarp({ raw: { nope: 1 }, playerId: "p2", alive: true, exits: fresh, now: NOW }),
    ]);
    assert.deepEqual(reasons.map((o) => o.result.reason), ["same-map", "bad-map", "dead", "bad-request"]);
    assert.equal(bank.charges, 1, "ปฏิเสธทั้งหมดโดยไม่หักเพิ่ม");
  } finally { restore(); }
});

test("G9.107 แมพที่ยังไม่เคยไปวาร์ปไม่ได้ ไม่หักเหรียญ ไม่ติดตั๋วค้าง · ไปถึงเองแล้ววาร์ปได้ · เมืองไปได้เสมอ", async () => {
  const { bank, restore } = withCoins(500);
  try {
    const exits = watcher(TOWN_MAP_ID, TOWN_01);
    const go = (requestId: string, toMapId: string) => performWarp({ raw: { requestId, toMapId }, playerId: "walker", alive: true, exits, now: NOW });
    const first = await go("v1", FIRST_MAP.id);
    assert.deepEqual(first, { result: { requestId: "v1", ok: false, reason: "not-visited", cost: 0 } });
    assert.equal(bank.charges, 0);
    assert.equal(exits.isFrozen("walker", NOW + 1), false);
    assert.equal((await go("v2", "no-such-map")).result.reason, "bad-map", "แมพที่ไม่มีจริงยังบอกเหตุเดิม");
    await worldStore().setLastMap("walker", FIRST_MAP.id);
    await worldStore().setLastMap("walker", TOWN_MAP_ID);
    assert.equal((await go("v3", FIRST_MAP.id)).result.ok, true, "เคยไปแล้ว กลับมาเมืองก็ยังวาร์ปได้");
    assert.equal(bank.coins, 400);
    const back = await performWarp({ raw: { requestId: "v4", toMapId: TOWN_MAP_ID }, playerId: "never-in-town", alive: true, exits: watcher(FIRST_MAP.id, MEADOW_01), now: NOW });
    assert.equal(back.result.ok, true);
  } finally { restore(); }
});

test("วาร์ปจากเมืองไปทุ่ง", async () => {
  const { bank, restore } = withCoins(100);
  try {
    await worldStore().setLastMap("p3", FIRST_MAP.id);
    const out = await performWarp({ raw: { requestId: "t", toMapId: FIRST_MAP.id }, playerId: "p3", alive: true, exits: watcher(TOWN_MAP_ID, TOWN_01), now: NOW });
    assert.equal(out.result.ok, true);
    assert.equal(out.transfer?.toMapId, FIRST_MAP.id);
    assert.equal(bank.coins, 0);
  } finally { restore(); }
});

test("G9.115 ตั๋ววาร์ปที่จ่ายแล้วไม่ได้ใช้: คืน 100 เหรียญครั้งเดียว · ใช้แล้ว ยื่นแล้ว หรือหักไม่ผ่าน ไม่คืน", async () => {
  const back: string[] = [];
  const bank = { coins: 1000 };
  setServices({ warp: {
    chargeCoins: async (_p: string, n: number) => { if (bank.coins < n) return false; bank.coins -= n; return true; },
    refundCoins: async (_p: string, id: string, n: number) => { if (back.includes(id)) return false; back.push(id); bank.coins += n; return true; },
  } } as unknown as ServerServices);
  const desk = new TransferDesk();
  const exits = new LinkWatcher(FIRST_MAP.id, MEADOW_01, desk);
  let told = 0;
  const go = async (playerId: string, now: number) => (await performWarp({ raw: { requestId: "r", toMapId: TOWN_MAP_ID }, playerId, alive: true, exits, now, onRefund: () => told++ })).transfer!;
  const settle = () => new Promise((r) => setTimeout(r, 5));
  const at = (ticketId: string, playerId: string, now: number) => ({ ticketId, playerId, mapId: TOWN_MAP_ID, now });

  const lost = await go("lost", NOW);
  desk.prune(NOW + 1000);
  await settle();
  assert.equal(bank.coins, 900, "ยังไม่หมดอายุ ยังไม่คืน");
  desk.prune(lost.expiresAt);
  desk.prune(lost.expiresAt + 1);
  await settle();
  assert.deepEqual([bank.coins, back, told], [1000, ["warp-refund:" + lost.ticket], 1]);
  assert.equal(desk.redeem(at(lost.ticket, "lost", lost.expiresAt)).ok, false, "คืนแล้วใช้ไม่ได้อีก");

  const used = await go("used", NOW + 40_000);
  assert.equal(desk.redeem(at(used.ticket, "used", NOW + 41_000)).ok, true);
  // ผ่านประตูห้องปลายทางแล้ว ตั๋วหมดอายุพอดีก่อนวางตัว: ได้ย้ายแล้ว ไม่คืน
  const late = await go("late", NOW + 40_000);
  assert.equal(desk.check(at(late.ticket, "other", late.expiresAt - 1)).ok, false);
  assert.equal(desk.check(at(late.ticket, "late", late.expiresAt - 1)).ok, true);
  assert.equal(desk.redeem(at(late.ticket, "late", late.expiresAt)).ok, false);
  desk.prune(NOW + 200_000);
  await settle();
  assert.deepEqual([bank.coins, told], [800, 1]);

  bank.coins = 50;
  assert.equal(await go("poor", NOW + 300_000), undefined);
  desk.prune(NOW + 400_000);
  await settle();
  assert.equal(bank.coins, 50);
});
