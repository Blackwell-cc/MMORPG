// (G6.139 แชมป์ 30 ธ.ค. 2026) ราชินีต้องได้โจมตีแม้มี Warrior ผลัดกันกระแทกโล่ และรางวัลราชินีตามกฎเลเวลห่าง (G4.44)
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { C2S } from "@upclass/shared";
import { FOREST_STAIRS } from "@upclass/shared/data/maps.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { QUEEN_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_STAIRS } from "@upclass/shared/data/world.ts";
import { expAfterLevelGap } from "@upclass/shared/data/progression.ts";
import { QUEEN_COMBAT } from "@upclass/shared/data/queen.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import type { MonsterHost } from "../../src/rooms/monsters.ts";
import { calendarFor, OakBrain, OakCalendar } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join as enter, newRequestId, sendAndWait, until } from "./helpers.ts";

afterEach(() => resetFieldRoomConfig());

/** ห้องบันไดป่าที่ราชินีออกมาแล้ว พร้อมผู้เล่นตามเลเวลที่ให้ */
async function arena(levels: number[], random: () => number, run: (a: Awaited<ReturnType<typeof setup>>) => Promise<void>) {
  const a = await setup(levels, random);
  try {
    await run(a);
  } finally {
    await a.server.cleanup();
    await a.server.shutdown();
    await a.services.save.close();
    rmSync(a.dir, { recursive: true, force: true });
  }
}
async function setup(levels: number[], random: () => number) {
  const dir = mkdtempSync(path(tmpdir(), "fsq-stun-"));
  const services = createDurableServices(path(dir, "a.sqlite"), { sqlite: { checkpointWorker: false } });
  const server = await bootFreePort(createServer(services));
  const clock = { t: 1_000_000 };
  configureFieldRoom({ manualClock: clock, random, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0 });
  const room = (await server.createRoom(ROOM_STAIRS, {})) as unknown as FieldRoom;
  const people: { playerId: string; client: Awaited<ReturnType<typeof enter>>; rt: any; p: any }[] = [];
  for (const [i, level] of levels.entries()) {
    const key = `fsq-stun-key-${i}`;
    const { playerId } = await services.save.loadOrCreatePlayer(key, `Stun${i}`);
    await services.world.setLastMap(playerId, FOREST_STAIRS.id);
    const client = await enter(server, room, key, `Stun${i}`);
    const rt = (room as any).runtimes.get(client.sessionId);
    rt.state.level = rt.growth.record.level = level;
    people.push({ playerId, client, rt, p: room.state.players.get(client.sessionId)! });
  }
  assert.ok(calendarFor(services, false, true).defeat(clock.t, room.roomId, () => 0));
  room.advance(60_010);
  const boss = room.monster("queen-maple")! as OakBrain;
  const stand = () => { for (const { p } of people) { p.hp = 99_999; p.x = boss.state.x + 90; p.y = boss.state.y; } };
  return { dir, services, server, room, clock, people, boss, stand };
}

/** สู้ 60 วินาที · bashers คนผลัดกันกระแทกโล่ทุกคูลดาวน์ คืนเวลาที่ติดสตันและจำนวนท่าที่ราชินีออกได้ */
async function minute(bashers: number) {
  const out = { stunnedMs: 0, attacks: 0, bashes: 0 };
  await arena([30, 30], () => 0.5, async ({ room, clock, people, boss, stand }) => {
    for (const { rt } of people) rt.growth.record.skillsLearned["warrior.bash"] = 10;
    const landed = new Set<string>();
    const resolve = (room as any).resolveMonsterAttack.bind(room);
    (room as any).resolveMonsterAttack = (m: OakBrain, a: { actionId: string }) => { if (m === boss) landed.add(a.actionId); return resolve(m, a); };
    boss.onDamaged(people[0]!.playerId, people[0]!.client.sessionId, 1);
    for (let t = 0; t < 60_000; t += 50) {
      stand();
      const who = t % 6050 === 0 ? 0 : (t - 3000) % 6050 === 0 ? 1 : -1;
      if (who >= 0 && who < bashers) {
        people[who]!.rt.growth.mp = 999;
        await sendAndWait(room, people[who]!.client, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.bash", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
        out.bashes++;
      }
      room.advance(50);
      if (clock.t < boss.state.stunUntil) out.stunnedMs += 50;
    }
    assert.ok(boss.state.shield > 0, "ยังไม่มี BREAK ในการวัดนี้");
    out.attacks = landed.size;
  });
  return out;
}

test("60 seconds of Shield Bash from one or two Warriors never locks the Queen", { skip: !QUEEN_OPEN }, async (t) => {
  const [none, one, two] = [await minute(0), await minute(1), await minute(2)];
  t.diagnostic(`stun ms / attacks / bashes: none ${Object.values(none)} · one ${Object.values(one)} · two ${Object.values(two)}`);
  assert.equal(none.stunnedMs, 0);
  assert.ok(one.bashes >= 9 && two.bashes >= 19);
  for (const run of [one, two]) {
    assert.ok(run.stunnedMs > 0 && run.stunnedMs <= 3_600, `stunned ${run.stunnedMs}`);
    assert.ok(run.attacks >= none.attacks * 0.6, `attacks ${run.attacks} of ${none.attacks}`);
  }
});

/** บอสตัวเดียวนอกห้อง สำหรับเทียบกฎของบอสแต่ละตัว */
function brain(kind: "oak" | "guardian" | "queen") {
  const calendar = new OakCalendar(undefined, kind === "guardian", kind === "queen");
  calendar.defeat(0, "x", () => 0);
  const host = {
    now: 60_000, collision: compileCollision(FOREST_STAIRS), rng: () => 0.5, sessionOfPlayer: () => "s",
    targetablePlayer: () => undefined, targetablePlayers: () => [], newActionId: randomUUID,
    broadcastAction: () => {}, resolveMonsterAttack: () => {},
  } as unknown as MonsterHost;
  return new OakBrain(host, calendar, calendar.data.visit!);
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
  q.shieldBroke(broke + QUEEN_COMBAT.shield.stunMs);
  assert.equal(q.attack, null);
  assert.equal(q.shieldForHit(broke + 1)?.bonusPct, QUEEN_COMBAT.shield.bonusPct);
  assert.equal(q.shieldForHit(broke + 1, 5)?.bonusPct, QUEEN_COMBAT.shield.bonusPct + 5);
  q.skillStun(broke + 3_900, 4_000);
  assert.equal(q.state.stunUntil, broke + 4_000);
  q.skillStun(broke + 11_999, 4_000);
  assert.equal(q.state.stunUntil, broke + 4_000);
  q.skillStun(broke + 12_000, 4_000);
  assert.equal(q.state.stunUntil, broke + 12_400);
});

test("the other two bosses keep their old skill stun", () => {
  for (const kind of ["oak", "guardian"] as const) {
    const b = brain(kind);
    b.skillStun(60_000, 4_000);
    assert.equal(b.state.stunUntil, 64_000, kind);
    assert.equal(b.shieldForHit(60_100)?.bonusPct, b.def.shield!.bonusPct, kind);
    b.skillStun(63_000, 4_000);
    assert.equal(b.state.stunUntil, 67_000, kind);
  }
});

test("Queen rewards follow the level gap: full to Lv 32, half drops at 33-36, nothing from 37", { skip: !QUEEN_OPEN }, async () => {
  // ทอยได้ 45: ผ่านแถว 50% แต่ไม่ผ่านแถวต่ำกว่า · ทอยได้ 55: เหลือเฉพาะแถว 100%
  for (const [roll, half] of [[0.45, 1], [0.55, 0]] as const) {
    let rng = 0.5;
    const levels = [22, 32, 33, 36, 37, 50];
    await arena(levels, () => rng, async ({ room, people, boss, stand }) => {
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
      assert.deepEqual(shards, [1, 1, half, half, 0, 0], `roll ${roll}`);
      const all = people.map(({ playerId }) => [...room.state.drops.values()].filter((d) => d.priorityOwnerId === playerId).length);
      assert.deepEqual(all.slice(4), [0, 0]);
      assert.deepEqual(people.slice(1).map(({ p }) => [p.level, p.exp]), levels.slice(1).map((lv) => [lv, expAfterLevelGap(QUEEN_COMBAT.baseExp, lv, 22)]));
      assert.deepEqual(people.slice(4).map(({ p }) => p.exp), [0, 0]);
      assert.ok(people[1]!.p.exp > people[2]!.p.exp && people[2]!.p.exp > 0);
    });
  }
});
