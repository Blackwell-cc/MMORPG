// (G9.96 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) นำทางข้ามแมพ: ถึงประตูในเครื่องแล้ว แต่ห้องยังเห็นเรานอกวงประตู
// ห้องออกตั๋วจากตำแหน่งของห้องเอง (server/src/world/links.ts LinkWatcher.update) · เครื่องตัดสิน "ถึงแล้ว" จากตำแหน่งที่ทาย
// วัดที่ 5 Mbit/s 80 ms: เดินถึงประตูเมือง → ทุ่ง ห่างกลางวง 10 px (วง 56 px) แล้ววาร์ปไม่เริ่ม 5 วินาที 2 ครั้งใน 2 รอบ เดินใหม่แล้วไปได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GATE_REWALK_MS, GATE_REWALKS, WorldJourney, type GateLeg } from "../src/logic/world-journey.ts";

const GATE = { id: "meadow-gate", label: "ทางไปทุ่งใบอ่อน", x: 6060, y: 550, radius: 56 };
const LEG = { from: "town-01", to: "meadow-01", gate: GATE } as GateLeg;
const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("G9.96 the walk reached the gate here, but the room still has us outside the ring: walk again instead of waiting 5 s and giving up", () => {
  const j = new WorldJourney([LEG]);
  j.reachedGate(1000);
  const outside = { x: 6060, y: 612 }; // 62 px from the centre: the room did not see us enter
  assert.equal(j.gateStep(1000 + GATE_REWALK_MS - 1, outside), "wait", "the room's position needs a moment to catch up");
  assert.equal(j.gateStep(1000 + GATE_REWALK_MS, outside), "rewalk");
  assert.equal(j.gateStep(1000 + GATE_REWALK_MS + 10, outside), "wait", "walking again: no new decision until it arrives");
  j.reachedGate(3000);
  assert.equal(j.gateStep(3000 + GATE_REWALK_MS, { x: 6052, y: 560 }), "wait", "inside the ring: the ticket is the room's to send");
  assert.equal(j.gateStep(3000 + 5000, { x: 6052, y: 560 }), "timeout", "inside and still nothing after 5 s = give up as before");
});

test("G9.96 walking again is limited; then the 5 s wait decides; a transfer stops all of it", () => {
  const j = new WorldJourney([LEG]);
  let t = 0;
  for (let i = 0; i < GATE_REWALKS; i++) {
    j.reachedGate(t);
    t += GATE_REWALK_MS;
    assert.equal(j.gateStep(t, { x: 6060, y: 700 }), "rewalk", `try ${i + 1}`);
  }
  j.reachedGate(t);
  assert.equal(j.gateStep(t + GATE_REWALK_MS, { x: 6060, y: 700 }), "wait");
  assert.equal(j.gateStep(t + 5000, { x: 6060, y: 700 }), "timeout");

  const k = new WorldJourney([LEG]);
  k.reachedGate(0);
  assert.equal(k.transfer("town-01", "meadow-01", "meadow-gate", 100), true);
  assert.equal(k.gateStep(GATE_REWALK_MS, { x: 6060, y: 700 }), "wait", "the room sent the ticket");
  assert.equal(k.gateStep(10_000, { x: 6060, y: 700 }), "wait", "crossing waits 45 s, not 5");
});

test("G9.96 scene: the gate wait uses the room's own position of us and walks to the gate again on rewalk", () => {
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /const room = this\.roomSelf\(\);\s*const gateStep = this\.journey\.gateStep\(performance\.now\(\), room\);\s*if \(gateStep === "rewalk"\) \{\s*console\.info\("\[journey\][^\n]*\n\s*this\.walkToGate\(\);\s*\} else if \(gateStep === "timeout"\) this\.cancelJourney\(/);
});
