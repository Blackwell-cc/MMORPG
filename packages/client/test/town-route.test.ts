// (G2.10 แชมป์ 18 ธ.ค.) เดินในเมืองด้วยกติกาชนจริงของ town-01 และเซิร์ฟเวอร์ที่ตามหลังตัวที่ทายไว้
// - เดินไปมีนา พริม โทบี้ และประตูทุ่ง (คลิกขวาที่ NPC/ประตู หรือปุ่มนำทาง ใช้ตัวเดินตามคลิกตัวเดียวกัน) ทั้งจากจุดเกิดและจุดมาถึงจากทุ่ง ต้องถึงทุกครั้ง
// - ตัวบนเซิร์ฟเวอร์ (ตัวที่ตัดสินการย้ายแมพ) ห้ามเข้าวงประตูที่ไม่ใช่ที่หมาย
// - ตัวบนเซิร์ฟเวอร์จบในระยะคุยของ NPC (เดิมมีนา "ไกลเกิน" ต้องกดซ้ำ)
// - เฟรมช้าแบบเครื่องกระตุก (8 fps) ยังถึงทุกจุด ไม่เดินวนกลับไปกลับมา
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAP_LAYOUTS, type MapLink } from "@upclass/shared/data/maps.ts";
import { NPCS, NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { interactive } from "../src/logic/town.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision, isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { CLICK_STOP, ClickMover, NPC_STAND_SIDE, type ClickMoveRing, type ClickMoveTarget } from "../src/logic/click-move.ts";
import { normalize } from "../src/logic/input.ts";

const R = PLAYER.bodyRadius;
const SPEED = PLAYER.walkSpeed;
const TOWN = MAP_LAYOUTS["town-01"]!;
const world = compileCollision(TOWN);
const links: readonly MapLink[] = TOWN.links ?? [];
const rings: ClickMoveRing[] = links.filter((l) => l.to).map((l) => ({ x: l.x, y: l.y, radius: l.radius }));
const meadowGate = links.find((l) => l.id === "meadow-gate")!;
const SPAWN = { x: 3_840, y: 1_260 };
const ARRIVAL = { ...meadowGate.arrive! };

const npc = (id: string): ClickMoveTarget => {
  const n = NPC_BY_ID.get(id)!;
  return { x: n.x, y: n.y, kind: "npc", id, stopWithin: TALK_RANGE - CLICK_STOP.npcInsideTalkRange };
};
const TARGETS: Record<string, ClickMoveTarget> = {
  mina: npc("guild-clerk"),
  prim: npc("potion-seller"),
  toby: npc("town-buyer"),
  gate: { x: meadowGate.x, y: meadowGate.y, kind: "ground", id: meadowGate.id },
};

const inRing = (p: { x: number; y: number }, l: MapLink) => Math.hypot(p.x - l.x, p.y - l.y) <= l.radius;

/**
 * เดินตามคลิกแบบในเกม: ตัวที่ทาย = ตำแหน่งล่าสุดที่เซิร์ฟเวอร์ส่งมา + ทิศที่ส่งไปแล้วแต่เซิร์ฟเวอร์ยังไม่รับ
 * เซิร์ฟเวอร์เดินทีละ 50 ms ตามทิศล่าสุดที่ไปถึง (ไปและกลับหน่วง delayMs) · เซิร์ฟเวอร์เข้าวงประตูไหน = ย้ายแมพ จบทันที
 */
function walkTown(mover: ClickMover, from: { x: number; y: number }, o: { fps: number; delayMs: number; timerMs?: number }) {
  const TICK = 50;
  const timerMs = o.timerMs ?? 62.5;
  const frame = 1000 / o.fps;
  let server = { ...from };
  let acc = 0;
  let lastCb = 0;
  let nextCb = 0;
  let ack = 0;
  let seq = 0;
  let crossed: string | undefined;
  const sent: { seq: number; at: number; dir: { x: number; y: number } }[] = [];
  const patches = [{ at: 0, pos: { ...from }, ack: 0 }];
  const serverUntil = (t: number) => {
    for (; nextCb <= t && !crossed; nextCb += timerMs) {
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
      for (; acc >= TICK && !crossed; acc -= TICK) {
        server = moveBody(world, server.x, server.y, (n.x * SPEED * TICK) / 1000, (n.y * SPEED * TICK) / 1000, R);
        crossed = links.find((l) => l.to && inRing(server, l))?.id;
      }
      patches.push({ at: nextCb + o.delayMs, pos: { ...server }, ack });
    }
  };
  let me = { ...from };
  let now = 0;
  while (now < 90_000 && mover.active && !crossed) {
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
  return { me, server, now, crossed };
}

test("town walk (right-click or guide) with the server behind: reaches Mina, Prim, Toby and the meadow gate from the spawn and the gate arrival, never through another gate", () => {
  const bad: string[] = [];
  let runs = 0;
  for (const [fromName, from] of Object.entries({ spawn: SPAWN, arrival: ARRIVAL })) {
    for (const [name, target] of Object.entries(TARGETS)) {
      // 8 fps = เครื่องกระตุก (ก้าวละ ~27 px): โค้ดเดิมเดินวนจุดเลี้ยวไม่จบ (พริมเกิน 1 นาที) · 250 ms = เน็ตช้า
      for (const fps of [8, 30, 144]) {
        for (const delayMs of [1, 120, 250]) {
          const mover = new ClickMover({ radius: R });
          mover.setWorld(world, rings);
          const label = `${fromName}→${name} ${fps}fps ${delayMs}ms`;
          runs++;
          if (!mover.start(from, target, 0)) {
            bad.push(`${label}: refused (${mover.lastStop})`);
            continue;
          }
          const { server, now, crossed } = walkTown(mover, from, { fps, delayMs });
          if (name === "gate") {
            if (crossed !== meadowGate.id) bad.push(`${label}: did not enter the meadow gate (${crossed ?? mover.lastStop}) at (${server.x.toFixed(0)}, ${server.y.toFixed(0)})`);
            continue;
          }
          if (crossed) {
            bad.push(`${label}: walked into gate ${crossed}`);
            continue;
          }
          const gap = Math.hypot(server.x - target.x, server.y - target.y);
          if (mover.lastStop !== "arrived" || gap > TALK_RANGE - 16) {
            bad.push(`${label}: ${mover.lastStop ?? "still walking"} after ${(now / 1000).toFixed(1)}s, server ${gap.toFixed(0)} px from the NPC`);
          }
        }
      }
    }
  }
  assert.deepEqual(bad, [], `${bad.length}/${runs} failed`);
});

test("a right-click past a gate ring stops outside the ring instead of walking through it (only a click on the gate enters it)", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(world, rings);
  const past = { x: meadowGate.x, y: meadowGate.y - meadowGate.radius - 60 };
  assert.ok(!isBlocked(world, past.x, past.y, R), "the point behind the gate is open ground");
  assert.equal(mover.start(ARRIVAL, past, 0), true);
  const { server, crossed } = walkTown(mover, ARRIVAL, { fps: 60, delayMs: 60 });
  assert.equal(crossed, undefined, `server body entered ${crossed} at (${server.x.toFixed(0)}, ${server.y.toFixed(0)})`);
  assert.equal(mover.lastStop, "arrived");
  assert.ok(Math.hypot(server.x - meadowGate.x, server.y - meadowGate.y) > meadowGate.radius + R, "stopped outside the ring");
});

test("if the body drifts toward a gate ring the walk was avoiding (route planned from a stale spot), the walk stops before the ring", () => {
  // วางทางจากตำแหน่งเก่า (ทาย ณ จุดมาถึงจากทุ่งแต่จริง ๆ ตัวอยู่ใต้ประตู) แล้วตัวจริงเดินขึ้นเหนือตรงเข้าประตู
  const mover = new ClickMover({ radius: R });
  mover.setWorld(world, rings);
  assert.equal(mover.start(ARRIVAL, TARGETS.toby!, 0), true);
  let pos = { x: meadowGate.x, y: meadowGate.y + meadowGate.radius + 60 };
  let now = 0;
  let entered = false;
  while (mover.active && now < 5_000) {
    now += 1000 / 60;
    mover.steer(pos, now, pos);
    pos = moveBody(world, pos.x, pos.y, 0, (-SPEED * (1000 / 60)) / 1000, R); // ถูกดันขึ้นเหนือทุกเฟรม
    if (mover.active && inRing(pos, meadowGate)) entered = true;
  }
  assert.equal(entered, false, "stopped before the body reached the meadow gate ring");
  assert.equal(mover.lastStop, "blocked");
});

test("standing inside a gate ring (just arrived on its edge) can still walk out of it", () => {
  const mover = new ClickMover({ radius: R });
  mover.setWorld(world, rings);
  const onEdge = { x: meadowGate.x, y: meadowGate.y + meadowGate.radius + R - 4 };
  assert.equal(mover.start(onEdge, { x: ARRIVAL.x, y: ARRIVAL.y + 200 }, 0), true);
});

test("walking around in circles without getting closer re-plans, then stops as blocked instead of looping for a minute", () => {
  // ตัวถูกดันกลับไปจุดเดิมทุก 0.5 วินาที (เหมือนเซิร์ฟเวอร์ดึงกลับซ้ำ ๆ): ยังขยับทุกเฟรม ตัวจับติดเดิมไม่ทำงาน
  const open: CollisionWorld = { width: 2_000, height: 2_000, circles: [], rects: [] };
  const mover = new ClickMover({ radius: R });
  mover.setWorld(open);
  const from = { x: 200, y: 1_000 };
  assert.equal(mover.start(from, { x: 1_800, y: 1_000 }, 0), true);
  let pos = { ...from };
  let now = 0;
  const frame = 1000 / 60;
  while (mover.active && now < 60_000) {
    now += frame;
    if (Math.round(now) % 500 < frame) pos = { ...from };
    const dir = normalize(mover.steer(pos, now, pos));
    pos = moveBody(open, pos.x, pos.y, (dir.x * SPEED * frame) / 1000, (dir.y * SPEED * frame) / 1000, R);
  }
  assert.equal(mover.active, false);
  assert.equal(mover.lastStop, "blocked");
  assert.ok(now < 15_000, `gave up after ${(now / 1000).toFixed(1)}s`);
  assert.equal(mover.log.at(-1)!.replans, 2);
});

test("a click on a building's roof goes to the side facing the player, not around the back", () => {
  // คลิกตรงกลางกล่องทึบ: จุดที่ห่างคลิกเท่ากันมีทั้งฝั่งเหนือและใต้ ต้องเลือกฝั่งที่เรายืน
  const house: CollisionWorld = { width: 1_000, height: 1_000, circles: [], rects: [{ x0: 400, y0: 400, x1: 600, y1: 600 }] };
  for (const [from, side] of [
    [{ x: 500, y: 150 }, "north"],
    [{ x: 500, y: 850 }, "south"],
  ] as const) {
    const mover = new ClickMover({ radius: R });
    mover.setWorld(house);
    assert.equal(mover.start(from, { x: 500, y: 500 }, 0), true);
    const end = mover.log.at(-1)!.route!.at(-1)!;
    assert.ok(side === "north" ? end.y < 400 : end.y > 600, `from the ${side} the walk ends on the ${side} side (${end.x}, ${end.y})`);
  }
});

// (G10.66 แชมป์ 25 ธ.ค. 2026) เดินไปคุย NPC ทุกตัวในเมืองจากบน ล่าง ซ้าย ขวา: หยุดหน้าหรือข้าง NPC ไม่หยุดหลังตัว
// (เดิมมาจากบนหยุดหลังครูนาเดีย ตัวเราถูกตัวครูและป้ายชื่อบัง) · ตัวบนเซิร์ฟเวอร์อยู่ในระยะคุย · ไม่เข้าประตู
test("G10.66 walking to every town NPC from above, below, left and right stops in front of or beside it, inside talk range", () => {
  const people = NPCS.filter((n) => n.mapId === TOWN.id && interactive(n));
  assert.ok(people.length >= 8, "town NPCs");
  const probe = new ClickMover({ radius: R });
  probe.setWorld(world, rings);
  const bad: string[] = [];
  const fallback: string[] = [];
  let runs = 0;
  for (const n of people) {
    const sides = { above: { x: n.x, y: n.y - 320 }, below: { x: n.x, y: n.y + 320 }, left: { x: n.x - 320, y: n.y }, right: { x: n.x + 320, y: n.y } };
    for (const [side, want] of Object.entries(sides)) {
      const from = probe.reachableNear(SPAWN, want, 40);
      if (!from) {
        bad.push(`${n.id} ${side}: no open ground to start from`);
        continue;
      }
      for (const delayMs of [60, 250]) {
        runs++;
        const label = `${n.id} from ${side} ${delayMs}ms`;
        const mover = new ClickMover({ radius: R });
        mover.setWorld(world, rings);
        if (!mover.start(from, npc(n.id), 0)) {
          bad.push(`${label}: refused (${mover.lastStop})`);
          continue;
        }
        const rec = mover.walking!;
        const { server, crossed } = walkTown(mover, from, { fps: 60, delayMs });
        const gap = Math.hypot(server.x - n.x, server.y - n.y);
        if (crossed) bad.push(`${label}: walked into gate ${crossed}`);
        else if (mover.lastStop !== "arrived" || gap > TALK_RANGE - 16) bad.push(`${label}: ${mover.lastStop}, server ${gap.toFixed(0)} px away`);
        else if (!rec.stand) fallback.push(label);
        // ตัวบนเซิร์ฟเวอร์ขาดจากจุดยืนได้ราว 30 px: หลัง NPC = สูงกว่าเท้าเกิน 30 px และซ้อนตัว NPC
        else if (server.y < n.y - 30 && Math.abs(server.x - n.x) < NPC_STAND_SIDE - 30) bad.push(`${label}: stopped behind at (${server.x.toFixed(0)}, ${server.y.toFixed(0)})`);
      }
    }
  }
  assert.deepEqual(bad, [], `${bad.length}/${runs} failed`);
  // ทุก NPC ในเมืองมีจุดยืนหน้าหรือข้างที่เดินถึง: ไม่มีตัวไหนต้องใช้การหยุดแบบเดิม
  assert.deepEqual(fallback.filter((l) => !/ from below /.test(l)), [], "only a walk from below may already be in front and stop the old way");
});
