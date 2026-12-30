// (G6.85 แชมป์ D 23 ธ.ค.) ถอยนาน ๆ ครั้งของ Archer และ Mage ใน AUTO: HP ต่ำกว่า 50% และมอนไล่หรือง้างท่าใน 400 px อย่างน้อย 2 ตัว
// = ถอยครั้งเดียว 220 px ออกจากจุดกลางของพวกมัน แล้วยิงต่อ · ไม่ถอยซ้ำใน 4 วินาที · Warrior และ Novice ไม่ถอย
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { emptyCollisionWorld, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { AUTO_DEFAULT, huntOrder } from "../src/logic/auto-hunt.ts";
import { STEP_BACK, STEP_BACK_ID, lootHeld, stepBackDone, stepBackPoint, stepReachable, type StepBack } from "../src/logic/auto-step-back.ts";

type P = { x: number; y: number };
const me = { x: 2000, y: 2000 };
const chase = (id: string, x: number, y: number, mode = "chase") => ({ id, typeId: "slime.leaf", hp: 100, maxHp: 100, x, y, mode });
const isStep = (o: { kind: string; id?: string }) => o.kind === "approach" && o.id === STEP_BACK_ID;
// สองตัวไล่มาจากทางขวา (จุดกลาง 2150,2000) = ถอยไปทางซ้ายตรง ๆ
const pack = [chase("a", 2150, 1960), chase("b", 2150, 2040)];
const open = emptyCollisionWorld(6000, 6000);
const anyway = () => true;
const low = (over: Partial<StepBack> = {}): StepBack => ({ ranged: true, hp: 40, maxHp: 100, now: 10_000, until: 0, reachable: anyway, ...over });
const roam = { anchor: me };
const d = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

test("G6.85 the rule: HP under 50% and at least 2 chasing or winding-up monsters within 400 px", () => {
  assert.deepEqual(stepBackPoint(me, pack, roam, low()), { x: 1780, y: 2000 }, "220 px straight away from their centre");
  assert.equal(stepBackPoint(me, pack, roam, low({ hp: 50 })), undefined, "exactly 50% is not under 50%");
  assert.ok(stepBackPoint(me, pack, roam, low({ hp: 49 })));
  assert.equal(stepBackPoint(me, pack.slice(0, 1), roam, low()), undefined, "one monster is not enough");
  assert.ok(stepBackPoint(me, [chase("a", 2150, 1960), chase("b", 2150, 2040, "windup")], roam, low()), "winding up counts");
  for (const mode of ["idle", "wander", "stunned", "dead"])
    assert.equal(stepBackPoint(me, [chase("a", 2150, 1960), chase("b", 2150, 2040, mode)], roam, low()), undefined, mode + " does not count");
  assert.equal(stepBackPoint(me, [chase("a", 2150, 1960), { ...chase("b", 2150, 2040), hp: 0 }], roam, low()), undefined, "a dead one does not count");
  assert.equal(stepBackPoint(me, [chase("a", 2150, 1960), chase("b", 2400, 2000)], roam, low()), undefined, "400 px away is outside");
  assert.equal(stepBackPoint(me, pack, roam, low({ maxHp: 0 })), undefined, "no HP bar known yet");
});

test("G6.85 never for the Warrior or Novice, not again within 4 s, not while a skill is being sent or cast", () => {
  assert.equal(stepBackPoint(me, pack, roam, low({ ranged: false })), undefined);
  assert.equal(stepBackPoint(me, pack, roam, low({ until: 10_001 })), undefined, "still in the 4 s pause");
  assert.ok(stepBackPoint(me, pack, roam, low({ until: 10_000 })), "the pause has ended");
  assert.equal(stepBackPoint(me, pack, roam, low({ busy: true })), undefined, "a skill in flight is not cancelled");
  // huntOrder: Warrior gets no step-back input from auto-control (see the wiring test), so it attacks as before
  const scene = { me, anchor: me, config: { ...AUTO_DEFAULT, roam: true }, mage: false, mobs: pack, drops: [], ready: [], avoid: () => false, clear: () => true };
  assert.equal(isStep(huntOrder(scene) as never), false);
  assert.equal(huntOrder({ ...scene, archer: true, stepBack: low({ ranged: false }) }).kind, "attack");
});

test("G6.85 huntOrder steps back before it picks an attack, keeps walking to the same point, then shoots again", () => {
  const scene = { me, anchor: me, config: { ...AUTO_DEFAULT, roam: true }, mage: false, archer: true, mobs: pack, drops: [], ready: [{ id: "archer.volley", reach: Infinity }], avoid: () => false, clear: () => true };
  assert.equal(huntOrder(scene).kind, "attack", "no step-back input = as before");
  const step = huntOrder({ ...scene, stepBack: low() });
  assert.deepEqual(step, { kind: "approach", id: STEP_BACK_ID, point: { x: 1780, y: 2000 }, gap: STEP_BACK.gap });
  // ถอยค้างอยู่: เดินต่อไปจุดเดิม แม้ HP กลับมาเกินครึ่งหรืออยู่ในช่วงพัก
  const going = huntOrder({ ...scene, me: { x: 1900, y: 2000 }, stepBack: low({ goal: { x: 1780, y: 2000 }, hp: 90, until: 14_000 }) });
  assert.deepEqual(going.kind === "approach" && going.point, { x: 1780, y: 2000 });
  // ถึงแล้ว (auto-control ล้าง goal) และอยู่ในช่วงพัก: ยิงต่อทันที
  assert.equal(huntOrder({ ...scene, me: { x: 1780, y: 2000 }, stepBack: low({ until: 14_000 }) }).kind, "attack");
  // ของตกอยู่ใต้เท้า: เก็บก่อน (ทันที) แล้วค่อยถอย
  const drops = [{ id: "d1", x: 2000, y: 2010, gear: false }];
  assert.equal(huntOrder({ ...scene, drops, stepBack: low() }).kind, "pickup");
});

test("G6.85 a step ends on arrival (30 px) or after 2 s of walking", () => {
  const goal = { x: 1780, y: 2000 };
  assert.equal(stepBackDone(goal, 0, { x: 1900, y: 2000 }, 1000), false);
  assert.equal(stepBackDone(goal, 0, { x: 1809, y: 2000 }, 1000), true, "within 30 px");
  assert.equal(stepBackDone(goal, 0, { x: 1900, y: 2000 }, 2000), true, "stuck for 2 s: give up and shoot");
});

test("G6.85 the target point must be reachable: no wall, no water, not off the map, not into a gate ring", () => {
  const from = { x: 1000, y: 1000 }, to = { x: 780, y: 1000 };
  assert.equal(stepReachable(open, undefined, [], from, to), true);
  const wall: CollisionWorld = { ...open, rects: [{ x0: 880, y0: 900, x1: 900, y1: 1100 }] };
  assert.equal(stepReachable(wall, undefined, [], from, to), false, "a fence across the way");
  const tree: CollisionWorld = { ...open, circles: [{ x: 780, y: 1000, r: 20 }] };
  assert.equal(stepReachable(tree, undefined, [], from, to), false, "the end point is inside a tree");
  const side: CollisionWorld = { ...open, circles: [{ x: 880, y: 1020, r: 10 }] };
  assert.equal(stepReachable(side, undefined, [], from, to), false, "the body (16 px) would brush a rock beside the line");
  const touching: CollisionWorld = { ...open, circles: [{ x: 1020, y: 1000, r: 10 }] };
  assert.equal(stepReachable(touching, undefined, [], from, to), true, "a rock we already lean on does not block walking away from it");
  assert.equal(stepReachable(open, () => true, [], from, to), false, "across a stream");
  assert.equal(stepReachable(open, undefined, [], { x: 200, y: 1000 }, { x: 40, y: 1000 }), false, "off the map edge");
  assert.equal(stepReachable(open, undefined, [], { x: 6000 - 300, y: 1000 }, { x: 6000 - 50, y: 1000 }), false, "too close to the far edge");
  assert.equal(stepReachable(open, undefined, [{ x: 600, y: 1000, radius: 90 }], from, to), false, "the end lands near a gate (AUTO would stop)");
  assert.equal(stepReachable(open, undefined, [{ x: 880, y: 1150, radius: 90 }], from, to), false, "the walk passes a gate ring");
  assert.equal(stepReachable(open, undefined, [{ x: 600, y: 1300, radius: 90 }], from, to), true, "a gate far enough away");
});

test("G6.85 blocked straight back: try the slanted directions, then sideways; none works = keep shooting", () => {
  const straight = { x: 1780, y: 2000 };
  const noStraight = (_a: P, b: P) => d(b, straight) > 1;
  const q = stepBackPoint(me, pack, roam, low({ reachable: noStraight }))!;
  assert.ok(q && Math.abs(d(me, q) - 220) < 1, "still 220 px");
  assert.ok(Math.abs(Math.atan2(q.y - me.y, q.x - me.x)) > Math.PI * 0.74 - 0.01 && Math.abs(Math.atan2(q.y - me.y, q.x - me.x)) < Math.PI * 0.76 + 0.01, "45° slant");
  const onlySide = (_a: P, b: P) => Math.abs(b.x - me.x) < 2;
  const s = stepBackPoint(me, pack, roam, low({ reachable: onlySide }))!;
  assert.ok(s && Math.abs(s.x - me.x) < 2 && Math.abs(Math.abs(s.y - me.y) - 220) < 1, "sideways 90°");
  assert.equal(stepBackPoint(me, pack, roam, low({ reachable: () => false })), undefined, "nowhere to go");
  const scene = { me, anchor: me, config: { ...AUTO_DEFAULT, roam: true }, mage: true, mobs: pack, drops: [], ready: [], avoid: () => false, clear: () => true };
  assert.equal(huntOrder({ ...scene, stepBack: low({ reachable: () => false }) }).kind, "attack", "keeps shooting");
});

test("G6.85 stays inside the hunt circle and near the followed leader: step sideways or not at all", () => {
  // วง 15 m (960 px) รอบจุดเริ่ม · ยืนชิดขอบซ้าย ถอยตรงจะออกวง
  const anchor = { x: 2900, y: 2000 };
  const circle = { anchor, radius: 960 };
  const q = stepBackPoint(me, pack, circle, low())!;
  assert.ok(q, "a sideways or slanted step is still inside");
  assert.ok(d(anchor, q) <= 960);
  assert.notDeepEqual(q, { x: 1780, y: 2000 });
  assert.equal(stepBackPoint(me, pack, { anchor: { x: 2000, y: 2000 }, radius: 100 }, low()), undefined, "a tiny circle: no step");
  // huntOrder ใช้วงตามโหมด: รัศมี (ไม่เดินอิสระ) และติดตามสมาชิก ใช้วงรอบจุดเริ่ม/สมาชิก · เดินอิสระไม่จำกัด
  const scene = { me, anchor: { x: 2000, y: 2000 }, mage: false, archer: true, mobs: pack, drops: [], ready: [], avoid: () => false, clear: () => true, stepBack: low() };
  const small = { ...AUTO_DEFAULT, radius: 3 }; // 192 px: the pack is inside, a 220 px step never is
  assert.equal(huntOrder({ ...scene, config: small }).kind, "attack", "circle mode: no point fits, so it keeps shooting");
  assert.equal(huntOrder({ ...scene, config: { ...small, follow: true, roam: true } }).kind, "attack", "follow mode keeps near the leader even with roam on");
  assert.equal(huntOrder({ ...scene, config: { ...small, roam: true } }).kind, "approach", "free roam has no circle");
});

test("G6.85 never steps back into other monsters: the direction with the fewest wins", () => {
  // ข้างหลังตรง ๆ มีมอนอีกสามตัวยืนอยู่ (ไม่ได้ไล่) · ทางเฉียงว่าง
  const behind = [1, 2, 3].map((i) => ({ ...chase("w" + i, 1780 + i * 10, 2000), mode: "idle" }));
  const q = stepBackPoint(me, [...pack, ...behind], roam, low())!;
  assert.ok(q);
  assert.ok(behind.every((m) => d(q, m) >= STEP_BACK.crowd), "lands away from the idle group");
  // ทุกทางมีมอนเท่ากัน: ตามลำดับ (ตรงก่อน)
  assert.deepEqual(stepBackPoint(me, pack, roam, low()), { x: 1780, y: 2000 });
});

test("G6.85 surrounded exactly on its centre: step away from the nearest one", () => {
  // จุดกลางพอดีตัวเรา (2000,2000) · ตัวที่ใกล้สุดอยู่ซ้าย 50 px = ถอยไปทางขวา
  const ring = [chase("a", 2100, 2000), chase("b", 1950, 2000), chase("c", 1950, 2000)];
  const q = stepBackPoint(me, ring, roam, low())!;
  assert.ok(q && q.x > me.x, JSON.stringify(q));
});

test("G6.85 wiring: potions first, client-only walk, Archer and Mage only, skill in flight waits", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const control = read("../src/scenes/auto-control.ts");
  const field = read("../src/scenes/FieldScene.ts");
  const potion = control.indexOf("h.potions.autoUse(supplies.use)");
  const step = control.indexOf("stepBack,collecting:r.loot});");
  assert.ok(potion > 0 && step > potion, "potions are used before the step-back is decided");
  assert.match(control, /const stepBack = ranged \? \{ranged,/, "only Archer and Mage (rangedTrial) get a step-back input");
  assert.match(control, /busy:h\.castBusy\?\.\(\) \?\? false/);
  assert.match(control, /if \(!h\.act\(order,now\)\) \{ delete r\.stepGoal; delete r\.stepAt; \}/, "walks through the normal act() path");
  assert.match(field, /castBusy: \(\) => performance\.now\(\) < this\.skillBusyUntil,/);
  assert.match(field, /if \(skill\) this\.skillBusyUntil = performance\.now\(\) \+ 1300;/, "a skill (not a basic shot) is in flight once sent");
  assert.match(field, /this\.skillBusyUntil = !clericSpell && \(e\.moveId === ARCHER_BASIC\.moveId \|\| e\.moveId === MAGE_BASIC\.moveId\) \? 0 : this\.selfAttackUntil;/);
  const stepSrc = read("../src/logic/auto-step-back.ts");
  assert.doesNotMatch(stepSrc, /link|send|C2S/, "no message to the server");
});

// (G6.85 หัวหน้าสั่ง 23 ธ.ค.) ในเบราว์เซอร์ Archer ถอยแล้วเดินกลับไปเก็บของที่ตกใกล้ฝูง ล้มใน 4 วินาที:
// พักหลังถอยและยังมีมอนไล่หรือง้างใน 400 px = ไม่เดินไปเก็บของ · ของในระยะเก็บยังเก็บ · ไม่มีใครไล่หรือพักจบ = เก็บตามเดิม
const after = { x: 1780, y: 2000 };
const between = [{ id: "loot", x: 1950, y: 2000, gear: false }];
const hunt = (over: Record<string, unknown> = {}) => ({ me: after, anchor: after, config: { ...AUTO_DEFAULT, roam: true }, mage: false, archer: true, mobs: pack,
  drops: between, ready: [{ id: "archer.volley", reach: Infinity }], avoid: () => false, clear: () => true, ...over });
const paused = (over: Partial<StepBack> = {}) => low({ until: 14_000, ...over });

test("G6.85 during the pause after a step-back, loot between us and a chaser is left; it is taken once the chaser is gone or the pause ends", () => {
  const o = huntOrder(hunt({ stepBack: paused() }));
  assert.equal(o.kind, "attack", "shoot first, do not walk back into the pack");
  assert.equal(huntOrder(hunt({ stepBack: paused({ hp: 90 }) })).kind, "attack", "HP back above half: still paused while chased");
  // ไล่ไม่มีแล้ว (ตาย ยืนเฉย หรือไกลเกิน 400 px): เก็บตามเดิม
  for (const [why, mobs] of [["the chasers died", []], ["they stopped chasing", pack.map((m) => ({ ...m, mode: "idle" }))],
    ["they are past 400 px", [chase("a", 2190, 1960), chase("b", 2190, 2040)]]] as const) {
    const g = huntOrder(hunt({ mobs, stepBack: paused() }));
    assert.equal(g.kind === "approach" && g.id, "loot", why);
  }
  // (HP above half, otherwise the ended pause allows a new step-back first, which is correct)
  const ended = huntOrder(hunt({ stepBack: paused({ now: 14_000, hp: 90 }) }));
  assert.equal(ended.kind === "approach" && ended.id, "loot", "the 4 s pause is over: loot as before (nothing is skipped for good)");
  assert.equal(lootHeld(after, pack, paused()), true);
  assert.equal(lootHeld(after, pack, paused({ now: 14_000 })), false);
  assert.equal(lootHeld(after, pack, undefined), false);
});

test("G6.85 loot already within pick-up reach is taken during the pause", () => {
  assert.deepEqual(huntOrder(hunt({ drops: [{ id: "feet", x: 1785, y: 2005, gear: false }], stepBack: paused() })), { kind: "pickup", id: "feet" });
});

test("G6.85 no step-back yet: every order is identical to today's", () => {
  const scenes = [hunt(), hunt({ mobs: pack.slice(0, 1) }), hunt({ mobs: [] }), hunt({ drops: [] }), hunt({ me: { x: 1500, y: 2000 } }),
    hunt({ drops: [{ id: "feet", x: 1785, y: 2005, gear: false }] }), hunt({ focus: "a" })];
  for (const s of scenes) {
    const today = huntOrder(s);
    // never stepped back (until 0), HP high or only one chaser: same order as without any step-back input
    assert.deepEqual(huntOrder({ ...s, stepBack: low({ hp: 90 }) }), today);
    assert.deepEqual(huntOrder({ ...s, mobs: (s.mobs as typeof pack).slice(0, 1), stepBack: low() }), huntOrder({ ...s, mobs: (s.mobs as typeof pack).slice(0, 1) }));
  }
  const loot = huntOrder(hunt());
  assert.equal(loot.kind === "approach" && loot.id, "loot", "today an Archer walks to nearby loot when it has no focus");
});

test("G6.85 Warrior and Novice looting is unchanged", () => {
  const warrior = hunt({ archer: false });
  const today = huntOrder(warrior);
  assert.equal(today.kind === "approach" && today.id, "loot");
  // auto-control never passes step-back input for them; even a stray paused input with ranged false changes nothing
  assert.deepEqual(huntOrder({ ...warrior, stepBack: paused({ ranged: false }) }), today);
  assert.equal(lootHeld(after, pack, paused({ ranged: false })), false);
});
