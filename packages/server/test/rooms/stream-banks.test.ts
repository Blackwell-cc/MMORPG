// (G6.2 แชมป์ 22 ธ.ค. 2026 · เจ้าของรับตัวเลือก ข "ถ้าเรายืนอยู่อีกฝั่งของน้ำ") สไลม์เลิกไล่เมื่อเป้ายืนคนละฝั่งลำธารจริง
// ตัดสินด้วยฝั่งของลำธาร (เส้นกลางน้ำต่อแนว y · สะพาน = ทั้งสองฝั่ง) แล้วเส้นตรงต้องผ่านน้ำด้วย
// เดิมใช้เส้นตรงผ่านน้ำอย่างเดียว: ยืนฝั่งเดียวกันที่โค้งน้ำหรือบนสะพานก็โดนรีเซ็ต (พบ 22 ธ.ค. ก่อนเปิดสวิตช์)
// ตัวเลข 20 วินาทีของช่วงไม่รับดาเมจเป็นค่าทดลองที่เจ้าของรับ · ตัวเลขอื่นในเทสต์เป็นตำแหน่งบนผังจริง
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S } from "@upclass/shared";
import { MEADOW_01, HOLLOWWOOD_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { ARCHER_BASIC } from "@upclass/shared/data/archer.ts";
import { compileCollision, isBlocked, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { currentFieldRoomConfig, isWaterProp, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setPlaytest } from "../../src/playtest.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { MEADOW_STREAM, MEADOW_WATER, acrossStream, segmentHitsRects, streamRuleFor } from "../../src/rooms/monsters.ts";
import { compileStreamBanks } from "../../src/rooms/stream-banks.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { joinReady, makeRoom, newRequestId, sendAndWait, watch, until } from "./helpers.ts";

const services = createMemoryServices();
/** Every drop the room asks for: who gets first claim (top damage). */
const dropClaims: (string | null | undefined)[] = [];
const spawnDrops = services.loot.spawnDrops.bind(services.loot);
services.loot.spawnDrops = (input) => {
  dropClaims.push(input.topDamagePlayerId);
  return spawnDrops(input);
};
let colyseus: ColyseusTestServer;
before(async () => { colyseus = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); setPlaytest(false); await colyseus.cleanup(); });
after(async () => { await colyseus.shutdown(); });

const MEADOW = compileCollision(MEADOW_01);
/** สายตาเหมือนเกมจริง (config.ts meadowSight): น้ำไม่บังลูกศร */
const MEADOW_SIGHT = compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => !isWaterProp(p.id)) });
const B_DEFAULT = { shieldMaxMs: 20_000, giveUpAcrossWater: true };
const LANDS = Math.ceil(WARRIOR_SKILL1.beats[0]!.atMs / 50) * 50;
const SWEEP_EVERY = Math.ceil(WARRIOR_SKILL1.cooldownMs / 50) * 50;
/** สไลม์ยืนริมฝั่งตะวันตก ผู้เล่นยืนริมฝั่งตะวันออก ตรงข้ามกัน (ฉากเดิมใน field-collision) */
const ACROSS_SLIME = { x: 4576, y: 1450 };
const ACROSS_PLAYER = { x: 4786, y: 1450 };
/** ฝั่งเดียวกันที่เส้นตรงตัดโค้งน้ำหรือสะพาน: สามจุดที่ตรวจพบ 22 ธ.ค. (ตำแหน่งสไลม์ตอนตรวจ, ผู้เล่น) */
const SAME_BANK_SPOTS = [
  { name: "ฝั่งตะวันตกใต้สุด", slime: { x: 4039, y: 3932 }, player: { x: 3960, y: 4136 } },
  { name: "ฝั่งตะวันตกตรงโค้งน้ำข้างสะพาน 2", slime: { x: 4445, y: 2058 }, player: { x: 4416, y: 2264 } },
  { name: "ผู้เล่นบนสะพาน 2 สไลม์ที่ตีนสะพานฝั่งตะวันตก", slime: { x: 4390, y: 2432 }, player: { x: 4440, y: 2360 } },
];

/** สะพานจากฝั่งของลำธาร (ช่วง y ที่ไม่มีน้ำ) รวมช่วงที่ติดกัน */
function bridges() {
  const out: { x0: number; x1: number; y0: number; y1: number }[] = [];
  for (const s of MEADOW_STREAM.slabs) {
    if (!s.bridge) continue;
    const last = out.at(-1);
    if (last && last.y1 === s.y0) last.y1 = s.y1;
    else out.push({ x0: s.x0, x1: s.x1, y0: s.y0, y1: s.y1 });
  }
  return out;
}

test("G6.2 ลำธารทุ่งใบอ่อนมีเส้นกลางน้ำเส้นเดียวต่อแนว y ตลอดทั้งแผนที่: ไม่ไหลย้อน ไม่จบกลางแผนที่ ช่วงแห้งมีแค่สะพาน 3 แห่ง", () => {
  const slabs = MEADOW_STREAM.slabs;
  assert.equal(slabs[0]!.y0, 0, "starts at the top edge");
  assert.equal(slabs.at(-1)!.y1, MEADOW_01.height, "ends at the bottom edge: never ends inside the map");
  for (let i = 1; i < slabs.length; i++) assert.equal(slabs[i]!.y0, slabs[i - 1]!.y1, `no hole at y ${slabs[i]!.y0}`);
  const wet = slabs.filter((s) => !s.bridge);
  for (const s of wet) assert.ok(s.x1 - s.x0 >= 100, `water at y ${s.y0} is one stretch ${s.x0}–${s.x1}`);
  for (let i = 1; i < wet.length; i++) {
    const a = wet[i - 1]!, b = wet[i]!;
    if (a.y1 !== b.y0) continue;
    assert.ok(b.x0 <= a.x1 && a.x0 <= b.x1, `rows ${a.y0} and ${b.y0} overlap: the centre line never jumps`);
  }
  assert.deepEqual(bridges().map((b) => [b.y0, b.y1]), [[784, 944], [2224, 2384], [3520, 3680]], "the only dry rows are the three bridges");
  for (const b of bridges()) {
    const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
    assert.equal(MEADOW_STREAM.bankOf(mid), "both", "standing on a bridge counts as both banks");
    assert.equal(isBlocked(MEADOW, mid.x, mid.y, PLAYER.bodyRadius), false, "a player can stand on the bridge");
  }
  // A stream that doubles back (two separate stretches in one row) cannot be built: tests fail at once if the map changes that way.
  const split = { rects: [{ x0: 0, y0: 0, x1: 10, y1: 16 }, { x0: 20, y0: 0, x1: 30, y1: 16 }] } as unknown as CollisionWorld;
  assert.throws(() => compileStreamBanks(split), /two stretches/);
  // A stream that ends inside a map: beyond its ends both banks join, so nobody there is "across".
  const short = compileStreamBanks({ rects: [{ x0: 100, y0: 100, x1: 140, y1: 200 }] } as unknown as CollisionWorld);
  assert.equal(short.bankOf({ x: 0, y: 50 }), "both");
  assert.equal(short.bankOf({ x: 0, y: 150 }), "west");
  assert.equal(short.bankOf({ x: 300, y: 150 }), "east");
  assert.equal(short.bankOf({ x: 300, y: 250 }), "both");
});

test("G6.2 กติกาฝั่ง: สามจุดฝั่งเดียวกันไม่นับข้ามน้ำ · ยืนคนละฝั่งตรงข้ามกันนับ · บนสะพานไม่นับ", () => {
  for (const s of SAME_BANK_SPOTS) {
    assert.equal(segmentHitsRects(MEADOW_WATER, s.slime, s.player), true, `${s.name}: the straight line does touch water`);
    assert.equal(acrossStream(MEADOW_STREAM, s.slime, s.player), false, s.name);
    assert.equal(acrossStream(MEADOW_STREAM, s.player, s.slime), false, s.name);
  }
  assert.equal(acrossStream(MEADOW_STREAM, ACROSS_SLIME, ACROSS_PLAYER), true, "west bank vs east bank across the water");
  assert.equal(acrossStream(MEADOW_STREAM, ACROSS_PLAYER, ACROSS_SLIME), true);
  for (const b of bridges()) {
    const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
    for (const bank of [{ x: b.x0 - 150, y: b.y0 - 60 }, { x: b.x1 + 150, y: b.y1 + 60 }]) assert.equal(acrossStream(MEADOW_STREAM, bank, mid), false);
  }
});

test("G6.2 ใช้เฉพาะแผนที่ที่มีลำธาร: ทุ่งใบอ่อนได้ ข และลำธาร · แผนที่อื่นปิดทั้งคู่ (เหมือนก่อนเปิด) · ค่าเริ่มของเกมเปิด ข เต็มชุด 20 วินาที", () => {
  assert.deepEqual(currentFieldRoomConfig().slimeGiveUpReset, B_DEFAULT);
  assert.deepEqual(streamRuleFor(MEADOW_01.id, B_DEFAULT), { giveUp: B_DEFAULT, stream: MEADOW_STREAM });
  for (const id of [HOLLOWWOOD_01.id, "windmill-bluff", "town"]) assert.deepEqual(streamRuleFor(id, B_DEFAULT), { giveUp: null, stream: undefined }, id);
});

async function warriorScene(key: string, slime: Point, player: Point) {
  const { room } = await makeRoom(colyseus, { slimes: [slime], spawn: player, collision: MEADOW });
  const a = await joinReady(colyseus, room, key, "A");
  const me = room.state.players.get(a.sessionId)!;
  const brain = room.monster("slime-1")!;
  assert.deepEqual(brain.giveUpReset, B_DEFAULT, "the meadow room uses the game default (option B on)");
  assert.equal(brain.stream, MEADOW_STREAM);
  const sweep = () => sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: brain.state.x, aimY: brain.state.y });
  return { room, a, me, brain, slime: brain.state, sweep };
}

for (const spot of SAME_BANK_SPOTS) {
  test(`G6.2 ห้องจริง ข เปิด · ${spot.name}: ตีฝั่งเดียวกันแล้วยืนจุดที่เส้นตรงแตะน้ำ สไลม์ไม่รีเซ็ต`, async (t) => {
    const near = { x: spot.slime.x + (spot.player.x - spot.slime.x) * 0.35, y: spot.slime.y + (spot.player.y - spot.slime.y) * 0.35 };
    const s = await warriorScene(`key-g62-spot-${spot.slime.x}`, spot.slime, near);
    await s.sweep();
    s.room.advance(LANDS);
    const hp = s.slime.hp;
    assert.ok(hp < SLIME_LEAF.maxHp, "the first sweep lands on the same bank");
    s.me.x = spot.player.x;
    s.me.y = spot.player.y;
    for (let ms = 0; ms < 1500; ms += 50) {
      s.room.advance(50);
      assert.equal(s.slime.hp, hp, `no reset at +${ms + 50} ms (slime ${s.slime.x.toFixed(0)},${s.slime.y.toFixed(0)})`);
      assert.equal(s.brain.damageBy.size, 1, "the attacker is still on the list");
    }
    t.diagnostic(`slime ends at (${s.slime.x.toFixed(0)}, ${s.slime.y.toFixed(0)}) mode ${s.slime.mode}, HP ${s.slime.hp}`);
  });
}

for (const [index, b] of bridges().entries()) {
  for (const side of ["west", "east"] as const) {
    test(`G6.2 ห้องจริง ข เปิด · สะพาน ${index + 1} ผู้เล่นยืนกลางสะพาน สไลม์จากฝั่ง${side === "west" ? "ตะวันตก" : "ตะวันออก"} เดินขึ้นสะพานมาตีถึง ไม่รีเซ็ต`, async (t) => {
      const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
      const dir = side === "west" ? -1 : 1;
      const home = nearestFree(MEADOW, mid.x + dir * ((b.x1 - b.x0) / 2 + 140), mid.y, SLIME_LEAF.bodyRadius);
      assert.equal(MEADOW_STREAM.bankOf(home), side);
      const start = nearestFree(MEADOW, home.x - dir * 70, home.y, PLAYER.bodyRadius);
      const s = await warriorScene(`key-g62-bridge-${index}-${side}`, home, start);
      await s.sweep();
      s.room.advance(LANDS);
      const hp = s.slime.hp;
      assert.ok(hp < SLIME_LEAF.maxHp, "the sweep lands");
      s.me.x = mid.x;
      s.me.y = mid.y;
      let ms = 0;
      while (s.me.hp === s.me.maxHp && ms < 8000) {
        s.room.advance(50);
        ms += 50;
        assert.equal(s.slime.hp, hp, `no reset at +${ms} ms (slime ${s.slime.x.toFixed(0)},${s.slime.y.toFixed(0)})`);
        s.me.x = mid.x;
        s.me.y = mid.y;
      }
      t.diagnostic(`bridge ${index + 1} from ${side}: hit after ${ms} ms, slime at (${s.slime.x.toFixed(0)}, ${s.slime.y.toFixed(0)}) bank ${MEADOW_STREAM.bankOf(s.slime)}`);
      assert.ok(s.me.hp < s.me.maxHp, `the slime walks onto the bridge and hits the player (slime at ${s.slime.x.toFixed(0)},${s.slime.y.toFixed(0)})`);
      assert.equal(s.brain.damageBy.size, 1);
    });
  }
}

test("G6.2 ห้องจริง ข เปิด · Archer ยิงข้ามลำธาร 20 ดอก: ฆ่าไม่ได้ ไม่ได้ EXP ไม่มีของตก (รีเซ็ตเหมือนดาบ)", async (t) => {
  setPlaytest(true);
  const { room } = await makeRoom(colyseus, { slimes: [ACROSS_SLIME], spawn: ACROSS_PLAYER, collision: MEADOW, sight: MEADOW_SIGHT });
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: "key-g62-archer", name: "Bow", archerTrial: true })) as SdkRoom;
  const p = watch(sdk);
  await (sdk as any).waitForInitialState();
  const me = room.state.players.get(p.sessionId)!;
  assert.equal(me.archerTrial, true);
  const brain = room.monster("slime-1")!;
  const dealt: number[] = [];
  const onDamaged = brain.onDamaged.bind(brain);
  brain.onDamaged = (playerId, sessionId, d, from, push) => { dealt.push(d); onDamaged(playerId, sessionId, d, from, push); };
  const claims = dropClaims.length;
  const exp0 = me.exp;
  for (let i = 0; i < 20 && brain.state.hp > 0; i++) {
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("arrow"), kind: "basic", aimX: brain.state.x, aimY: brain.state.y, targetId: "slime-1" });
    room.advance(ARCHER_BASIC.durationMs + 50);
    assert.ok(MEADOW_STREAM.bankOf(brain.state) === "west" && MEADOW_STREAM.bankOf(me) === "east", "still on opposite banks");
  }
  const landed = dealt.filter((d) => d > 0);
  const total = landed.reduce((a, b) => a + b, 0);
  t.diagnostic(`arrows landed ${landed.length}, damage ${total}, slime HP ${brain.state.hp}, EXP +${me.exp - exp0}`);
  assert.ok(total >= SLIME_LEAF.maxHp, `enough damage to kill twice over without the rule (${total})`);
  assert.ok(brain.state.hp > 0, "not killed");
  assert.equal(me.exp, exp0, "no EXP");
  assert.equal(dropClaims.length, claims, "no drop");
  assert.equal(brain.damageBy.size, 0, "the abandoned round leaves nobody on the list");
});

test("G6.2 ห้องจริง ข เปิด · ตีข้ามน้ำแล้วรอบนั้นทิ้ง ผู้เล่นคนที่สองฝั่งเดียวกับสไลม์ตีต่อจนตาย: คนที่สองได้ EXP และของ คนข้ามน้ำไม่ได้อะไร", async (t) => {
  const { room } = await makeRoom(colyseus, { slimes: [ACROSS_SLIME], spawn: ACROSS_PLAYER, collision: MEADOW });
  const a = await joinReady(colyseus, room, "key-g62-across", "Across");
  const b = await joinReady(colyseus, room, "key-g62-bank", "Bank");
  const A = room.state.players.get(a.sessionId)!, B = room.state.players.get(b.sessionId)!;
  const runtimes = (room as unknown as { runtimes: Map<string, { playerId: string }> }).runtimes;
  const bId = runtimes.get(b.sessionId)!.playerId;
  const brain = room.monster("slime-1")!;
  const slime = brain.state;
  const bankSpot = () => {
    const at = nearestFree(MEADOW, slime.x - 110, slime.y, PLAYER.bodyRadius);
    B.x = at.x;
    B.y = at.y;
  };
  bankSpot();
  assert.equal(MEADOW_STREAM.bankOf(B), "west");
  const sweep = (who: typeof a) => sendAndWait(room, who, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: slime.x, aimY: slime.y });
  const expA = A.exp, expB = B.exp, claims = dropClaims.length;

  // A hits from across the water: the slime gives up, refills and forgets A.
  await sweep(a);
  room.advance(LANDS);
  room.advance(100);
  assert.equal(slime.hp, SLIME_LEAF.maxHp, "refilled");
  assert.equal(brain.damageBy.size, 0, "A's round is abandoned");

  // B on the slime's own bank keeps fighting it to the end.
  let swings = 0;
  while (slime.hp > 0 && swings < 12) {
    bankSpot();
    await sweep(b);
    swings++;
    room.advance(LANDS);
    if (slime.hp > 0) room.advance(SWEEP_EVERY - LANDS);
  }
  await until(() => B.exp !== expB || slime.hp > 0, "B's reward");
  t.diagnostic(`B killed it in ${swings} sweeps · A EXP +${A.exp - expA} · B EXP +${B.exp - expB} · drop claims ${JSON.stringify(dropClaims.slice(claims))}`);
  assert.ok(slime.hp <= 0, "B kills it");
  assert.ok(B.exp > expB, "B gets the EXP");
  assert.equal(A.exp, expA, "A gets nothing for the abandoned round");
  assert.ok(dropClaims.slice(claims).every((id) => id === bId), "any drop goes to B");
});

for (const [index, b] of bridges().entries()) {
  test(`G6.2 ห้องจริง ข เปิด · สะพาน ${index + 1} ยืนคนละฝั่งที่สองปลายสะพาน (เส้นตรงผ่านสะพานไม่แตะน้ำ): Archer ยิง สไลม์ไม่รีเซ็ต เดินข้ามสะพานมาตีถึง`, async (t) => {
    setPlaytest(true);
    const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 };
    const home = nearestFree(MEADOW, b.x0 - 120, mid.y, SLIME_LEAF.bodyRadius);
    const spot = nearestFree(MEADOW, b.x1 + 120, mid.y, PLAYER.bodyRadius);
    assert.equal(MEADOW_STREAM.bankOf(home), "west");
    assert.equal(MEADOW_STREAM.bankOf(spot), "east");
    assert.equal(segmentHitsRects(MEADOW_WATER, home, spot), false, "the straight line runs over the bridge, not the water");
    const { room } = await makeRoom(colyseus, { slimes: [home], spawn: spot, collision: MEADOW, sight: MEADOW_SIGHT });
    const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: `key-g62-ends-${index}`, name: "Bow", archerTrial: true })) as SdkRoom;
    const p = watch(sdk);
    await (sdk as any).waitForInitialState();
    const me = room.state.players.get(p.sessionId)!;
    const brain = room.monster("slime-1")!;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("arrow"), kind: "basic", aimX: brain.state.x, aimY: brain.state.y, targetId: "slime-1" });
    room.advance(ARCHER_BASIC.durationMs + 50);
    const hp = brain.state.hp;
    assert.ok(hp < SLIME_LEAF.maxHp, "the arrow lands");
    let ms = 0;
    while (me.hp === me.maxHp && ms < 8000) {
      room.advance(50);
      ms += 50;
      assert.equal(brain.state.hp, hp, `no reset at +${ms} ms (slime ${brain.state.x.toFixed(0)},${brain.state.y.toFixed(0)})`);
      me.x = spot.x;
      me.y = spot.y;
    }
    t.diagnostic(`bridge ${index + 1} ends: hit after ${ms} ms, slime at (${brain.state.x.toFixed(0)}, ${brain.state.y.toFixed(0)}) bank ${MEADOW_STREAM.bankOf(brain.state)}`);
    assert.ok(me.hp < me.maxHp, "the slime crosses the bridge and hits the archer: no free hits from the far end");
  });
}
