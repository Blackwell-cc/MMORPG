// (แชมป์ G7.74) แสงของตกตามเกรด: เกรด → ระดับแสง · ทรงแสงไล่ความแรง · ลำแสงฟ้า/ม่วง · ลดเอฟเฟกต์
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM, ITEM_TYPES, itemGrade } from "@upclass/shared/data/items.ts";
import { DROP_FALL_S, DROP_GLOW, beamHeight, dropGlowTier } from "../src/art/world/drop-glow.ts";

test("เกรด → ระดับแสง: ธรรมดา 0 · เขียว 1 · ฟ้า 2 · ม่วง 3 · ไม่รู้จัก = ธรรมดา", () => {
  assert.equal(dropGlowTier(ITEM.hibiscus), 0);
  assert.equal(dropGlowTier(ITEM.dew), 1);
  assert.equal(dropGlowTier(ITEM.clover), 2);
  assert.equal(dropGlowTier(ITEM.amberRing), 3);
  assert.equal(dropGlowTier(ITEM.coin), 0);
  assert.equal(dropGlowTier(ITEM.leatherCap), 0);
  assert.equal(dropGlowTier("no.such-item"), 0);
  assert.equal(dropGlowTier(""), 0);
  // ทุกชนิดในข้อมูลเกมได้ระดับตรงเกรดของตัวเอง
  const order = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 3 } as const;
  for (const id of Object.keys(ITEM_TYPES)) assert.equal(dropGlowTier(id), order[itemGrade(id)], id);
});

test("ธรรมดาเท่าแสงเดิมของเกม · ระดับสูงขึ้นสว่างและกว้างขึ้น · ลำแสงเฉพาะฟ้าและม่วง ม่วงแรงกว่า", () => {
  assert.equal(DROP_GLOW.length, 4);
  assert.deepEqual(DROP_GLOW[0], { ground: { rx: 32, ry: 23, color: "#ffffed", alpha: 0.68 }, sparkles: 0 });
  for (let t = 1; t < 4; t++) {
    const a = DROP_GLOW[t - 1]!;
    const b = DROP_GLOW[t]!;
    assert.ok(b.ground.alpha * b.ground.rx * b.ground.ry > a.ground.alpha * a.ground.rx * a.ground.ry, `ระดับ ${t}`);
    assert.ok(b.tint && b.halo, `ระดับ ${t} มีวงสีเกรดและแสงรอบไอคอน`);
    if (a.tint) assert.ok(b.tint.rx > a.tint.rx && b.tint.alpha >= a.tint.alpha, `ระดับ ${t}`);
  }
  assert.equal(DROP_GLOW[0]!.beam, undefined);
  assert.equal(DROP_GLOW[1]!.beam, undefined);
  const blue = DROP_GLOW[2]!.beam!;
  const purple = DROP_GLOW[3]!.beam!;
  assert.ok(purple.peak > blue.peak && purple.idle > blue.idle && purple.width > blue.width);
  assert.ok(DROP_GLOW[3]!.sparkles > 0 && DROP_GLOW[2]!.sparkles === 0);
});

test("ลำแสง: ไม่มีระหว่างตก · พุ่งถึงยอดตอนแตะพื้น · ลดลงสู่ความสูงพัก · ลดเอฟเฟกต์ = นิ่งที่ความสูงพัก", () => {
  for (const beam of [DROP_GLOW[2]!.beam!, DROP_GLOW[3]!.beam!]) {
    assert.equal(beamHeight(beam, 0, 5, false), 0);
    assert.equal(beamHeight(beam, DROP_FALL_S - 0.01, 5, false), 0);
    assert.equal(beamHeight(beam, DROP_FALL_S - 0.01, 5, true), 0);
    const now = 0; // sin(0) = 0: ไม่มีการเต้น
    const top = beamHeight(beam, DROP_FALL_S + 0.16, now, false);
    assert.ok(top > beam.idle * 1.3 && top <= beam.peak, `ยอด ${top}`);
    const late = beamHeight(beam, DROP_FALL_S + 12, now, false);
    assert.ok(Math.abs(late - beam.idle) < 1, `พัก ${late}`);
    for (const t of [0.6, 1, 3, 30]) assert.equal(beamHeight(beam, t, t * 7, true), beam.idle);
    // เต้นเบา ๆ ไม่เกิน 5%
    for (let n = 0; n < 40; n++) {
      const h = beamHeight(beam, DROP_FALL_S + 20, n * 0.37, false);
      assert.ok(h >= beam.idle * 0.95 - 1e-9 && h <= beam.idle * 1.05 + 1e-9);
    }
  }
});
