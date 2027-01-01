// (แชมป์ 26 ธ.ค. 2026) G2.16 พุ่งแล้วนำทาง/AUTO ไปต่อ · G2.17 คลิกซ้ายวิ่งไปตีมอน · G12.25 นำทางกับ AUTO ไม่ทำงานพร้อมกัน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DASH } from "@upclass/shared/data/dash.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { isBlocked, moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { CLICK_ATTACK, ClickAttack, monsterUnder } from "../src/logic/click-attack.ts";
import { ClickMover } from "../src/logic/click-move.ts";
import { normalize } from "../src/logic/input.ts";
import { collisionFor, layoutFor } from "../src/logic/map-collision.ts";

const R = PLAYER.bodyRadius;
const FRAME = 1000 / 60;
const PAUSE = 50;
type P = { x: number; y: number };

/** เดินทีละเฟรมจนหยุด และพุ่งตามทางทุก everyMs แบบเดียวกับฉาก (ระหว่างพุ่งไม่เดินตามทิศที่ตัวเดินบอก) */
function walk(world: CollisionWorld, mover: ClickMover, from: P, everyMs: number, maxMs = 60_000) {
  let pos = { ...from };
  let now = 0;
  let next = 200;
  let dash: { until: number; dir: P } | undefined;
  const path: P[] = [pos];
  const dashes: { from: P; dir: P }[] = [];
  while (mover.active && now < maxMs) {
    now += FRAME;
    const steer = normalize(mover.steer(pos, now));
    if (!mover.active) break;
    if (now >= next && !dash) {
      const dir = mover.dashDir(pos, DASH.distance);
      assert.ok(dir, "กำลังเดินอยู่ต้องมีทิศพุ่ง");
      assert.ok(Math.abs(Math.hypot(dir.x, dir.y) - 1) < 1e-6);
      dash = { until: now + DASH.durationMs, dir };
      dashes.push({ from: pos, dir });
      mover.dashed(now + DASH.durationMs + PAUSE);
      next = now + everyMs;
    }
    if (dash) {
      const step = (DASH.distance * FRAME) / DASH.durationMs;
      if (now < dash.until) pos = moveBody(world, pos.x, pos.y, dash.dir.x * step, dash.dir.y * step, R);
      else if (now >= dash.until + PAUSE) dash = undefined;
    } else pos = moveBody(world, pos.x, pos.y, (steer.x * PLAYER.walkSpeed * FRAME) / 1000, (steer.y * PLAYER.walkSpeed * FRAME) / 1000, R);
    path.push(pos);
  }
  return { pos, path, now, dashes };
}

test("G2.16 พุ่งระหว่างเดิน: การเดินเดิมไปต่อจนถึงที่หมาย (บันทึกเดียวกัน) เร็วกว่าไม่พุ่ง ไม่ทะลุกำแพง", () => {
  const wall: CollisionWorld = { width: 1000, height: 1000, circles: [], rects: [{ x0: 480, y0: 0, x1: 520, y1: 600 }, { x0: 480, y0: 700, x1: 520, y1: 1000 }] };
  const from = { x: 200, y: 200 };
  const run = (everyMs: number) => {
    const mover = new ClickMover({ radius: R });
    const stops: string[] = [];
    mover.onStop = (r) => stops.push(r.stop!);
    mover.setWorld(wall);
    assert.equal(mover.start(from, { x: 800, y: 210 }, 0), true);
    const rec = mover.walking;
    const w = walk(wall, mover, from, everyMs);
    assert.deepEqual(stops, ["arrived"]);
    assert.equal(mover.log.length, 1, "ไม่ต้องสั่งเดินใหม่");
    assert.equal(mover.log[0], rec);
    assert.ok(Math.hypot(w.pos.x - 800, w.pos.y - 210) < 20);
    assert.ok(w.path.every((p) => !isBlocked(wall, p.x, p.y, R - 0.5)));
    return w;
  };
  const plain = run(1e9);
  const dashing = run(DASH.cooldownMs);
  assert.ok(dashing.dashes.length >= 2);
  assert.ok(dashing.now < plain.now - 500, `พุ่งแล้วถึงเร็วกว่า (${Math.round(dashing.now)} < ${Math.round(plain.now)} ms)`);
});

test("G2.16 พุ่งหลุดทาง (ทิศอื่น) แล้วหาทางใหม่จากจุดที่ไปถึง · ระหว่างพุ่งไม่นับว่าติดหรือถึง", () => {
  const open: CollisionWorld = { width: 2000, height: 2000, circles: [], rects: [] };
  const mover = new ClickMover({ radius: R });
  mover.setWorld(open);
  mover.start({ x: 500, y: 500 }, { x: 1500, y: 500 }, 0);
  mover.steer({ x: 500, y: 500 }, 16);
  mover.dashed(1000);
  for (let t = 32; t < 1000; t += 16) mover.steer({ x: 500, y: 500 }, t);
  assert.equal(mover.active, true, "ยืนนิ่งระหว่างพุ่งเกิน 600 ms ไม่ใช่ติด");
  mover.steer({ x: 700, y: 900 }, 1000);
  assert.equal(mover.active, true);
  assert.deepEqual(mover.walking!.route!.at(-1)!.x, mover.route!.at(-1)!.x);
  assert.ok(Math.hypot(mover.route![0]!.x - 700, mover.route![0]!.y - 900) < 24, "ทางใหม่เริ่มจากจุดที่พุ่งไปถึง");
  assert.equal(mover.walking!.dashes, 1);
});

test("G2.16 ทางเดินเฉียดประตูที่ไม่ใช่ที่หมาย: ทิศพุ่งไม่พาเข้าวงประตู · ประตูที่เป็นที่หมายพุ่งเข้าได้", () => {
  const open: CollisionWorld = { width: 2000, height: 2000, circles: [], rects: [] };
  const ring = { x: 700, y: 500, radius: 60 };
  const mover = new ClickMover({ radius: R });
  mover.setWorld(open, [ring]);
  const inside = (from: P, d: P) => {
    for (let k = 0; k <= DASH.distance; k += 5) if (Math.hypot(from.x + d.x * k - ring.x, from.y + d.y * k - ring.y) <= ring.radius) return true;
    return false;
  };
  mover.start({ x: 520, y: 500 }, { x: 900, y: 500 }, 0);
  for (let y = 380; y <= 620; y += 10) {
    const from = { x: 540, y };
    const d = mover.dashDir(from, DASH.distance);
    if (d) assert.equal(inside(from, d), false, `จาก y ${y}`);
  }
  mover.start({ x: 520, y: 500 }, { x: ring.x, y: ring.y }, 0);
  assert.equal(inside({ x: 540, y: 500 }, mover.dashDir({ x: 540, y: 500 }, DASH.distance)!), true);
});

test("G2.16 แมพจริงทุกแมพ: เดินระหว่างจุดไกล ๆ พุ่งทุกครั้งที่พร้อม ถึงทุกเที่ยว ไม่เข้าประตูอื่น ไม่ลงน้ำ", () => {
  let walks = 0;
  for (const map of Object.values(MAP_LAYOUTS)) {
    const layout = layoutFor(map.id);
    if (!layout) continue;
    const world = collisionFor(map.id, map);
    const rings = (layout.links ?? []).filter((l) => l.to).map((l) => ({ x: l.x, y: l.y, radius: l.radius }));
    const spots = [[0.2, 0.2], [0.8, 0.25], [0.5, 0.5], [0.25, 0.8], [0.8, 0.8]].map(([x, y]) => ({ x: layout.width * x!, y: layout.height * y! }));
    const starts = [...rings, ...spots];
    for (const goal of [...rings, ...spots]) {
      for (const s of starts) {
        if (Math.hypot(s.x - goal.x, s.y - goal.y) < 400) continue;
        const mover = new ClickMover({ radius: R });
        mover.setWorld(world, rings);
        const probe = mover.reachableNear({ x: s.x + 0, y: s.y + 0 }, { x: s.x, y: s.y });
        if (!probe || !mover.start(probe, { x: goal.x, y: goal.y }, 0)) continue;
        const own = rings.filter((r) => Math.hypot(r.x - goal.x, r.y - goal.y) > r.radius + R + 12 && Math.hypot(r.x - probe.x, r.y - probe.y) > r.radius + R);
        const w = walk(world, mover, probe, DASH.cooldownMs, 240_000);
        walks++;
        assert.equal(mover.lastStop, "arrived", `${map.id} → ประตู ${goal.x},${goal.y} (${mover.lastStop})`);
        assert.ok(w.path.every((p) => !isBlocked(world, p.x, p.y, R - 0.5)), `${map.id} ไม่ทะลุของ`);
        for (const r of own) assert.ok(w.path.every((p) => Math.hypot(p.x - r.x, p.y - r.y) > r.radius), `${map.id} ไม่เข้าประตู ${r.x},${r.y}`);
      }

    }
  }
  assert.ok(walks >= 20, `เดินได้ ${walks} เที่ยว`);
});

test("G2.17 คลิกบนตัวหรือเท้ามอน = ตัวนั้น · พื้นว่างหรือมอนตาย = ไม่มี", () => {
  const list = [{ id: "a", x: 100, y: 100, alive: true }, { id: "b", x: 170, y: 100, alive: true }, { id: "dead", x: 400, y: 100, alive: false }];
  assert.equal(monsterUnder({ x: 100, y: 67 }, list), "a");
  assert.equal(monsterUnder({ x: 165, y: 110 }, list), "b");
  assert.equal(monsterUnder({ x: 400, y: 70 }, list), undefined);
  assert.equal(monsterUnder({ x: 260, y: 100 }, list), undefined);
});

test("G2.17 ดาบ: ไกลสั่งเดินครั้งเดียว ถึงระยะแล้วตี มอนถอยนิดเดียวยังตี ถอยไกลวิ่งตาม", () => {
  const c = new ClickAttack();
  c.set("a");
  const at = (now: number, distance: number, walking: boolean) => c.step({ now, distance, clear: true, walking });
  assert.equal(at(0, 500, false), "walk");
  assert.equal(at(16, 480, true), "wait");
  assert.equal(at(32, 130, true), "wait", "ยังวิ่งเข้าไปให้ลึกพอ");
  assert.equal(at(48, 110, true), "attack");
  assert.equal(at(64, 145, false), "attack", "มอนขยับนิดเดียวไม่ต้องวิ่งใหม่");
  assert.equal(at(80, 170, false), "walk");
  assert.equal(c.target, "a");
  assert.equal(c.clear(), true);
  assert.equal(c.target, undefined);
});

test("G2.17 ธนูและเวท: วิ่งแค่ถึงระยะยิง · มีของบังหรือลำธารคั่นไม่ยิง วิ่งอ้อมก่อน", () => {
  const c = new ClickAttack();
  c.set("a");
  assert.equal(c.step({ now: 0, distance: 900, range: 500, clear: true, walking: false }), "walk");
  assert.equal(c.step({ now: 16, distance: 480, range: 500, clear: true, walking: true }), "wait");
  assert.equal(c.step({ now: 32, distance: 500 - CLICK_ATTACK.rangedInside, range: 500, clear: false, walking: true }), "wait");
  assert.equal(c.step({ now: 48, distance: 465, range: 500, clear: true, walking: true }), "wait", "เพิ่งพ้นของบัง วิ่งต่ออีกนิด");
  assert.equal(c.step({ now: 32 + CLICK_ATTACK.clearMs, distance: 440, range: 500, clear: true, walking: true }), "attack");
  assert.equal(c.step({ now: 300, distance: 495, range: 500, clear: true, walking: false }), "attack");
});

test("G2.17 ไปไม่ถึง: ลองไม่เกินจำนวนครั้งแล้วเลิก ไม่วนไม่จบ", () => {
  const c = new ClickAttack();
  c.set("a");
  const steps: string[] = [];
  for (let t = 0; t < 5000 && steps.at(-1) !== "give-up"; t += 16) steps.push(c.step({ now: t, distance: 600, clear: true, walking: false }));
  assert.equal(steps.filter((s) => s === "walk").length, CLICK_ATTACK.maxTries);
  assert.equal(steps.at(-1), "give-up");
});

test("G2.16 G12.25 ฉาก: Shift ไม่หยุดอะไร · นำทางทุกแบบหยุด AUTO · เริ่ม AUTO หยุดนำทางทุกแบบ", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const part = (from: string, to: string) => {
    const a = scene.indexOf(from);
    assert.ok(a >= 0, from);
    return scene.slice(a, scene.indexOf(to, a));
  };
  const dash = part("  private tryDash(", "\n  }\n");
  assert.match(dash, /this\.clickMove\.dashed\(/);
  assert.doesNotMatch(dash, /clickMove\.cancel|stopAutoWalk|pendingMainPoint|auto\.stop/);
  assert.match(part("  private haltSelf(", "\n  }\n"), /this\.stopChase\(\);\n    this\.cancelJourney\(\);\n    this\.pendingMainPoint = undefined;\n    this\.autoWalk\.stopAutoWalk\(\);/);
  assert.match(scene, /cancel: \(\) => this\.haltSelf\(/);
  for (const [from, to] of [["  private beginQuestWalk(", "\n  }\n"], ["  private beginJourney(", "\n  }\n"], ["    this.worldMap.onWalk = (p) => {", "\n    };"]] as const)
    assert.match(part(from, to), /this\.auto\.stop\("กลับมาควบคุมเอง"\);/, from);
});

test("Guardian V4 • face and hands are selectable, empty space is not",()=>{
  const guardian={id:"guardian-hollowwood",x:400,y:500,alive:true};
  assert.equal(monsterUnder({x:400,y:290},[guardian]),guardian.id);
  assert.equal(monsterUnder({x:520,y:399},[guardian]),guardian.id);
  assert.equal(monsterUnder({x:602,y:310},[guardian]),undefined);
});

test("Oakheart V4 • select enlarged face and sides without stealing nearer targets",()=>{
  const oak={id:"oakheart-slime",x:400,y:500,alive:true};
  const face={x:400,y:302};
  assert.equal(monsterUnder(face,[oak]),oak.id);
  assert.equal(monsterUnder({x:530,y:400},[oak]),oak.id);
  assert.equal(monsterUnder({x:400,y:201},[oak]),undefined);
  assert.equal(monsterUnder(face,[{...oak,alive:false}]),undefined);
  assert.equal(monsterUnder(face,[{...oak,id:"slime-1"}]),undefined);
  assert.equal(monsterUnder(face,[oak,{...face,id:"slime-1",alive:true}]),"slime-1");
});
