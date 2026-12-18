// (แชมป์ G9.33) สวิตช์ UPCLASS_HOLLOWWOOD ปิด = เกมเหมือนก่อนรวมป่า: ไม่มีห้องป่า ประตูตะวันตกปิด ไม่โหลดภาพแผนที่ป่าล่วงหน้า
// รันชุดเทสต์ด้วย UPCLASS_HOLLOWWOOD=1 เพื่อตรวจฝั่งเปิด
import { test } from "node:test";
import assert from "node:assert/strict";
import { PINES_OPEN, PLUM_OPEN } from "@upclass/shared/data/west-access.ts";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/meadow-gates.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import { MAP_PICTURES } from "../src/art/ui/v71-art.ts";

test("G9.33 สวิตช์ป่าโพรงไม้: ปิด = ไม่มีห้อง ไม่มีภาพแผนที่ล่วงหน้า ประตูตะวันตกปิด · เปิด = ครบทั้งสาม", () => {
  assert.equal(HOLLOWWOOD_OPEN, process.env.UPCLASS_HOLLOWWOOD === "1");
  const west = MEADOW_01.links!.find((l) => l.id === "hollow-gate")!;
  if (HOLLOWWOOD_OPEN) {
    assert.equal(MAP_ROOMS["hollowwood-01"], "hollowwood");
    assert.equal(MAP_PICTURES["hollowwood-01"], PLUM_OPEN ? "hollowwood-plum.webp" : "hollowwood-01.webp");
    assert.equal(west.to, "hollowwood-01");
  } else {
    const open = [...(PINES_OPEN ? ["bell-pines-01"] : []), "meadow-01", "town-01"];
    assert.deepEqual(Object.keys(MAP_ROOMS).sort(), open);
    assert.deepEqual(Object.keys(MAP_PICTURES).sort(), open);
    assert.equal(west.to, null);
  }
});
