// (G7.205 · เจ้าของสั่ง 2 ม.ค. 2027) เครื่องประดับ 2 ช่องกับ SQLite จริงและห้องจริง: สวม ถอด สลับ ส่งซ้ำ เปิดเซฟใหม่ ไม่มีของซ้ำหรือหาย
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { C2S, type EquipSlot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { Quality } from "@upclass/shared/data/meadow-quality.ts";
import { MARKET_DEFAULT_FILTER } from "@upclass/shared/market.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { createServer } from "../../src/app.ts";
import { createEquipmentService } from "../../src/items/equipment-service.ts";
import { createDurableServices, SCHEMA_VERSION } from "../../src/persistence/index.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setServices } from "../../src/services.ts";
import { exchange } from "../../src/social/exchange.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, sleep, until } from "../rooms/helpers.ts";

const RING = "acc-maple-fang";
const graded = (grade: Quality["grade"], ...options: Quality["options"]): Quality => ({ version: 1, instanceId: randomUUID(), grade, options });

function save(t: TestContext) {
  const dir = mkdtempSync(path(tmpdir(), "accessory-two-")), file = path(dir, "two.sqlite");
  const open = () => { const s = createDurableServices(file, { sqlite: { checkpointWorker: false } }); setServices(s); return s; };
  const box = { file, s: open(), reopen: async () => { await box.s.save.close(); box.s = open(); } };
  t.after(async () => { await box.s.save.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });
  return box;
}
type Box = ReturnType<typeof save>;

async function give(s: Box["s"], playerId: string, itemTypeId: string, quality?: Quality): Promise<string> {
  const [drop] = s.loot.spawnDrops({ monsterId: randomUUID(), x: 1, y: 1, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1, x: 1, y: 1, ...(quality && { quality }) }] });
  const got = await s.loot.pickup({ requestId: randomUUID(), playerId, playerX: 1, playerY: 1, dropId: drop!.dropId, now: 1 });
  assert.ok(got.ok && got.stack);
  return got.stack.stackId;
}
const ask = (s: Box["s"], playerId: string, kind: "equip" | "unequip", more: { stackId?: string; slot?: string; requestId?: string }) =>
  s.equipment.answer({ requestId: randomUUID(), playerId, kind, level: 50, role: "warrior", dead: false, ...more });
const worn = async (s: Box["s"], playerId: string) => Object.fromEntries((await s.equipment.getEquipped(playerId)).map((e) => [e.slot, e.stackId]));
const settled = async (check: () => Promise<boolean>, label: string) => {
  for (let i = 0; i < 100; i++) { if (await check()) return; await sleep(20); }
  assert.fail(label);
};
const bag = async (s: Box["s"], playerId: string) => (await s.save.getInventory(playerId)).map((i) => i.stackId).filter((id) => id !== "wallet").sort();

test("G7.205 แหวนชนิดเดียวกันสองวง: ว่างก่อน เต็มแล้วแทน ลงช่องที่เลือก ถอดแยกช่อง เปิดเซฟใหม่เหมือนเดิม", async (t) => {
  const box = save(t), me = (await box.s.save.loadOrCreatePlayer("two-a", "Aster")).playerId;
  const q = [graded("rare", { id: "crit", value: 50 }), graded("epic", { id: "hp", value: 12 })];
  const a = await give(box.s, me, RING, q[0]), b = await give(box.s, me, RING, q[1]), c = await give(box.s, me, ITEM.amberRing);
  assert.equal((await ask(box.s, me, "equip", { stackId: a })).slot, "accessory-1");
  assert.equal((await ask(box.s, me, "equip", { stackId: b })).slot, "accessory-2");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-1": a, "accessory-2": b }, [c]]);
  await box.reopen();
  const both = await box.s.equipment.getEquipped(me);
  assert.deepEqual(both.map((e) => [e.slot, e.stackId, e.itemTypeId, e.quality]), [["accessory-1", a, RING, q[0]], ["accessory-2", b, RING, q[1]]]);
  const total = activeGearTotals(both, "warrior"), one = activeGearTotals(both.slice(0, 1), "warrior");
  assert.equal(total.stats.str, one.stats.str * 2);
  assert.deepEqual([total.bonus!.crit, total.bonus!.hp], [50, 12]);

  // เลือกช่อง 2 เอง: ชิ้นเดิมกลับกระเป๋า ช่อง 1 ไม่ขยับ
  assert.equal((await ask(box.s, me, "equip", { stackId: c, slot: "accessory-2" })).slot, "accessory-2");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-1": a, "accessory-2": c }, [b]]);
  assert.deepEqual((await box.s.save.getInventory(me))[0]!.quality, q[1]);
  // ถอดช่อง 1 อย่างเดียว แล้วชิ้นใหม่ลงช่อง 1 ที่ว่าง
  assert.ok((await ask(box.s, me, "unequip", { slot: "accessory-1" })).ok);
  assert.deepEqual(await worn(box.s, me), { "accessory-2": c });
  assert.equal((await ask(box.s, me, "equip", { stackId: b })).slot, "accessory-1");
  // ช่องผิดจากเครื่องผู้เล่นไม่มีผลกับของอย่างอื่น
  const cap = await give(box.s, me, ITEM.leatherCap);
  assert.equal((await ask(box.s, me, "equip", { stackId: cap, slot: "accessory-2" })).slot, "head");
});

test("G7.205 ชิ้นเดียวใส่สองช่องไม่ได้ · ส่งซ้ำ ส่งพร้อมกัน และสลับไปมา ของไม่ซ้ำไม่หาย", async (t) => {
  const box = save(t), me = (await box.s.save.loadOrCreatePlayer("two-b", "Aster")).playerId;
  const q = graded("legendary", { id: "guard", value: 45 }, { id: "hp", value: 12 }, { id: "mp", value: 8 });
  const a = await give(box.s, me, RING, q), b = await give(box.s, me, RING);
  const all = async () => [...Object.values(await worn(box.s, me)), ...(await bag(box.s, me))].sort();
  // กองเดียวขอสองช่องพร้อมกัน: เหลือชิ้นเดียวเสมอ
  await Promise.all(["accessory-1", "accessory-2"].map((slot) => ask(box.s, me, "equip", { stackId: a, slot })));
  assert.deepEqual(await worn(box.s, me), { "accessory-2": a });
  assert.deepEqual(await all(), [a, b].sort());
  // ชิ้นที่สวมอยู่แล้วโดยไม่บอกช่อง หรือบอกช่องเดิม = ไม่มีในกระเป๋า
  for (const slot of [undefined, "accessory-2", "head"]) assert.equal((await ask(box.s, me, "equip", { stackId: a, slot })).reason, "not-found");
  // ย้ายไปช่องว่าง แล้วสลับเมื่อเต็มทั้งสอง
  assert.equal((await ask(box.s, me, "equip", { stackId: a, slot: "accessory-1" })).slot, "accessory-1");
  assert.ok((await ask(box.s, me, "equip", { stackId: b })).ok);
  const requestId = randomUUID();
  const first = await ask(box.s, me, "equip", { stackId: a, slot: "accessory-2", requestId });
  assert.deepEqual(await worn(box.s, me), { "accessory-1": b, "accessory-2": a });
  for (let i = 0; i < 3; i++) assert.deepEqual(await ask(box.s, me, "equip", { stackId: a, slot: "accessory-2", requestId }), first);
  await box.reopen();
  assert.deepEqual(await ask(box.s, me, "equip", { stackId: a, slot: "accessory-2", requestId }), first, "จำผลหลังเปิดเซฟใหม่");
  assert.deepEqual(await worn(box.s, me), { "accessory-1": b, "accessory-2": a });
  assert.deepEqual((await box.s.equipment.getEquipped(me))[1]!.quality, q, "เกรดติดไปกับชิ้น");
  // ถอดแล้วคำขอสวมเดิมที่มาช้าไม่สวมกลับ
  assert.ok((await ask(box.s, me, "unequip", { slot: "accessory-2" })).ok);
  await ask(box.s, me, "equip", { stackId: a, slot: "accessory-2", requestId });
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-1": b }, [a]]);
  // ของคนอื่นสลับไม่ได้
  const other = (await box.s.save.loadOrCreatePlayer("two-c", "Mira")).playerId;
  assert.equal((await ask(box.s, other, "equip", { stackId: b, slot: "accessory-2" })).reason, "not-found");
});

test("G7.205 กระเป๋าเต็ม: ถอดไม่ได้ทั้งสองช่อง แต่ย้าย สลับ และแทนชิ้นเดิมยังทำได้ · มีที่แล้วถอดได้", async (t) => {
  const box = save(t), me = (await box.s.save.loadOrCreatePlayer("two-full", "Aster")).playerId;
  const small = createEquipmentService(box.s.save, { bag: { maxBagStacks: 1 } });
  const go = (kind: "equip" | "unequip", more: { stackId?: string; slot?: string; requestId?: string }) =>
    small.answer({ requestId: randomUUID(), playerId: me, kind, level: 50, role: "warrior", dead: false, ...more });
  const a = await give(box.s, me, RING);
  assert.ok((await go("equip", { stackId: a })).ok);
  const b = await give(box.s, me, RING, graded("rare", { id: "hp", value: 20 }, { id: "guard", value: 45 }));
  // กระเป๋า 1 ช่องเต็มแล้ว: ย้ายช่องไม่ใช้ที่ในกระเป๋า
  assert.equal((await go("equip", { stackId: a, slot: "accessory-2" })).slot, "accessory-2");
  assert.equal((await go("unequip", { slot: "accessory-2" })).reason, "bag-full");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-2": a }, [b]]);
  assert.equal((await go("equip", { stackId: b })).slot, "accessory-1");
  const c = await give(box.s, me, RING);
  const requestId = randomUUID();
  for (const slot of ["accessory-1", "accessory-2"]) assert.equal((await go("unequip", { slot, ...(slot === "accessory-1" && { requestId }) })).reason, "bag-full", slot);
  assert.equal((await go("equip", { stackId: b, slot: "accessory-2" })).slot, "accessory-2");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-1": a, "accessory-2": b }, [c]], "สลับตอนกระเป๋าเต็ม");
  // ชิ้นใหม่ออกจากกระเป๋าก่อน ชิ้นเดิมจึงมีที่กลับ
  assert.equal((await go("equip", { stackId: c, slot: "accessory-1" })).slot, "accessory-1");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-1": c, "accessory-2": b }, [a]]);
  // ของเกินเพดานอยู่ก่อน: แทนไม่ได้ ไม่มีอะไรเปลี่ยน
  const d = await give(box.s, me, RING);
  assert.equal((await go("equip", { stackId: d })).reason, "bag-full");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-1": c, "accessory-2": b }, [a, d].sort()]);
  for (const stackId of [a, d]) assert.ok(!("reason" in await box.s.shop.sellCart({ requestId: randomUUID(), playerId: me, npcId: "town-buyer", lines: [{ stackId, qty: 1 }] })));
  assert.ok((await go("unequip", { slot: "accessory-1", requestId })).ok, "มีที่แล้ว คำขอเดิมทำได้");
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], [{ "accessory-2": b }, [c]]);
});

test("G7.205 ชิ้นในช่อง 2 ขาย ฝาก ลงตลาด และแลกไม่ได้ · เซฟเดิมที่ใส่ช่อง 1 ไม่เปลี่ยน · ฐานข้อมูลไม่ขึ้นรุ่น", async (t) => {
  const box = save(t), me = (await box.s.save.loadOrCreatePlayer("two-d", "Aster")).playerId;
  const friend = (await box.s.save.loadOrCreatePlayer("two-e", "Mira")).playerId;
  for (const playerId of [me, friend]) await box.s.save.applyKillReward({ playerId, rewardId: "xp-" + playerId, newLevel: 40, newExp: 0, expGained: 1 });
  const old = await give(box.s, me, RING);
  assert.ok((await ask(box.s, me, "equip", { stackId: old })).ok);
  await box.s.save.close();
  const db = new DatabaseSync(box.file);
  const row = db.prepare("SELECT * FROM equipped_items").get();
  assert.equal(db.prepare("PRAGMA user_version").get()!.user_version, SCHEMA_VERSION);
  db.close();
  await box.reopen().catch(() => {});
  const again = new DatabaseSync(box.file, { readOnly: true });
  assert.deepEqual(again.prepare("SELECT * FROM equipped_items").get(), row, "เปิดเซฟเดิมแล้วแถวเดิมไม่เปลี่ยน");
  again.close();

  const ring = await give(box.s, me, RING, graded("rare"));
  assert.equal((await ask(box.s, me, "equip", { stackId: ring })).slot, "accessory-2");
  const before = [await worn(box.s, me), await bag(box.s, me)];
  const sold = await box.s.shop.sellCart({ requestId: randomUUID(), playerId: me, npcId: "town-buyer", lines: [{ stackId: ring, qty: 1 }] });
  assert.ok("reason" in sold, JSON.stringify(sold));
  assert.equal((await box.s.storage.answer({ playerId: me, requestId: randomUUID(), kind: "deposit", stackId: ring, qty: 1, place: null })).ok, false);
  const listed = box.s.market.act(me, { action: "sell", requestId: randomUUID(), stackId: ring, qty: 1, unitPrice: 100, filter: MARKET_DEFAULT_FILTER });
  assert.notEqual(listed?.result?.status, "listed");
  assert.notEqual(await exchange(me, friend, [{ itemTypeId: RING, qty: 1, stackId: ring }], [], "two-trade").catch(() => false), true);
  assert.deepEqual([await worn(box.s, me), await bag(box.s, me)], before);
});

test("G7.205 เปลี่ยนอาชีพครั้งแรก: เครื่องประดับทั้งสองช่องยังอยู่ที่เดิม", async (t) => {
  setNoviceMode(true);
  t.after(() => setNoviceMode(false));
  const box = save(t), me = (await box.s.save.loadOrCreatePlayer("two-f", "Aster")).playerId;
  await box.s.save.applyKillReward({ playerId: me, rewardId: "xp-f", newLevel: 10, newExp: 0, expGained: 1 });
  const rings = [await give(box.s, me, ITEM.amberRing), await give(box.s, me, ITEM.amberRing)];
  for (const stackId of rings) assert.ok((await box.s.equipment.answer({ requestId: randomUUID(), playerId: me, kind: "equip", level: 10, role: "novice", dead: false, stackId })).ok);
  const out = await box.s.save.changeFirstClass!({ playerId: me, jobId: "mage", level: 10 });
  assert.ok(out.ok);
  const now = await worn(box.s, me);
  assert.deepEqual([now["accessory-1"], now["accessory-2"]], rings);
});

test("G7.205 ห้องจริง: สองวงเพิ่ม HP สองเท่า ทุกคนเห็นทั้งสองช่อง ชิ้นที่ด้อยกว่าถูกแทน เข้าห้องใหม่ค่าเท่าเดิม", async (t) => {
  setNoviceMode(true);
  const box = save(t), key = "two-room";
  const me = (await box.s.save.loadOrCreatePlayer(key, "Hunter")).playerId;
  await box.s.save.applyKillReward({ playerId: me, rewardId: "xp-room", newLevel: 45, newExp: 0, expGained: 1 });
  const weak = await give(box.s, me, RING, graded("common"));
  const strong = await give(box.s, me, RING, graded("legendary", { id: "damage", value: 100 }, { id: "hp", value: 20 }, { id: "guard", value: 60 }));
  const fresh = await give(box.s, me, RING, graded("rare", { id: "hp", value: 20 }, { id: "guard", value: 45 }));
  const server = await bootFreePort(createServer(box.s));
  try {
    const { room } = await makeRoom(server, { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } });
    const client = await join(server, room, key, "Hunter");
    const p = room.state.players.get(client.sessionId)!;
    const gear = () => Object.fromEntries([...p.gear.entries()].filter(([slot]) => slot.startsWith("accessory-")));
    const bare = p.maxHp;
    const send = (stackId: string, slot?: EquipSlot) => sendAndWait(room, client, C2S.equip, { requestId: newRequestId(), stackId, ...(slot && { slot }) });
    // ชิ้นแรงลงช่อง 1 ชิ้นขาวลงช่อง 2
    await send(strong); await send(weak);
    await until(() => p.gear.get("accessory-2") === RING, "ช่อง 2 ขึ้นในห้อง");
    assert.deepEqual(gear(), { "accessory-1": RING, "accessory-2": RING });
    const gain = activeGearTotals((await box.s.equipment.getEquipped(me)).filter((e) => e.slot.startsWith("accessory-")), "novice");
    await until(() => p.maxHp >= bare + gain.hp, `HP ${p.maxHp} จาก ${bare} + ${gain.hp}`);
    // ไม่บอกช่อง: เซิร์ฟเวอร์แทนชิ้นขาวในช่อง 2 เอง ไม่ใช่ช่อง 1
    await send(fresh);
    await settled(async () => (await worn(box.s, me))["accessory-2"] === fresh, "แทนชิ้นที่ด้อยกว่า");
    assert.equal((await worn(box.s, me))["accessory-1"], strong);
    assert.ok((await bag(box.s, me)).includes(weak));
    await sleep(150);
    const full = p.maxHp;
    // สลับช่องแล้วพลังเท่าเดิม
    await send(strong, "accessory-2");
    await settled(async () => (await worn(box.s, me))["accessory-2"] === strong, "สลับช่อง");
    assert.equal(p.maxHp, full);
    // (G4.62) เลือดไปกับตัวข้ามแมพ: เลือดส่วนที่ได้จากสองวงต้องไม่ถูกตัดตอนเข้าห้องใหม่
    p.hp = full - 3;
    await client.sdk.leave();
    const { room: next } = await makeRoom(server, { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } });
    const back = await join(server, next, key, "Hunter");
    const q = next.state.players.get(back.sessionId)!;
    assert.equal(q.hp, full - 3);
    assert.deepEqual([q.maxHp, q.gear.get("accessory-1"), q.gear.get("accessory-2")], [full, RING, RING]);
  } finally {
    setNoviceMode(false);
    resetFieldRoomConfig();
    await server.cleanup(); await server.shutdown();
  }
});
