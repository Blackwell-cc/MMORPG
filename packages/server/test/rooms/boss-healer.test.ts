import { LOTUS_ID,LOTUS_OPEN,lotusBudget } from "@upclass/shared/data/pollen-lotus.ts";
import { GEODE_ID,GEODE_OPEN,geodeBudget } from "@upclass/shared/data/crystal-geode.ts";
import { COBRA_ID,COBRA_OPEN,cobraBudget } from "@upclass/shared/data/amber-cobra.ts";
import { MARSHAL_ID,MARSHAL_OPEN,marshalBudget } from "@upclass/shared/data/mill-marshal.ts";
import { BELL_ID,BELL_OPEN,bellBudget } from "@upclass/shared/data/bell-bison.ts";
// (G6.152 แชมป์ 31 ธ.ค. 2026) นับการรักษาเพื่อนเป็นส่วนร่วมกับบอส: ได้รางวัล โดนท่าบอส และเพิ่มเลือดบอสเหมือนคนตี
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { C2S, S2C, type PartyInvitesEvent, type PartyResult } from "@upclass/shared";
import { cooldownMs, readyPlan, ranksOfPlan, spellId } from "@upclass/shared/data/cleric-plan.ts";
import { LIGHT_EVENT } from "@upclass/shared/data/cleric.ts";
import { GUARDIAN_ID, guardianBudget } from "@upclass/shared/data/guardian.ts";
import { BOAR_FIELD } from "@upclass/shared/data/field-bosses.ts";
import { boarBudget } from "@upclass/shared/data/furnace-boar.ts";
import { FOREST_STAIRS, HOLLOWWOOD_01, MEADOW_01, POLLEN, CRYSTAL_CAVERN, AMBER_ROOT, WINDMILL_BLUFF, CARAVAN_CAMP, WATCHTOWER } from "@upclass/shared/data/maps.ts";
import { OAK_ID, oakBudget } from "@upclass/shared/data/oakheart.ts";
import { QUEEN_ID } from "@upclass/shared/data/queen.ts";
import { HOLLOWWOOD_OPEN, QUEEN_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_HOLLOWWOOD, ROOM_STAIRS, ROOM_POLLEN, ROOM_CRYSTAL, ROOM_AMBER, ROOM_MILL, ROOM_CAMP, ROOM_WATCHTOWER, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { ROOM_FIELD } from "@upclass/shared";
import { distance } from "@upclass/shared/rules/geometry.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { BASTION_ID,BASTION_OPEN,bastionBudget } from "@upclass/shared/data/bastion.ts";
import { PINE_ID,PINE_OPEN,pineBudget } from "@upclass/shared/data/twinpine.ts";
import { WASP_ID, WASP_OPEN, waspBudget } from "@upclass/shared/data/glasswing.ts";
import { DEW_ID, DEW_OPEN, dewBudget } from "@upclass/shared/data/dewdrop.ts";
import { getPartyService } from "../../src/party/party-service.ts";
import { lotusFor, geodeFor, cobraFor, marshalFor, bellFor, bastionFor, twinpineFor, glasswingFor, dewdropFor, calendarFor, type OakBrain } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { newRequestId, sendAndWait, standUp, until, watch } from "./helpers.ts";

const FLAGS = ["UPCLASS_CLERIC_LIGHT", "UPCLASS_CLERIC_FULL"] as const;
afterEach(() => {
  setPlaytest(false);
  for (const f of FLAGS) delete process.env[f];
  resetFieldRoomConfig();
});
const BOSS = {
  lotus: { id: LOTUS_ID, room: ROOM_POLLEN, map: POLLEN.id, open: LOTUS_OPEN, budget: lotusBudget },
  geode: { id: GEODE_ID, room: ROOM_CRYSTAL, map: CRYSTAL_CAVERN.id, open: GEODE_OPEN, budget: geodeBudget },
  cobra: { id: COBRA_ID, room: ROOM_AMBER, map: AMBER_ROOT.id, open: COBRA_OPEN, budget: cobraBudget },
  marshal: { id: MARSHAL_ID, room: ROOM_MILL, map: WINDMILL_BLUFF.id, open: MARSHAL_OPEN, budget: marshalBudget },
  bell: { id: BELL_ID, room: ROOM_CAMP, map: CARAVAN_CAMP.id, open: BELL_OPEN, budget: bellBudget },
  bastion: { id: BASTION_ID, room: ROOM_WATCHTOWER, map: WATCHTOWER.id, open: WEST_OPEN && BASTION_OPEN, budget: bastionBudget },
  pine: { id: PINE_ID, room: ROOM_STAIRS, map: FOREST_STAIRS.id, open: WEST_OPEN && PINE_OPEN, budget: pineBudget },
  hornet: { id: WASP_ID, room: ROOM_HOLLOWWOOD, map: HOLLOWWOOD_01.id, open: HOLLOWWOOD_OPEN && WASP_OPEN, budget: waspBudget },
  dew: { id: DEW_ID, room: ROOM_FIELD, map: MEADOW_01.id, open: DEW_OPEN, budget: dewBudget },
  oak: { id: OAK_ID, room: ROOM_FIELD, map: MEADOW_01.id, open: true, budget: oakBudget },
  guardian: { id: GUARDIAN_ID, room: ROOM_HOLLOWWOOD, map: HOLLOWWOOD_01.id, open: HOLLOWWOOD_OPEN, budget: guardianBudget },
  queen: { id: QUEEN_ID, room: ROOM_STAIRS, map: FOREST_STAIRS.id, open: QUEEN_OPEN, budget: undefined },
  boar: { id: BOAR_FIELD.type.typeId, room: ROOM_WATCHTOWER, map: WATCHTOWER.id, open: BOAR_FIELD.open && WEST_OPEN, budget: boarBudget },
} as const;
type Kind = keyof typeof BOSS;

async function arena(kind: Kind, run: (a: Awaited<ReturnType<typeof build>>) => Promise<void>) {
  const services = createDurableServices(":memory:");
  const server = await bootFreePort(createServer(services));
  try {
    await run(await build(kind, services, server));
  } finally {
    await server.cleanup();
    await server.shutdown();
    getPartyService().stop();
    await services.save.close();
  }
}

async function build(kind: Kind, services: ReturnType<typeof createDurableServices>, server: Awaited<ReturnType<typeof bootFreePort>>) {
  const b = BOSS[kind];
  setPlaytest(true);
  for (const f of FLAGS) process.env[f] = "1";
  const clock = { t: 1_000_000 };
  configureFieldRoom({ manualClock: clock, random: () => 0.5, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0, ...((kind === "oak" || kind === "dew") && { slimeSpawns: [], youngleafSites: [] }) });
  const room = (await server.createRoom(b.room, {})) as unknown as FieldRoom;
  // มอนตัวอื่นในแมพไม่เกี่ยวกับการทดสอบนี้
  room["monsterBrains"].clear();
  const join = async (job: string, name: string) => {
    const options = { playerKey: newRequestId(name), name, [`${job}Trial`]: true };
    const { playerId } = await services.save.loadOrCreatePlayer(playtestIdentity(options.playerKey, options).playerKey, name);
    await services.world.setLastMap(playerId, b.map);
    await services.tutorial.apply(playerId, { kind: "confirm", step: "join-guild" }, TOWN_MAP_ID);
    const p = watch(await server.sdk.joinById(room.roomId, options));
    p.sdk.onMessage(LIGHT_EVENT, () => {});
    await (p.sdk as any).waitForInitialState();
    return p;
  };
  const healer = await join("cleric", "Healer"), fighter = await join("warrior", "Fighter");
  const rt = (p: { sessionId: string }) => room["runtimes"].get(p.sessionId)!;
  const learned = new Promise<{ ok: boolean; reason?: string }>((r) => healer.sdk.onMessage("learnSkillsResult", r));
  await sendAndWait(room, healer, C2S.learnSkills, { requestId: newRequestId(), ranks: ranksOfPlan(readyPlan) });
  assert.ok((await learned).ok);

  const calendar = kind==="lotus"?lotusFor(services):kind==="geode"?geodeFor(services):kind==="cobra"?cobraFor(services):kind==="marshal"?marshalFor(services):kind==="bell"?bellFor(services):kind==="bastion"? bastionFor(services) : kind==="pine"? twinpineFor(services) : kind==="hornet"? glasswingFor(services) : kind==="dew"? dewdropFor(services) : calendarFor(services, kind === "guardian", kind === "queen", kind === "boar");
  if(!calendar.hourly)assert.ok(calendar.defeat(clock.t, room.roomId, () => 0));
  room.advance(60_010);
  const boss = room.monster(b.id) as OakBrain;
  assert.ok(boss?.alive);

  const place = (p: { sessionId: string }, dx: number, dy = 0) => {
    const s = rt(p).state;
    s.x = boss.home.x + dx;
    s.y = boss.home.y + dy;
  };
  const strong = (p: { sessionId: string }, hp = 50_000) => {
    const s = rt(p).state;
    s.maxHp = 100_000;
    s.hp = hp;
    // ไม่ให้เลือดที่ฟื้นเองมาปน: เทสต์นี้วัดเฉพาะการรักษาและท่าบอส
    rt(p).regenCarry = -1e9;
  };
  /** คนตีตีบอสจริงหนึ่งครั้ง */
  const swing = async (p: typeof fighter) => {
    const s = rt(p).state;
    s.x = boss.state.x + boss.def.bodyRadius + 22;
    s.y = boss.state.y;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
    room.advance(450);
  };
  // เลือดที่พรรักษาฟื้นจริง (ไม่รวมเลือดที่ฟื้นเองทุกวินาที)
  let blessed = -1;
  const aid = (room as any).aid.bind(room);
  (room as any).aid = (owner: unknown, t: unknown, key: string, value: number, ...rest: unknown[]) => {
    if (key === "blessing") blessed = Math.max(0, blessed) + value;
    return aid(owner, t, key, value, ...rest);
  };
  /** ร่ายพรรักษาจริงหนึ่งครั้ง คืนเลือดที่ฟื้นให้เป้าจริง (-1 = ร่ายไม่ออก) · บอสถูกสตันไว้ · missing = เลือดที่ขาดตอนโดนรักษา */
  const bless = async (target: { sessionId: string }, missing?: number) => {
    boss.state.stunUntil = clock.t + 1_500;
    rt(healer).growth.mp = 500;
    blessed = -1;
    // บอสพาคนตีขยับไปได้: คนรักษาเดินตามให้อยู่ในระยะร่าย
    if (target !== healer && distance(rt(healer).state, rt(target).state) > 450) {
      const t = rt(target).state;
      rt(healer).state.x = t.x + (t.x > boss.home.x ? -300 : 300);
      rt(healer).state.y = t.y;
    }
    const id = spellId("blessing");
    await sendAndWait(room, healer, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: id, targetId: target.sessionId, aimX: rt(target).state.x, aimY: rt(target).state.y });
    for (let t = 0; t < 1_050; t += 50) {
      if (missing !== undefined && blessed < 0) rt(target).state.hp = rt(target).state.maxHp - missing;
      room.advance(50);
    }
    return blessed;
  };
  const party = async () => {
    let invites: PartyInvitesEvent | undefined;
    fighter.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => { invites = m; });
    const ask = async (p: typeof healer, type: string, body: object) => {
      const done = new Promise<PartyResult>((r) => p.sdk.onMessage(S2C.partyResult, r));
      await sendAndWait(room, p, type, { requestId: newRequestId(), ...body });
      const result = await done;
      assert.ok(result.ok, JSON.stringify(result));
    };
    await ask(healer, C2S.partyInvite, { targetName: rt(fighter).state.name });
    await until(() => !!invites?.invites.length, "invited");
    const inv = invites!.invites[0]!;
    await ask(fighter, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  };
  const id = (p: { sessionId: string }) => rt(p).playerId;
  const kill = async () => {
    boss.state.shield = 0;
    boss.state.hp = 1;
    await swing(fighter);
    assert.equal(boss.alive, false);
    await until(() => fighter.rewards.length === 1, "the fighter is paid");
  };
  strong(healer);
  strong(fighter);
  place(healer, -300);
  return { room, clock, server, services, boss, calendar, healer, fighter, join, rt, id, place, strong, swing, bless, party, kill, budget: b.budget };
}

for (const kind of Object.keys(BOSS) as Kind[]) {
  test(`${kind}: healing a fighting party member counts, joins the fight and pays once`, { skip: !BOSS[kind].open }, async () => {
    await arena(kind, async ({ room, boss, healer, fighter, id, place, swing, bless, party, kill, budget }) => {
      await party();
      // เพื่อนยังไม่ได้ตีบอส: รักษาแล้วไม่นับ และบอสยังไม่เริ่มสู้
      place(fighter, 200);
      assert.ok(await bless(fighter) > 0);
      assert.equal(boss.fighterIds().size, 0);
      room.advance(cooldownMs("blessing", 0) + 1_000);
      await swing(fighter);
      const dealt = boss.damageBy.get(id(fighter))!;
      assert.ok(dealt > 0);
      const max = boss.state.maxHp;
      const healed = await bless(fighter);
      assert.ok(healed > 0);
      assert.equal(boss.healedBy.get(id(healer)), healed);
      assert.equal(boss.damageBy.has(id(healer)), false, "ไม่ปนกับดาเมจ");
      assert.equal(boss.damageBy.get(id(fighter)), dealt);
      if (budget) assert.deepEqual([max, boss.state.maxHp, boss.state.shieldMax], [budget(1).maxHp, budget(2).maxHp, budget(2).shieldMax]);
      else assert.equal(boss.state.maxHp, max, "ราชินีล็อกจำนวนคนตั้งแต่ฮิตแรก");
      await kill();
      await until(() => healer.rewards.length === 1, "the healer is paid");
      const owners = [...room.state.drops.values()].map((d) => d.priorityOwnerId);
      assert.ok(owners.includes(id(healer)) && owners.includes(id(fighter)));
      room.advance(2_500);
      assert.deepEqual([healer.rewards.length, fighter.rewards.length], [1, 1]);
    });
  });
}

test("Hollowwood: killing Glasswing leaves the Guardian active and does not reset its visit", {skip:!BOSS.hornet.open},async()=>{
  await arena("hornet",async({room,clock,calendar,services,kill,boss})=>{
    const guardian=calendarFor(services,true);
    assert.ok(guardian.defeat(clock.t,room.roomId,()=>0));
    room.advance(60_050);
    const big=room.monster(GUARDIAN_ID)!;
    const id=guardian.data.visit!.id;
    assert.ok(big.alive && boss.alive);
    await kill();
    assert.equal(calendar.data.next,boss.diedAt+3_600_000);
    room.advance(2100);
    assert.equal(room.monster(WASP_ID),undefined);
    assert.ok(big.alive && !big.damageBy.size);
    assert.equal(guardian.data.visit!.id,id);
  });
});

test("Stairs: killing Twinpine leaves the Queen active and does not reset its visit", {skip:!BOSS.pine.open || !BOSS.queen.open},async()=>{
  await arena("pine",async({room,clock,calendar,services,kill,boss})=>{
    const queen=calendarFor(services,false,true);
    assert.ok(queen.defeat(clock.t,room.roomId,()=>0));
    room.advance(60_050);
    const big=room.monster(QUEEN_ID)!;
    const id=queen.data.visit!.id;
    assert.ok(big.alive && boss.alive);
    await kill();
    assert.equal(calendar.data.next,boss.diedAt+3_600_000);
    room.advance(2100);
    assert.equal(room.monster(PINE_ID),undefined);
    assert.ok(big.alive && !big.damageBy.size);
    assert.equal(queen.data.visit!.id,id);
  });
});

test("Watchtower: killing Bastion leaves the Boar active and does not reset its visit", {skip:!BOSS.bastion.open || !BOSS.boar.open},async()=>{
  await arena("bastion",async({room,clock,calendar,services,kill,boss})=>{
    const boar=calendarFor(services,false,false,true);
    assert.ok(boar.defeat(clock.t,room.roomId,()=>0));
    room.advance(60_050);
    const big=room.monster(BOAR_FIELD.type.typeId)!;
    const id=boar.data.visit!.id;
    assert.ok(big.alive && boss.alive);
    await kill();
    assert.equal(calendar.data.next,boss.diedAt+3_600_000);
    room.advance(2100);
    assert.equal(room.monster(BASTION_ID),undefined);
    assert.ok(big.alive && !big.damageBy.size);
    assert.equal(boar.data.visit!.id,id);
  });
});

test("overheal, self-heal, strangers and people outside the arena do not count", async () => {
  await arena("oak", async ({ room, boss, healer, fighter, rt, id, place, swing, bless, party, kill }) => {
    const wait = () => room.advance(10_000);
    await swing(fighter);
    // คนนอกปาร์ตี้: ร่ายใส่ไม่ได้ และเรียกตรงก็ไม่นับ
    assert.equal(await bless(fighter), -1);
    room["countBossHeal"](rt(healer), rt(fighter), 500);
    assert.equal(boss.healedBy.size, 0);
    await party();
    wait();
    await swing(fighter);
    // รักษาตัวเอง
    assert.ok(await bless(healer) > 0);
    assert.equal(boss.healedBy.size, 0);
    wait();
    await swing(fighter);
    // เลือดเต็ม
    assert.equal(await bless(fighter, 0), 0);
    assert.equal(boss.healedBy.size, 0);
    // ขาดนิดเดียว: นับเท่าที่ฟื้นจริง
    wait();
    await swing(fighter);
    assert.equal(await bless(fighter, 7), 7);
    assert.equal(boss.healedBy.get(id(healer)), 7);
    // นอกลานบอส ฝั่งใดฝั่งหนึ่ง
    place(healer, -801);
    room["countBossHeal"](rt(healer), rt(fighter), 500);
    place(healer, -300);
    place(fighter, 801);
    room["countBossHeal"](rt(healer), rt(fighter), 500);
    assert.equal(boss.healedBy.get(id(healer)), 7);
    // ไม่ถึง 3% ของดาเมจรวม: ไม่ได้รางวัล
    boss.damageBy.set(id(fighter), 10_000);
    await kill();
    room.advance(2_500);
    assert.equal(healer.rewards.length, 0);
    assert.equal([...room.state.drops.values()].some((d) => d.priorityOwnerId === id(healer)), false);
  });
});

test("the 3% line uses total damage only, and damage and healing add up", async () => {
  for (const [heal, own, paid] of [[299, 0, false], [300, 0, true], [200, 100, true], [200, 90, false]] as const) {
    await arena("oak", async ({ room, boss, healer, fighter, id, swing, kill }) => {
      await swing(fighter);
      boss.state.shield = 0;
      boss.state.hp = 1;
      // ตัวหารรวมดาเมจฮิตสุดท้าย 1 หน่วยด้วย
      boss.damageBy.set(id(fighter), 9_999 - own);
      if (own) boss.damageBy.set(id(healer), own);
      boss.onHealed(id(healer), id(fighter), heal);
      boss.state.hp = 1;
      boss.state.shield = 0;
      await kill();
      room.advance(500);
      if (paid) await until(() => healer.rewards.length === 1, `${heal}+${own}`);
      assert.equal(healer.rewards.length, paid ? 1 : 0, `${heal}+${own}`);
      assert.equal([...boss.damageBy.values()].reduce((a, b) => a + b, 0), 10_000);
    });
  }
});

test("the boss can aim at and hit a healer only after the first counted heal", async () => {
  await arena("oak", async ({ room, boss, healer, fighter, rt, place, swing, bless, party }) => {
    await party();
    await swing(fighter);
    /** ยืนข้างบอสช่วงหนึ่ง คืนจำนวนครั้งที่เลือดลด */
    const step = (ms: number) => {
      let hits = 0;
      for (let t = 0; t < ms; t += 50) {
        place(healer, 60);
        place(fighter, 480);
        const hp = rt(healer).state.hp;
        room.advance(50);
        if (rt(healer).state.hp < hp) hits++;
      }
      return hits;
    };
    assert.equal(step(8_000), 0, "ยังไม่รักษา: ยืนข้างบอสก็ไม่โดน");
    assert.notEqual(boss.targetSession, healer.sessionId);
    // บอสกลับมากลางลาน ให้คนรักษาเป็นคนที่ใกล้ที่สุดอีกครั้ง
    boss.attack = null;
    boss.state.x = boss.home.x;
    boss.state.y = boss.home.y;
    place(healer, 60);
    place(fighter, 480);
    assert.ok(await bless(fighter) > 0);
    assert.ok(step(8_000) > 0, "รักษาแล้ว: โดนท่าบอส");
    assert.equal(boss.targetSession, healer.sessionId);
  });
});

test("disconnecting, dying and coming back keep one share and one fighter", async () => {
  await arena("oak", async ({ room, server, boss, healer, fighter, rt, id, place, swing, bless, party, kill, budget }) => {
    await party();
    await swing(fighter);
    const first = await bless(fighter);
    const maxHp = boss.state.maxHp;
    assert.equal(maxHp, budget!(2).maxHp);
    // หลุดแล้วกลับ
    const token = healer.sdk.reconnectionToken;
    (healer.sdk as any).reconnection.enabled = false;
    (healer.sdk as any).connection.close();
    await until(() => rt(healer).state.disconnected, "dropped");
    room.advance(500);
    const back = watch(await server.sdk.reconnect(token));
    back.sdk.onMessage(LIGHT_EVENT, () => {});
    await until(() => !rt(healer).state.disconnected, "back");
    assert.equal(boss.healedBy.get(id(healer)), first);
    // ตายแล้วลุก
    rt(healer).state.hp = 0;
    room.advance(200);
    standUp(room, healer);
    rt(healer).state.maxHp = 100_000;
    rt(healer).state.hp = 50_000;
    place(healer, -300);
    await swing(fighter);
    boss.onHealed(id(healer), id(fighter), 25);
    assert.equal(boss.healedBy.get(id(healer)), first + 25);
    assert.equal(boss.fighterIds().size, 2);
    assert.equal(boss.state.maxHp, maxHp, "กลับมาแล้วเลือดบอสไม่เพิ่มซ้ำ");
    await kill();
    await until(() => back.rewards.length === 1, "paid after coming back");
    room.advance(2_500);
    assert.equal(back.rewards.length, 1);
  });
});

test("an arena reset clears healing", async () => {
  await arena("oak", async ({ room, boss, healer, fighter, id, place, swing, bless, party, budget }) => {
    await party();
    await swing(fighter);
    assert.ok(await bless(fighter) > 0);
    assert.equal(boss.fighterIds().size, 2);
    place(healer, -900);
    place(fighter, 900);
    room.advance(20_500);
    assert.deepEqual([boss.damageBy.size, boss.healedBy.size, boss.state.hp, boss.state.maxHp], [0, 0, budget!(1).maxHp, budget!(1).maxHp]);
    // หลังรีเซ็ต การรักษาไม่นับจนกว่าจะมีคนตีใหม่
    boss.onHealed(id(healer), id(fighter), 100);
    assert.equal(boss.healedBy.size, 0);
  });
});
