// (G7.193 · ทีม H 1 ม.ค. 2027) เครื่องประดับ 5 เกรดในเซฟจริง (SQLite ชั่วคราว): เก็บ สวม ฝากคลัง ขายแล้วซื้อคืน แลกกับเพื่อน และเปิดเซฟใหม่
// เกรด ออปชัน และรหัสชิ้นต้องเหมือนเดิมทุกทาง · ของเดิมที่ไม่มีเกรดต้องไม่ถูกทอยใหม่ · ห้องจริงทอยเกรดตอนของตก
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { test } from "node:test";
import { C2S } from "@upclass/shared";
import { ACCESSORIES } from "@upclass/shared/data/accessories.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { HOLLOWWOOD_01, SPIRIT_WRECK, FROSTGLASS_BASIN } from "@upclass/shared/data/maps.ts";
import { rollAccessoryQuality, type Quality } from "@upclass/shared/data/meadow-quality.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { HOLLOWWOOD_OPEN, SPIRIT_OPEN, FROST_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_HOLLOWWOOD, ROOM_SPIRIT, ROOM_FROST } from "@upclass/shared/data/world.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { setServices } from "../../src/services.ts";
import { exchange } from "../../src/social/exchange.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, newRequestId, sendAndWait } from "../rooms/helpers.ts";
import { MARKET_DEFAULT_FILTER, MARKET_TIERS, type MarketFilter } from "@upclass/shared/market.ts";

const dice = (first: number, rest: number) => { let n = 0; return () => (n++ ? rest : first); };

test("G7.193 เซฟ: ม่วง ส้ม และแหวนเก่าไม่มีเกรด เหมือนเดิมทุกทางที่ของเดินทาง", async () => {
  const dir = mkdtempSync(path(tmpdir(), "accessory-save-"));
  const open = () => { const s = createDurableServices(path(dir, "fit.sqlite"), { sqlite: { checkpointWorker: false } }); setServices(s); return s; };
  let s = open();
  try {
    const me = (await s.save.loadOrCreatePlayer("accessory-a", "Aster")).playerId;
    const friend = (await s.save.loadOrCreatePlayer("accessory-b", "Mira")).playerId;
    for (const playerId of [me, friend]) await s.save.applyKillReward({ playerId, rewardId: "xp-" + playerId, newLevel: 30, newExp: 0, expGained: 1 }); // เลเวลขั้นต่ำของการแลก
    const bag = async (id: string, type: string) => (await s.save.getInventory(id)).find((i) => i.itemTypeId === type);
    const pick = async (itemTypeId: string, quality?: Quality) => {
      const [drop] = s.loot.spawnDrops({ monsterId: randomUUID(), x: 1, y: 1, topDamagePlayerId: me, now: 0, drops: [{ itemTypeId, qty: 1, x: 1, y: 1, ...(quality && { quality }) }] });
      const ask = { requestId: randomUUID(), playerId: me, playerX: 1, playerY: 1, dropId: drop!.dropId, now: 1 };
      const got = await s.loot.pickup(ask);
      assert.ok(got.ok && got.stack, itemTypeId);
      assert.deepEqual(await s.loot.pickup(ask), got, "ส่งซ้ำไม่ได้ของเพิ่ม");
      assert.deepEqual(got.stack.quality, quality);
      return got.stack.stackId;
    };
    const legendary = rollAccessoryQuality("acc-maple-fang", randomUUID(), dice(0.99, 0.5))!;
    const epic = rollAccessoryQuality("acc-crystal-prism", randomUUID(), dice(0.96, 0.2))!;
    assert.deepEqual([legendary.grade, legendary.options.length, epic.grade, epic.options.length], ["legendary", 3, "epic", 3]);
    const orange = await pick("acc-maple-fang", legendary), purple = await pick("acc-crystal-prism", epic), old = await pick(ITEM.amberRing);

    const equip = async (stackId: string, level: number) => (await s.equipment.answer({ requestId: randomUUID(), playerId: me, kind: "equip", level, role: "warrior", stackId, slot: "accessory-1", dead: false })).ok;
    const worn = async () => (await s.equipment.getEquipped(me)).find((w) => w.slot === "accessory-1");
    // แหวนเก่าไม่มีเกรด: พลังเดิมทั้งก่อนและหลังเปิดเซฟใหม่
    assert.ok(await equip(old, 5));
    const before = activeGearTotals([(await worn())!], "warrior");
    await s.save.close(); s = open();
    const ring = (await worn())!;
    assert.deepEqual([ring.itemTypeId, ring.quality], [ITEM.amberRing, undefined]);
    assert.deepEqual(activeGearTotals([ring], "warrior"), before);
    // เลเวลไม่ถึงใส่ไม่ได้ · ใส่ชิ้นใหม่แล้วชิ้นเดิมกลับกระเป๋าเหมือนเดิม
    assert.equal(await equip(orange, 14), false);
    assert.ok(await equip(orange, 15));
    assert.deepEqual((await worn())!.quality, legendary);
    assert.equal((await bag(me, ITEM.amberRing))!.quality, undefined);
    await s.save.close(); s = open();
    assert.deepEqual((await worn())!.quality, legendary);
    assert.equal(activeGearTotals([(await worn())!], "warrior").stats.str, 2);

    // คลัง
    assert.ok((await s.storage.answer({ playerId: me, requestId: randomUUID(), kind: "deposit", stackId: purple, qty: 1, place: null })).ok);
    const [stored] = await s.save.getStorage(me);
    assert.deepEqual(stored!.quality, epic);
    assert.ok((await s.storage.answer({ playerId: me, requestId: randomUUID(), kind: "withdraw", slot: stored!.slot, qty: 1, place: null })).ok);
    // ขายแล้วซื้อคืน
    const npcId = "town-buyer";
    const sold = await s.shop.sellCart({ requestId: randomUUID(), playerId: me, npcId, lines: [{ stackId: (await bag(me, "acc-crystal-prism"))!.stackId, qty: 1 }] });
    assert.equal(typeof sold, "object", String(sold));
    const [entry] = await s.shop.listBuyback(me);
    assert.deepEqual(entry!.quality, epic);
    await s.shop.buyback({ requestId: randomUUID(), playerId: me, npcId, lines: [{ entryId: entry!.entryId, qty: 1 }] });
    // แลกกับเพื่อน
    const mine = (await bag(me, "acc-crystal-prism"))!;
    assert.deepEqual(mine.quality, epic);
    const line = { itemTypeId: mine.itemTypeId, qty: 1, stackId: mine.stackId, quality: mine.quality };
    assert.equal(await exchange(me, friend, [line], [], "accessory-trade"), true);
    assert.deepEqual((await bag(friend, "acc-crystal-prism"))!.quality, epic);
    assert.equal(await bag(me, "acc-crystal-prism"), undefined);
    await s.save.close(); s = open();
    assert.deepEqual((await bag(friend, "acc-crystal-prism"))!.quality, epic);
  } finally {
    await s.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});

test("G7.193 เซฟ: แหวนบอสเก่าที่ทอยเกรดไว้แล้ว เปิดเซฟใหม่ได้ชิ้นเดิม สวมแล้วพลังครบ", async () => {
  const dir = mkdtempSync(path(tmpdir(), "accessory-old-"));
  const open = () => { const s = createDurableServices(path(dir, "old.sqlite"), { sqlite: { checkpointWorker: false } }); setServices(s); return s; };
  let s = open();
  try {
    // ข้อความ JSON แบบที่เกมก่อน G7.193 เขียนไว้ในช่อง quality_json
    const saved: [string, string, object][] = [
      ["wtfb-ring", '{"version":1,"instanceId":"old-1","grade":"rare","options":[{"id":"crit","value":83},{"id":"hp","value":12}]}', { crit: 83, hp: 12 }],
      ["fsq-ring", '{"version":1,"instanceId":"old-2","grade":"uncommon","options":[{"id":"mp","value":8}]}', { mp: 8 }],
      ["guardian-pendant", '{"version":1,"instanceId":"old-3","grade":"uncommon","options":[{"id":"guard","value":45}]}', { crit: 150, guard: 45 }],
      ["oakheart-sovereign-ring", '{"version":1,"instanceId":"old-4","grade":"common","options":[]}', { break: 300 }],
    ];
    const me = (await s.save.loadOrCreatePlayer("accessory-old", "Aster")).playerId;
    for (const [itemTypeId, json] of saved) {
      const [drop] = s.loot.spawnDrops({ monsterId: randomUUID(), x: 1, y: 1, topDamagePlayerId: me, now: 0, drops: [{ itemTypeId, qty: 1, x: 1, y: 1, quality: JSON.parse(json) as Quality }] });
      assert.ok((await s.loot.pickup({ requestId: randomUUID(), playerId: me, playerX: 1, playerY: 1, dropId: drop!.dropId, now: 1 })).ok);
    }
    await s.save.close(); s = open();
    for (const [itemTypeId, json, bonus] of saved) {
      const stack = (await s.save.getInventory(me)).find((i) => i.itemTypeId === itemTypeId)!;
      assert.equal(JSON.stringify(stack.quality), json);
      assert.ok((await s.equipment.answer({ requestId: randomUUID(), playerId: me, kind: "equip", level: 50, role: "warrior", stackId: stack.stackId, slot: "accessory-1", dead: false })).ok, itemTypeId);
      const ring = (await s.equipment.getEquipped(me)).find((w) => w.slot === "accessory-1")!;
      assert.equal(JSON.stringify(ring.quality), json);
      assert.deepEqual(activeGearTotals([ring], "warrior").bonus, bonus, itemTypeId);
    }
  } finally {
    await s.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});

test("G7.193 ทุกชิ้นที่มีในทะเบียนเก็บและสวมได้จริงที่เลเวลของมัน", async () => {
  const dir = mkdtempSync(path(tmpdir(), "accessory-all-"));
  const s = createDurableServices(path(dir, "fit.sqlite"), { sqlite: { checkpointWorker: false } });
  try {
    const me = (await s.save.loadOrCreatePlayer("accessory-all", "Aster")).playerId;
    for (const a of ACCESSORIES) {
      const quality = rollAccessoryQuality(a.id, randomUUID(), dice(0.99, 0.5))!;
      const [drop] = s.loot.spawnDrops({ monsterId: randomUUID(), x: 1, y: 1, topDamagePlayerId: me, now: 0, drops: [{ itemTypeId: a.id, qty: 1, x: 1, y: 1, quality }] });
      const got = await s.loot.pickup({ requestId: randomUUID(), playerId: me, playerX: 1, playerY: 1, dropId: drop!.dropId, now: 1 });
      assert.ok(got.ok && got.stack, a.id);
      const equip = (level: number) => s.equipment.answer({ requestId: randomUUID(), playerId: me, kind: "equip", level, role: "archer", stackId: got.stack!.stackId, slot: "accessory-1", dead: false });
      assert.equal((await equip(a.level - 1)).ok, false, a.id);
      assert.ok((await equip(a.level)).ok, a.id);
      assert.deepEqual((await s.equipment.getEquipped(me)).map((w) => [w.slot, w.itemTypeId, w.quality]), [["accessory-1", a.id, quality]]);
    }
    assert.equal((await s.save.getInventory(me)).length, ACCESSORIES.length - 1);
  } finally {
    await s.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});

test("G7.193 ตลาด: ตัวกรองใช้เกรดของชิ้นนั้น ของชนิดเดียวกันคนละเกรดแยกกันเจอ", async () => {
  const dir = mkdtempSync(path(tmpdir(), "accessory-market-"));
  const open = () => { const s = createDurableServices(path(dir, "market.sqlite"), { sqlite: { checkpointWorker: false } }); setServices(s); return s; };
  let s = open();
  try {
    const seller = (await s.save.loadOrCreatePlayer("accessory-seller", "Aster")).playerId;
    const buyer = (await s.save.loadOrCreatePlayer("accessory-buyer", "Mira")).playerId;
    await s.save.applyKillReward({ playerId: seller, rewardId: "xp-seller", newLevel: 30, newExp: 0, expGained: 1 });
    // ห้าเกรดของชนิดเดียวกัน: เลขตัวแรกเลือกเกรด 59/25/11/3/2
    const pieces = [0.1, 0.7, 0.9, 0.96, 0.99].map((first) => rollAccessoryQuality("acc-maple-fang", randomUUID(), dice(first, 0.5))!);
    assert.deepEqual(pieces.map((q) => q.grade), [...MARKET_TIERS]);
    for (const [i, quality] of pieces.entries()) {
      const [drop] = s.loot.spawnDrops({ monsterId: randomUUID(), x: 1, y: 1, topDamagePlayerId: seller, now: 0, drops: [{ itemTypeId: "acc-maple-fang", qty: 1, x: 1, y: 1, quality }] });
      const got = await s.loot.pickup({ requestId: randomUUID(), playerId: seller, playerX: 1, playerY: 1, dropId: drop!.dropId, now: 1 });
      assert.ok(got.ok && got.stack);
      assert.equal(s.market.act(seller, { action: "sell", requestId: "sell-" + i, stackId: got.stack.stackId, qty: 1, unitPrice: 100 + i, filter: MARKET_DEFAULT_FILTER })!.result!.status, "listed");
    }
    const find = (tier: MarketFilter["tier"]) => s.market.act(buyer, { action: "list", filter: { ...MARKET_DEFAULT_FILTER, tier } })!.listings.map((l) => l.quality);
    for (let round = 0; round < 2; round++) {
      assert.equal(find("all").length, 5);
      for (const quality of pieces) assert.deepEqual(find(quality.grade), [quality], quality.grade);
      await s.save.close(); s = open(); // เปิดเซฟใหม่แล้วกรองได้เหมือนเดิม
    }
  } finally {
    await s.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});

for (const [place, map, roomName, typeId, itemTypeId, level, open] of [
  ["ป่าโพรงไม้", HOLLOWWOOD_01, ROOM_HOLLOWWOOD, "hollow.longwing-hornet.11", "acc-maple-fang", 15, HOLLOWWOOD_OPEN],
  ["สุสานเรือวิญญาณ", SPIRIT_WRECK, ROOM_SPIRIT, "hollow.sw-lamp.39", "acc-spirit-anchor", 45, SPIRIT_OPEN],
  ["แอ่งเกลือเหมันต์ · หมวก", FROSTGLASS_BASIN, ROOM_FROST, "hollow.fg-dew.44", "fg-warrior-0", 45, FROST_OPEN],
  ["แอ่งเกลือเหมันต์ · เสื้อ", FROSTGLASS_BASIN, ROOM_FROST, "hollow.fg-chime.47", "fg-warrior-1", 45, FROST_OPEN],
  ["แอ่งเกลือเหมันต์ · กางเกง", FROSTGLASS_BASIN, ROOM_FROST, "hollow.fg-pine.43", "fg-warrior-2", 45, FROST_OPEN],
  ["แอ่งเกลือเหมันต์ · ดาบ", FROSTGLASS_BASIN, ROOM_FROST, "hollow.fg-rift.49", "fg-warrior-3", 45, FROST_OPEN],
  ["แอ่งเกลือเหมันต์ · โล่", FROSTGLASS_BASIN, ROOM_FROST, "hollow.fg-salt.45", "fg-warrior-4", 45, FROST_OPEN],
  ["แอ่งเกลือเหมันต์", FROSTGLASS_BASIN, ROOM_FROST, "hollow.fg-spark.42", "acc-frost-salt", 45, FROST_OPEN],
] as const) test(`G7.193 ห้องจริง: มอน${place}ตกของพร้อมเกรดและเก็บได้`, { skip: !open }, async () => {
  const dir = mkdtempSync(path(tmpdir(), "accessory-room-"));
  const services = createDurableServices(path(dir, "room.sqlite"), { sqlite: { checkpointWorker: false } });
  const key = "accessory-hunter";
  const { playerId } = await services.save.loadOrCreatePlayer(key, "Hunter");
  await services.world.setLastMap(playerId, map.id);
  const server = await bootFreePort(createServer(services));
  try {
    // ลูกเต๋าค้างที่ช่วงของเครื่องประดับพอดี: หลังทุกแถวเดิมของแตนปีกยาว (0.8725…)
    const table = fieldDrops(map.id, MONSTER_TYPES[typeId]!);
    const gear=itemTypeId.startsWith("fg-warrior-");
    const row=table.findIndex(d=>d.itemTypeId===itemTypeId);
    assert.ok(row>=0);
    const luck=table.slice(0,row).reduce((n,d)=>n+d.chance,0)+table[row]!.chance/2;
    configureFieldRoom({ manualClock: { t: 1_000_000 }, random: () => luck, monsterPack: null });
    const room = await server.createRoom(roomName, {}) as unknown as FieldRoom;
    const a = await join(server, room, key, "Hunter");
    const p = room.state.players.get(a.sessionId)!;
    p.level = level;
    const m = room.monster([...room.state.monsters.values()].find((n) => n.typeId === typeId)!.id)!;
    if(gear){
      // Force just the drop, keep and grade draws at the kill boundary, after combat RNG.
      const server=room as unknown as {onMonsterKilled:(...args:unknown[])=>void; rng:()=>number};
      const kill=server.onMonsterKilled.bind(server);
      server.onMonsterKilled=(...args)=>{
        const next=[luck,0,.999];
        server.rng=()=>next.shift()??.999;
        kill(...args);
      };
    }
    m.state.hp = Math.min(m.state.hp, 200);
    for (let hit = 0; hit < 200 && m.alive; hit++) {
      p.hp = p.maxHp = 50_000; // มอนเลเวล 39 ตีตัวทดสอบเลือด 100 ตายก่อนเก็บของ
      p.x = m.state.x + 48; p.y = m.state.y;
      await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: m.id, aimX: m.state.x, aimY: m.state.y });
      for (let n = 0; n < 36; n++) room.advance(25);
    }
    assert.equal(m.alive, false);
    const drop = [...room.state.drops.values()][0]!;
    assert.deepEqual([room.state.drops.size, drop.itemTypeId, drop.grade], [1, itemTypeId, gear?"legendary":"rare"]);
    p.x = drop.x; p.y = drop.y;
    await sendAndWait(room, a, C2S.pickup, { requestId: newRequestId(), dropId: drop.id });
    const mine = (await services.save.getInventory(playerId)).find((i) => i.itemTypeId === itemTypeId)!;
    assert.deepEqual([mine.quality?.grade, mine.quality?.options.length], gear?["legendary",3]:["rare", 2]);
    if(gear)return;
    await sendAndWait(room, a, C2S.equip, { requestId: newRequestId(), stackId: mine.stackId });
    assert.deepEqual((await services.equipment.getEquipped(playerId)).find((w) => w.slot === "accessory-1")?.quality, mine.quality);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup(); await server.shutdown(); await services.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
});
