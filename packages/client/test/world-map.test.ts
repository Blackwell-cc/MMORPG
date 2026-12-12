import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { fitWorldMap, mapPercent, worldMapMarkers } from "../src/logic/world-map.ts";

test("big map of meadow-01: all 11 landmarks named once, town gate and cave are exits marked not open", () => {
  const markers = worldMapMarkers(MEADOW_01);
  assert.equal(markers.length, MEADOW_01.landmarks!.length);
  assert.equal(markers.length, 11);
  const names = markers.map((m) => m.name);
  assert.equal(new Set(names).size, names.length, "no name twice");
  const exits = markers.filter((m) => m.exit);
  assert.deepEqual(exits.map((m) => m.exit!.id).sort(), ["cave", "town-gate"]);
  assert.ok(exits.every((m) => m.exit!.open === false), "both still lead nowhere");
  // ป้ายทางออกอยู่ที่จุดเชื่อมจริง (ยืนตรงนั้นแล้วเซิร์ฟเวอร์จะพาไป เมื่อเปิดใช้)
  const gate = exits.find((m) => m.exit!.id === "town-gate")!;
  assert.deepEqual([gate.x, gate.y], [6_620, 560]);
  assert.equal(gate.name, "ประตูเมืองนักผจญภัย");
});

test("a link with no landmark nearby still gets its own label, and an open link is not marked closed", () => {
  const markers = worldMapMarkers({
    landmarks: [{ id: "a", name: "ลาน", x: 100, y: 100 }],
    links: [{ id: "x", label: "ทางไปเมือง", x: 900, y: 900, radius: 50, arrive: { x: 900, y: 1000 }, to: "town-01" }],
  });
  assert.equal(markers.length, 2);
  assert.equal(markers[0]!.exit, undefined);
  assert.deepEqual(markers[1]!.exit, { id: "x", open: true });
});

test("big map box keeps the map's 16:9 shape and fits the screen at 1366×768 and 1920×1080", () => {
  for (const [w, h] of [
    [1_366, 768],
    [1_920, 1_080],
    [800, 1_000],
  ] as const) {
    const box = fitWorldMap(w, h, 7_680 / 4_320, { chrome: 104, maxWidth: 1_600 });
    assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.01, `${w}×${h}: 16:9 (${box.width}×${box.height})`);
    assert.ok(box.width <= w * 0.92 + 1e-9, `${w}×${h}: fits the width`);
    assert.ok(box.height + 104 <= h * 0.92 + 1, `${w}×${h}: fits the height with the title and legend`);
  }
  // จอเล็กแนวนอน: ความสูงเป็นตัวจำกัด
  const small = fitWorldMap(1_366, 768, 16 / 9, { chrome: 104 });
  assert.ok(small.height > 500, `still big enough to read (${small.width}×${small.height})`);
});

test("map percent puts world points on the picture and clamps outside points to the edge", () => {
  const world = { width: 7_680, height: 4_320 };
  assert.deepEqual(mapPercent({ x: 3_840, y: 2_160 }, world), { left: 50, top: 50 });
  assert.deepEqual(mapPercent({ x: -50, y: 9_999 }, world), { left: 0, top: 100 });
  assert.deepEqual(mapPercent({ x: 10, y: 10 }, { width: 0, height: 0 }), { left: 100, top: 100 });
});
