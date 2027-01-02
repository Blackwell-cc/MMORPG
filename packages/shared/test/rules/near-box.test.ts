// (G18.73 แชมป์ E 23 ธ.ค. 2026) ตัวเลขมุมจอ "มอนใกล้ตัว": นับกล่องเดียวกับที่ห้องส่งมอน จึงได้เลขเดียวกันทั้งสวิตช์ปิดและเปิด
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NEAR_BOX, inBox, nearCentre } from "../../src/rules/near-box.ts";

const MAP = { width: 8208, height: 4617 };

test("the centre is pushed into the map like the camera, and the add box includes its edge", () => {
  const c = nearCentre({ x: 100, y: 100 }, MAP);
  assert.deepEqual(c, { x: NEAR_BOX.screenHalf.w, y: NEAR_BOX.screenHalf.h });
  assert.equal(inBox(c, { x: c.x + NEAR_BOX.add.w, y: c.y }, NEAR_BOX.add), true);
  assert.equal(inBox(c, { x: c.x + NEAR_BOX.add.w + 1, y: c.y }, NEAR_BOX.add), false);
});

test("the server boxes use this module", () => {
  const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
  const server = read("server/src/rooms/near-monsters.ts");
  assert.match(server, /screenHalf: NEAR_BOX\.screenHalf/);
  assert.match(server, /add: NEAR_BOX\.add/);
  assert.match(server, /drop: NEAR_BOX\.drop/);
});
