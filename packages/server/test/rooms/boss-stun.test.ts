import { LOTUS_ID,LOTUS_OPEN } from "@upclass/shared/data/pollen-lotus.ts";
import { GEODE_ID,GEODE_OPEN } from "@upclass/shared/data/crystal-geode.ts";
import { COBRA_ID,COBRA_OPEN } from "@upclass/shared/data/amber-cobra.ts";
import { MARSHAL_ID,MARSHAL_OPEN } from "@upclass/shared/data/mill-marshal.ts";
import { BELL_ID,BELL_OPEN } from "@upclass/shared/data/bell-bison.ts";
// (G6.150 G6.153 แชมป์ 31 ธ.ค. 2026) บอสทุกตัวใช้กฎสตันชุดเดียว (BOSS_CONTROL): Warrior ผลัดกันกระแทกโล่ล็อกบอสไม่ได้ มอนธรรมดาเหมือนเดิม
// และรางวัลราชินีตามกฎเลเวลห่าง (G4.44)
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { C2S, ROOM_FIELD } from "@upclass/shared";
import { FOREST_STAIRS, HOLLOWWOOD_01, MEADOW_01, POLLEN, CRYSTAL_CAVERN, AMBER_ROOT, WINDMILL_BLUFF, CARAVAN_CAMP, WATCHTOWER } from "@upclass/shared/data/maps.ts";
import { BASTION_FIELD, PINE_FIELD, WASP_FIELD, DEW_FIELD, BOAR_FIELD, FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { HOLLOWWOOD_OPEN, QUEEN_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_HOLLOWWOOD, ROOM_STAIRS, ROOM_POLLEN, ROOM_CRYSTAL, ROOM_AMBER, ROOM_MILL, ROOM_CAMP, ROOM_WATCHTOWER } from "@upclass/shared/data/world.ts";
import { BOSS_CONTROL } from "@upclass/shared/data/boss-control.ts";
import { GUARDIAN_BOSS, MONSTER_TYPES, OAK_BOSS, QUEEN_BOSS, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { expAfterLevelGap } from "@upclass/shared/data/progression.ts";
import { QUEEN_COMBAT } from "@upclass/shared/data/queen.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { MonsterBrain, type MonsterHost } from "../../src/rooms/monsters.ts";
import { lotusFor, geodeFor, cobraFor, marshalFor, bellFor, bastionFor, dewdropFor, glasswingFor, twinpineFor, calendarFor, OakBrain, OakCalendar } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join as enter, newRequestId, sendAndWait, until } from "./helpers.ts";

afterEach(() => resetFieldRoomConfig());

const BOSSES = {
  lotus: { id: LOTUS_ID, room: ROOM_POLLEN, map: POLLEN, open: LOTUS_OPEN },
  geode: { id: GEODE_ID, room: ROOM_CRYSTAL, map: CRYSTAL_CAVERN, open: GEODE_OPEN },
  cobra: { id: COBRA_ID, room: ROOM_AMBER, map: AMBER_ROOT, open: COBRA_OPEN },
  marshal: { id: MARSHAL_ID, room: ROOM_MILL, map: WINDMILL_BLUFF, open: MARSHAL_OPEN },
  bell: { id: BELL_ID, room: ROOM_CAMP, map: CARAVAN_CAMP, open: BELL_OPEN },
  bastion: { id: BASTION_FIELD.type.typeId, room: ROOM_WATCHTOWER, map: WATCHTOWER, open: BASTION_FIELD.open && WEST_OPEN },
  pine: { id: PINE_FIELD.type.typeId, room: ROOM_STAIRS, map: FOREST_STAIRS, open: PINE_FIELD.open && WEST_OPEN },
  hornet: { id: WASP_FIELD.type.typeId, room: ROOM_HOLLOWWOOD, map: HOLLOWWOOD_01, open: WASP_FIELD.open && HOLLOWWOOD_OPEN },
  dew: { id: DEW_FIELD.type.typeId, room: ROOM_FIELD, map: MEADOW_01, open: DEW_FIELD.open },
  oak: { id: "oakheart-slime", room: ROOM_FIELD, map: MEADOW_01, open: true },
  guardian: { id: "guardian-hollowwood", room: ROOM_HOLLOWWOOD, map: HOLLOWWOOD_01, open: HOLLOWWOOD_OPEN },
  queen: { id: "queen-maple", room: ROOM_STAIRS, map: FOREST_STAIRS, open: QUEEN_OPEN },
  boar: { id: "furnace-boar", room: ROOM_WATCHTOWER, map: WATCHTOWER, open: BOAR_FIELD.open && WEST_OPEN },
} as const;
type Kind = keyof typeof BOSSES;

/** ห้องของบอสที่ออกมาแล้ว พร้อมผู้เล่นตามเลเวลที่ให้ */
async function arena(kind: Kind, levels: number[], random: () => number, run: (a: Awaited<ReturnType<typeof setup>>) => Promise<void>,siteRoll=.5) {
  const a = await setup(kind, levels, random, siteRoll);
  try {
    await run(a);
  } finally {
    await a.server.cleanup();
    await a.server.shutdown();
    await a.services.save.close();
    rmSync(a.dir, { recursive: true, force: true });
  }
}
async function setup(kind: Kind, levels: number[], random: () => number,siteRoll:number) {
  const place = BOSSES[kind];
  const dir = mkdtempSync(path(tmpdir(), "boss-stun-"));
  const services = createDurableServices(path(dir, "a.sqlite"), { sqlite: { checkpointWorker: false } });
  // Compare the same terrain in the baseline, single-bash and dual-bash runs.
  const mini=kind==="lotus"?lotusFor:kind==="geode"?geodeFor:kind==="cobra"?cobraFor:kind==="marshal"?marshalFor:kind==="bell"?bellFor:kind==="bastion"?bastionFor:kind==="pine"?twinpineFor:kind==="hornet"?glasswingFor:kind==="dew"?dewdropFor:undefined;
  mini?.(services).tickHourly(1_000_000,()=>siteRoll);
  const server = await bootFreePort(createServer(services));
  const clock = { t: 1_000_000 };
  configureFieldRoom({ manualClock: clock, random, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0 });
  const room = (await server.createRoom(place.room, {})) as unknown as FieldRoom;
  const people: { playerId: string; client: Awaited<ReturnType<typeof enter>>; rt: any; p: any }[] = [];
  for (const [i, level] of levels.entries()) {
    const key = `boss-stun-key-${i}`;
    const { playerId } = await services.save.loadOrCreatePlayer(key, `Stun${i}`);
    await services.world.setLastMap(playerId, place.map.id);
    const client = await enter(server, room, key, `Stun${i}`);
    const rt = (room as any).runtimes.get(client.sessionId);
    rt.state.level = rt.growth.record.level = level;
    people.push({ playerId, client, rt, p: room.state.players.get(client.sessionId)! });
  }
  if(!mini)assert.ok(calendarFor(services, kind === "guardian", kind === "queen", kind === "boar").defeat(clock.t, room.roomId, () => 0));
  room.advance(60_010);
  const boss = room.monster(place.id)! as OakBrain;
  const stand = () => { for (const { p } of people) { p.hp = 99_999; p.x = boss.state.x + boss.def.bodyRadius + 22; p.y = boss.state.y; } };
  return { dir, services, server, room, clock, people, boss, stand };
}

/** สู้ 60 วินาที · bashers คนผลัดกันกระแทกโล่ทุกคูลดาวน์ คืนเวลาที่ติดสตันและจำนวนท่าที่บอสออกได้ */
async function minute(kind: Kind, bashers: number, siteRoll:number) {
  const out = { stunnedMs: 0, attacks: 0, bashes: 0 };
  await arena(kind, [30, 30], () => .5, async ({ room, clock, people, boss, stand }) => {
    for (const { rt } of people) rt.growth.record.skillsLearned["warrior.bash"] = 10;
    const landed = new Set<string>();
    const resolve = (room as any).resolveMonsterAttack.bind(room);
    (room as any).resolveMonsterAttack = (m: OakBrain, a: { actionId: string }) => { if (m === boss) landed.add(a.actionId); return resolve(m, a); };
    boss.onDamaged(people[0]!.playerId, people[0]!.client.sessionId, 1);
    for (let t = 0; t < 60_000; t += 50) {
      stand();
      boss.state.shield = boss.state.shieldMax; // วัดเฉพาะสตันจากสกิล ไม่ให้โล่แตกปน
      const who = t % 6050 === 0 ? 0 : (t - 3000) % 6050 === 0 ? 1 : -1;
      if (who >= 0 && who < bashers) {
        people[who]!.rt.growth.mp = 999;
        await sendAndWait(room, people[who]!.client, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.bash", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
        out.bashes++;
      }
      room.advance(50);
      if (clock.t < boss.state.stunUntil) out.stunnedMs += 50;
    }
    out.attacks = landed.size;
  },siteRoll);
  return out;
}

for (const kind of Object.keys(BOSSES) as Kind[])
for(const siteRoll of (["dew","hornet","pine","bastion","bell","marshal","cobra","geode","lotus"].includes(kind)
  ? FIELD_BOSSES.find(b=>b.type.typeId===BOSSES[kind].id)!.homes.map((_,i,sites)=>(i+.5)/sites.length)
  : [.5]))
test(`60 seconds of Shield Bash from one or two Warriors never locks the ${kind} (site roll ${siteRoll})`, { skip: !BOSSES[kind].open }, async (t) => {
  const [none, one, two] = [await minute(kind, 0, siteRoll), await minute(kind, 1, siteRoll), await minute(kind, 2, siteRoll)];
  t.diagnostic(`${kind} stun ms / attacks / bashes: none ${Object.values(none)} · one ${Object.values(one)} · two ${Object.values(two)}`);
  assert.equal(none.stunnedMs, 0);
  assert.ok(one.bashes >= 9 && two.bashes >= 19);
  for (const run of [one, two]) {
    assert.ok(run.stunnedMs > 0 && run.stunnedMs <= 3_600, `stunned ${run.stunnedMs}`);
    assert.ok(run.attacks >= none.attacks * 0.6, `attacks ${run.attacks} of ${none.attacks}`);
  }
});

/** บอสตัวเดียวนอกห้อง สำหรับเทียบกฎของบอสแต่ละตัว */
function brain(kind: Kind) {
  const calendar = new OakCalendar(undefined, kind === "guardian", kind === "queen", kind === "boar", kind === "dew", kind === "hornet", kind === "pine", kind === "bastion", kind === "bell", kind === "marshal", kind === "cobra", kind === "geode", kind === "lotus");
  if(calendar.hourly)calendar.tickHourly(0);
  else calendar.defeat(0, "x", () => 0);
  return new OakBrain(host(), calendar, calendar.data.visit!);
}
function host() {
  return {
    now: 60_000, collision: compileCollision(FOREST_STAIRS), rng: () => 0.5, sessionOfPlayer: () => "s",
    targetablePlayer: () => undefined, targetablePlayers: () => [], newActionId: randomUUID,
    broadcastAction: () => {}, resolveMonsterAttack: () => {},
  } as unknown as MonsterHost;
}

test("a resisted bash keeps the Queen's cast; BREAK keeps its full stun and bonus", () => {
  const q = brain("queen"), at = 60_000, cast = { move: { cooldownMs: 5_000 } } as any;
  q.skillStun(at, 4_000);
  assert.equal(q.state.stunUntil, at + 400);
  assert.equal(q.shieldForHit(at + 100)?.bonusPct, 0, "สตันสั้นไม่เปิดโบนัสดาเมจ");
  q.attack = cast;
  q.skillStun(at + 8_399, 4_000);
  assert.equal(q.attack, cast, "ช่วงกันซ้ำไม่ขัดท่าที่ง้าง");
  assert.equal(q.state.stunUntil, at + 400);

  // BREAK ในช่วงกันซ้ำยังสตันเต็ม และกระแทกโล่ซ้ำไม่ทำให้สั้นหรือยาวขึ้น
  const broke = at + 5_000;
  q.state.shield = 0;
  q.shieldBroke(broke + 782);
  assert.equal(q.attack, null);
  assert.equal(q.shieldForHit(broke + 1)?.bonusPct, 20);
  assert.equal(q.shieldForHit(broke + 1, 5)?.bonusPct, 20 + 5);
  q.skillStun(broke + 781, 4_000);
  assert.equal(q.state.stunUntil, broke + 782);
  q.skillStun(broke + 8_781, 4_000);
  assert.equal(q.state.stunUntil, broke + 782);
  q.skillStun(broke + 8_782, 4_000);
  assert.equal(q.state.stunUntil, broke + 9_182);
});

test("one rule for every field boss in the registry, and only for them", () => {
  assert.deepEqual(BOSS_CONTROL, { skillStunResistancePct: 90, maxSkillStunMs: 400, immunityAfterStunMs: 8_000 });
  assert.deepEqual(Object.values(BOSSES).map((b) => b.id).sort(), FIELD_BOSSES.map((b) => b.type.typeId).sort(), "บอสใหม่ในทะเบียนต้องเพิ่มที่ BOSSES ด้านบน");
  for (const kind of Object.keys(BOSSES) as Kind[]) {
    const b = brain(kind);
    b.skillStun(60_000, 9_000); // ยาวแค่ไหนก็ไม่เกินเพดาน
    assert.equal(b.state.stunUntil, 60_400, kind);
    b.skillStun(68_399, 9_000);
    assert.equal(b.state.stunUntil, 60_400, kind);
    b.skillStun(68_400, 9_000);
    assert.equal(b.state.stunUntil, 68_800, kind);
  }
  assert.ok(FIELD_BOSSES.every((b) => b.type.boss));
  const flagged = Object.values(MONSTER_TYPES).filter((d) => d.boss).map((d) => d.typeId).sort();
  const inPlay = FIELD_BOSSES.map((b) => b.type.typeId).filter((id) => MONSTER_TYPES[id]).sort();
  assert.deepEqual(flagged, inPlay);
  assert.ok(FIELD_BOSSES.every((b) => !b.open || MONSTER_TYPES[b.type.typeId]));
});

test("a normal monster keeps the old skill stun: full length, extended by the next hit, no BREAK bonus, cast cancelled", () => {
  const m = new MonsterBrain("m", SLIME_LEAF, { x: 900, y: 900 }, host(), null, undefined, true);
  m.attack = { move: { cooldownMs: 5_000 } } as any;
  m.skillStun(60_000, 1_150);
  assert.equal(m.attack, null);
  assert.equal(m.state.stunUntil, 61_150);
  assert.equal(m.shieldForHit(60_100)?.bonusPct, 0);
  m.skillStun(60_900, 1_150);
  assert.equal(m.state.stunUntil, 62_050);
  m.skillStun(61_000, 100);
  assert.equal(m.state.stunUntil, 62_050, "สตันสั้นไม่ตัดสตันที่ยาวกว่า");
  m.state.shield = 0;
  m.shieldBroke(63_950);
  assert.equal(m.shieldForHit(63_100, 6)?.bonusPct, 30);
  assert.equal(m.shieldForHit(63_100, 90)?.bonusPct, 30);
  m.skillStun(63_800, 1150);
  assert.equal(m.shieldForHit(63_949)?.bonusPct, 24);
  assert.equal(m.shieldForHit(63_950, 6)?.bonusPct, 0);
});

test("Queen rewards follow the level gap: EXP ends at 15 levels above, drops get harder but never stop", { skip: !QUEEN_OPEN }, async () => {
  // (G4.54 เจ้าของสั่ง 31 ธ.ค.) ห่าง 0 = 100% · 10–14 = 70% · 15–19 = 50% · 20–29 = 40%
  for (const [roll, want] of [[0.35, [1, 1, 1, 1, 1, 1]], [0.45, [1, 1, 1, 1, 1, 0]], [0.55, [1, 1, 1, 1, 0, 0]], [0.75, [1, 0, 0, 0, 0, 0]]] as const) {
    let rng = 0.5;
    const levels = [22, 32, 33, 36, 37, 50];
    await arena("queen", levels, () => rng, async ({ room, people, boss, stand }) => {
      for (const { playerId, client } of people) boss.onDamaged(playerId, client.sessionId, 1_000);
      const before = people.map(({ p }) => { p.exp = 0; return p.level; });
      assert.deepEqual(before, levels);
      boss.state.shield = 0;
      boss.state.hp = 1;
      stand();
      const { client } = people[0]!;
      await sendAndWait(room, client, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
      rng = roll;
      for (let i = 0; i < 36 && boss.alive; i++) { stand(); room.advance(25); }
      assert.equal(boss.alive, false);
      await until(() => client.rewards.length === 1, "paid");
      const shards = people.map(({ playerId }) => [...room.state.drops.values()].filter((d) => d.priorityOwnerId === playerId && d.itemTypeId === "fsq-shard").length);
      assert.deepEqual(shards, want, `roll ${roll}`);
      const all = people.map(({ playerId }) => [...room.state.drops.values()].filter((d) => d.priorityOwnerId === playerId).length);
      assert.deepEqual(all.map((n) => n > 0), want.map((n) => n > 0), `roll ${roll}: no drop at all when the roll misses`);
      assert.deepEqual(people.slice(1).map(({ p }) => [p.level, p.exp]), levels.slice(1).map((lv) => [lv, expAfterLevelGap(QUEEN_COMBAT.baseExp, lv, 22)]));
      assert.deepEqual(people.slice(4).map(({ p }) => p.exp), [0, 0]);
      assert.ok(people[1]!.p.exp > people[2]!.p.exp && people[2]!.p.exp > 0);
    });
  }
});
