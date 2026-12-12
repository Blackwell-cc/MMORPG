// ทดสอบการชนของแมพในห้อง: ผู้เล่นเดินชนแล้วหยุดหรือไถล มอนไม่จบในของกีดขวาง จุดเกิดไม่ทับของ · เจ้าของไฟล์: ลูกทีม ก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { C2S, ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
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
