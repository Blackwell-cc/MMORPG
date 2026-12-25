// (G18.73 แชมป์ E 23 ธ.ค. 2026) ตัวเลขมุมจอ "มอนใกล้ตัว": นับกล่องเดียวกับที่ห้องส่งมอน จึงได้เลขเดียวกันทั้งสวิตช์ปิดและเปิด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NEAR_BOX, countNear, inBox, nearCentre } from "../../src/rules/near-box.ts";

const MAP = { width: 8208, height: 4617 };
type Mob = { x: number; y: number; hp: number; mode?: string };

/** มอนสุ่มทั่วแมพ (ตายบ้าง) แบบตายตัว */
function crowd(n: number): Mob[] {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, (_, i) => ({ x: rnd() * MAP.width, y: rnd() * MAP.height, hp: i % 9 === 0 ? 0 : 50, ...(i % 9 === 0 ? { mode: "dead" } : {}) }));
}

test("countNear: what the near view holds gives the same number as knowing every monster", () => {
  const all = crowd(120);
  for (const me of [{ x: 4100, y: 2300 }, { x: 300, y: 200 }, { x: 8000, y: 4500 }, { x: 2600, y: 900 }]) {
    const c = nearCentre(me, MAP);
    // มุมมองของสวิตช์เปิด: ทุกตัวในกล่องเพิ่ม + ตัวที่ยังค้างในกล่องเอาออก + ตัวไกลที่ไล่เรา (ไม่นับทั้งสองแบบ)
    const view = all.filter((m) => inBox(c, m, NEAR_BOX.drop));
    view.push({ x: me.x + 4000, y: me.y, hp: 50 });
    assert.equal(countNear(me, MAP, view), countNear(me, MAP, all), `at ${me.x},${me.y}`);
  }
});

test("countNear: alive monsters inside the add box only, centre pushed into the map like the camera", () => {
  const me = { x: 100, y: 100 };
  const c = nearCentre(me, MAP);
  assert.deepEqual(c, { x: NEAR_BOX.screenHalf.w, y: NEAR_BOX.screenHalf.h });
  const mobs: Mob[] = [
    { x: c.x + NEAR_BOX.add.w, y: c.y, hp: 1 },
    { x: c.x + NEAR_BOX.add.w + 1, y: c.y, hp: 1 },
    { x: c.x, y: c.y + NEAR_BOX.add.h, hp: 1 },
    { x: c.x, y: c.y, hp: 0, mode: "dead" },
    { x: c.x, y: c.y, hp: 5, mode: "dead" },
  ];
  assert.equal(countNear(me, MAP, mobs), 2);
});

test("the server boxes and the corner counter use this one module, with the new label", () => {
  const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
  const server = read("server/src/rooms/near-monsters.ts");
  assert.match(server, /screenHalf: NEAR_BOX\.screenHalf/);
  assert.match(server, /add: NEAR_BOX\.add/);
  assert.match(server, /drop: NEAR_BOX\.drop/);
  assert.match(read("client/src/scenes/FieldScene.ts"), /monsters: state && mine && !this\.town \? countNear\(mine, this\.mapSize\(\), state\.monsters\) : 0/);
  assert.match(read("client/src/logic/text-th.ts"), /· มอนใกล้ตัว \$\{monsters\} ·/);
});
