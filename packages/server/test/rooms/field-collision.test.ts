// ทดสอบการชนของแมพในห้อง: ผู้เล่นเดินชนแล้วหยุดหรือไถล มอนไม่จบในของกีดขวาง จุดเกิดไม่ทับของ ข้ามสะพาน · เจ้าของไฟล์: ลูกทีม ก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./boot-free-port.ts";
import { C2S, ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { MEADOW_V64_CROSSINGS } from "@upclass/shared/data/meadow-v64.generated.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";

/** (G6.3 แชมป์ 15 ธ.ค. แก้ตั้งใจ) ห้องจริงมีมอนทุ่งใบอ่อนอีก 15 ตัว (ตรวจใน test/youngleaf) · เทสต์ในไฟล์นี้ตรวจเฉพาะสไลม์ */
const isSlime = (id: string) => id.startsWith("slime-");
import { WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { compileCollision, isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig, type GiveUpReset, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import {
  HOME_WATER_CLEARANCE,
  HUNT_ZONE,
  MEADOW_WATER,
  distanceToObstacles,
  segmentHitsRects,
  layoutSpawns,
  minHomeDistance,
  moveBodyNoSink,
} from "../../src/rooms/monsters.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

/** ดาเมจดาบกวาดหนึ่งครั้ง (ตัวสุ่มคงที่ ไม่ติดคริติคอล) */
const SWEEP = WARRIOR_SKILL1.beats[0]!.damage;

let colyseus: ColyseusTestServer;

before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const MEADOW = compileCollision(MEADOW_01);
/** ยอมให้ซ้อนได้ไม่เกินเศษทศนิยมจากการคำนวณ */
const EPS = 0.01;
const overlaps = (w: CollisionWorld, x: number, y: number, r: number) => isBlocked(w, x, y, r - EPS);

/** โลกทดสอบ: ต้นไม้ 1 ต้นที่ (1100, 800) รัศมี 30 และกำแพงบางแนวตั้งที่ x 1300–1320 */
const TREE_AND_WALL: CollisionWorld = {
  width: 2400,
  height: 1600,
  circles: [{ x: 1100, y: 800, r: 30 }],
  rects: [{ x0: 1300, y0: 600, x1: 1320, y1: 1000 }],
};

function walk(room: FieldRoom, p: TestPlayer, seq: number, moveX: number, moveY: number) {
  return sendAndWait(room, p, C2S.input, { seq, moveX, moveY });
}

test("ผู้เล่นเดินชนต้นไม้ตรง ๆ แล้วหยุดที่ขอบ ชนเฉียงแล้วไถลผ่าน ชนกำแพงเฉียงแล้วไถลตามกำแพง", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 }, collision: TREE_AND_WALL });
  const a = await join(colyseus, room, "key-collide-01", "A");
  const me = room.state.players.get(a.sessionId)!;
  const R = PLAYER.bodyRadius;

  // ตรงเข้าหากลางต้นไม้: หยุดที่ 1100 − 30 − 16 ไม่ไถล
  await walk(room, a, 1, 1, 0);
  room.advance(1000);
  assert.ok(Math.abs(me.x - (1100 - 30 - R)) < 0.01, `หยุดหน้าต้นไม้ x=${me.x}`);
  assert.equal(me.y, 800);
  await walk(room, a, 2, 0, 0);

  // เยื้องจากแนวกลางเล็กน้อย: ไถลอ้อมต้นไม้ไปได้ แล้วหยุดที่กำแพง ไม่ซ้อนของตลอดทาง
  me.x = 1000;
  me.y = 788;
  await walk(room, a, 3, 1, 0);
  for (let t = 0; t < 2000; t += 50) {
    room.advance(50);
    assert.ok(!overlaps(TREE_AND_WALL, me.x, me.y, R), `ไม่ซ้อนของ (${me.x.toFixed(1)}, ${me.y.toFixed(1)})`);
  }
  assert.ok(me.y < 788, `ไถลขึ้นอ้อมต้นไม้ y=${me.y.toFixed(1)}`);
  assert.ok(Math.abs(me.x - (1300 - R)) < 0.01, `ผ่านต้นไม้ไปหยุดที่กำแพง x=${me.x}`);

  // เดินเฉียงเข้ากำแพง: ไม่ทะลุ แต่ไถลลงตามกำแพงด้วยความเร็วส่วนที่ขนานกำแพง
  const y0 = me.y;
  await walk(room, a, 4, 1, 1);
  room.advance(500);
  assert.ok(Math.abs(me.x - (1300 - R)) < 0.01, `ยังอยู่หน้ากำแพง x=${me.x}`);
  const slid = me.y - y0;
  assert.ok(Math.abs(slid - (PLAYER.walkSpeed / Math.SQRT2) * 0.5) < 1, `ไถลลง ${slid.toFixed(1)} พิกเซล`);
  await walk(room, a, 5, 0, 0);

  // เครื่องผู้เล่นได้ตำแหน่งเดียวกับเซิร์ฟเวอร์ (ส่งทางเน็ตเป็นทศนิยม 32 บิต จึงต่างได้ในหลักทศนิยมเล็ก ๆ)
  const near = () => {
    const seen = a.state.players.get(a.sessionId);
    return seen !== undefined && Math.abs(seen.x - me.x) < 0.01 && Math.abs(seen.y - me.y) < 0.01;
  };
  const deadline = Date.now() + 2000;
  while (Date.now() < deadline && !near()) await new Promise((r) => setTimeout(r, 10));
  assert.ok(near(), "เครื่องผู้เล่นเห็นตำแหน่งที่ไถลแล้วตรงกับเซิร์ฟเวอร์");
});

test("สไลม์ถูกดาบกวาดดันไปทางต้นไม้ หยุดที่ขอบต้นไม้ ไม่จมเข้าไป", async () => {
  const world: CollisionWorld = { width: 2400, height: 1600, circles: [{ x: 1150, y: 800, r: 30 }], rects: [] };
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1095, y: 800 }], spawn: { x: 1000, y: 800 }, collision: world });
  const a = await joinReady(colyseus, room, "key-collide-push", "A");
  const slime = room.monster("slime-1")!.state;
  const r = SLIME_LEAF.bodyRadius;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: 1200, aimY: 800 });
  room.advance(300);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "โดนดาบกวาด (ดันถอย 76)");
  let maxX = slime.x;
  for (let t = 0; t < 500; t += 50) {
    room.advance(50);
    maxX = Math.max(maxX, slime.x);
    assert.ok(!overlaps(world, slime.x, slime.y, r), `ไม่ซ้อนต้นไม้ (${slime.x.toFixed(1)}, ${slime.y.toFixed(1)})`);
  }
  assert.ok(maxX <= 1150 - 30 - r + EPS, `ถอยได้ไม่เกินขอบต้นไม้ x สูงสุด ${maxX.toFixed(2)}`);
});

/**
 * ช่องที่ผู้เล่นเดินถึงจากจุดเกิดบนผังจริง (ตาราง 16 พิกเซล เดิน 4 ทิศ) ในกรอบเขตล่าขยายออก 300
 * ใช้ตรวจว่าบ้านสไลม์ไม่ได้อยู่ในที่ปิดล้อม
 */
function reachableFromSpawn(): (x: number, y: number) => boolean {
  const R = PLAYER.bodyRadius;
  const G = 16;
  const x0 = HUNT_ZONE.x0 - 300;
  const y0 = HUNT_ZONE.y0 - 300;
  const cols = Math.ceil((HUNT_ZONE.x1 + 300 - x0) / G);
  const rows = Math.ceil((HUNT_ZONE.y1 + 300 - y0) / G);
  const seen = new Uint8Array(cols * rows);
  const free = (c: number, r: number) => !isBlocked(MEADOW, x0 + c * G, y0 + r * G, R);
  const sc = Math.round((MEADOW_01.spawn.x - x0) / G);
  const sr = Math.round((MEADOW_01.spawn.y - y0) / G);
  const queue = [sc + sr * cols];
  seen[queue[0]!] = 1;
  while (queue.length) {
    const i = queue.pop()!;
    const c = i % cols;
    const r = (i - c) / cols;
    for (const [nc, nr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]] as const) {
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nc + nr * cols;
      if (seen[j] || !free(nc, nr)) continue;
      seen[j] = 1;
      queue.push(j);
    }
  }
  return (x, y) => {
    for (let dc = -2; dc <= 2; dc++)
      for (let dr = -2; dr <= 2; dr++) {
        const c = Math.round((x - x0) / G) + dc;
        const r = Math.round((y - y0) / G) + dr;
        if (c >= 0 && r >= 0 && c < cols && r < rows && seen[c + r * cols]) return true;
      }
    return false;
  };
}

test("ผังแมพจริง: บ้านสไลม์ 9 ตัวอยู่ในเขตล่ากลางแมพ ห่างจุดเกิด เดินถึงได้ และสุ่มด้วยตัวสุ่มของห้องได้ผลเดิม", async () => {
  const homesOf = async (seed: number) => {
    configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(seed) });
    const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
    return [...room.state.monsters.keys()].filter(isSlime).map((id) => room.monster(id)!.home);
  };
  const homes = await homesOf(7);
  assert.equal(homes.length, 9, "จำนวนเท่าเดิม 9 ตัว");
  assert.deepEqual(await homesOf(7), homes, "ตัวสุ่มเดิม บ้านเดิมทุกครั้ง");
  assert.notDeepEqual(await homesOf(8), homes, "ตัวสุ่มต่างกัน บ้านต่างกัน");
  const check = homeChecker();
  for (const [i, h] of homes.entries()) check(`slime-${i + 1}`, h);
  // เขตล่าเลื่อนไปตะวันตก 800 จาก x 2640–5040 (13 ธ.ค. 2026) ให้บ้านห่างลำธาร ≥ 500 โดยตารางช่องยังขนาดเท่าเดิม
  assert.deepEqual([HUNT_ZONE.x0, HUNT_ZONE.y0, HUNT_ZONE.x1, HUNT_ZONE.y1], [1840, 1360, 4240, 2960]);
  assert.equal(HOME_WATER_CLEARANCE, 500);
});

/** ตรวจบ้านสไลม์ 1 หลังบนผังจริง: ในเขตล่า ห่างจุดเกิด ห่างลำธาร ≥ 500 ไม่ทับของ ผู้เล่นเดินถึงได้ */
function homeChecker(): (label: string, h: { x: number; y: number }) => void {
  const reachable = reachableFromSpawn();
  const s = MEADOW_01.spawn;
  const z = HUNT_ZONE;
  return (label, h) => {
    const at = `${label} (${h.x.toFixed(0)}, ${h.y.toFixed(0)})`;
    assert.ok(h.x >= z.x0 && h.x <= z.x1 && h.y >= z.y0 && h.y <= z.y1, `${at} อยู่ในเขต x ${z.x0}–${z.x1} y ${z.y0}–${z.y1}`);
    assert.ok(Math.hypot(h.x - s.x, h.y - s.y) >= minHomeDistance(SLIME_LEAF), `${at} ห่างจุดเกิดเกิน ${minHomeDistance(SLIME_LEAF)}`);
    const water = distanceToObstacles(MEADOW_WATER, h.x, h.y);
    assert.ok(water >= HOME_WATER_CLEARANCE, `${at} ห่างขอบชนลำธาร ${water.toFixed(0)} (ต้อง ≥ ${HOME_WATER_CLEARANCE})`);
    assert.ok(!overlaps(MEADOW, h.x, h.y, SLIME_LEAF.bodyRadius), `${at} ไม่ทับของ`);
    assert.ok(reachable(h.x, h.y), `${at} ผู้เล่นเดินจากจุดเกิดไปถึงได้`);
  };
}

test("ผังแมพจริง: ตัวสุ่ม 300 แบบ บ้านสไลม์ทุกหลังห่างลำธาร ≥ 500 ห่างจุดเกิด เดินถึงได้ · ตัวสุ่มเดิมได้บ้านเดิม", () => {
  assert.ok(MEADOW_WATER.rects.length > 200, `ชิ้นชนลำธาร ${MEADOW_WATER.rects.length} กล่อง`);
  const check = homeChecker();
  let nearest = Infinity;
  for (let seed = 1; seed <= 300; seed++) {
    const homes = layoutSpawns(9, createRng(seed), MEADOW, SLIME_LEAF);
    assert.equal(homes.length, 9);
    for (const [i, h] of homes.entries()) {
      check(`ตัวสุ่ม ${seed} slime-${i + 1}`, h);
      nearest = Math.min(nearest, distanceToObstacles(MEADOW_WATER, h.x, h.y));
    }
    assert.deepEqual(layoutSpawns(9, createRng(seed), MEADOW, SLIME_LEAF), homes, `ตัวสุ่ม ${seed} ได้บ้านเดิม`);
  }
  // สไลม์ที่เดินเล่นแถวบ้าน (ไม่เกิน wanderRadius) อยู่ห่างขอบน้ำเกินระยะดาบกวาดไกลสุด (ระยะ + ตัวสไลม์ + พุ่งตัว)
  // แม้ไม่นับความกว้างลำธาร ผู้เล่นอีกฝั่งจึงตีไม่ถึง · ถ้าล่อมาริมน้ำยังตีได้ (leash 600 > 500) ดูเทสต์ตีข้ามลำธารท้ายไฟล์นี้
  const skill = WARRIOR_SKILL1.beats[0]!;
  const farthestHit = skill.reach + SLIME_LEAF.bodyRadius + skill.lunge;
  assert.ok(nearest - SLIME_LEAF.wanderRadius > farthestHit, `บ้านใกล้น้ำสุด ${nearest.toFixed(0)} − เดินเล่น ${SLIME_LEAF.wanderRadius} > ${farthestHit}`);
});

test("ระยะถึงขอบของกีดขวาง: นอกกล่อง ตรงมุม ในกล่อง วงกลม และโลกเปล่า", () => {
  const w: CollisionWorld = { width: 1000, height: 1000, circles: [{ x: 800, y: 800, r: 50 }], rects: [{ x0: 100, y0: 100, x1: 200, y1: 300 }] };
  assert.equal(distanceToObstacles(w, 250, 200), 50);
  assert.equal(distanceToObstacles(w, 230, 340), 50);
  assert.equal(distanceToObstacles(w, 150, 200), 0);
  assert.equal(distanceToObstacles(w, 800, 700), 50);
  assert.equal(distanceToObstacles(w, 800, 800), 0);
  assert.equal(distanceToObstacles({ ...w, circles: [], rects: [] }, 1, 1), Infinity);
});

test("ช่องแคบกว่าตัวระหว่างของ 2 ชิ้น: เดินดันเข้าไปแล้วไม่จมในของ (ตัวอย่างหน้าประตูเมือง และทุกคู่ในผัง v64)", () => {
  // ตัวอย่างที่ทำให้สไลม์จมในผังเดิม: ป้ายทาง (6770,702) r21 กับดอกไม้ (6820,652) r9 ห่างกัน 70.7 แต่สไลม์ต้องการ 74
  const r = SLIME_LEAF.bodyRadius;
  const to = { x: 6809.633974967608, y: 683.8583573960171 };
  let p = { x: 6791.699505293798, y: 664.6523515357514 };
  for (let i = 0; i < 40; i++) {
    const d = Math.hypot(to.x - p.x, to.y - p.y);
    p = moveBodyNoSink(MEADOW, p.x, p.y, ((to.x - p.x) / d) * 1.5, ((to.y - p.y) / d) * 1.5, r);
    assert.ok(!overlaps(MEADOW, p.x, p.y, r), `ก้าว ${i} ไม่จม (${p.x.toFixed(3)}, ${p.y.toFixed(3)})`);
  }

  // ทุกคู่วงกลมที่ช่องแคบกว่าตัว: เดินตั้งฉากเข้าหาช่องจากทั้งสองฝั่ง
  let pairs = 0;
  let pushes = 0;
  for (const body of [PLAYER.bodyRadius, SLIME_LEAF.bodyRadius]) {
    const cs = MEADOW.circles;
    for (let i = 0; i < cs.length; i++)
      for (let j = i + 1; j < cs.length; j++) {
        const a = cs[i]!;
        const b = cs[j]!;
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d <= a.r + b.r || d >= a.r + b.r + 2 * body) continue;
        pairs++;
        const ux = (b.x - a.x) / d;
        const uy = (b.y - a.y) / d;
        const along = a.r + (d - a.r - b.r) / 2;
        const mx = a.x + ux * along;
        const my = a.y + uy * along;
        for (const side of [1, -1]) {
          let q = { x: mx - uy * side * (body + 40), y: my + ux * side * (body + 40) };
          if (isBlocked(MEADOW, q.x, q.y, body)) continue;
          pushes++;
          for (let k = 0; k < 12; k++) {
            q = moveBodyNoSink(MEADOW, q.x, q.y, uy * side * 8, -ux * side * 8, body);
            assert.ok(!overlaps(MEADOW, q.x, q.y, body), `r${body} ดันเข้าช่อง (${mx.toFixed(0)}, ${my.toFixed(0)}) ไม่จม`);
          }
        }
      }
  }
  assert.ok(pairs > 100 && pushes > 100, `ตรวจ ${pairs} คู่ ดัน ${pushes} ครั้ง`);
});

test("เดินในที่โล่ง moveBodyNoSink ให้ผลเท่า moveBody ทุกประการ", () => {
  const rng = createRng(11);
  for (let i = 0; i < 400; i++) {
    const x = 2640 + rng() * 2400; // เขตล่าเดิม x 2640–5040 (คร่อมลำธาร) ให้ได้ตรวจริมน้ำด้วย
    const y = 1360 + rng() * 1600;
    if (isBlocked(MEADOW, x, y, 16)) continue;
    const dx = (rng() - 0.5) * 30;
    const dy = (rng() - 0.5) * 30;
    const a = moveBody(MEADOW, x, y, dx, dy, 16);
    const b = moveBodyNoSink(MEADOW, x, y, dx, dy, 16);
    if (!isBlocked(MEADOW, a.x, a.y, 16)) assert.deepEqual(b, a, `(${x.toFixed(0)}, ${y.toFixed(0)}) ต่างจาก moveBody`);
  }
});

test("ผังแมพจริง: สไลม์ 9 ตัวเดินเล่น 10 นาทีไม่จบในของกีดขวาง และจุดเกิดทุกตัวว่าง", async () => {
  const clock: ManualClock = { t: 1_000_000 };
  configureFieldRoom({ manualClock: clock, random: createRng(7) }); // ไม่ใส่ collision = ผังทุ่งใบอ่อน 1
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const r = SLIME_LEAF.bodyRadius;
  const brains = [...room.state.monsters.keys()].filter(isSlime).map((id) => room.monster(id)!);
  assert.equal(brains.length, 9);
  for (const b of brains) assert.ok(!overlaps(MEADOW, b.home.x, b.home.y, r), `${b.id} จุดเกิดว่าง (${b.home.x}, ${b.home.y})`);

  let wandered = 0;
  for (let t = 0; t < 600_000; t += 500) {
    room.advance(500);
    // ให้ตัวจับเวลาของเน็ตได้ทำงาน: บล็อกนานเกิน 5 วินาทีแล้วการเข้าห้องในเทสต์ถัดไปโดน ECONNRESET
    if (t % 30_000 === 0) await new Promise((r) => setTimeout(r, 0));
    for (const b of brains) {
      const m = b.state;
      assert.ok(!overlaps(MEADOW, m.x, m.y, r), `${b.id} ไม่อยู่ในของกีดขวางที่ ${t} ms (${m.x.toFixed(1)}, ${m.y.toFixed(1)})`);
      assert.ok(m.x >= 0 && m.x <= MEADOW.width && m.y >= 0 && m.y <= MEADOW.height, `${b.id} อยู่ในแมพ`);
      if (m.mode === "wander") wandered++;
    }
  }
  assert.ok(wandered > 0, "สไลม์เดินเล่นจริง ไม่ได้ยืนนิ่งตลอด");
  for (const b of brains) {
    const away = Math.hypot(b.state.x - b.home.x, b.state.y - b.home.y);
    assert.ok(away <= SLIME_LEAF.wanderRadius + 1, `${b.id} ยังอยู่แถวบ้าน (ห่าง ${away.toFixed(0)})`);
  }
});

test("จุดเกิดที่ตกในของกีดขวางเลื่อนไปที่ว่างที่ใกล้ที่สุด ทั้งผู้เล่นและสไลม์", async () => {
  const world: CollisionWorld = {
    width: 2400,
    height: 1600,
    circles: [
      { x: 1000, y: 800, r: 30 }, // ต้นไม้ทับจุดเกิดผู้เล่นพอดี
      { x: 1400, y: 800, r: 78 }, // หินใหญ่ทับจุดเกิดสไลม์
    ],
    rects: [],
  };
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1400, y: 800 }], spawn: { x: 1000, y: 800 }, collision: world });
  const a = await join(colyseus, room, "key-collide-spawn", "A");
  const me = room.state.players.get(a.sessionId)!;
  assert.ok(!overlaps(world, me.x, me.y, PLAYER.bodyRadius), `ผู้เล่นไม่ทับต้นไม้ (${me.x}, ${me.y})`);
  assert.ok(Math.hypot(me.x - 1000, me.y - 800) <= 30 + PLAYER.bodyRadius + 16, "อยู่ใกล้จุดเกิดเดิม");

  const slime = room.monster("slime-1")!;
  assert.ok(!overlaps(world, slime.home.x, slime.home.y, SLIME_LEAF.bodyRadius), `บ้านสไลม์ไม่ทับหิน (${slime.home.x}, ${slime.home.y})`);
  assert.deepEqual([slime.state.x, slime.state.y], [slime.home.x, slime.home.y], "เริ่มที่บ้านที่เลื่อนแล้ว");
  assert.ok(Math.hypot(slime.home.x - 1400, slime.home.y - 800) <= 78 + SLIME_LEAF.bodyRadius + 16, "บ้านอยู่ใกล้จุดเดิม");
});

test("ผังแมพจริง: ผู้เล่นที่เข้าห้องแบบสุ่มจุดเกิดไม่ทับของ", async () => {
  configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(3), slimeCount: 0, playerSpawnJitter: 400 });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  for (let i = 0; i < 6; i++) {
    const p = await join(colyseus, room, `key-meadow-spawn-${i}`, `P${i}`);
    const s = room.state.players.get(p.sessionId)!;
    assert.ok(!overlaps(MEADOW, s.x, s.y, PLAYER.bodyRadius), `ผู้เล่น ${i} ไม่ทับของ (${s.x.toFixed(0)}, ${s.y.toFixed(0)})`);
  }
});

test("ผังแมพจริง: สไลม์ที่บ้านกระจายทั่วแมพ (ตำแหน่งเดิมก่อนย้ายเขตล่า รวมหน้าประตูเมือง) เดินเล่น 10 นาทีไม่จม", async () => {
  // บ้านเดิมจาก layoutSpawns รุ่นก่อน (ตัวสุ่ม 7) ใช้ต่อเป็นสนามทดสอบพื้นที่หลากหลาย: ถ้ำ ประตูเมือง ค่าย บ่อน้ำ
  const oldHomes = [
    { x: 866.2, y: 681.7 },
    { x: 3007.4, y: 751.8 },
    { x: 4793.0, y: 716.2 },
    { x: 6713.2, y: 678.4 },
    { x: 970.7, y: 2196.8 },
    { x: 6671.6, y: 2105.0 },
    { x: 1012.8, y: 3602.9 },
    { x: 2819.4, y: 3578.9 },
    { x: 4758.6, y: 3605.6 },
  ];
  configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(7), slimeSpawns: oldHomes });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const r = SLIME_LEAF.bodyRadius;
  const brains = [...room.state.monsters.keys()].filter(isSlime).map((id) => room.monster(id)!);
  for (let t = 0; t < 600_000; t += 250) {
    room.advance(250);
    if (t % 30_000 === 0) await new Promise((r) => setTimeout(r, 0));
    for (const b of brains) {
      const m = b.state;
      assert.ok(!overlaps(MEADOW, m.x, m.y, r), `${b.id} ไม่อยู่ในของกีดขวางที่ ${t} ms (${m.x.toFixed(1)}, ${m.y.toFixed(1)})`);
    }
  }
});

test("ผังแมพจริง: ผู้เล่นเดินข้ามสะพานทั้ง 3 แห่งไปและกลับ และเดินตรงข้ามน้ำนอกสะพานไม่ได้", async () => {
  const [cx0, cy0] = MEADOW_V64_CROSSINGS[0]!;
  configureFieldRoom({
    manualClock: { t: 1_000_000 },
    random: createRng(5),
    slimeCount: 0,
    playerSpawn: { x: cx0 - 300, y: cy0 },
    playerSpawnJitter: 0,
  });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const a = await join(colyseus, room, "key-bridges", "A");
  const me = room.state.players.get(a.sessionId)!;
  const R = PLAYER.bodyRadius;
  let seq = 0;

  /** กดเดินตามแกน x จนผ่าน tx หรือครบ maxTicks แล้วปล่อย · คืนระยะ y ที่ห่างแนวเดินมากสุด */
  const walkX = async (tx: number, maxTicks = 120) => {
    const dir = Math.sign(tx - me.x);
    const y0 = me.y;
    let drift = 0;
    await walk(room, a, ++seq, dir, 0);
    for (let i = 0; i < maxTicks && dir * (tx - me.x) > 0; i++) {
      room.advance(50);
      drift = Math.max(drift, Math.abs(me.y - y0));
      assert.ok(!overlaps(MEADOW, me.x, me.y, R), `ไม่ซ้อนของ (${me.x.toFixed(1)}, ${me.y.toFixed(1)})`);
    }
    await walk(room, a, ++seq, 0, 0);
    return drift;
  };

  for (const [cx, cy] of MEADOW_V64_CROSSINGS) {
    const west = cx - 300;
    const east = cx + 300;
    me.x = west;
    me.y = cy;
    const there = await walkX(east);
    assert.ok(me.x >= east && me.x < east + 12, `ข้ามสะพาน (${cx},${cy}) ไปตะวันออกถึง x=${me.x.toFixed(0)}`);
    assert.ok(there < 40, `เดินบนพื้นสะพาน ไม่ถูกดันออกนอกแนว (${there.toFixed(1)})`);
    const back = await walkX(west);
    assert.ok(me.x <= west && me.x > west - 12, `ข้ามกลับตะวันตกถึง x=${me.x.toFixed(0)}`);
    assert.ok(back < 40);

    // ห่างสะพานลงไป 260 เดินตรงไปตะวันออกนาน 6 วินาที (ไกลพอข้ามได้ถ้าไม่มีน้ำ) ต้องติดน้ำ
    me.x = west;
    me.y = cy + 260;
    assert.ok(!overlaps(MEADOW, me.x, me.y, R), "จุดเริ่มนอกสะพานยืนได้");
    await walkX(east);
    assert.ok(me.x < east - 100, `ข้ามน้ำนอกสะพาน (${cx},${cy + 260}) ไม่ได้ หยุดที่ x=${me.x.toFixed(0)}`);
  }
});

test("สไลม์ไล่ผู้เล่นที่ยืนหลังต้นไม้ตรงแนว: เลี้ยงหลบรอบต้นไม้แล้วเข้าถึงตัว ไม่ค้างหน้าต้นไม้", async () => {
  // แนวตรงผ่านกลางต้นไม้พอดี: ไม่เลี้ยงหลบ pushOut ดันกลับแนวเดิมทุกก้าว สไลม์จะยืนดันต้นไม้ที่ x 1048 ตลอดไป
  const tree = { x: 1100, y: 800, r: 30 };
  const world: CollisionWorld = { width: 2400, height: 1600, circles: [tree], rects: [] };
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1030, y: 800 }], spawn: { x: 1250, y: 800 }, collision: world });
  const a = await join(colyseus, room, "key-steer-tree", "A");
  const brain = room.monster("slime-1")!;
  brain.targetSession = a.sessionId;
  const r = SLIME_LEAF.bodyRadius;
  let attackedAt = -1;
  for (let t = 0; t < 8000; t += 50) {
    room.advance(50);
    assert.ok(!overlaps(world, brain.state.x, brain.state.y, r), `ไม่ซ้อนต้นไม้ (${brain.state.x.toFixed(1)}, ${brain.state.y.toFixed(1)})`);
    if (brain.state.mode === "windup") {
      attackedAt = t;
      break;
    }
  }
  assert.ok(attackedAt >= 0, `อ้อมต้นไม้ไปถึงแล้วเริ่มท่าโจมตี (สไลม์อยู่ที่ ${brain.state.x.toFixed(0)}, ${brain.state.y.toFixed(0)})`);
  assert.ok(attackedAt < 5000, `ใช้เวลาไม่นาน (${attackedAt} ms)`);
  assert.equal(brain.targetSession, a.sessionId, "ไม่เลิกไล่กลางทาง");
});

test("ผังแมพจริง: สไลม์ฝั่งตะวันออกของลำธารไล่ผู้เล่นฝั่งตะวันตก ไม่ค้างชนน้ำตลอดไป เลิกไล่แล้วกลับบ้าน ผลเดิมทุกครั้ง", async () => {
  const runOnce = async (key: string) => {
    configureFieldRoom({
      manualClock: { t: 1_000_000 },
      random: createRng(9),
      // (G6.2) ทางสำรองเมื่อปิดตัวเลือก ข: ไล่ติดน้ำแล้วเลิกเอง · เปิด ข (ค่าเริ่ม) เลิกทันทีเพราะยืนคนละฝั่ง ดู stream-banks.test.ts
      slimeGiveUpReset: null,
      slimeSpawns: [{ x: 4960, y: 1700 }], // ฝั่งตะวันออก ห่างสะพานเหนือ (y 864) และสะพานกลาง (y 2304) หลายร้อยพิกเซล
      playerSpawn: { x: 4650, y: 1700 }, // ฝั่งตะวันตก
      playerSpawnJitter: 0,
      hourlyBoss: false, // (G6.173) บอสใช้เลขสุ่มชุดเดียวกับสไลม์
      arrivalGuardMs: 0, // (G9.77) ผู้เล่นในเทสต์นี้ไม่กดอะไร: ไม่มีช่วงกันโดนตอนมาถึง สไลม์จึงไล่ได้ทันทีเหมือนเดิม
    });
    const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
    const a = await join(colyseus, room, key, "A");
    const me = room.state.players.get(a.sessionId)!;
    const brain = room.monster("slime-1")!;
    const r = SLIME_LEAF.bodyRadius;
    const waterEast = 4886; // ขอบตะวันออกของน้ำแถว y 1700 (ลำธารคดไปมา ขอบนี้ใช้ได้แค่แถวจุดเริ่ม)
    assert.ok(brain.home.x > waterEast && me.x < 4740, "สไลม์กับผู้เล่นอยู่คนละฝั่งน้ำ");
    // เหมือนผู้เล่นตีแล้ววิ่งข้ามน้ำไป: สไลม์จำดาเมจไว้ (ผู้เล่นยังอยู่ในระยะ loseInterestDistance ตลอด)
    brain.onDamaged(me.id, a.sessionId, 1, me, 0);
    const trail: string[] = [];
    let chased = 0;
    let gaveUpAt = -1;
    let chaseAfterGiveUp = 0;
    const tick = (t: number) => {
      room.advance(50);
      const m = brain.state;
      trail.push(`${m.x.toFixed(4)},${m.y.toFixed(4)},${m.mode}`);
      assert.ok(!overlaps(MEADOW, m.x, m.y, r), `ไม่จมในน้ำหรือของ (${m.x.toFixed(1)}, ${m.y.toFixed(1)})`);
      assert.ok(Math.hypot(m.x - me.x, m.y - me.y) > 120, `ข้ามน้ำมาถึงตัวผู้เล่นไม่ได้ (${m.x.toFixed(0)}, ${m.y.toFixed(0)})`);
      if (m.mode === "chase") {
        chased++;
        if (gaveUpAt >= 0) chaseAfterGiveUp++;
      }
      if (gaveUpAt < 0 && chased > 0 && brain.targetSession === null) gaveUpAt = t;
    };
    for (let t = 0; t < 20_000; t += 50) tick(t);
    assert.ok(chased > 0, "เริ่มไล่จริง");
    assert.ok(gaveUpAt >= 0 && gaveUpAt <= 4000, `เลิกไล่ภายในไม่กี่วินาที (${gaveUpAt} ms)`);
    assert.equal(chaseAfterGiveUp, 0, "เลิกแล้วไม่วนกลับไปไล่คนที่เคยตีซ้ำ (ไม่ไล่-ติด-เลิกวนที่ริมน้ำ)");
    const home = Math.hypot(brain.state.x - brain.home.x, brain.state.y - brain.home.y);
    assert.ok(home <= SLIME_LEAF.wanderRadius, `กลับมาแถวบ้านแล้ว (ห่าง ${home.toFixed(0)})`);
    assert.equal(me.hp, me.maxHp, "ผู้เล่นไม่โดนตีข้ามน้ำ");
    assert.ok((brain.damageBy.get(me.id) ?? 0) > 0, "ดาเมจที่จำไว้ยังอยู่ (ใช้แบ่ง EXP)");
    // โดนตีอีกครั้ง: กลับมาไล่ได้ทันที
    brain.onDamaged(me.id, a.sessionId, 1, me, 0);
    tick(20_000);
    assert.equal(brain.state.mode, "chase", "โดนตีอีกครั้งแล้วไล่ใหม่");
    return trail.join(";");
  };
  const first = await runOnce("key-steer-water-1");
  resetFieldRoomConfig();
  const second = await runOnce("key-steer-water-2");
  assert.equal(second, first, "จำลองเดิมสองครั้ง ทางเดินของสไลม์เหมือนกันทุกก้าว");
});

// ---------------------------------------------------------------------------------------------
// ตีข้ามน้ำ (ช่องโหว่ที่รู้แล้ว ยังไม่แก้ รอเจ้าของเลือกวิธี) · ผังจริง v64 ช่วงลำธารที่ y 1450 กว้าง 168 (x 4600–4768)
// ไม่มีสะพานใกล้ (สะพานเหนือ 4890,864 ห่างเกิน leash 600 จากบ้านสไลม์ในฉากนี้)
// ---------------------------------------------------------------------------------------------

/** สไลม์ยืนริมฝั่งตะวันตก ผู้เล่นยืนริมฝั่งตะวันออก ตรงข้ามกันพอดี (ห่างกลางตัวถึงกลางตัว 210) */
const ACROSS_SLIME = { x: 4576, y: 1450 };
const ACROSS_PLAYER = { x: 4786, y: 1450 };

/** กลางลำธารที่แนว y (กลางช่วงกล่องชนน้ำที่แถวนั้น) ใช้บอกว่าตัวอยู่ฝั่งไหน */
function streamMid(y: number): number {
  const row = MEADOW_WATER.rects.filter((b) => b.y0 <= y && b.y1 >= y);
  assert.ok(row.length > 0, `แนว y=${y.toFixed(0)} มีลำธาร`);
  return (Math.min(...row.map((b) => b.x0)) + Math.max(...row.map((b) => b.x1))) / 2;
}

async function crossWaterScene(
  key: string,
  opts: { slime?: { x: number; y: number }; player?: { x: number; y: number }; giveUpReset?: GiveUpReset } = {},
) {
  const { room, clock } = await makeRoom(colyseus, {
    slimes: [opts.slime ?? ACROSS_SLIME],
    spawn: opts.player ?? ACROSS_PLAYER,
    collision: MEADOW,
    slimeGiveUpReset: opts.giveUpReset ?? null,
  });
  const a = await joinReady(colyseus, room, key, "A");
  const me = room.state.players.get(a.sessionId)!;
  const brain = room.monster("slime-1")!;
  const slime = brain.state;
  /** ดาเมจทุกครั้งที่สไลม์ได้รับ (จดก่อนเลือดเต็มคืนซึ่งอาจเกิดในรอบคำนวณเดียวกัน) · 0 = โดนตอนไม่รับดาเมจ */
  const dealtLog: number[] = [];
  const onDamaged = brain.onDamaged.bind(brain);
  brain.onDamaged = (playerId, sessionId, dealt, from, push) => {
    dealtLog.push(dealt);
    onDamaged(playerId, sessionId, dealt, from, push);
  };
  /** ตรวจทุก 50 มิลลิวินาที: ทั้งสองยังอยู่คนละฝั่ง และผู้เล่นยังไม่โดนตี */
  const advanceApart = (ms: number) => {
    for (let t = 0; t < ms; t += 50) {
      room.advance(50);
      assert.ok(slime.x < streamMid(slime.y), `สไลม์ยังอยู่ฝั่งตะวันตก (${slime.x.toFixed(1)}, ${slime.y.toFixed(1)})`);
      assert.ok(me.x > streamMid(me.y), `ผู้เล่นยังอยู่ฝั่งตะวันออก (${me.x.toFixed(1)}, ${me.y.toFixed(1)})`);
      assert.ok(!overlaps(MEADOW_WATER, slime.x, slime.y, SLIME_LEAF.bodyRadius), "สไลม์ไม่ลงน้ำ");
      assert.ok(!overlaps(MEADOW_WATER, me.x, me.y, PLAYER.bodyRadius), "ผู้เล่นไม่ลงน้ำ");
      assert.equal(me.hp, me.maxHp, "ผู้เล่นไม่โดนตีเลย");
    }
  };
  const sweepAtSlime = () =>
    sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: slime.x, aimY: slime.y });
  return { room, clock, a, me, slime, dealtLog, advanceApart, sweepAtSlime };
}

test("ตีข้ามลำธาร (ผังจริง): น้ำกั้นเดินถึงกันไม่ได้ ดาบกวาดโดนข้ามน้ำ สไลม์ไล่แล้วติดน้ำ ตีกลับไม่ถึงตลอด 6 วินาที", async () => {
  const { room, a, me, slime, advanceApart, sweepAtSlime } = await crossWaterScene("key-across-water-1");
  assert.deepEqual([me.x, me.y, slime.x, slime.y], [ACROSS_PLAYER.x, ACROSS_PLAYER.y, ACROSS_SLIME.x, ACROSS_SLIME.y]);
  const gap = Math.hypot(me.x - slime.x, me.y - slime.y);
  assert.equal(gap, 210, "ห่างกัน 210 = ลำธาร 168 + ตัวผู้เล่น 16 + ตัวสไลม์ 22 + ระยะเผื่อ 4");
  assert.ok(gap <= WARRIOR_SKILL1.beats[0]!.reach + SLIME_LEAF.bodyRadius, "อยู่ในระยะดาบกวาด 320 (+ ตัวสไลม์ 22)");

  // ผู้เล่นเดินเข้าหาสไลม์ 1 วินาที: ชนน้ำ ไปไม่ถึง
  await walk(room, a, 1, -1, 0);
  advanceApart(1000);
  await walk(room, a, 2, 0, 0);
  me.x = ACROSS_PLAYER.x;
  me.y = ACROSS_PLAYER.y;

  // ดาบกวาดข้ามน้ำ: โดนเต็ม (ตัวสุ่มคงที่ ไม่ติดคริติคอล) สไลม์โกรธแล้วไล่ แต่ข้ามน้ำไม่ได้
  await sweepAtSlime();
  room.advance(300);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "ดาบกวาดโดนข้ามน้ำ");
  advanceApart(6000);
  assert.ok(slime.hp > 0);
});

test("(ลูกทีม ง 14 ธ.ค.) Q ล็อกตัวใกล้สุด ข้ามลำธาร: ไม่ต้องเล็งก็หันหาสไลม์อีกฝั่ง ผลเท่ากับเล็งเอง ไม่ไกลขึ้น ไม่แรงขึ้น (ช่องโหว่เดิมด้านล่าง)", async () => {
  const { room, a, me, slime } = await crossWaterScene("key-across-water-q-lock");
  // เมาส์ชี้ไปทางตะวันออก (ห่างน้ำ) สไลม์อยู่ฝั่งตะวันตก 210
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: me.x + 200, aimY: me.y });
  room.advance(300);
  assert.equal(me.facing, Math.PI, "หันไปทางสไลม์ (ตะวันตก) ไม่ใช่ทางเมาส์");
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "โดนเท่ากับดาบกวาดที่เล็งเอง (เทสต์ ตีข้ามลำธาร ข้างบน) · สกิลเลือกแค่ทิศ ระยะ 320 เท่าเดิม");

  // สไลม์ที่อยู่ไกลเกินระยะพัด (ข้ามน้ำ 360): ล็อกไม่ได้ เมาส์ชี้ทางอื่นก็ไม่โดน เล็งเองก็ไม่โดน
  const far = await crossWaterScene("key-across-water-q-far", { player: { x: ACROSS_SLIME.x + 360, y: ACROSS_SLIME.y } });
  await sendAndWait(far.room, far.a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: far.me.x + 200, aimY: far.me.y });
  far.room.advance(300);
  assert.equal(far.me.facing, 0, "ไม่มีตัวในระยะ: ไปทางเมาส์");
  far.room.advance(WARRIOR_SKILL1.cooldownMs);
  await far.sweepAtSlime();
  far.room.advance(300);
  assert.equal(far.slime.hp, SLIME_LEAF.maxHp, "ห่าง 360 เกิน 320 + ตัว 22 ไม่โดนทั้งสองแบบ");
});

test(
  "ช่องโหว่ที่รู้แล้ว: ผู้เล่นฆ่าสไลม์ข้ามลำธารได้โดยไม่เสียเลือด (ต้องการ: ฆ่าแบบนี้ไม่ได้ หรือต้องเสี่ยง)",
  {
    todo:
      "ยังเปิดอยู่ในเกมจริง รอเจ้าของเลือก (ก สไลม์ถอยพ้นระยะ / ข เลือดเต็มเมื่อเลิกไล่ / ค ไม่แก้) · ข เต็มชุดพร้อมหลังสวิตช์ที่ปิดอยู่ เปิดแล้วฉากนี้ฆ่าไม่ได้ (ดูเทสต์ ข เต็มชุด เปิด) · " +
      "เทสต์นี้เขียนผลที่ต้องการไว้ ตอนนี้จึงไม่ผ่าน (ไม่นับเป็นเทสต์พัง) · แก้แล้วผ่านเมื่อไร ให้เอา todo ออก",
  },
  async (t) => {
    const { room, clock, me, slime, advanceApart, sweepAtSlime } = await crossWaterScene("key-across-water-2");
    const exp0 = me.exp;
    const t0 = clock.t;
    let swings = 0;
    while (slime.hp > 0 && swings < 6) {
      await sweepAtSlime();
      swings++;
      room.advance(300);
      if (slime.hp > 0) advanceApart(WARRIOR_SKILL1.cooldownMs);
    }
    const seconds = (clock.t - t0) / 1000;
    const killed = slime.hp <= 0;
    t.diagnostic(
      `ตีข้ามน้ำ: ห่าง 210 · ดาบกวาด ${swings} ครั้ง ${seconds.toFixed(2)} วินาที · สไลม์ ${killed ? "ตาย" : `เหลือ ${slime.hp}`} · ` +
        `EXP +${me.exp - exp0} · HP ผู้เล่น ${me.hp}/${me.maxHp}`,
    );
    assert.ok(
      !(killed && me.hp === me.maxHp),
      `ตอนนี้ฆ่าได้ฟรี: ดาบกวาด ${swings} ครั้งใน ${seconds.toFixed(2)} วินาที ได้ EXP ${me.exp - exp0} HP ไม่ลดเลย`,
    );
  },
);

// ---------------------------------------------------------------------------------------------
// ตัวเลือก ข หลังสวิตช์ (ค่าเริ่มเปิดตั้งแต่ G6.2 22 ธ.ค. · เทสต์ในหมวดนี้ตั้งค่าเอง): เลิกไล่ → เลือดเต็ม ล้างรายชื่อคนตี ไม่รับดาเมจระหว่างเดินกลับ
// + ส่วนเสริม giveUpAcrossWater: เป้าอยู่คนละฝั่งลำธาร → เลิกไล่ทันที
// ตัวเลขในเทสต์เป็นค่าทดสอบ ไม่ใช่ค่าที่เลือกให้เจ้าของ
// ---------------------------------------------------------------------------------------------

/** ข เต็มชุด: เลือดเต็ม + ไม่รับดาเมจระหว่างกลับ + เลิกไล่ทันทีเมื่อเป้าอยู่คนละฝั่งน้ำ */
const B_FULL: GiveUpReset = { shieldMaxMs: 20_000, giveUpAcrossWater: true };
/** ข ตามข้อเสนอเดิมอย่างเดียว (ไม่มีส่วนเสริม) */
const B_ONLY: GiveUpReset = { shieldMaxMs: 20_000, giveUpAcrossWater: false };
/** เวลาตั้งแต่กดจนดาบกวาดโดน ปัดขึ้นเป็นรอบคำนวณ (258 → 300) */
const SWEEP_LANDS_MS = Math.ceil(WARRIOR_SKILL1.beats[0]!.atMs / 50) * 50;
/** กดดาบกวาดซ้ำได้เร็วสุดทุกเท่านี้ (คูลดาวน์ 1280 ปัดขึ้นเป็นรอบคำนวณ) */
const SWEEP_EVERY_MS = Math.ceil(WARRIOR_SKILL1.cooldownMs / 50) * 50;

interface SweepResult {
  swings: number;
  /** ดาบกวาดที่โดนและเข้าเนื้อ (ดาเมจ > 0) */
  landed: number;
  damage: number;
  killed: boolean;
  exp: number;
}

/** ดาบกวาดทุกครั้งที่คูลดาวน์พร้อม (เร็วที่สุดที่ผู้เล่นทำได้) นานสุด swings ครั้ง หยุดเมื่อสไลม์ตาย */
async function sweepAsFastAsPossible(scene: Awaited<ReturnType<typeof crossWaterScene>>, swings: number): Promise<SweepResult> {
  const { slime, sweepAtSlime, room, me, dealtLog } = scene;
  const exp0 = me.exp;
  const log0 = dealtLog.length;
  let done = 0;
  while (slime.hp > 0 && done < swings) {
    await sweepAtSlime();
    done++;
    room.advance(SWEEP_LANDS_MS);
    if (slime.hp <= 0) break;
    scene.advanceApart(SWEEP_EVERY_MS - SWEEP_LANDS_MS);
  }
  const hits = dealtLog.slice(log0).filter((d) => d > 0);
  return { swings: done, landed: hits.length, damage: hits.reduce((a, b) => a + b, 0), killed: slime.hp <= 0, exp: me.exp - exp0 };
}

/** ฉากตีข้ามน้ำ (สไลม์ยืนริมฝั่งตะวันตก ผู้เล่นริมฝั่งตะวันออก) แล้วดาบกวาดเร็วสุด 8 ครั้ง */
async function waterRun(key: string, rule: GiveUpReset) {
  return sweepAsFastAsPossible(await crossWaterScene(key, { giveUpReset: rule }), 8);
}

/**
 * ฉากล่อ: บ้านแบบบ้านจริง (ฝั่งตะวันตก ห่างน้ำ ≥ 500) ผู้เล่นตีครั้งแรกฝั่งเดียวกัน แล้วถอยนำหน้า 200 พาสไลม์ไปริมน้ำ
 * พอสไลม์ห่างขอบน้ำราว 180 ผู้เล่น "ข้าม" ไปยืนริมฝั่งตะวันออก (ในเกมคือวิ่งข้ามสะพาน ผู้เล่นเร็วกว่าสไลม์ 3 เท่า)
 * แล้วดาบกวาดทุกครั้งที่คูลดาวน์พร้อมและสไลม์อยู่ในระยะ
 */
async function lureRun(key: string, rule: GiveUpReset) {
  // แนว y 1350: จากบ้าน (ห่างน้ำ 521) เดินตรงถึงริมน้ำได้ไม่ติดของ · ลำธารที่แนวนี้ x 4604–4786
  const home = { x: 4079, y: 1350 };
  assert.ok(distanceToObstacles(MEADOW_WATER, home.x, home.y) >= HOME_WATER_CLEARANCE, "บ้านห่างน้ำตามกติกาใหม่");
  const scene = await crossWaterScene(key, { slime: home, player: { x: home.x + 150, y: home.y }, giveUpReset: rule });
  const { room, me, slime } = scene;
  await scene.sweepAtSlime();
  room.advance(SWEEP_LANDS_MS);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "ครั้งแรกฝั่งเดียวกันโดน");
  let t = 0;
  while (slime.x < 4424 && t < 20_000) {
    me.x = Math.min(slime.x + 200, 4584);
    me.y = home.y;
    room.advance(50);
    t += 50;
  }
  const atBank = { x: slime.x, fromHome: Math.hypot(slime.x - home.x, slime.y - home.y), hp: slime.hp, lured: (t / 1000).toFixed(2) };
  assert.ok(slime.x >= 4424 && slime.hp === SLIME_LEAF.maxHp - SWEEP, `ล่อมาถึงริมน้ำโดยยังไล่อยู่ x=${slime.x.toFixed(0)} เลือด ${slime.hp}`);
  me.x = 4804;
  me.y = home.y;
  const r = await sweepAsFastAsPossible(scene, 8);
  return { ...r, atBank };
}

test("ข เต็มชุด เปิด: ตีข้ามลำธารเร็วสุด 8 ครั้ง ฆ่าไม่ได้ เลือดกลับมาเต็ม ไม่ได้ EXP", async (t) => {
  const r = await waterRun("key-bfull-water", B_FULL);
  t.diagnostic(`ข เต็ม ตีข้ามน้ำ: ดาบกวาด ${r.swings} ครั้ง โดนเข้าเนื้อ ${r.landed} ครั้ง ดาเมจรวม ${r.damage} · ตาย ${r.killed} · EXP +${r.exp}`);
  assert.equal(r.killed, false, "ฆ่าไม่ได้");
  assert.ok(r.damage >= 2 * SLIME_LEAF.maxHp, `ดาเมจรวม ${r.damage} เกินเลือดหลายเท่าแต่ไม่ตาย = เลิกไล่แล้วเลือดเต็มทุกครั้ง`);
  assert.equal(r.exp, 0, "ไม่ได้ EXP");
});

test("ข เต็มชุด เปิด: ล่อสไลม์จากบ้านที่ห่างน้ำ ≥ 500 มาริมน้ำ (ไม่เกิน leash 600) แล้วตีจากอีกฝั่ง ฆ่าไม่ได้", async (t) => {
  const r = await lureRun("key-bfull-lure", B_FULL);
  t.diagnostic(
    `ข เต็ม ล่อมาริมน้ำ: ล่อ ${r.atBank.lured} วินาที สไลม์ที่ x ${r.atBank.x.toFixed(0)} ห่างบ้าน ${r.atBank.fromHome.toFixed(0)} เลือด ${r.atBank.hp} · ` +
      `ดาบกวาด ${r.swings} ครั้ง โดนเข้าเนื้อ ${r.landed} ครั้ง ตาย ${r.killed} · EXP +${r.exp}`,
  );
  assert.ok(r.atBank.fromHome < SLIME_LEAF.leashRadius, "ล่อได้จริงภายใน leash");
  assert.equal(r.killed, false, "ฆ่าไม่ได้");
  assert.equal(r.landed, 0, "เลิกไล่ทันทีที่ผู้เล่นอยู่อีกฝั่ง เดินกลับแบบไม่รับดาเมจจนพ้นระยะ");
  assert.equal(r.exp, 0, "ไม่ได้ EXP");
});

test(
  "ข อย่างเดียว (ไม่มีส่วนเสริมเลิกไล่ทันทีเมื่ออยู่คนละฝั่งน้ำ): ตีข้ามน้ำและล่อมาริมน้ำ ต้องการให้ฆ่าไม่ได้",
  { todo: "ข อย่างเดียวไม่พอ: แรงดันดาบกวาดทำให้สไลม์ยังไม่เลิกไล่ก่อนโดนครั้งที่ 2 · สไลม์ที่ถูกล่อยังไล่อยู่ตอนเข้าระยะ · ใช้ข เต็มชุดแทน" },
  async (t) => {
    const w = await waterRun("key-bonly-water", B_ONLY);
    resetFieldRoomConfig();
    await colyseus.cleanup();
    const l = await lureRun("key-bonly-lure", B_ONLY);
    t.diagnostic(
      `ข อย่างเดียว ตีข้ามน้ำ: ดาบกวาด ${w.swings} ครั้ง ตาย ${w.killed} EXP +${w.exp} · ` +
        `ล่อมาริมน้ำ (สไลม์ห่างบ้าน ${l.atBank.fromHome.toFixed(0)}): ดาบกวาด ${l.swings} ครั้ง ตาย ${l.killed} EXP +${l.exp}`,
    );
    assert.equal(w.killed, false, `ตีข้ามน้ำยังฆ่าได้: ดาบกวาด ${w.swings} ครั้ง`);
    assert.equal(l.killed, false, `ล่อมาริมน้ำยังฆ่าได้: ดาบกวาด ${l.swings} ครั้ง`);
  },
);

test("ข เต็มชุด ไม่มีช่วงไม่รับดาเมจ (shieldMaxMs 0): ตีข้ามน้ำและล่อมาริมน้ำ ยังฆ่าไม่ได้ (ปิดด้วยเลือดเต็ม + เลิกไล่ทันทีเมื่ออยู่คนละฝั่งน้ำ)", async (t) => {
  const rule: GiveUpReset = { shieldMaxMs: 0, giveUpAcrossWater: true };
  const w = await waterRun("key-bzero-water", rule);
  resetFieldRoomConfig();
  await colyseus.cleanup();
  const l = await lureRun("key-bzero-lure", rule);
  t.diagnostic(`ข เต็ม shield 0 · ตีข้ามน้ำ: ดาบกวาด ${w.swings} ครั้ง เข้าเนื้อ ${w.landed} ตาย ${w.killed} EXP +${w.exp} · ล่อมาริมน้ำ: ดาบกวาด ${l.swings} ครั้ง เข้าเนื้อ ${l.landed} ตาย ${l.killed} EXP +${l.exp}`);
  assert.equal(w.killed, false, "ตีข้ามน้ำฆ่าไม่ได้");
  assert.equal(w.exp, 0);
  assert.equal(l.killed, false, "ล่อมาริมน้ำฆ่าไม่ได้");
  assert.equal(l.exp, 0);
});

// (G6.91 เจ้าของสั่ง 25 ธ.ค.) เดิมตีระหว่างเดินกลับได้ 0 แม้ยืนข้างตัว · ตอนนี้ช่วงไม่รับดาเมจกันเฉพาะคนที่ยืนอีกฝั่งลำธาร คนฝั่งเดียวกันตีเข้า
test("ข เปิด: ลากสไลม์เกิน leash 600 แล้วเลือดเต็ม ล้างคนตี ตีระหว่างเดินกลับเข้าและหันมาสู้ (ฝั่งเดียวกัน) กลับถึงบ้านแล้วเลือดไม่เติมซ้ำ", async (t) => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1000, y: 800 }], spawn: { x: 1150, y: 800 }, slimeGiveUpReset: B_FULL });
  const a = await joinReady(colyseus, room, "key-reset-leash", "A");
  const me = room.state.players.get(a.sessionId)!;
  const brain = room.monster("slime-1")!;
  const slime = brain.state;
  const sweep = () =>
    sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: slime.x, aimY: slime.y });
  await sweep();
  room.advance(SWEEP_LANDS_MS);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP);
  assert.equal(brain.damageBy.size, 1);
  // ผู้เล่นถอยนำหน้าสไลม์ 200 ไปทางตะวันออกเรื่อย ๆ (ในระยะสนใจ 520) จนสไลม์ไกลบ้านเกิน 600
  let ms = 0;
  while (Math.hypot(slime.x - 1000, slime.y - 800) <= SLIME_LEAF.leashRadius && ms < 20_000) {
    me.x = slime.x + 200;
    me.y = slime.y;
    room.advance(50);
    ms += 50;
  }
  room.advance(50);
  assert.equal(slime.hp, SLIME_LEAF.maxHp, "เกิน leash แล้วเลือดเต็ม");
  assert.equal(brain.damageBy.size, 0, "ล้างรายชื่อคนตี");
  assert.equal(brain.shielded, true, "ช่วงกันตีข้ามน้ำระหว่างเดินกลับ");
  assert.equal(brain.targetSession, null, "เลิกไล่");
  // ตีระหว่างเดินกลับจากฝั่งเดียวกัน: ดาเมจเข้าเต็ม หันมาสู้
  room.advance(SWEEP_EVERY_MS);
  me.x = slime.x + 150;
  me.y = slime.y;
  const hitsBefore = a.hits.length;
  await sweep();
  room.advance(SWEEP_LANDS_MS);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "ตีระหว่างเดินกลับเข้า");
  assert.equal(brain.damageBy.size, 1);
  assert.equal(brain.targetSession, a.sessionId, "หันมาสู้");
  await until(() => a.hits.length > hitsBefore, "เครื่องผู้เล่นได้ผลการตี");
  assert.equal(a.hits.at(-1)!.damage, SWEEP, "ผลการตีที่ส่งให้เครื่องผู้เล่นไม่ใช่ 0");
  // ผู้เล่นเดินจากไป: กลับเข้าเขตเดินเล่นรอบบ้าน ช่วงกันตีข้ามน้ำหมด เลือดยังเท่าที่เหลือ
  me.x = 3000;
  me.y = 2400;
  const shieldStart = ms;
  while (brain.shielded && ms < 60_000) {
    room.advance(50);
    ms += 50;
  }
  t.diagnostic(`เดินกลับจากเกิน leash ถึงเขตบ้าน (≤ ${SLIME_LEAF.wanderRadius}) ใช้ ${((ms - shieldStart) / 1000 + SWEEP_EVERY_MS / 1000 + 0.35).toFixed(1)} วินาที ที่ความเร็วเดิน ${SLIME_LEAF.wanderSpeed}`);
  assert.equal(brain.shielded, false);
  assert.ok(Math.hypot(slime.x - 1000, slime.y - 800) <= SLIME_LEAF.wanderRadius + 1, "หมดตอนกลับถึงเขตบ้าน");
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "ไม่เติมเลือดซ้ำ");
  me.x = slime.x + 150;
  me.y = slime.y;
  await sweep();
  room.advance(SWEEP_LANDS_MS);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - 2 * SWEEP, "ถึงเขตบ้านแล้วตีเข้าตามปกติ");
});

test("ข ปิด (ตั้งปิดเอง · ค่าเริ่มเปิดตั้งแต่ G6.2): ลากเกิน leash แล้วเลือดยังเท่าเดิม จำคนตีไว้ ไม่มีช่วงไม่รับดาเมจ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1000, y: 800 }], spawn: { x: 1150, y: 800 }, slimeGiveUpReset: null });
  const a = await joinReady(colyseus, room, "key-reset-off", "A");
  const me = room.state.players.get(a.sessionId)!;
  const brain = room.monster("slime-1")!;
  const slime = brain.state;
  assert.equal(brain.giveUpReset, null, "ตั้งปิดแล้ว");
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: slime.x, aimY: slime.y });
  room.advance(SWEEP_LANDS_MS);
  let ms = 0;
  while (Math.hypot(slime.x - 1000, slime.y - 800) <= SLIME_LEAF.leashRadius && ms < 20_000) {
    me.x = slime.x + 200;
    me.y = slime.y;
    room.advance(50);
    ms += 50;
    assert.equal(brain.shielded, false);
  }
  room.advance(1000);
  assert.equal(slime.hp, SLIME_LEAF.maxHp - SWEEP, "เลือดเท่าเดิม");
  assert.equal(brain.damageBy.size, 1, "จำคนตีไว้");
  assert.equal(brain.shielded, false);
});

test("เส้นตรงผ่านกล่อง: ผ่าน ไม่ผ่าน แนวตั้ง แนวนอน แตะขอบ และลำธารจริง (ผ่านช่องสะพานไม่นับ)", () => {
  const w: CollisionWorld = { width: 1000, height: 1000, circles: [], rects: [{ x0: 100, y0: 100, x1: 200, y1: 200 }] };
  assert.equal(segmentHitsRects(w, { x: 0, y: 150 }, { x: 300, y: 150 }), true);
  assert.equal(segmentHitsRects(w, { x: 0, y: 0 }, { x: 300, y: 50 }), false);
  assert.equal(segmentHitsRects(w, { x: 150, y: 0 }, { x: 150, y: 300 }), true);
  assert.equal(segmentHitsRects(w, { x: 250, y: 0 }, { x: 250, y: 300 }), false);
  assert.equal(segmentHitsRects(w, { x: 0, y: 0 }, { x: 99, y: 99 }), false);
  assert.equal(segmentHitsRects(w, { x: 0, y: 0 }, { x: 300, y: 300 }), true);
  assert.equal(segmentHitsRects(MEADOW_WATER, ACROSS_SLIME, ACROSS_PLAYER), true, "ฉากตีข้ามน้ำ");
  assert.equal(segmentHitsRects(MEADOW_WATER, { x: 4300, y: 1450 }, { x: 4560, y: 1450 }), false, "ฝั่งเดียวกัน");
  // ใต้สะพานกลาง (4500, 2304) ลำธารเว้นช่วง y 2244–2364 ไว้ให้เดินข้าม
  const [bx, by] = MEADOW_V64_CROSSINGS[1]!;
  assert.equal(segmentHitsRects(MEADOW_WATER, { x: bx - 250, y: by }, { x: bx + 250, y: by }), false, "ผ่านช่องสะพานกลาง");
  assert.equal(segmentHitsRects(MEADOW_WATER, { x: bx - 250, y: by - 120 }, { x: bx + 250, y: by - 120 }), true, "เหนือสะพานยังเป็นน้ำ");
});
