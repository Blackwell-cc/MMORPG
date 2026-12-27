import { MEADOW_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { rollMeadowQuality } from "@upclass/shared/data/meadow-quality.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { setGearEffects } from "../../src/growth/combat-stats.ts";
import { watch as watchFight, sendAndWait } from "../rooms/helpers.ts";
// (G7.75 · แชมป์ ทีม H 19 ธ.ค. 2026) ค่าจากอุปกรณ์ทางเดียวกับของฝึกหัด G8.33 (data/training.ts → rooms/gear.ts syncGearBonus)
// ค่าทดลองของเดิม G7.66 ที่เจ้าของรับ ผ่านห้องจริง + SQLite จริง: ดาบพรานป่า ATK +7 ถอดแล้วกลับ · โล่นักเดินทาง HP สูงสุด +15 DEF +3
// สวมไม่ฟื้น HP (HP เดิมคงไว้ ลดเมื่อเกินเท่านั้น) · ส่งซ้ำ ถอดสวมวน ไม่ซ้อน · ติดไปห้องใหม่
// ตามแบบ G8.33: มีผลแม้สวิตช์ UPCLASS_COMBAT_STATS ปิด และกับ Mage ทดลอง (คทาใบอ่อน MATK +6 กางเกง DEF +2)
import { test, after, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, S2C, type EquipResult, type GrowthSnapshot, type InventorySnapshot, type RejectedEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { setTrialClasses } from "../../src/trial-classes.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import type { ManualClock } from "../../src/rooms/config.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { setCombatStats } from "../../src/growth/combat-stats.ts";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-gear-stats-"));
const file = joinPath(dir, "save.sqlite");
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(file);
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => {
  setCombatStats(false);
  resetTownRoomConfig();
  resetFieldRoomConfig();
});
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const SWORD = ITEM.trackerSword; // ATK +7 · สวมได้ตั้งแต่เลเวล 5 (ไม่แก้เลเวลสวม)
const SHIELD = ITEM.travelerShield; // DEF +3 HP +15
const PANTS = ITEM.travelerPants; // DEF +2 ทุกอาชีพ
const FIELD = { slimes: [{ x: 3000, y: 3000 }], spawn: { x: 1000, y: 800 } };

type Answer = { type: string; msg: EquipResult | RejectedEvent };
interface Client {
  sdk: SdkRoom;
  playerId: string;
  answers: Answer[];
  inventories: InventorySnapshot[];
  growths: GrowthSnapshot[];
}

function watch(sdk: SdkRoom, playerId: string): Client {
  const c: Client = { sdk, playerId, answers: [], inventories: [], growths: [] };
  for (const type of [S2C.equipResult, S2C.rejected]) sdk.onMessage(type, (msg: Answer["msg"]) => c.answers.push({ type, msg }));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => c.inventories.push(m));
  sdk.onMessage(S2C.growth, (m: GrowthSnapshot) => c.growths.push(m));
  for (const type of [S2C.quest, S2C.transfer, S2C.action, S2C.hit, S2C.reward, S2C.pickupResult, S2C.interaction, S2C.sellResult]) sdk.onMessage(type, () => {});
  return c;
}

async function enterTown(playerKey: string, trial: { mageTrial?: boolean } = {}) {
  const clock: ManualClock = { t: 3_000_000 };
  configureTownRoom({ manualClock: clock, random: () => 0.5, playerSpawnJitter: 0 });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(playerKey, trial).playerKey, "Smith");
  await services.world.setLastMap(playerId, TOWN_MAP_ID);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { ...trial, playerKey, name: "Smith" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0 && c.growths.length > 0, "ได้กระเป๋าและ S2C.growth ตอนเข้าเมือง");
  return { room, c, me: room.state.players.get(sdk.sessionId)! };
}

async function enterField(playerKey: string) {
  const { room } = await makeRoom(colyseus, FIELD);
  const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(playerKey, {}).playerKey, "User");
  await services.world.setLastMap(playerId, FIRST_MAP.id);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name: "User" })) as SdkRoom;
  const c = watch(sdk, playerId);
  await (sdk as any).waitForInitialState();
  await until(() => c.inventories.length > 0 && c.growths.length > 0, "ได้กระเป๋าและ S2C.growth ตอนเข้าทุ่ง");
  return { room, c, me: room.state.players.get(sdk.sessionId)! };
}

async function ask(c: Client, type: string, msg: unknown): Promise<EquipResult> {
  const before = c.answers.length;
  c.sdk.send(type, msg);
  await until(() => c.answers.length > before, `คำตอบของ ${type}`);
  return c.answers[before]!.msg as EquipResult;
}
const equip = (c: Client, requestId: string, stackId: string) => ask(c, C2S.equip, { requestId, stackId });
const unequip = (c: Client, requestId: string, slot: string) => ask(c, C2S.unequip, { requestId, slot });

type Ticking = { advance(ms: number): void };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** เดินเวลาห้อง (นาฬิกามือ) จนได้ S2C.growth ฉบับใหม่ที่ผ่านเงื่อนไข · คืนค่าพลังต่อสู้ในฉบับนั้น */
async function nextCombat(room: Ticking, c: Client, from: number, ok: (g: GrowthSnapshot) => boolean, label: string) {
  for (let i = 0; i < 100 && !c.growths.slice(from).some(ok); i++) {
    room.advance(50);
    await sleep(20);
  }
  const hit = c.growths.slice(from).find(ok);
  assert.ok(hit, `รอไม่ครบเวลา: ${label}`);
  return hit.combat!;
}
/** เดินเวลาห้องหลายรอบให้ข้อความที่ค้างส่งหมด */
async function settle(room: Ticking) {
  for (let i = 0; i < 6; i++) {
    room.advance(50);
    await sleep(25);
  }
}

/** ค่าพลังที่ห้องใช้ตอนนี้ (ก่อนสวม) ที่เลเวลปัจจุบันของตัวละครในห้อง */
function seatNow(room: unknown) {
  const rt = [...(room as { runtimes: Map<string, { growth: Parameters<typeof seatCombatStats>[0]; state: { level: number } }> }).runtimes.values()][0]!;
  return seatCombatStats(rt.growth, rt.state.level);
}

let seq = 0;
async function give(playerId: string, itemTypeId: string): Promise<string> {
  const before = new Set((await services.save.getInventory(playerId)).map((s) => s.stackId));
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1 }] });
  const got = await services.loot.pickup({ requestId: `gear-stats-give-${++seq}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true);
  return (await services.save.getInventory(playerId)).find((s) => !before.has(s.stackId))!.stackId;
}

const FIRST_SLIME_HP = 120; // slime.leaf maxHp (data/slime.ts)

test("ทุ่ง สวิตช์เปิด: Warrior สวมดาบพรานป่า ATK +7 (S2C.growth และค่าที่ห้องใช้ตี) ถอดแล้วกลับ · ส่งซ้ำ สวมวน ไม่ซ้อน", async () => {
  setCombatStats(true);
  const { room, c, me } = await enterField("gear-field-atk");
  me.level = 5;
  const sword = await give(c.playerId, SWORD);
  const rt = () => [...((room as unknown as { runtimes: Map<string, { growth: Parameters<typeof seatCombatStats>[0]; state: { level: number } }> }).runtimes.values())][0]!;
  const roomAtk = () => seatCombatStats(rt().growth, rt().state.level).atk;
  const bare = roomAtk();

  let from = c.growths.length;
  assert.equal((await equip(c, "atk-1", sword)).ok, true);
  const on = await nextCombat(room, c, from, (g) => g.combat?.atk === bare + 7, "S2C.growth ATK +7 หลังสวม");
  assert.equal(on.live, true);
  assert.equal(roomAtk(), bare + 7, "ห้องตีด้วย ATK ที่รวมดาบ");

  // ส่ง requestId เดิมซ้ำ: ห้องตอบผลเดิม ไม่สวมซ้ำ ATK ไม่ขึ้นอีก
  assert.equal((await equip(c, "atk-1", sword)).ok, true);
  await settle(room);
  assert.equal(roomAtk(), bare + 7);
  assert.ok(c.growths.every((g) => (g.combat?.atk ?? 0) <= bare + 7), "ไม่มี S2C.growth ที่ซ้อนโบนัส");

  from = c.growths.length;
  assert.equal((await unequip(c, "atk-2", "right-hand")).ok, true);
  await nextCombat(room, c, from, (g) => g.combat?.atk === bare, "ถอดแล้ว ATK กลับ");
  assert.equal(roomAtk(), bare);

  // ถอดสวมวนสองรอบ: ยังเป็น +7
  for (const n of [3, 5]) {
    from = c.growths.length;
    assert.equal((await equip(c, `atk-${n}`, sword)).ok, true);
    await nextCombat(room, c, from, (g) => g.combat?.atk === bare + 7, `สวมรอบ ${n}`);
    from = c.growths.length;
    assert.equal((await unequip(c, `atk-${n + 1}`, "right-hand")).ok, true);
    await nextCombat(room, c, from, (g) => g.combat?.atk === bare, `ถอดรอบ ${n}`);
  }
  assert.equal(roomAtk(), bare);
  await c.sdk.leave();
});

test("เมือง สวิตช์เปิด: โล่นักเดินทาง HP สูงสุด +15 DEF +3 · สวมไม่ฟื้น HP ทั้งตอนเต็มและบาดเจ็บ · ถอดสวมวนไม่ได้ HP เพิ่ม", async () => {
  setCombatStats(true);
  const { room, c, me } = await enterTown("gear-town-hp");
  const shield = await give(c.playerId, SHIELD);
  const base = c.growths.at(-1)!.combat!;
  const baseMax = me.maxHp;
  assert.equal(base.maxHp, baseMax);
  assert.equal(me.hp, baseMax);

  let from = c.growths.length;
  assert.equal((await equip(c, "hp-1", shield)).ok, true);
  const on = await nextCombat(room, c, from, (g) => g.combat?.maxHp === baseMax + 15, "S2C.growth HP สูงสุด +15");
  assert.equal(on.def, base.def + 3);
  assert.deepEqual([me.maxHp, me.hp], [baseMax + 15, baseMax], "สวมตอนเต็ม: HP สูงสุดขึ้น HP เท่าเดิม (ไม่ฟื้น)");

  // บาดเจ็บ: ถอด = HP สูงสุดลด HP เท่าเดิม · สวมกลับ HP ไม่ขึ้น
  me.hp = 40;
  from = c.growths.length;
  assert.equal((await unequip(c, "hp-2", "left-hand")).ok, true);
  await nextCombat(room, c, from, (g) => g.combat?.maxHp === baseMax, "ถอดแล้ว HP สูงสุดกลับ");
  assert.deepEqual([me.maxHp, me.hp], [baseMax, 40]);
  from = c.growths.length;
  assert.equal((await equip(c, "hp-3", shield)).ok, true);
  await nextCombat(room, c, from, (g) => g.combat?.maxHp === baseMax + 15, "สวมกลับ");
  assert.deepEqual([me.maxHp, me.hp], [baseMax + 15, 40], "สวมไม่ฟื้น HP");
  await c.sdk.leave();
});

test("ของที่สวมไว้ติดไปห้องใหม่: เข้าทุ่งพร้อมโล่ได้ HP สูงสุดและ DEF รวมโล่ตั้งแต่เข้า", async () => {
  setCombatStats(true);
  const { c, me } = await enterTown("gear-carry");
  const baseMax = me.maxHp;
  const baseDef = c.growths.at(-1)!.combat!.def;
  assert.equal((await equip(c, "carry-1", await give(c.playerId, SHIELD))).ok, true);
  await c.sdk.leave();
  const field = await enterField("gear-carry");
  const combat = field.c.growths.at(-1)!.combat!;
  assert.deepEqual([combat.maxHp, combat.def, field.me.maxHp, field.me.hp], [baseMax + 15, baseDef + 3, baseMax + 15, baseMax + 15]);
  await field.c.sdk.leave();
});

test("สวิตช์ปิด (แบบ G8.33): ค่าจากอุปกรณ์ยังบวกบนค่าตามเลเวล · ATK +7 DEF +3 HP สูงสุด +15 · ถอดแล้วกลับ", async () => {
  const { room, c, me } = await enterTown("gear-off");
  me.level = 5;
  const before = seatNow(room);
  const maxBefore = me.maxHp;
  assert.equal(before.live, false);
  const from0 = c.growths.length;
  assert.equal((await equip(c, "off-1", await give(c.playerId, SWORD))).ok, true);
  assert.equal((await equip(c, "off-2", await give(c.playerId, SHIELD))).ok, true);
  const on = await nextCombat(room, c, from0, (g) => g.combat?.atk === before.atk + 7 && g.combat?.maxHp === before.maxHp + 15, "ATK +7 HP +15 สวิตช์ปิด");
  assert.deepEqual([on.live, on.def], [false, before.def + 3]);
  assert.equal(me.maxHp, before.maxHp + 15);
  let from = c.growths.length;
  assert.equal((await unequip(c, "off-3", "right-hand")).ok, true);
  assert.equal((await unequip(c, "off-4", "left-hand")).ok, true);
  const off = await nextCombat(room, c, from, (g) => g.combat?.atk === before.atk && g.combat?.maxHp === before.maxHp, "ถอดแล้วกลับ");
  assert.equal(off.def, before.def);
  assert.equal(me.maxHp, before.maxHp);
  assert.ok(me.hp <= me.maxHp && me.hp <= maxBefore, "ไม่ฟื้น HP จากการสวมถอด");
  await c.sdk.leave();
});

test("Mage ทดลอง สวิตช์เปิด: คทาใบอ่อน MATK +6 กางเกงนักเดินทาง DEF +2 · โล่ Warrior ไม่ให้ค่า (มือไม่อนุญาต)", async () => {
  const previous = setTrialClasses(true);
  try {
    setCombatStats(true);
    const { room, c, me } = await enterTown("gear-mage", { mageTrial: true });
    me.level = 10; // คทาใบอ่อน Lv.10 (G8.33)
    const before = seatNow(room);
    assert.equal(before.live, false);
    let from = c.growths.length;
    assert.equal((await equip(c, "mage-1", await give(c.playerId, ITEM.leafStaff))).ok, true);
    assert.equal((await equip(c, "mage-2", await give(c.playerId, PANTS))).ok, true);
    const on = await nextCombat(room, c, from, (g) => g.combat?.matk === before.matk + 6 && g.combat?.def === before.def + 2, "MATK +6 DEF +2");
    assert.deepEqual([on.atk, on.maxHp], [before.atk, before.maxHp]);
    // โล่นักเดินทางเป็นของ Warrior: Mage สวมไม่ได้ จึงไม่มีค่าเพิ่ม
    const shield = await equip(c, "mage-3", await give(c.playerId, SHIELD));
    assert.equal(shield.ok, false);
    await settle(room);
    assert.deepEqual([c.growths.at(-1)!.combat!.def, c.growths.at(-1)!.combat!.maxHp], [before.def + 2, before.maxHp]);
    await c.sdk.leave();
  } finally {
    setTrialClasses(previous);
  }
});

test("G7.83 Lv.10 class weapons increase real first-hit damage in the meadow", async () => {
  const old = setTrialClasses(true);
  const prev = setGearEffects(true);
  try {
    for (const [role,id] of [["warrior",SWORD],["mage",ITEM.leafStaff],["archer",ITEM.acornBow]] as const) {
      const trial = {mageTrial:role==="mage", archerTrial:role==="archer"};
      async function fight(armed:boolean) {
        const playerKey = "gear-" + role + "-" + Number(armed);
        const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(playerKey,trial).playerKey,"User");
        await services.world.setLastMap(playerId,FIRST_MAP.id);
        await services.save.applyKillReward({playerId,rewardId:"lv10-"+playerKey,expGained:2460,newLevel:10,newExp:0});
        if (armed) {
          const draws = [.99,0,.99,0,.99];
          const quality = rollMeadowQuality(id,playerKey,()=>draws.shift()!)!;
          const [g] = services.loot.spawnDrops({monsterId:playerKey,x:12,y:12,topDamagePlayerId:playerId,now:0,
            drops:[{itemTypeId:id,qty:1,x:12,y:12,quality}]});
          const got = await services.loot.pickup({requestId:"pick-"+playerKey,playerId,playerX:12,playerY:12,dropId:g!.dropId,now:1});
          assert.ok(got.ok && got.stack);
          assert.ok((await services.equipment.answer({requestId:"eq-"+playerKey,kind:"equip",playerId,role,level:10,dead:false,stackId:got.stack.stackId})).ok);
        }
        const aimX = role==="warrior" ? 1050 : 1200;
        const { room } = await makeRoom(colyseus,{slimes:[{x:aimX,y:800}],spawn:{x:1000,y:800},monsterBreak:false,
          sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)});
        const sdk = (await colyseus.sdk.joinById(room.roomId,{playerKey,name:"User",...trial})) as SdkRoom;
        const p = watchFight(sdk);
        await (sdk as any).waitForInitialState();
        await until(()=>p.growths.length>0,"first growth "+role);
        assert.equal(room.state.players.get(p.sessionId)!.level,10);
        const crit = p.growths.at(-1)!.combat!.critPct;
        await sendAndWait(room,p,C2S.attack,{requestId:"hit-"+playerKey,kind:"basic",aimX,aimY:800,targetId:"slime-1"});
        room.advance(1300);
        await until(()=>p.hits.some(h=>h.targetKind==="monster"),"hit "+role);
        const hit = p.hits.find(h=>h.targetKind==="monster")!;
        await sdk.leave();
        return {damage:hit.damage,crit};
      }
      const before = await fight(false);
      const after = await fight(true);
      console.log("G7.83",role,{before,after});
      // (21 ธ.ค. ปรับสมดุล) ตีธรรมดาของ Archer/Mage แรงขึ้นจนโดนเพดานเลือดสไลม์ 120 ตั้งแต่ไม่มีอาวุธ: ดาเมจที่นับคือเลือดที่ลดจริง จึงเทียบเพิ่มไม่ได้
      const capped = before.damage >= FIRST_SLIME_HP;
      assert.ok(capped || after.damage>before.damage);
      assert.equal(Math.round((after.crit-before.crit)*100),69);
    }
  } finally {
    setGearEffects(prev);
    setTrialClasses(old);
  }
});


test("G7.83 actual slime kill resolves a grade after the winning item, then pickup preserves it", async () => {
  const {room} = await makeRoom(colyseus,{slimes:[{x:1050,y:800}],spawn:{x:1000,y:800},monsterBreak:false});
  const playerKey = "quality-slime";
  const {playerId} = await services.save.loadOrCreatePlayer(playtestIdentity(playerKey,{}).playerKey,"User");
  await services.world.setLastMap(playerId,FIRST_MAP.id);
  const sdk = await colyseus.sdk.joinById(room.roomId,{playerKey,name:"User"}) as SdkRoom;
  const p = watchFight(sdk);
  await (sdk as any).waitForInitialState();
  const slime = room.monster("slime-1")!;
  slime.state.hp = 1;
  // Force a drop only in this test. First call resolves the noncritical hit; the last one passes the G6.109 gear rate.
  const draws = [.5,...MEADOW_DROPS["leaf-slime"]!.map(row => row.itemTypeId===ITEM.leafStaff ? 0 : .99999),0];
  room.rng = () => draws.shift() ?? .99;
  await sendAndWait(room,p,C2S.attack,{requestId:"slime-hit",kind:"basic",aimX:1050,aimY:800,targetId:"slime-1"});
  room.advance(800);
  // The tutorial resolves private jelly rights before publishing the drop batch.
  await until(() => room.state.drops.size > 0, "graded drop after tutorial ledger");
  const [ground] = [...room.state.drops.values()];
  assert.equal(ground?.itemTypeId,ITEM.leafStaff);
  assert.equal(ground?.grade,"rare");
  await sendAndWait(room,p,C2S.pickup,{requestId:"slime-pick",dropId:ground!.id});
  const bag = await services.save.getInventory(playerId);
  const staff = bag.find(b=>b.itemTypeId===ITEM.leafStaff);
  assert.equal(staff?.quality?.grade,"rare");
  assert.equal(staff.quality.options.length,2);
  await sdk.leave();
});
