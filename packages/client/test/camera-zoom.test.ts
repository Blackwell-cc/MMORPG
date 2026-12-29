// กล้อง V80: ระดับซูม ช่วง 100–150% การเลื่อนนุ่ม และการนับจังหวะล้อ (logic/camera-zoom.ts) · ลูกทีม ก รอบ 9
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ARCHER_RANGE } from "@upclass/shared/data/archer.ts";
import { MAGE_RANGE } from "@upclass/shared/data/mage.ts";
import { CLICK_ATTACK, fingerGrow, monsterUnder } from "../src/logic/click-attack.ts";
import { CAMERA_ZOOM, HERO_DROP, MAX_CAMERA_SCALE, cameraScale, clampPercent, decodePercent, heroLift, phoneBaseScale, phoneZoom, plateShrink, townTagText, WheelSteps, wheelIgnored, ZoomLevel } from "../src/logic/camera-zoom.ts";

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const wheel = (deltaY: number, timeStamp: number, extra: Partial<WheelEvent> = {}) => ({ deltaX: 0, deltaY, deltaMode: 0, timeStamp, ...extra });

test("100% is the approved V80 scale 0.805, applied once; 150% is 0.805 × 1.5", () => {
  assert.equal(CAMERA_ZOOM.baseScale, 0.805);
  near(cameraScale(100), 0.805);
  near(cameraScale(150), 1.2075);
  near(MAX_CAMERA_SCALE, 1.2075);
  const z = new ZoomLevel();
  assert.equal(z.percent, 100);
  near(z.current, 0.805);
});

test("G2.25 phones: the feet stand at 70% of the height in portrait and 62.5% in landscape at every zoom level", () => {
  assert.deepEqual(HERO_DROP, { portrait: 0.4, landscape: 0.25 });
  for (const [w, h, at] of [[393, 676, 0.7], [360, 640, 0.7], [390, 844, 0.7], [844, 390, 0.625], [740, 330, 0.625]] as const)
    for (const percent of [100, 125, 150]) {
      const scale = cameraScale(percent);
      const top = -heroLift(w, h, scale) - h / scale / 2; // ขอบบนของภาพในโลก เท้าอยู่ที่ 0
      near((-top * scale) / h, at);
    }
});

test("G2.25 the camera stays in the middle on computers", () => {
  const scene = readFileSync(new URL("../src/scenes/camera-zoom.ts", import.meta.url), "utf8");
  assert.match(scene, /private readonly touch = touchMode\(\);/);
  assert.match(scene, /private aim\(\): void \{\r?\n\s+if \(!this\.touch\) return;/);
  assert.equal(scene.match(/this\.lift = /g)?.length, 1, "only aim() moves the camera away from the middle");
});

test("levels clamp to 100–150 before the move starts (target never leaves the range)", () => {
  assert.equal(clampPercent(75), 100);
  assert.equal(clampPercent(155), 150);
  const z = new ZoomLevel();
  assert.equal(z.stepBy(-3), 100, "zooming out below 100% stays at 100%");
  near(z.targetScale, 0.805);
  assert.equal(z.advance(16, false), false, "nothing to animate at the floor");
  for (let i = 0; i < 12; i++) z.stepBy(1);
  assert.equal(z.percent, 150);
  near(z.targetScale, 1.2075);
});

test("smooth move: ease-out over 160 ms to the exact target; reduced motion jumps at once", () => {
  const z = new ZoomLevel();
  z.set(150);
  assert.ok(z.advance(80, false));
  assert.ok(z.current > 0.805 && z.current < 1.2075, "midway between");
  // ease-out cubic: at half time already 87.5% of the way
  near((z.current - 0.805) / (1.2075 - 0.805), 1 - 0.5 ** 3, 1e-9);
  z.advance(80, false);
  assert.equal(z.current, cameraScale(150), "lands on the exact final scale");
  assert.equal(z.advance(16, false), false);

  const calm = new ZoomLevel();
  calm.set(125);
  calm.advance(1, true);
  assert.equal(calm.current, cameraScale(125));
});

test("reset returns to 100%: smooth by default, instant when asked", () => {
  const z = new ZoomLevel();
  z.set(140);
  z.advance(500, false);
  z.reset();
  assert.equal(z.percent, 100);
  assert.notEqual(z.current, cameraScale(100), "still moving after a normal reset");
  z.advance(160, false);
  assert.equal(z.current, cameraScale(100));
  z.set(130);
  z.advance(500, false);
  z.reset(true);
  assert.equal(z.current, cameraScale(100));
});

test("map art decodes at 100 / 125 / 150% steps, never per 5% notch", () => {
  assert.deepEqual([100, 105, 120, 125, 130, 150, 170].map(decodePercent), [100, 125, 125, 125, 150, 150, 150]);
});

test("wheel: one notch (100 px or 3 lines) = 5%, up = in, down = out; big flicks count several notches", () => {
  const w = new WheelSteps();
  assert.equal(w.notches(wheel(-100, 0)), 1, "wheel up zooms in");
  assert.equal(w.notches(wheel(100, 1000)), -1, "wheel down zooms out");
  assert.equal(w.notches(wheel(3, 2000, { deltaMode: 1 })), -1, "3 lines = one notch");
  assert.equal(w.notches(wheel(-1, 3000, { deltaMode: 2 })), 1, "one page = one notch");
  assert.equal(w.notches(wheel(-500, 4000)), 5);
  assert.equal(w.notches(wheel(4000, 5000)), -40);
});

test("trackpad: small deltas add up 64 px per notch, reset after a 220 ms pause or a direction change", () => {
  const w = new WheelSteps();
  assert.equal(w.notches(wheel(-20, 0)), 0);
  assert.equal(w.notches(wheel(-20, 10)), 0);
  assert.equal(w.notches(wheel(-30, 20)), 1, "70 px in one direction = one notch");
  assert.equal(w.notches(wheel(-30, 30)), 0, "6 px left over + 30");
  assert.equal(w.notches(wheel(-30, 300)), 0, "pause > 220 ms starts over");
  assert.equal(w.notches(wheel(20, 310)), 0, "direction change starts over");
});

test("Ctrl/⌘/Alt/Shift + wheel and sideways scrolls are left to the browser", () => {
  assert.equal(wheelIgnored(wheel(-100, 0)), false);
  for (const k of ["ctrlKey", "metaKey", "altKey", "shiftKey"] as const) assert.equal(wheelIgnored(wheel(-100, 0, { [k]: true })), true, k);
  assert.equal(wheelIgnored({ deltaX: 120, deltaY: 30, deltaMode: 0, timeStamp: 0 }), true);
  assert.equal(wheelIgnored(wheel(0, 0)), true);
});

test("G2.28 phones: the default view shows monsters at bow and staff range on both sides", () => {
  const range = Math.max(ARCHER_RANGE, MAGE_RANGE);
  for (const [w, h] of [[360, 640], [375, 667], [390, 844], [393, 676], [430, 740]] as const) {
    const base = phoneBaseScale(w, h);
    assert.ok(w / 2 / base >= range, `${w}x${h} sees ${w / 2 / base} to each side`);
    assert.ok((h * (1 + HERO_DROP.portrait)) / 2 / base >= range, `${w}x${h} above the hero`);
  }
  for (const [w, h] of [[844, 390], [740, 330], [852, 393]] as const) {
    const base = phoneBaseScale(w, h);
    assert.ok(w / 2 / base >= range, `${w}x${h} sides`);
    assert.ok((h * (1 + HERO_DROP.landscape)) / 2 / base >= range, `${w}x${h} above the hero`);
  }
  assert.equal(phoneBaseScale(2000, 1400), CAMERA_ZOOM.baseScale, "never closer than the computer's 100%");
});

test("G2.28 phones: pinching in reaches the old size again, turning the phone keeps the level and the picture detail", () => {
  const z = new ZoomLevel(phoneZoom(393, 676));
  near(z.current, 393 / 1040);
  assert.equal(z.stepBy(-3), 100, "the widest view is the default");
  z.set(500);
  assert.equal(z.percent, 220);
  assert.ok(z.targetScale >= CAMERA_ZOOM.baseScale, "as close as before");
  z.set(100);
  const detail = z.decodeScale;
  assert.equal(z.fit(phoneZoom(676, 393)), true);
  assert.equal(z.percent, 100);
  near(z.current, 393 / 900);
  near(z.decodeScale, detail);
  assert.equal(z.fit(phoneZoom(676, 393)), false, "same screen: nothing to do");
});

test("G2.28 name plates over people shrink a little on the wide phone view and stay as they are on computers", () => {
  for (const percent of [100, 125, 150]) assert.equal(plateShrink(cameraScale(percent)), 1);
  assert.equal(plateShrink(phoneBaseScale(393, 676)), 0.8);
  assert.ok(18 * plateShrink(0.36) >= 14, "the name is still at least 14 px");
});

test("G2.28 town signs show only the name on the wide phone view, the full sign up close, zoomed in and on computers", () => {
  const full = "มีนา · เจ้าหน้าที่กิลด์";
  assert.equal(townTagText(full, phoneBaseScale(393, 676), false), "มีนา");
  assert.equal(townTagText(full, phoneBaseScale(393, 676), true), full);
  assert.equal(townTagText(full, cameraScale(100), false), full);
  assert.equal(townTagText("กระดานภารกิจ", 0.4, false), "กระดานภารกิจ");
});

test("G2.28 a finger still hits a small monster after zooming out, a mouse is unchanged", () => {
  const list = [{ id: "a", x: 0, y: 0, alive: true }];
  const scale = phoneBaseScale(393, 676);
  const grow = fingerGrow(scale);
  assert.ok(CLICK_ATTACK.pickPx * grow * scale >= CLICK_ATTACK.fingerPx - 1e-9);
  assert.equal(fingerGrow(CAMERA_ZOOM.baseScale), 1);
  const off = { x: CLICK_ATTACK.pickPx + 10, y: -33 };
  assert.equal(monsterUnder(off, list), undefined);
  assert.equal(monsterUnder(off, list, grow), "a");
});
