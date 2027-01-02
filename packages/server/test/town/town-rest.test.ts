// (G4.61 G4.62 G11.128 แชมป์ 2 ม.ค. 2027) พักในเมือง เลเวลขึ้นเติมเต็ม และเลือดในประลองที่คนรอบนอกเห็น · ตรรกะล้วน ห้องจริงอยู่ใน world/return-spot.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { restPerSecond, restStep, TOWN_REST } from "@upclass/shared/rules/town-rest.ts";
import { levelFill } from "../../src/growth/level-fill.ts";
import { showDuel } from "../../src/social/sparring.ts";
import { townRest, type Resting } from "../../src/town/town-rest.ts";

function seat(hp = 1, maxHp = 1000, mp = 0, maxMp = 200) {
  let dirty = 0;
  const growth = { mp, maxMp, refreshNoviceMp() {}, markDirty: () => void dirty++ };
  const rt = { state: { hp, maxHp, level: 10, disconnected: false }, growth } as unknown as Resting;
  return { rt, growth, dirty: () => dirty };
}

test("G4.62 ฟื้นตามเปอร์เซ็นต์ที่บอกผู้เล่น จากเกือบหมดถึงเต็มราว 20 วินาที ไม่เกินเพดาน", () => {
  for (const max of [1, 7, 100, 999, 12_345]) {
    const s = seat(1, max, 0, max);
    townRest(s.rt, 0, false);
    let t = 0;
    while ((s.rt.state.hp < max || s.growth.mp < max) && t < 60_000) townRest(s.rt, (t += 50), false);
    assert.ok(t <= 100_000 / TOWN_REST.pctPerSecond + TOWN_REST.stepMs, `${max}: ${t} ms`);
    assert.deepEqual([s.rt.state.hp, s.growth.mp], [max, max]);
    const at = s.dirty();
    townRest(s.rt, t + 5000, false);
    assert.equal(s.dirty(), at, "เต็มแล้วไม่ส่งอะไรอีก");
  }
  assert.equal(restPerSecond(1000), 50);
  assert.equal(restStep(1000, 1000), 1000);
});

test("G4.62 ระหว่างประลอง หลุด หรือล้ม: หยุดฟื้น แล้วเริ่มนับใหม่", () => {
  const s = seat(100);
  townRest(s.rt, 0, false);
  for (let t = 500; t <= 5000; t += 500) townRest(s.rt, t, true);
  assert.deepEqual([s.rt.state.hp, s.growth.mp], [100, 0]);
  townRest(s.rt, 5400, false);
  assert.equal(s.rt.state.hp, 100, "ยังไม่ครบครึ่งวินาทีหลังประลองจบ");
  townRest(s.rt, 5500, false);
  assert.equal(s.rt.state.hp, 125);
  s.rt.state.disconnected = true;
  townRest(s.rt, 9000, false);
  s.rt.state.disconnected = false;
  s.rt.state.hp = 0;
  townRest(s.rt, 9900, false);
  assert.equal(s.rt.state.hp, 0, "ไม่ลุกเองจากการพัก");
});

test("G4.61 เลเวลขึ้นเติมทั้งเลือดและมานา · คนที่ล้มอยู่ไม่ลุก", () => {
  const s = seat(5), down = seat(0);
  levelFill(s.rt.state, s.rt.growth);
  levelFill(down.rt.state, down.rt.growth);
  assert.deepEqual([s.rt.state.hp, s.growth.mp, s.dirty()], [1000, 200, 1]);
  assert.deepEqual([down.rt.state.hp, down.growth.mp], [0, 0]);
});

test("G11.128 เลือดในประลองขึ้นในข้อมูลที่ทุกคนเห็น จบแล้วกลับเป็น 0", () => {
  const p = { duelHp: 0, duelMaxHp: 0 }, self = { hp: 640, maxHp: 900 };
  showDuel(p, { self } as never);
  assert.deepEqual(p, { duelHp: 640, duelMaxHp: 900 });
  self.hp = 12;
  showDuel(p, { self } as never);
  assert.equal(p.duelHp, 12);
  showDuel(p, undefined);
  assert.deepEqual(p, { duelHp: 0, duelMaxHp: 0 });
});
