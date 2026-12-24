// (G6.82 แชมป์ 23 ธ.ค.) มอนอยู่ในระยะเริ่มท่าแล้วไม่นับว่า "ไล่ไม่คืบ" จึงไม่เลิกไล่และไม่เติมเลือดกลางไฟต์ · เจ้าของไฟล์: แชมป์
//
// ที่มาจากรอบเล่นในเบราว์เซอร์ (r2 archer/mage): Archer ยืนยิงปูหิน band-m17 ห่าง ~53 px ปูไม่ขยับหลายวินาที แล้วเลือดเต็ม + โล่เต็ม ไม่ได้ EXP
// สาเหตุ: ปูท่าชนระยะเริ่ม 88 ไล่ไปหยุดที่ 0.6 × 88 = 52.8 · ถึงแล้วแต่ระยะคลาดเศษทศนิยม (~1e-14 px) จึงยังอยู่ในทางไล่
// ก้าวที่คาด ~1e-14 เดินได้ 0 · ช่วงรอคูลดาวน์ระหว่างท่ารวมกันครบ 1.2 วินาที → นับว่าติด → giveUpChase → ตัวเลือก ข เติมเลือด
// ไม่มีของกีดขวางที่จุดนั้น (ต้นไอริสที่ 4180,2672 ไม่ชนตัวปู) · ตีข้ามน้ำและไปไม่ถึงจริง (นอกระยะท่า) ยังเติมเลือดตามเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { farmCrowdPlans, FARM_CROWD } from "@upclass/shared/data/farm-crowd.ts";
import type { MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { emptyCollisionWorld, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { currentFieldRoomConfig, type GiveUpReset } from "../../src/rooms/config.ts";
import { MEADOW_STREAM, MonsterBrain, acrossStream, streamRuleFor, type MonsterHost } from "../../src/rooms/monsters.ts";

type Pt = { x: number; y: number };
const TICK_MS = 50;

/** ปูหิน band-m17 ของทุ่งใบอ่อน (บ้าน 4130,2770) ตามที่เจอในรอบเล่น
 *  (G6.92) จุดเควสย้ายเข้ากลุ่มปูแล้ว: ใช้ค่ามอนตัวจริง แต่บ้านคงไว้ที่จุดของรอบเล่น ให้ผู้เล่นยืนที่เดิมได้ */
const CRAB_PLAN = meadowCrowdPlans().find((p) => p.id === "band-m17")!;
const CRAB = CRAB_PLAN && { ...CRAB_PLAN, home: { x: 4130, y: 2770 } };

interface Run {
  /** โหมดทุกครั้งที่เปลี่ยน [เวลา, โหมด] */
  modes: [number, string][];
  /** ท่าที่โดนผู้เล่น (ห้องตัดสิน) */
  hits: number;
  /** HP ของมอนก่อนและหลังทุกครั้งที่ HP เพิ่ม (เติมเลือด) */
  refills: { at: number; from: number; to: number }[];
  brain: MonsterBrain;
}

/**
 * ผู้เล่นยืนนิ่งที่ me (เหมือน Archer/Mage ที่ยืนยิง) · มอนเริ่มที่ at และถูกตีทุก hitEveryMs (ดาเมจ 1 ไม่ดันถอย)
 * ใช้สมองมอนตัวจริงกับโลกชน world · ห้องปลอมตัดสินว่าท่าของมอนโดนทุกครั้ง
 */
function standAndShoot(opts: { def: MonsterTypeDef; home: Pt; at: Pt; me: Pt; world: CollisionWorld; giveUp: GiveUpReset | null; stream?: typeof MEADOW_STREAM; ms?: number; hitEveryMs?: number; damage?: number }): Run {
  let now = 0;
  const player = { x: opts.me.x, y: opts.me.y, hp: 1_000_000 } as never;
  const run: Run = { modes: [], hits: 0, refills: [], brain: undefined as never };
  const host: MonsterHost = {
    get now() { return now; },
    rng: createRng(7),
    collision: opts.world,
    targetablePlayer: (sid) => (sid === "s1" ? player : undefined),
    targetablePlayers: () => [["s1", player]],
    sessionOfPlayer: () => "s1",
    newActionId: () => `a${now}`,
    broadcastAction: () => {},
    resolveMonsterAttack: (_m, attack) => {
      attack.landed = true;
      run.hits += 1;
    },
  };
  const b = new MonsterBrain("m", opts.def, opts.home, host, opts.giveUp, opts.stream);
  run.brain = b;
  b.state.x = opts.at.x;
  b.state.y = opts.at.y;
  const hitEvery = opts.hitEveryMs ?? 900;
  const damage = opts.damage ?? 1;
  const hit = () => {
    if (b.shielded) return;
    b.state.hp = Math.max(1, b.state.hp - damage);
    b.onDamaged("p1", "s1", damage, opts.me, 0);
  };
  hit();
  let last = "";
  for (let t = 0; t <= (opts.ms ?? 12_000); t += TICK_MS) {
    now = t;
    if (t > 0 && t % hitEvery === 0) hit();
    const hp0 = b.state.hp;
    b.update(host, TICK_MS / 1000);
    if (b.state.hp > hp0) run.refills.push({ at: t, from: hp0, to: b.state.hp });
    if (b.state.mode !== last) run.modes.push([t, (last = b.state.mode)]);
  }
  return run;
}

const meadow = () => {
  const cfg = currentFieldRoomConfig();
  const rule = streamRuleFor(MEADOW_01.id, cfg.slimeGiveUpReset);
  return { world: cfg.collision, giveUp: rule.giveUp, stream: rule.stream };
};
const gaveUp = (r: Run) => r.modes.some(([, m]) => m === "wander");

test("G6.82 ผังจริง: ตำแหน่งจากรอบเล่น Archer (s35 s79) และ Mage (s60) ปูยืนตีผู้เล่นที่ห่าง ~53 px ได้ ไม่ติดของ ไม่เลิกไล่ ไม่เติมเลือด 20 วินาที", () => {
  assert.ok(CRAB, "มีปู band-m17");
  const step = CRAB.def.attackCycle[0]!;
  assert.equal(step.triggerRange, 88, "ปูหินท่าชนระยะเริ่ม 88 (ไล่ไปหยุดที่ 52.8)");
  const m = meadow();
  assert.ok(m.giveUp, "ทุ่งใบอ่อนเปิดตัวเลือก ข (เลิกไล่ = เลือดเต็ม)");
  for (const [name, me, at] of [
    ["archer s35", { x: 4209, y: 2670 }, { x: 4177, y: 2712 }],
    ["archer s79", { x: 4150, y: 2676 }, { x: 4147, y: 2729 }],
    ["mage s60", { x: 4229, y: 2571 }, { x: 4220, y: 2623 }],
  ] as const) {
    // ที่จุดนี้ไม่มีของกีดขวางและอยู่ฝั่งเดียวกันของลำธาร: ปูไปถึงตัวผู้เล่นได้จริง
    assert.equal(isBlocked(m.world, at.x, at.y, CRAB.def.bodyRadius), false, `${name}: ตัวปูไม่อยู่ในของ`);
    assert.equal(acrossStream(MEADOW_STREAM, at, me), false, `${name}: ไม่ข้ามน้ำ`);
    const r = standAndShoot({ def: CRAB.def, home: CRAB.home, at, me, ...m, ms: 20_000 });
    assert.deepEqual(r.refills, [], `${name}: ไม่เติมเลือดกลางไฟต์ ${JSON.stringify(r.modes)}`);
    assert.equal(gaveUp(r), false, `${name}: ไม่เลิกไล่ ${JSON.stringify(r.modes)}`);
    assert.ok(r.hits >= 8, `${name}: ปูตีผู้เล่นต่อเนื่อง (${r.hits} ครั้งใน 20 วินาที)`);
  }
});

test("G6.82 ปูไล่จากบ้านมาหาผู้เล่นที่ยืนนิ่ง: หยุดที่ระยะท่าแล้วยืนตีจนตาย ไม่เติมเลือดสักครั้ง (ทุก 1 วินาทีโดน 6 = ตายใน ~36 วินาที)", () => {
  const m = meadow();
  const me = { x: 4209, y: 2670 };
  const r = standAndShoot({ def: CRAB.def, home: CRAB.home, at: CRAB.home, me, ...m, ms: 40_000, hitEveryMs: 1000, damage: 6 });
  assert.deepEqual(r.refills, []);
  assert.equal(gaveUp(r), false, JSON.stringify(r.modes));
  assert.ok(r.brain.state.hp <= 6, `เลือดลดต่อเนื่องจนเกือบหมด (เหลือ ${r.brain.state.hp})`);
});

/** จุดตีข้ามลำธารของทุ่ง (y 3100: ฝั่งตะวันตกถึง 4348 น้ำถึง 4448) · ปูริมน้ำฝั่งตะวันตก ผู้เล่นฝั่งตะวันออก ห่าง 140 */
const WEST_BANK = { x: 4322, y: 3100 };
const EAST_BANK = { x: 4470, y: 3100 };

test("G6.82 ยังเหมือนเดิม: ตีข้ามน้ำ (ตัวเลือก ข เต็มชุด) ปูเลิกไล่ทันที เลือดเต็ม", () => {
  const m = meadow();
  assert.equal(acrossStream(MEADOW_STREAM, WEST_BANK, EAST_BANK), true, "สองจุดอยู่คนละฝั่งน้ำ");
  const r = standAndShoot({ def: CRAB.def, home: WEST_BANK, at: WEST_BANK, me: EAST_BANK, ...m, ms: 3000, damage: 30 });
  assert.ok(r.refills.length > 0, `เติมเลือด ${JSON.stringify(r.modes)}`);
  assert.equal(r.refills[0]!.to, CRAB.def.maxHp);
  assert.equal(gaveUp(r), true);
  assert.equal(r.hits, 0, "ตีข้ามน้ำไม่ได้");
});

test("G6.82 ยังเหมือนเดิม: ไปไม่ถึงจริง (น้ำกั้น ปิดกติกาข้ามน้ำ ไว้เหลือแค่กติกาไล่ไม่คืบ) นอกระยะท่า → ติด 1.2 วินาทีแล้วเลิกไล่ เลือดเต็ม", () => {
  const m = meadow();
  const giveUp: GiveUpReset = { ...m.giveUp!, giveUpAcrossWater: false };
  const r = standAndShoot({ def: CRAB.def, home: WEST_BANK, at: WEST_BANK, me: EAST_BANK, world: m.world, giveUp, stream: m.stream, ms: 5000, damage: 30 });
  assert.ok(r.refills.length > 0, `เติมเลือด ${JSON.stringify(r.modes)}`);
  assert.equal(r.refills[0]!.to, CRAB.def.maxHp);
  // ช่วงไล่นับตั้งแต่ติ๊กแรก (t = 0 ได้ 50 ms) จึงครบ 1.2 วินาทีที่ติ๊ก 1150
  assert.ok(r.refills[0]!.at >= 1100, `ติดครบ 1.2 วินาทีก่อน (เลิกที่ ${r.refills[0]!.at} ms)`);
  assert.equal(r.hits, 0);
  assert.ok(Math.hypot(r.brain.state.x - EAST_BANK.x, r.brain.state.y - EAST_BANK.y) > CRAB.def.attackCycle[0]!.triggerRange, "ยังอยู่นอกระยะท่าตอนเลิก");
});

/** มอนแมพฟาร์มที่ระยะเริ่มท่าสั้นสุดและยาวสุด (ทุกแมพใน FARM_CROWD) */
function farmExtremes() {
  const all: { map: string; def: MonsterTypeDef; home: Pt; range: number }[] = [];
  for (const map of Object.keys(FARM_CROWD)) for (const p of farmCrowdPlans(map)) for (const s of p.def.attackCycle) all.push({ map, def: p.def, home: p.home, range: s.triggerRange });
  all.sort((a, b) => a.range - b.range);
  return { short: all[0]!, long: all[all.length - 1]! };
}

test("G6.82 แมพฟาร์ม: มอนระยะท่าสั้นสุดและยาวสุด ไล่มาหาผู้เล่นที่ยืนนิ่ง หยุดในระยะท่าแล้วยืนตี 20 วินาที ไม่เลิกไล่", () => {
  const { short, long } = farmExtremes();
  assert.ok(short.range < 100 && long.range > 250, `สั้น ${short.range} ยาว ${long.range}`);
  for (const [name, m] of [["สั้น", short], ["ยาว", long]] as const) {
    for (const angle of [0.3, 1.1, 2.0, 3.5, 4.4, 5.6]) {
      // ที่โล่ง: ให้เหลือแต่เรื่องระยะ (ทิศเฉียงทำให้ระยะหยุดคลาดเศษทศนิยมแบบเดียวกับปู)
      const world = emptyCollisionWorld(4000, 4000);
      const me = { x: 2000, y: 2000 };
      const start = { x: me.x + Math.cos(angle) * m.range * 1.5, y: me.y + Math.sin(angle) * m.range * 1.5 };
      const r = standAndShoot({ def: m.def, home: start, at: start, me, world, giveUp: null, ms: 20_000 });
      assert.equal(gaveUp(r), false, `${name} ${m.def.typeId} (${m.map} ระยะ ${m.range}) มุม ${angle}: ${JSON.stringify(r.modes.slice(0, 8))}`);
      assert.ok(r.hits >= 3, `${name} ${m.def.typeId} มุม ${angle}: ตีผู้เล่นต่อเนื่อง (${r.hits})`);
    }
  }
});
