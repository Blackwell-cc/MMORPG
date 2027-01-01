import { PINES_OPEN, CRYSTAL_OPEN, HOLLOWWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { fitWorldMap, labelsUnderMarks, mapPercent, placeNpcs, worldFromMap, worldMapMarkers } from "../src/logic/world-map.ts";

test("big map of meadow-01: all 11 landmarks named once, town gate is an open exit, cave is marked not open", () => {
  const markers = worldMapMarkers(MEADOW_01);
  assert.equal(markers.length, MEADOW_01.landmarks!.length + 3);
  assert.equal(markers.length, 14);
  const names = markers.map((m) => m.name);
  assert.equal(new Set(names).size, names.length, "no name twice");
  const exits = markers.filter((m) => m.exit);
  assert.deepEqual(exits.map((m) => m.exit!.id).sort(), ["cave", "crystal-gate", "hollow-gate", "reserve-gate", "town-gate"]);
  const open = Object.fromEntries(exits.map((m) => [m.exit!.id, m.exit!.open]));
  assert.deepEqual(open, { "town-gate": true, cave: false, "reserve-gate": PINES_OPEN, "hollow-gate": HOLLOWWOOD_OPEN, "crystal-gate": CRYSTAL_OPEN }, "town gate leads to the guild plaza (v68), cave still leads nowhere");
  // ป้ายทางออกอยู่ที่จุดเชื่อมจริง (ยืนตรงนั้นแล้วเซิร์ฟเวอร์จะพาไป เมื่อเปิดใช้)
  const gate = exits.find((m) => m.exit!.id === "town-gate")!;
  assert.deepEqual([gate.x, gate.y], [5_500, 3990]);
  assert.equal(gate.name, "หมู่บ้านนักผจญภัย");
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

test("labels a player mark sits on move out of the way (meadow spawn label vs. self arrow)", () => {
  const port = { width: 1068, height: 601 };
  const spawn = (MEADOW_01.landmarks ?? []).find((l) => Math.hypot(l.x - MEADOW_01.spawn.x, l.y - MEADOW_01.spawn.y) < 200);
  assert.ok(spawn, "meadow has a landmark at the spawn");
  const labels = worldMapMarkers(MEADOW_01).map((m) => mapPercent(m, MEADOW_01));
  const atSpawn = labelsUnderMarks(labels, [mapPercent(MEADOW_01.spawn, MEADOW_01)], port);
  assert.equal(atSpawn.filter(Boolean).length, 1, "only the spawn label moves");
  // far from every label: nothing moves
  assert.deepEqual(labelsUnderMarks(labels, [{ left: 50, top: 99 }], port), labels.map(() => false));
  // a mark under the pin (below the label) does not cover the text; one just above the pin does
  const one = [{ left: 50, top: 50 }];
  assert.deepEqual(labelsUnderMarks(one, [{ left: 50, top: 50 + (40 / 601) * 100 }], port), [false]);
  assert.deepEqual(labelsUnderMarks(one, [{ left: 50, top: 50 - (20 / 601) * 100 }], port), [true]);
  // labels flipped below their pin check below instead
  assert.deepEqual(labelsUnderMarks([{ left: 50, top: 5, below: true }], [{ left: 50, top: 5 + (20 / 601) * 100 }], port), [true]);
});

// (G2.11 แชมป์ 19 ธ.ค.) คลิกขวาบนแผนที่ใหญ่ = เดินไปจุดนั้น: จุดบนช่องแผนที่ → จุดในโลก
test("map click to world point: the inverse of mapPercent at any port size (1366 and 1920 ports)", () => {
  const world = { width: MEADOW_01.width, height: MEADOW_01.height };
  for (const port of [{ width: 1135, height: 638 }, { width: 1600, height: 900 }, { width: 333, height: 187 }]) {
    for (const p of [{ x: 4568, y: 2312 }, { x: 900, y: 3500 }, { x: 7000, y: 400 }]) {
      const pc = mapPercent(p, world);
      const back = worldFromMap({ x: (pc.left / 100) * port.width, y: (pc.top / 100) * port.height }, port, world)!;
      assert.ok(Math.abs(back.x - p.x) < 1e-6 && Math.abs(back.y - p.y) < 1e-6, `${JSON.stringify(p)} on ${port.width}px → ${JSON.stringify(back)}`);
    }
  }
  assert.deepEqual(worldFromMap({ x: 400, y: 200 }, { width: 800, height: 400 }, { width: 7680, height: 4320 }), { x: 3840, y: 2160 });
});

test("map click to world point: corners stay inside the map, outside the port or an empty port gives nothing", () => {
  const world = { width: 7680, height: 4320 };
  const port = { width: 768, height: 432 };
  assert.deepEqual(worldFromMap({ x: 0, y: 0 }, port, world), { x: 1, y: 1 });
  assert.deepEqual(worldFromMap({ x: 768, y: 432 }, port, world), { x: 7679, y: 4319 });
  assert.equal(worldFromMap({ x: -1, y: 10 }, port, world), undefined);
  assert.equal(worldFromMap({ x: 10, y: 433 }, port, world), undefined);
  assert.equal(worldFromMap({ x: 10, y: 10 }, { width: 0, height: 0 }, world), undefined);
  assert.equal(worldFromMap({ x: Number.NaN, y: 10 }, port, world), undefined);
});

test("quest chips let an exit name shift sideways without moving either map pin", () => {
 const tag={x:70,y:40,w:80,h:25},pin={x:100,y:72,w:18,h:18},chip={x:91,y:40,w:22,h:22};
 const result=placeNpcs({width:400,height:300},[{at:{x:110,y:83},name:{w:90,h:25}}],[{above:tag,below:{...tag,y:97},pin,canFlip:false,canShift:true,flipped:false}],28,[chip]);
 assert.equal(result.tags[0]!.below,false);
 assert.notEqual(result.tags[0]!.dx,0);
 const shifted={...tag,x:tag.x+result.tags[0]!.dx};
 assert.ok(shifted.x+shifted.w<=chip.x||shifted.x>=chip.x+chip.w);
 assert.deepEqual(result.faces[0],{x:110,y:83});
});

test("town NPC names reserve the moved landmark position while a player walks past",()=>{
 const base={x:60,y:98,w:80,h:15},dodged={...base,y:115};
 const out=placeNpcs({width:400,height:300},[{at:{x:100,y:100},name:{w:80,h:24}}],[{above:{...base,y:70},below:base,pin:{x:99,y:90,w:2,h:2},canFlip:false,flipped:true,reserveDodge:true}],28);
 const name={...out.names[0]!,w:80,h:24};
 assert.ok(name.x+name.w<=dodged.x||name.x>=dodged.x+dodged.w||name.y+name.h<=dodged.y||name.y>=dodged.y+dodged.h);
 assert.deepEqual(out.faces[0],{x:100,y:100});
});
