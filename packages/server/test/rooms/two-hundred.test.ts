// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) รับ 200 คน: ทางลัดของรอบห้องต้องได้ผลเกมเท่าเดิม
// - มอนที่มีคนเห็น: ทุกตัวแหน่ง ทิศ โหมด เป้า ตรงกับแบบไม่มีทางลัดทุกรอบ
// - มอนที่ไม่มีใครเห็น: ยังเดินเล่นในเขตบ้านและเกิดใหม่ตรงเวลา แต่เขียนสถานะน้อยลง
// - ระยะของเวทที่ตัดตัวไกลทิ้งก่อน ไม่ตัดตัวที่รูปท่าโดนได้
import assert from "node:assert/strict";
import { test } from "node:test";
import { CHAIN_LIGHTNING, EARTH_SPIKE, FIRE_BALL, FLAME_PILLAR, FROST_NOVA, ICE_LANCE, THUNDER_SPEAR, trialMageAttack, trialMageTargets } from "@upclass/shared/data/mage-541.ts";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import * as MAPS from "@upclass/shared/data/maps.ts";
import { HOLLOWWOOD_01, type MapLayout } from "@upclass/shared/data/maps.ts";
import { wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { compileCollision, nearestFree } from "@upclass/shared/rules/collision.ts";
import { distance, isInArea } from "@upclass/shared/rules/geometry.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { Encoder } from "@colyseus/schema";
import { mageMayReach } from "../../src/rooms/mage.ts";
import { packSenseFor } from "../../src/rooms/monster-pack.ts";
import { MonsterBrain, type MonsterHost } from "../../src/rooms/monsters.ts";
import { NEAR, NearMonsters, type NearPlayer } from "../../src/rooms/near-monsters.ts";
import { post, provoke, soldierFor, strike, type Soldier } from "../../src/rooms/soul/guard.mjs";
import { FieldStateNear, PlayerState } from "../../src/rooms/state.ts";

const MAP = HOLLOWWOOD_01;
const DT = 50;

/** แมพจริงหนึ่งห้อง: มอนทุกตัวของแมพ กติกาฝูงของแมพ และผู้เล่นที่เดินตามเส้นเดียวกัน · plain = ปิดทางลัดทุกทาง */
function field(plain: boolean, walkers = 4, map: MapLayout = MAP) {
  const world = compileCollision(map);
  const players = new Map<string, PlayerState>();
  const path = createRng(5);
  const legs = Array.from({ length: walkers }, () => ({ at: { x: 0, y: 0 }, to: { x: 0, y: 0 } }));
  const spot = () => nearestFree(world, 300 + path() * (map.width - 600), 300 + path() * (map.height - 600), 16);
  legs.forEach((leg, i) => {
    leg.at = spot();
    leg.to = spot();
    const p = new PlayerState();
    Object.assign(p, { id: `p${i}`, hp: 400, maxHp: 400, level: 20, ...leg.at });
    players.set(`s${i}`, p);
  });
  // (G6.231) ครึ่งหนึ่งของผู้เล่นมีทหารกระดูกเดินตาม ฟันตัวที่ใกล้สุด และถูกมอนตีจนล้มได้
  const bones = [...players].slice(0, Math.floor(walkers / 2)).map(([sid, state]) => ({
    sid, u: { x: 0, y: 0, hp: 60, max: 60, born: 0, until: Infinity } as Soldier, rt: { state },
  }));
  const host: MonsterHost & { now: number; soldierHurt(): void } = {
    soldierHurt: () => {},
    now: 1000,
    rng: createRng(77),
    collision: world,
    targetablePlayer: (sid) => players.get(sid),
    targetablePlayers: () => players.entries(),
    sessionOfPlayer: (id) => `s${id.slice(1)}`,
    newActionId: () => "a",
    broadcastAction: () => {},
    // โดนครั้งเว้นครั้ง: ท่าต่อเนื่องและการพักหลังพลาดได้เดินทั้งสองทาง
    resolveMonsterAttack: (m, attack) => {
      if (m.attackCount % 2 === 0) attack.landed = true;
      strike(host, m, attack, attack.move.beats[0]!, (area, u) => isInArea(area, u.x, u.y, 12), () => 15);
    },
    soldierFor: (m, p) => soldierFor(host, m, p),
  };
  post(host, bones);
  if (!plain)
    host.playersNear = (at, reach) => [...players].filter(([, p]) => distance(at, p) <= reach + 1);
  const brains = [...farmCrowdPlans(map.id), ...wildCrowdPlans(map.id)].map((p) => new MonsterBrain(p.id, p.def, nearestFree(world, p.home.x, p.home.y, p.def.bodyRadius), host, null));
  const pack = packSenseFor(packRuleFor(map.id)!, map, world, () => brains);
  for (const m of brains) {
    m.pack = pack;
    if (plain) Object.defineProperty(m, "calm", { value: () => false });
  }
  const walk = () => {
    legs.forEach((leg, i) => {
      const d = distance(leg.at, leg.to);
      if (d < 12) leg.to = spot();
      else leg.at = { x: leg.at.x + ((leg.to.x - leg.at.x) / d) * 12, y: leg.at.y + ((leg.to.y - leg.at.y) / d) * 12 };
      Object.assign(players.get(`s${i}`)!, leg.at);
    });
  };
  const fightOn = () => {
    for (const { sid, u, rt } of bones) {
      Object.assign(u, { x: rt.state.x + 60, y: rt.state.y - 40 });
      if (u.hp <= 0 && host.now - u.hurt! > 3000) u.hp = u.max;
      if (u.hp <= 0 || host.now % 500 !== 0) continue;
      let best: MonsterBrain | undefined, near = 90;
      for (const m of brains) if (m.alive && distance(m.state, u) < near) { best = m; near = distance(m.state, u); }
      if (!best) continue;
      provoke(u, best.id, host.now);
      best.onDamaged(rt.state.id, sid, 3, u, 0);
    }
  };
  const tick = () => {
    host.now += DT;
    walk();
    fightOn();
    for (const m of brains) m.update(host, DT / 1000);
  };
  return { host, brains, players, bones, tick };
}
const face = (m: MonsterBrain) => `${m.soldier && `ทหาร ${m.soldier.x} ${m.soldier.hp}`} ${m.id} ${m.state.x} ${m.state.y} ${m.state.facing} ${m.state.mode} ${m.state.hp} ${m.targetSession} ${m.attackCount}`;

/** เดินสองห้องเหมือนกัน ห้องหนึ่งมีทางลัด อีกห้องไม่มี แล้วเทียบมอนทุกตัวทุกรอบ */
function sameEveryTick(map: MapLayout, ms: number, before: (fast: MonsterBrain[]) => void = () => {}) {
  const fast = field(false, 6, map), plain = field(true, 6, map);
  let chased = 0, struck = 0, guarded = 0;
  for (let t = 0; t < ms; t += DT) {
    before(fast.brains);
    for (const f of [fast, plain]) {
      // ตีตัวแรกที่ไล่อยู่เป็นระยะ และฆ่าเป็นบางครั้ง
      if (t % 1500 === 0) {
        const m = f.brains.find((b) => b.targetSession !== null && b.alive);
        if (m) {
          const sid = m.targetSession!;
          m.onDamaged(`p${sid.slice(1)}`, sid, 5, f.players.get(sid)!, 20);
          if (t % 6000 === 0) m.die(f.host.now);
        }
      }
      f.tick();
    }
    for (let i = 0; i < fast.brains.length; i++) assert.equal(face(fast.brains[i]!), face(plain.brains[i]!), `${map.id} เวลา ${t}`);
    chased += fast.brains.filter((m) => m.targetSession !== null).length;
    struck += fast.brains.filter((m) => m.attack !== null).length;
    guarded += fast.brains.filter((m) => m.soldier !== null).length;
    assert.deepEqual(fast.bones.map((b) => b.u.hp), plain.bones.map((b) => b.u.hp), `${map.id} เลือดทหาร เวลา ${t}`);
  }
  return { mobs: fast.brains.length, chased, struck, guarded };
}

test("G18.171 มอนที่มีคนเห็น: ทุกแมพที่มีมอน ทุกตัวตรงกับแบบไม่มีทางลัดทุกรอบ (รวมไล่ ตี เลิกไล่ ตาย เกิดใหม่ สู้ทหารกระดูก)", (t) => {
  // สวิตช์เปิดแมพปิดอยู่ในเทสต์: อ่านผังทุกแมพจาก maps.ts ตรง ๆ
  const layouts = Object.values(MAPS).filter((m): m is MapLayout => typeof m === "object" && m !== null && "props" in m && "spawn" in m);
  const maps = [...new Map(layouts.map((m) => [m.id, m])).values()].filter((m) => packRuleFor(m.id) && farmCrowdPlans(m.id).length + wildCrowdPlans(m.id).length > 0);
  assert.ok(maps.length >= 15 && maps.some((m) => m.id === "sun-ruins-01"), `แมพที่เทียบ ${maps.length}`);
  let fought = 0, guarded = 0;
  for (const map of maps) {
    const r = sameEveryTick(map, map.id === MAP.id ? 60_000 : 15_000);
    if (r.chased > 100 && r.struck > 10) fought++;
    if (r.guarded > 10) guarded++;
    t.diagnostic(`${map.id}: มอน ${r.mobs} ไล่ ${r.chased} ตี ${r.struck} สู้ทหาร ${r.guarded}`);
  }
  assert.ok(fought >= maps.length * 0.8, `แมพที่มีการไล่และตีจริง ${fought}/${maps.length}`);
  assert.ok(guarded >= maps.length * 0.8, `แมพที่มอนสู้ทหารกระดูกจริง ${guarded}/${maps.length}`);
});

test("G6.231 มอนที่สู้ทหารกระดูก เพิ่งโดนทหารตี หรือมีเป้าอยู่ ไม่ถูกพักแม้ไม่มีจอไหนเห็น", () => {
  let hidden = 0;
  const r = sameEveryTick(MAP, 30_000, (brains) => {
    for (const m of brains) {
      const busy = m.soldier !== null || m.targetSession !== null;
      m.watchers = busy ? 0 : 1;
      if (busy) hidden++;
    }
  });
  assert.ok(hidden > 1000 && r.guarded > 500, `ซ่อน ${hidden} สู้ทหาร ${r.guarded}`);
});

test("G18.171 มอนที่ไม่มีใครเห็น: เดินเล่นในเขตบ้านต่อ เขียนตำแหน่งน้อยลงเกิน 8 เท่า · มีคนเห็นเมื่อไรคิดทุกรอบทันที · เกิดใหม่ตรงเวลาเดิม", () => {
  const f = field(false, 0);
  const moves = () => {
    let n = 0;
    const last = new Map(f.brains.map((m) => [m, m.state.x]));
    return { look: () => { for (const m of f.brains) if (last.get(m) !== m.state.x) { n++; last.set(m, m.state.x); } }, count: () => n };
  };
  const run = (ms: number) => {
    const m = moves();
    for (let t = 0; t < ms; t += DT) { f.tick(); m.look(); }
    return m.count();
  };
  const seen = run(30_000);
  for (const m of f.brains) m.watchers = 0;
  run(1000);
  const before = new Map(f.brains.map((m) => [m, { x: m.state.x, y: m.state.y }]));
  const unseen = run(30_000);
  assert.ok(unseen > 0 && unseen * 8 < seen, `มีคนเห็น ${seen} ครั้ง ไม่มีใครเห็น ${unseen} ครั้ง`);
  const moved = f.brains.filter((m) => distance(before.get(m)!, m.state) > 5).length;
  assert.ok(moved > f.brains.length * 0.7, `ยังเดินเล่นอยู่ ${moved}/${f.brains.length}`);
  for (const m of f.brains) assert.ok(distance(m.home, m.state) <= m.def.wanderRadius + 60, `${m.id} อยู่ในเขตบ้าน`);

  const one = f.brains[0]!, life = one.spawnSeq, diedAt = f.host.now;
  one.die(diedAt);
  while (one.spawnSeq === life) { f.tick(); assert.ok(f.host.now < diedAt + one.def.respawnMs + 1000, "ต้องเกิดใหม่"); }
  assert.ok(f.host.now - diedAt <= one.def.respawnMs + DT, `เกิดใหม่หลัง ${f.host.now - diedAt} ms`);

  for (const m of f.brains) m.watchers = 1;
  assert.ok(run(30_000) > seen * 0.7, "มีคนเห็นอีกครั้ง: กลับมาคิดทุกรอบ");
});

test("G18.171 จำนวนจอที่เห็นมอนแต่ละตัวตรงกับมุมมองจริงเสมอ (เดิน กระโดด ออกจากห้อง ต่อใหม่)", () => {
  const state = new FieldStateNear();
  new Encoder(state);
  const f = field(false, 0);
  for (const m of f.brains) state.monsters.set(m.id, m.state);
  const near = new NearMonsters(MAP), rng = createRng(3);
  const people = new Map<string, NearPlayer>();
  const check = (why: string) => {
    for (const m of f.brains) assert.equal(m.watchers ?? 0, [...people.keys()].filter((sid) => near.viewOf(sid)!.has(m.state)).length, `${why}: ${m.id}`);
  };
  for (let i = 0; i < 400; i++) {
    const sid = `s${Math.floor(rng() * 6)}`, roll = rng();
    if (!people.has(sid) || roll < 0.05) {
      people.set(sid, { sessionId: sid, x: rng() * MAP.width, y: rng() * MAP.height, markTargetId: "" });
      near.join(people.get(sid)!, f.brains);
    } else if (roll < 0.1) {
      near.leave(sid);
      people.delete(sid);
    } else people.set(sid, { ...people.get(sid)!, x: rng() * MAP.width });
    for (let k = 0; k < NEAR.everyTicks; k++) near.tick(people.values(), f.brains);
    check(`รอบ ${i}`);
  }
  for (const sid of [...people.keys()]) { near.leave(sid); people.delete(sid); }
  check("ออกครบทุกคน");
});

test("G18.171 ระยะที่ใช้ตัดมอนไกลก่อนลากเส้นสายตา ไม่ตัดตัวที่รูปของเวทโดนได้ ทุกท่า", () => {
  const rng = createRng(11);
  const near = (p: { x: number; y: number }, r: number) => ({ x: p.x + (rng() * 2 - 1) * r, y: p.y + (rng() * 2 - 1) * r });
  const spells = [FIRE_BALL, FLAME_PILLAR, ICE_LANCE, FROST_NOVA, CHAIN_LIGHTNING, THUNDER_SPEAR, EARTH_SPIKE, "mage541.fire.advanced", "mage541.ice.advanced", "mage541.lightning.advanced", "mage541.earth.advanced"];
  for (const id of spells) {
    const spell = trialMageAttack(id, 5)!;
    let hit = 0;
    for (let i = 0; i < 300; i++) {
      const origin = { x: 2000, y: 2000 };
      const mobs = Array.from({ length: 60 }, () => near(origin, 1400));
      const focus = i % 2 ? mobs[0]! : near(origin, 400);
      const all = trialMageTargets(spell, origin, focus, mobs);
      const cut = trialMageTargets(spell, origin, focus, mobs.filter((m) => mageMayReach(spell, origin, focus, m)));
      assert.deepEqual(cut, all, id);
      hit += all.length;
    }
    assert.ok(hit > 0, `${id} ต้องมีตัวที่โดนจริง`);
  }
});
