// ทดสอบการชนของแมพในห้อง: ผู้เล่นเดินชนแล้วหยุดหรือไถล มอนไม่จบในของกีดขวาง จุดเกิดไม่ทับของ ข้ามสะพาน · เจ้าของไฟล์: ลูกทีม ก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { C2S, ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { MEADOW_V64_CROSSINGS } from "@upclass/shared/data/meadow-v64.generated.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { compileCollision, isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { HUNT_ZONE, minHomeDistance, moveBodyNoSink } from "../../src/rooms/monsters.ts";
import { join, makeRoom, newRequestId, sendAndWait, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;

before(async () => {
  colyseus = await boot(createServer(createMemoryServices()));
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
  const a = await join(colyseus, room, "key-collide-push", "A");
  const slime = room.monster("slime-1")!.state;
  const r = SLIME_LEAF.bodyRadius;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: 1200, aimY: 800 });
  room.advance(300);
  assert.equal(slime.hp, 120 - 74, "โดนดาบกวาด (ดันถอย 76)");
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
    return [...room.state.monsters.keys()].map((id) => room.monster(id)!.home);
  };
  const homes = await homesOf(7);
  assert.equal(homes.length, 9, "จำนวนเท่าเดิม 9 ตัว");
  assert.deepEqual(await homesOf(7), homes, "ตัวสุ่มเดิม บ้านเดิมทุกครั้ง");
  assert.notDeepEqual(await homesOf(8), homes, "ตัวสุ่มต่างกัน บ้านต่างกัน");
  const reachable = reachableFromSpawn();
  const s = MEADOW_01.spawn;
  for (const [i, h] of homes.entries()) {
    const at = `slime-${i + 1} (${h.x.toFixed(0)}, ${h.y.toFixed(0)})`;
    assert.ok(h.x >= HUNT_ZONE.x0 && h.x <= HUNT_ZONE.x1 && h.y >= HUNT_ZONE.y0 && h.y <= HUNT_ZONE.y1, `${at} อยู่ในเขต x 2640–5040 y 1360–2960`);
    assert.ok(Math.hypot(h.x - s.x, h.y - s.y) >= minHomeDistance(SLIME_LEAF), `${at} ห่างจุดเกิดเกิน ${minHomeDistance(SLIME_LEAF)}`);
    assert.ok(!overlaps(MEADOW, h.x, h.y, SLIME_LEAF.bodyRadius), `${at} ไม่ทับของ`);
    assert.ok(reachable(h.x, h.y), `${at} ผู้เล่นเดินจากจุดเกิดไปถึงได้`);
  }
  assert.deepEqual([HUNT_ZONE.x0, HUNT_ZONE.y0, HUNT_ZONE.x1, HUNT_ZONE.y1], [2640, 1360, 5040, 2960]);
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
    const x = HUNT_ZONE.x0 + rng() * 2400;
    const y = HUNT_ZONE.y0 + rng() * 1600;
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
  const brains = [...room.state.monsters.keys()].map((id) => room.monster(id)!);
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
  const brains = [...room.state.monsters.keys()].map((id) => room.monster(id)!);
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
      slimeSpawns: [{ x: 4960, y: 1700 }], // ฝั่งตะวันออก ห่างสะพานเหนือ (y 864) และสะพานกลาง (y 2304) หลายร้อยพิกเซล
      playerSpawn: { x: 4650, y: 1700 }, // ฝั่งตะวันตก
      playerSpawnJitter: 0,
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
