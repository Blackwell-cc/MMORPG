// คลิกขวาเดิน (ลูกทีม ง 13 ธ.ค.): เดินอ้อมของกีดขวาง หยุดเมื่อถึง/ติด/ไม่มีทาง/ถูกสั่งหยุด
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision, isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { ClickMover, NPC_STAND_MAX, NPC_STAND_MIN, behindNpc, type ClickMoveTarget } from "../src/logic/click-move.ts";
import { normalize } from "../src/logic/input.ts";

const R = PLAYER.bodyRadius;
const SPEED = PLAYER.walkSpeed;
const FRAME = 1000 / 60;

// กำแพงแนวตั้งที่ x 480–520 มีช่องเดียวที่ y 600–700 (เหมือน route.test.ts)
const wall: CollisionWorld = {
  width: 1_000,
  height: 1_000,
  circles: [],
  rects: [
    { x0: 480, y0: 0, x1: 520, y1: 600 },
    { x0: 480, y0: 700, x1: 520, y1: 1_000 },
  ],
};

/** เดินตามคลิกด้วยกติกาชนเดียวกับเกม (ทีละเฟรม) จนหยุด คืนตำแหน่งที่ผ่าน */
function walk(world: CollisionWorld, mover: ClickMover, from: { x: number; y: number }, startedAt = 0, maxMs = 20_000) {
  let pos = { ...from };
  const path = [pos];
  let now = startedAt;
  for (let t = 0; t < maxMs && mover.active; t += FRAME) {
    now += FRAME;
    const dir = normalize(mover.steer(pos, now));
    pos = moveBody(world, pos.x, pos.y, (dir.x * SPEED * FRAME) / 1000, (dir.y * SPEED * FRAME) / 1000, R);
    path.push(pos);
  }
  return { pos, path, now };
}

test("right-click walk goes around a wall through the only gap and stops at the clicked point", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const from = { x: 200, y: 200 };
  const to = { x: 800, y: 210 };
  assert.equal(mover.start(from, { x: to.x, y: to.y }, 1_000), true);
  const { pos, path } = walk(wall, mover, from, 1_000);
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(Math.hypot(pos.x - to.x, pos.y - to.y) <= 16, `stopped near the click (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
  assert.ok(path.every((p) => !isBlocked(wall, p.x, p.y, R - 0.5)), "never inside the wall");
  const crossing = path.find((p, i) => i > 0 && path[i - 1]!.x < 500 && p.x >= 500);
  assert.ok(crossing && crossing.y > 600 && crossing.y < 700, `crossed the wall inside the gap (y ${crossing?.y.toFixed(0)})`);
  const rec = mover.log.at(-1)!;
  assert.ok(rec.route && rec.route.length >= 3, "route has turns");
  assert.ok((rec.routePx ?? 0) > 600, "route is longer than the straight line");
});

test("clicking inside an obstacle walks to the nearest free spot next to it", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const from = { x: 300, y: 300 };
  assert.equal(mover.start(from, { x: 500, y: 300 }, 0), true);
  const { pos } = walk(wall, mover, from);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(pos.x < 480 - R + 1 && pos.x > 480 - R - 30, `stops at the wall face (x ${pos.x.toFixed(1)})`);
  assert.ok(!isBlocked(wall, pos.x, pos.y, R - 0.5));
});

// ห้องปิดตายกลางแมพ
const boxed: CollisionWorld = {
    width: 1_000,
    height: 1_000,
    circles: [],
    rects: [
      { x0: 600, y0: 600, x1: 900, y1: 620 },
      { x0: 600, y0: 880, x1: 900, y1: 900 },
      { x0: 600, y0: 600, x1: 620, y1: 900 },
      { x0: 880, y0: 600, x1: 900, y1: 900 },
    ],
};

test("clicking inside a closed-off spot walks to the nearest point that can be reached (outside its wall)", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(boxed);
  const from = { x: 200, y: 750 };
  assert.equal(mover.start(from, { x: 680, y: 750 }, 0), true); // ใกล้ผนังตะวันตกกว่าตะวันออก
  const { pos } = walk(boxed, mover, from);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(pos.x < 600 - R + 1 && pos.x > 600 - R - 30 && Math.abs(pos.y - 750) < 20, `stopped outside the west wall (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)})`);
});

test("no reachable spot near the click (player shut in) is refused: nothing moves and the reason is no-route", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(boxed);
  const inside = { x: 750, y: 750 };
  const t0 = performance.now();
  assert.equal(mover.start(inside, { x: 100, y: 100 }, 0), false);
  assert.ok(performance.now() - t0 < 50, "refused without searching the whole map");
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "no-route");
  assert.deepEqual(mover.steer(inside, 10), { x: 0, y: 0 });
});

test("not moving for a while (body held in place) stops the walk as blocked", () => {
  const mover = new ClickMover({ radius: R, stuckMs: 600 });
  mover.setWorld(wall);
  const pos = { x: 200, y: 200 };
  mover.start(pos, { x: 400, y: 200 }, 0);
  let now = 0;
  let dir = mover.steer(pos, now);
  assert.notDeepEqual(dir, { x: 0, y: 0 });
  while (mover.active && now < 2_000) {
    now += FRAME;
    dir = mover.steer(pos, now); // ตัวไม่ขยับเลย (เช่น ล้มอยู่ หรือชนสิ่งที่ทางไม่รู้)
  }
  assert.equal(mover.lastStop, "blocked");
  assert.ok(now >= 600 && now < 700, `gave up after about 600 ms (${now.toFixed(0)})`);
  assert.deepEqual(dir, { x: 0, y: 0 });
});

// (G2.9) เกมค้างเฟรมเดียวนาน (โหลดภาพ สลับหน้าต่าง เครื่องหนัก): steer เห็นตำแหน่งก่อนเดินของเฟรมนั้น ตัวไม่ได้ติด
const open: CollisionWorld = { width: 2_000, height: 2_000, circles: [], rects: [] };

/** เดินตามคลิกด้วยเฟรมยาวตามที่ให้ (ms ต่อเฟรม) · ตัวขยับหลัง steer ด้วยเวลาของเฟรมนั้น เหมือนเกม */
function walkFrames(world: CollisionWorld, mover: ClickMover, from: { x: number; y: number }, frames: number[]) {
  let pos = { ...from };
  let now = 0;
  for (const ms of frames) {
    if (!mover.active) break;
    now += ms;
    const dir = normalize(mover.steer(pos, now));
    pos = moveBody(world, pos.x, pos.y, (dir.x * SPEED * ms) / 1000, (dir.y * SPEED * ms) / 1000, R);
  }
  return { pos, now };
}

test("one long frame (700 ms) mid-walk does not stop the walk as blocked; it still arrives", () => {
  // เฟรมเร็ว (180 fps เหมือนที่วัดในเบราว์เซอร์) เดินเฟรมละ 1.2 px ไม่ถึง progressPx 3 จึงเห็น "ขยับ" ทุก 3 เฟรม
  const FAST = 1000 / 180;
  const frames = [...Array(20).fill(FAST), 700, ...Array(600).fill(FAST)];
  const from = { x: 200, y: 1_000 };
  const to = { x: 600, y: 1_000 };
  const mover = new ClickMover({ radius: R });
  mover.setWorld(open);
  assert.equal(mover.start(from, to, 0), true);
  const { pos } = walkFrames(open, mover, from, frames);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(Math.hypot(pos.x - to.x, pos.y - to.y) <= 16, `arrived near the click (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
  // ไม่จำกัดเฟรม (แบบเดิม) = เฟรมเดียวกันนี้หยุดเป็นติดทันทีหลังค้าง
  const old = new ClickMover({ radius: R, frameCapMs: Infinity });
  old.setWorld(open);
  old.start(from, to, 0);
  walkFrames(open, old, from, frames);
  assert.equal(old.lastStop, "blocked");
});

test("really stuck with slow frames (150 ms each) still stops as blocked, a little later", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(open);
  const pos = { x: 200, y: 1_000 };
  mover.start(pos, { x: 600, y: 1_000 }, 0);
  let now = 0;
  while (mover.active && now < 5_000) {
    now += 150;
    mover.steer(pos, now); // ตัวไม่ขยับเลย
  }
  assert.equal(mover.lastStop, "blocked");
  assert.ok(now > 600 && now <= 1_200, `gave up after 7 slow frames (${now} ms)`);
});

test("really stuck through one long frame still stops as blocked", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(open);
  const pos = { x: 200, y: 1_000 };
  mover.start(pos, { x: 600, y: 1_000 }, 0);
  let now = 0;
  now += 700;
  mover.steer(pos, now); // ค้างเฟรมเดียว 700 ms นับแค่ 100 ms
  assert.equal(mover.active, true);
  while (mover.active && now < 5_000) {
    now += FRAME;
    mover.steer(pos, now);
  }
  assert.equal(mover.lastStop, "blocked");
  assert.ok(now > 1_150 && now < 1_300, `gave up about 500 ms of normal frames after the long one (${now.toFixed(0)} ms)`);
});

test("cancel (WASD pressed, map change, dialog) stops at once and records why", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  mover.start({ x: 200, y: 200 }, { x: 400, y: 200 }, 0);
  mover.cancel("keys", { x: 210, y: 200 }, 50);
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "keys");
  assert.deepEqual(mover.steer({ x: 210, y: 200 }, 60), { x: 0, y: 0 });
  // เปลี่ยนแมพ = หยุด
  mover.start({ x: 200, y: 200 }, { x: 400, y: 200 }, 100);
  mover.setWorld({ ...wall });
  assert.equal(mover.lastStop, "map");
  // คลิกใหม่ระหว่างเดิน = เปลี่ยนที่หมาย (ของเดิมบันทึกว่า replaced)
  mover.start({ x: 200, y: 200 }, { x: 400, y: 200 }, 200);
  mover.start({ x: 200, y: 200 }, { x: 200, y: 400 }, 210);
  assert.equal(mover.log.at(-2)!.stop, "replaced");
  assert.equal(mover.active, true);
});

test("right-click on an NPC or monster walks up to it and stops short, without passing it", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const from = { x: 200, y: 650 };
  const npc: ClickMoveTarget = { x: 800, y: 650, stopWithin: 110, kind: "npc", id: "npc-1" };
  mover.start(from, npc, 0);
  const { pos, path } = walk(wall, mover, from);
  assert.equal(mover.lastStop, "arrived");
  const d = Math.hypot(pos.x - npc.x, pos.y - npc.y);
  assert.ok(d <= 110 && d > 90, `stopped within talk distance, not on top (${d.toFixed(1)})`);
  assert.ok(path.every((p) => p.x <= npc.x), "never walked past it");
  assert.equal(mover.log.at(-1)!.kind, "npc");
});

test("a moving monster target: the walk re-aims when it moves away", () => {
  const mover = new ClickMover({ radius: R, retargetMs: 200, retargetPx: 30 });
  mover.setWorld(wall);
  const monster = { x: 400, y: 200 };
  const from = { x: 100, y: 200 };
  mover.start(from, { x: monster.x, y: monster.y, stopWithin: 90, follow: () => monster, kind: "monster", id: "m1" }, 0);
  let pos = { ...from };
  let now = 0;
  while (mover.active && now < 10_000) {
    now += FRAME;
    if (now > 400) monster.y = 380; // มอนเดินลงไปทางใต้
    const dir = normalize(mover.steer(pos, now));
    pos = moveBody(wall, pos.x, pos.y, (dir.x * SPEED * FRAME) / 1000, (dir.y * SPEED * FRAME) / 1000, R);
  }
  assert.equal(mover.lastStop, "arrived");
  assert.ok(Math.hypot(pos.x - monster.x, pos.y - monster.y) <= 90, `ended next to where the monster went (${pos.x.toFixed(0)}, ${pos.y.toFixed(0)})`);
});

test("meadow: a click across trees and water finds a walkable route quickly (grid built once per map)", () => {
  const world = compileCollision(MEADOW_01);
  const mover = new ClickMover({ radius: R });
  mover.setWorld(world);
  const spawn = MEADOW_01.spawn;
  const t0 = performance.now();
  assert.equal(mover.start(spawn, { x: spawn.x + 600, y: spawn.y + 300 }, 0), true);
  const first = performance.now() - t0;
  const t1 = performance.now();
  mover.start(spawn, { x: spawn.x - 500, y: spawn.y - 250 }, 10);
  const second = performance.now() - t1;
  const rec = mover.log.at(-1)!;
  assert.ok(rec.route && rec.route.every((p) => !isBlocked(world, p.x, p.y, R)), "every turn of the route is a free spot");
  // ไม่ใช่เกณฑ์ความเร็วของเครื่องเจ้าของ แค่กันพลาดหนัก (เช่น สร้างตารางใหม่ทุกคลิก)
  assert.ok(second < first || second < 60, `second click reuses the grid (first ${first.toFixed(1)} ms, second ${second.toFixed(1)} ms)`);
});

test("meadow bridge: turning a corner early into the end of the rail slides past it instead of getting stuck", () => {
  // เลี้ยวไกล (turnReach 40) จงใจให้เลี้ยวขวาตอนตัวยังอยู่ข้างปลายราวเหนือของสะพาน: ทิศขวาตรง ๆ ชนหน้าราว ไม่ไถล
  const world = compileCollision(MEADOW_01);
  const mover = new ClickMover({ radius: R, turnReach: 40 });
  mover.setWorld(world);
  const from = { x: 4_300, y: 2_100 };
  const to = { x: 4_600, y: 2_300 }; // บนพื้นสะพาน
  assert.equal(mover.start(from, to, 0), true);
  const { pos, path } = walk(world, mover, from);
  assert.equal(mover.lastStop, "arrived", `stopped ${mover.lastStop} at (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
  assert.ok(Math.hypot(pos.x - to.x, pos.y - to.y) <= 24, `ended ${Math.hypot(pos.x - to.x, pos.y - to.y).toFixed(1)} px from the click`);
  for (const p of path) assert.equal(isBlocked(world, p.x, p.y, R - 0.5), false);
});

/**
 * เกมกับเซิร์ฟเวอร์จริง: เซิร์ฟเวอร์เดินทีละจังหวะ 50 ms จากตัวจับเวลาหยาบ (Windows ราว 15.6 ms) จังหวะที่ตามไม่ทันใช้ทิศล่าสุดซ้ำ
 * ตัวเรา = ตำแหน่งที่เซิร์ฟเวอร์ยืนยัน + เล่นทิศที่ส่งไปแต่เซิร์ฟเวอร์ยังไม่ใช้ซ้ำ (เหมือนตัวทาย)
 * คืนตำแหน่งสุดท้ายทั้งสองฝั่ง
 */
function walkWithServer(
  world: CollisionWorld,
  mover: ClickMover,
  from: { x: number; y: number },
  o: { fps: number; timerMs: number; delayMs: number; phaseMs: number },
) {
  const TICK = 50;
  const frame = 1000 / o.fps;
  let server = { ...from };
  let acc = 0;
  let lastCb = 0;
  let nextCb = o.phaseMs;
  let ack = 0;
  let seq = 0;
  const sent: { seq: number; at: number; dir: { x: number; y: number } }[] = [];
  const patches = [{ at: 0, pos: { ...from }, ack: 0 }];
  const serverUntil = (t: number) => {
    for (; nextCb <= t; nextCb += o.timerMs) {
      acc += nextCb - lastCb;
      lastCb = nextCb;
      let dir = { x: 0, y: 0 };
      for (let i = sent.length - 1; i >= 0; i--) {
        if (sent[i]!.at + o.delayMs <= nextCb) {
          dir = sent[i]!.dir;
          ack = sent[i]!.seq;
          break;
        }
      }
      const n = normalize(dir);
      for (; acc >= TICK; acc -= TICK) server = moveBody(world, server.x, server.y, (n.x * SPEED * TICK) / 1000, (n.y * SPEED * TICK) / 1000, R);
      patches.push({ at: nextCb + o.delayMs, pos: { ...server }, ack });
    }
  };
  let me = { ...from };
  let now = 0;
  while (now < 15_000 && mover.active) {
    now += frame;
    serverUntil(now);
    const seen = patches.filter((p) => p.at <= now).at(-1)!;
    me = { ...seen.pos };
    for (const s of sent) {
      if (s.seq <= seen.ack) continue;
      const n = normalize(s.dir);
      me = moveBody(world, me.x, me.y, (n.x * SPEED * frame) / 1000, (n.y * SPEED * frame) / 1000, R);
    }
    sent.push({ seq: ++seq, at: now, dir: mover.steer(me, now, seen.pos) });
  }
  sent.push({ seq: ++seq, at: now, dir: { x: 0, y: 0 } });
  serverUntil(now + 1_000);
  return { me, server };
}

test("meadow bridge with the server a tick or two behind: the server body also gets past the end of the rail", () => {
  // พบจาก e2e: ตัวที่ทายไว้เลี้ยวผ่านมุมราวได้ แต่เซิร์ฟเวอร์ได้ทิศขวาตอนยังชิดหน้าราว (ทิศใต้/ตะวันออกเฉียงใต้สลับทุกเฟรม
  // เซิร์ฟเวอร์อ่านได้ไม่ครบ) แล้วดันหน้าราวอยู่กับที่ · ต้องถือทิศไม่สลับทุกเฟรม และเลือกทิศที่เซิร์ฟเวอร์ก็เดินได้
  const world = compileCollision(MEADOW_01);
  const to = { x: 4_760, y: 2_072 };
  const bad: string[] = [];
  let runs = 0;
  for (const from of [{ x: 4_287.1, y: 2_082.5 }, { x: 4_307.2, y: 2_064.6 }, { x: 4_323.6, y: 2_070.1 }]) {
    for (const fps of [144, 230]) {
      for (const delayMs of [1, 60]) {
        for (const phaseMs of [0, 31, 43]) {
          const mover = new ClickMover({ radius: R });
          mover.setWorld(world);
          assert.equal(mover.start(from, to, 0), true);
          const { me, server } = walkWithServer(world, mover, from, { fps, timerMs: 62.5, delayMs, phaseMs });
          runs++;
          const gap = Math.hypot(server.x - to.x, server.y - to.y);
          if (mover.lastStop !== "arrived" || gap > 30) {
            bad.push(`(${from.x}, ${from.y}) ${fps} fps delay ${delayMs} phase ${phaseMs}: ${mover.lastStop ?? "still walking"} · me (${me.x.toFixed(1)}, ${me.y.toFixed(1)}) server (${server.x.toFixed(1)}, ${server.y.toFixed(1)})`);
          }
        }
      }
    }
  }
  assert.deepEqual(bad, [], `${bad.length}/${runs} stuck`);
});

// (G10.20) ตัวนำทางบทสอนต้องรู้ว่าบันทึกไหนคือการเดินของตัวเอง: walking = ตัวเดียวกับที่ onStop ส่งตอนหยุด
test("walking is the record of the walk in progress, the same object onStop delivers; a refused click never becomes it", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(wall);
  const stops: unknown[] = [];
  mover.onStop = (rec) => stops.push(rec);
  const from = { x: 200, y: 200 };
  const idle = mover.walking;
  assert.equal(idle, undefined);
  assert.equal(mover.start(from, { x: 300, y: 210 }, 1_000), true);
  const mine = mover.walking;
  assert.ok(mine);
  assert.equal(mine.at, 1_000);
  // คลิกใหม่ระหว่างเดิน: การเดินเดิมหยุดด้วย replaced และ walking เปลี่ยนเป็นการเดินใหม่
  assert.equal(mover.start(from, { x: 250, y: 400 }, 1_100), true);
  assert.equal(stops.length, 1);
  assert.equal(stops[0], mine, "onStop delivers the very record walking returned");
  assert.equal(mine.stop, "replaced");
  const second = mover.walking;
  assert.ok(second && second !== mine && second.at === 1_100);
  walk(wall, mover, from, 1_100);
  assert.equal(stops.at(-1), second);
  assert.equal(second.stop, "arrived");
  const after = mover.walking;
  assert.equal(after, undefined, "nothing in progress after it stops");
  // คลิกที่หาทางไม่ได้: อยู่ใน log แต่ไม่ใช่การเดินที่กำลังเดิน
  mover.setWorld(boxed);
  assert.equal(mover.start({ x: 750, y: 750 }, { x: 100, y: 100 }, 2_000), false);
  assert.equal(mover.log.at(-1)!.stop, "no-route");
  const refused = mover.walking;
  assert.equal(refused, undefined);
});

// (G10.66 แชมป์ 25 ธ.ค. 2026) เดินไปคุย NPC: ไปจุดยืนหน้าหรือข้าง ไม่หยุดหลังตัว NPC (ตัวเราถูกตัว NPC และป้ายชื่อบัง)
test("G10.66 walking to an NPC from above stops beside or in front, never behind; already in front = stop the old way", () => {
  const open: CollisionWorld = { width: 1_000, height: 1_000, circles: [], rects: [] };
  const at = { x: 500, y: 500 };
  const target: ClickMoveTarget = { x: at.x, y: at.y, kind: "npc", id: "n", stopWithin: 80 };
  for (const from of [{ x: 500, y: 150 }, { x: 470, y: 420 }, { x: 150, y: 500 }, { x: 850, y: 480 }, { x: 500, y: 900 }]) {
    const m = new ClickMover({ radius: R });
    m.setWorld(open);
    assert.equal(m.start(from, target, 0), true);
    const stand = m.walking!.stand!;
    assert.ok(stand, `stand spot from (${from.x}, ${from.y})`);
    const gap = Math.hypot(stand.x - at.x, stand.y - at.y);
    assert.ok(gap >= NPC_STAND_MIN && gap <= NPC_STAND_MAX, `in talk range, not on the NPC (${gap.toFixed(0)})`);
    assert.equal(behindNpc(stand, at), false, `not behind from (${from.x}, ${from.y})`);
    assert.deepEqual(m.walking!.clicked, at, "the record keeps the NPC that was clicked");
    const end = walk(open, m, from).pos;
    assert.equal(m.lastStop, "arrived");
    assert.ok(Math.hypot(end.x - stand.x, end.y - stand.y) <= 12, "walks to the spot");
  }
  const near = new ClickMover({ radius: R });
  near.setWorld(open);
  assert.equal(near.start({ x: 510, y: 560 }, target, 0), true);
  assert.equal(near.walking!.stand, undefined, "already in front inside the stop range: no extra walk");
  // ไม่มีพื้นรอบ NPC ที่เดินถึง (ปิดล้อม) = หยุดแบบเดิม
  const boxed: CollisionWorld = { width: 1_000, height: 1_000, circles: [], rects: [
    { x0: 380, y0: 380, x1: 620, y1: 470 }, { x0: 380, y0: 530, x1: 620, y1: 620 }, { x0: 380, y0: 470, x1: 470, y1: 530 }, { x0: 530, y0: 470, x1: 620, y1: 530 },
  ] };
  const shut = new ClickMover({ radius: R });
  shut.setWorld(boxed);
  shut.start({ x: 500, y: 150 }, target, 0);
  assert.equal(shut.walking?.stand, undefined, "no reachable spot: today's stop");
  assert.ok(behindNpc({ x: 500, y: 440 }, at) && !behindNpc({ x: 590, y: 440 }, at) && !behindNpc({ x: 500, y: 560 }, at));
});

test("(G6.186) feet held by a monster for longer than the stuck time: the walk waits and then arrives by itself", () => {
  for (const hold of [true, false]) {
    const mover = new ClickMover({ radius: R });
    mover.setWorld(wall);
    let pos = { x: 200, y: 200 }, now = 1_000, steered = 0;
    assert.equal(mover.start(pos, { x: 420, y: 200 }, now), true);
    while (mover.active && now < 9_000) {
      now += FRAME;
      const held = now > 1_300 && now < 5_300;
      if (held && hold) mover.held(now);
      const dir = normalize(mover.steer(pos, now));
      if (held) { if (dir.x) steered++; continue; }
      pos = moveBody(wall, pos.x, pos.y, (dir.x * SPEED * FRAME) / 1000, (dir.y * SPEED * FRAME) / 1000, R);
    }
    assert.equal(mover.lastStop, hold ? "arrived" : "blocked");
    if (hold) assert.ok(steered > 200, "the direction stays pressed while held, the room walks on by itself");
  }
});
