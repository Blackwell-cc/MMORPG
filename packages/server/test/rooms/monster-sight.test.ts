// (G6.157 เจ้าของสั่ง 31 ธ.ค. 2026) ทุ่งใบอ่อนมอนไม่ตามใครจนกว่าจะโดนตี · แมพอื่นมอนยิ่งเลเวลสูงยิ่งเห็นไกลและไล่ไกล
// ไล่จากรายการแมพและมอนจริงของเกม: เพิ่มแมพหรือมอนใหม่ ชุดนี้ตรวจให้เอง
import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import type { ColyseusTestServer } from "@colyseus/testing";
import { FIRST_MAP } from "@upclass/shared";
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACKS } from "@upclass/shared/data/farm-packs-data.ts";
import type { Pack } from "@upclass/shared/data/field-packs.ts";
import { MEADOW_PACKS, meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { PACK_DEFAULT, SIGHT_LEVELS, chaseExtraOf, packRuleFor, sightOf } from "@upclass/shared/data/monster-pack.ts";
import { WILD_CROWD, NATIVE_CROWD, wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { WILD_PACKS } from "@upclass/shared/data/wild-packs-data.ts";
import { createServer } from "../../src/app.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => { colyseus = await bootFreePort(createServer(createMemoryServices())); });
afterEach(async () => { resetFieldRoomConfig(); await colyseus.cleanup(); });
after(() => colyseus.shutdown());

const MAPS = [...Object.keys(FARM_CROWD), ...Object.keys(WILD_CROWD), ...Object.keys(NATIVE_CROWD)];
const plansOf = (id: string) => (FARM_CROWD[id] ? farmCrowdPlans(id) : wildCrowdPlans(id));

test("ระยะเห็นและระยะไล่เพิ่มตามเลเวลมอน ไม่เกิน Lv 50", () => {
  const see = (level: number) => sightOf(PACK_DEFAULT, { level, aggroRadius: 0 });
  assert.deepEqual([1, 10, 20, 30, 40, 50, 60].map(see), [320, 320, 380, 440, 500, 560, 560]);
  assert.deepEqual([10, 30, 50].map((l) => chaseExtraOf(PACK_DEFAULT, l)), [0, 160, 320]);
  assert.equal(sightOf(PACK_DEFAULT, { level: 40, aggroRadius: 360 }), 540, "ชนิดที่เห็นไกลอยู่แล้วไกลขึ้นอีก");
  assert.equal(SIGHT_LEVELS.to, 50);
});

test("ทุกแมพนอกจากทุ่งใบอ่อน: มอนทุกตัวเข้าตีก่อน ตัวเลเวลสูงสุดเห็นไกลกว่าตัวต่ำสุด และไล่ไกลกว่าที่เห็น", () => {
  assert.ok(MAPS.length >= 20 && !MAPS.includes(FIRST_MAP.id));
  for (const id of MAPS) {
    const rule = packRuleFor(id), defs = plansOf(id).map((p) => p.def).sort((a, b) => a.level! - b.level!);
    assert.ok(rule && !rule.calm, id);
    for (const d of defs) {
      const see = sightOf(rule, d);
      assert.ok(see >= 320, `${id} ${d.typeId} เห็น ${see}`);
      assert.ok(d.loseInterestDistance + chaseExtraOf(rule, d.level) >= see + 100, `${id} ${d.typeId} เห็นแล้วเลิกไล่ทันที`);
      assert.ok(d.leashRadius + chaseExtraOf(rule, d.level) >= see, `${id} ${d.typeId} เดินไปไม่ถึงคนที่เห็น`);
    }
    const low = defs[0]!, high = defs.at(-1)!;
    if (Math.min(high.level!, SIGHT_LEVELS.to) > Math.max(low.level!, SIGHT_LEVELS.from)) assert.ok(sightOf(rule, high) > Math.min(...defs.map((d) => sightOf(rule, d))), id);
    for (const def of defs.filter(d=>d.level!>SIGHT_LEVELS.to)) assert.equal(sightOf(rule,def),sightOf(rule,{...def,level:SIGHT_LEVELS.to}),def.typeId);
  }
});

test("(G6.162) ตีตัวไหนในฝูง เพื่อนทั้งฝูงเห็นและมาช่วยได้ครบ ทุกแมพ รวมฝูงที่เพิ่มใหม่", () => {
  const every: Readonly<Record<string, readonly Pack[]>> = { ...FARM_PACKS, ...WILD_PACKS, [FIRST_MAP.id]: MEADOW_PACKS };
  for (const id of [...MAPS, FIRST_MAP.id]) {
    const rule = packRuleFor(id)!;
    for (const p of every[id] ?? []) {
      assert.ok(p.members.length <= rule.maxHelpers + 1, `${id} ${p.id} ฝูง ${p.members.length} ตัว ช่วยได้ไม่ครบ`);
      for (const a of p.members) for (const b of p.members) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) <= rule.helpRadius, `${id} ${p.id} ${a.id} ไม่เห็น ${b.id}`);
    }
  }
});

test("(G6.156) มอนทุกตัวทุกแมพเกิดใหม่ 20 วินาทีเท่ากัน รวมชนิดที่เพิ่มใหม่", () => {
  for (const p of [...meadowCrowdPlans(), ...MAPS.flatMap(plansOf)]) assert.equal(p.def.respawnMs, FARM_CROWD_RESPAWN_MS, p.id);
  assert.equal(FARM_CROWD_RESPAWN_MS, 20_000);
});

test("ทุ่งใบอ่อน: มอนทุกชนิดในแมพรอให้ถูกตีก่อน แม้ชนิดนั้นมีระยะเห็นของตัวเอง", () => {
  const rule = packRuleFor(FIRST_MAP.id);
  for (const p of meadowCrowdPlans()) assert.equal(sightOf(rule, p.def), 0, p.id);
  assert.equal(sightOf(rule, { level: 50, aggroRadius: 360 }), 0);
});

test("ห้องจริง: มอน Lv 40 เห็นที่ 480 px ส่วน Lv 10 ไม่เห็น · Lv 40 ยังไล่ต่อเกินระยะบ้านของ Lv 10", async () => {
  const C = { x: 1500, y: 900 };
  const { room } = await makeRoom(colyseus, { slimes: [C, { x: C.x, y: C.y + 40 }], spawn: { x: C.x, y: C.y - 600 }, monsterPack: PACK_DEFAULT });
  const m = ["slime-1", "slime-2"].map((id) => room.monster(id)!);
  const level = (b: MonsterBrain, n: number) => { (b as unknown as { def: MonsterBrain["def"] }).def = { ...b.def, level: n }; (b as any).idleUntil = Infinity; };
  level(m[0]!, 40); level(m[1]!, 10);
  const a = await join(colyseus, room, "sight-level", "A");
  const me = room.state.players.get(a.sessionId)!;
  Object.assign(me, { x: C.x + 480, y: C.y });
  room.advance(300);
  assert.deepEqual(m.map((b) => b.targetSession), [a.sessionId, null]);
  // เดินหนีไปเรื่อย ๆ โดยเว้นไว้ 300 px: เลิกไล่เมื่อไกลบ้านเกินระยะของเลเวลนั้น
  let far = 0;
  for (let i = 0; i < 700 && m[0]!.targetSession; i++) {
    Object.assign(me, { x: m[0]!.state.x + 300, y: C.y });
    room.advance(50);
    far = Math.max(far, m[0]!.state.x - C.x);
  }
  assert.ok(far >= m[0]!.def.leashRadius + 200, `ไล่ไกลจากบ้าน ${far.toFixed(0)} px`);
  assert.equal(m[0]!.targetSession, null, "ยังมีจุดที่เลิกไล่");
});
