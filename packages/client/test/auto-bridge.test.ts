// (G12.17 แชมป์) AUTO ไม่เดินข้ามลำธารกลับวงตอนเป้ายังสู้อยู่ · ตำแหน่งจากรอบทดสอบจริง 23 ธ.ค. (90 วินาที ริมสะพาน รัศมี 5 ม.)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { AUTO_DEFAULT, AUTO_FINISH_MARGIN, FIELD_UNITS_PER_METRE, huntOrder, type HuntOrder } from "../src/logic/auto-hunt.ts";
import { waterBetween } from "../src/logic/auto-water.ts";

const config = { ...AUTO_DEFAULT, targets: ["crab.pebble"], radius: 5 };
const anchor = { x: 4390, y: 2770 };
const water = waterBetween(MEADOW_01.id);
const crab = (x: number, y: number, hp: number, shield = 0) => ({ id: "band-m17", typeId: "crab.pebble", x, y, hp, maxHp: 218, shield, shieldMax: 120 });
const order = (me: { x: number; y: number }, mobs: ReturnType<typeof crab>[], w: typeof water | null = water, at = anchor): HuntOrder =>
  huntOrder({ me, anchor: at, config, mage: false, archer: true, archerReach: 500, focus: "band-m17", mobs, drops: [], ready: [],
    avoid: () => false, clear: () => true, water: w ?? undefined });
const home = (o: HuntOrder) => o.kind === "approach" && o.id === "home";

// แถวจากบันทึก: วินาที, ตำแหน่ง Archer, ตำแหน่งปู, HP (โล่หมดแล้ว)
const LOG: [number, number, number, number, number, number][] = [
  [12, 4274, 2416, 4253, 2500, 73], [13, 4274, 2416, 4256, 2491, 56], [14, 4344, 2366, 4274, 2436, 25],
  [61, 4293, 2372, 4208, 2545, 90], [62, 4293, 2372, 4235, 2489, 73], [63, 4463, 2366, 4278, 2448, 26]];

test("G12.17 cause: without the water check, the logged crab leaves the 5 m circle and AUTO walks home over the bridge", () => {
  const out = LOG.map(([, mx, my, cx, cy, hp]) => order({ x: mx, y: my }, [crab(cx, cy, hp)], null));
  assert.deepEqual(out.map((o) => o.kind === "attack" ? "attack" : home(o) ? "home" : o.kind), ["attack", "attack", "home", "attack", "home", "home"]);
  assert.ok(water, "the meadow has a stream");
  assert.equal(water!(anchor, { x: 4274, y: 2436 }), true, "home and the crab at s14 are on opposite sides of the water");
});

test("G12.17 the logged fight now ends in a kill, then AUTO goes back to the circle", () => {
  for (const [s, mx, my, cx, cy, hp] of LOG) {
    const o = order({ x: mx, y: my }, [crab(cx, cy, hp)]);
    assert.equal(o.kind, "attack", `s${s}: keep shooting the crab it is wearing down`);
  }
  // ยิงต่อจนตาย (เลือดลดทีละ 9 ต่อดอก) แล้วกลับวง
  let hp = 25;
  while (hp > 0) { assert.equal(order({ x: 4344, y: 2366 }, [crab(4274, 2436, hp)]).kind, "attack"); hp -= 9; }
  assert.ok(home(order({ x: 4344, y: 2366 }, [])), "crab dead (gone from the list): walk back to the circle");
});

test("G12.17 limits: a target far outside the circle, at full life, out of reach or not the focus is still dropped", () => {
  const me = { x: 4344, y: 2366 };
  // ไกลวงเกินรัศมี + 5 เมตร (ฝั่งตะวันตกของน้ำ)
  const far = { x: anchor.x - 640, y: 2366 };
  assert.ok(Math.hypot(far.x - anchor.x, far.y - anchor.y) > config.radius * FIELD_UNITS_PER_METRE + AUTO_FINISH_MARGIN);
  assert.equal(water!(anchor, far), true);
  assert.ok(home(order({ x: far.x + 100, y: far.y }, [crab(far.x, far.y, 25)])), "ran far outside: dropped");
  assert.ok(home(order(me, [crab(4274, 2436, 218, 120)])), "not hurt yet: no new fight outside the circle");
  assert.ok(home(order({ x: 4274 + 600, y: 2436 }, [crab(4274, 2436, 25)])), "out of reach: not chased");
  const other = huntOrder({ me, anchor, config, mage: false, archer: true, archerReach: 500, focus: "band-x1", mobs: [crab(4274, 2436, 25)],
    drops: [], ready: [], avoid: () => false, clear: () => true, water });
  assert.ok(home(other), "a hurt monster outside the circle that AUTO was not fighting is not picked up");
});

test("G12.17 no change without water between: other maps, or the same bank as the circle", () => {
  assert.equal(waterBetween("town-01"), undefined, "town has no stream: AUTO gets no water check");
  // ฝั่งเดียวกับวง (ตะวันออก) หลุดวงไปนิดเดียว: กลับวงเหมือนเดิม (ปูไล่ตามมาเอง)
  const east = { x: anchor.x + 360, y: anchor.y };
  assert.equal(water!(anchor, east), false);
  assert.ok(home(order({ x: east.x + 40, y: east.y }, [crab(east.x, east.y, 25)])), "same bank: unchanged");
  const src = readFileSync(new URL("../src/scenes/auto-control.ts", import.meta.url), "utf8");
  assert.match(src, /water:waterBetween\(r\.mapId\)/, "AUTO passes the current map's water check");
});
