// (G18.82 แชมป์) เปิดกระเป๋าและหน้าต่างสกิลใต้จอโหลดแรกหนึ่งครั้ง: ลำดับขั้น ปิดคืน และกรณีจอโหลดหายกลางทาง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WINDOW_HOLD_FRAMES, WINDOW_WAIT_FRAMES, WindowWarm, windowWarmMode, type WindowWarmAction } from "../src/logic/window-warm.ts";

/** HUD ปลอม: กดปุ่มเดิม = สลับเปิด/ปิด · noOpen = กดแล้วไม่ขึ้น (เช่นหน้าต่างของ Mage อยู่นอก HUD) */
function fakeHud(opts: { ready?: () => boolean; noOpen?: WindowWarmAction[] } = {}) {
  const presses: string[] = [];
  const thin: boolean[] = [];
  let hushed = 0;
  let open: WindowWarmAction | undefined;
  return {
    presses,
    thin,
    get hushed() { return hushed; },
    get open() { return open; },
    deps: {
      press: (a: WindowWarmAction) => {
        presses.push(a);
        if (opts.noOpen?.includes(a)) return;
        open = open === a ? undefined : a;
      },
      anyOpen: () => open !== undefined,
      picturesReady: opts.ready ?? (() => true),
      thin: (on: boolean) => thin.push(on),
      hush: () => { hushed++; },
    },
  };
}
const run = (w: WindowWarm, n: number, active = true) => { for (let i = 0; i < n; i++) w.frame(active); };

test("สวิตช์ ?winwarm", () => {
  assert.equal(windowWarmMode("?mute=1"), "under");
  assert.equal(windowWarmMode("?winwarm=0"), "off");
  assert.equal(windowWarmMode("?winwarm=thin"), "thin");
});

test("Warrior: เปิดกระเป๋า ค้างไว้ไม่กี่เฟรม ปิด แล้วหน้าต่างสกิล · จอโหลดนับเป็นงานหนึ่งชิ้น", () => {
  const h = fakeHud();
  const w = new WindowWarm(h.deps);
  assert.deepEqual(w.items(), { done: 0, total: 0 }, "ยังไม่วางแผน = ไม่มีงาน");
  w.plan("warrior");
  assert.deepEqual(w.items(), { done: 0, total: 1 });
  run(w, 5, false);
  assert.deepEqual(h.presses, [], "จอโหลดยังไม่พร้อม = ไม่ทำ");
  w.frame(true);
  assert.deepEqual(h.presses, ["bag"]);
  assert.equal(h.open, "bag");
  run(w, WINDOW_HOLD_FRAMES - 1);
  assert.equal(h.open, "bag", "ยังค้างไว้");
  w.frame(true);
  assert.equal(h.open, undefined, "ปิดด้วยปุ่มเดิม");
  run(w, 1 + WINDOW_HOLD_FRAMES);
  assert.deepEqual(h.presses, ["bag", "bag", "skills", "skills"]);
  assert.equal(h.hushed, 4, "เงียบเสียงหน้าต่างก่อนกดทุกครั้ง");
  assert.equal(h.open, undefined);
  assert.equal(w.done, true);
  assert.deepEqual(w.items(), { done: 1, total: 1 });
  assert.deepEqual(w.log.map((l) => [l.action, l.opened]), [["bag", true], ["skills", true]]);
  run(w, 50);
  run(w, 5, false);
  run(w, 50);
  assert.equal(h.presses.length, 4, "ครั้งเดียวต่อหน้า (จอเปลี่ยนแมพไม่ทำซ้ำ)");
});

test("Mage หรือยังไม่รู้อาชีพ: เฉพาะกระเป๋า (หน้าต่างสกิล Mage อยู่นอก HUD ตรวจว่าเปิดไม่ได้)", () => {
  for (const cls of ["mage", undefined]) {
    const h = fakeHud();
    const w = new WindowWarm(h.deps);
    w.plan(cls);
    run(w, 40);
    assert.deepEqual(h.presses, ["bag", "bag"], String(cls));
    assert.equal(w.done, true);
  }
  const h = fakeHud();
  const w = new WindowWarm(h.deps);
  w.plan(undefined);
  w.plan("archer");
  run(w, 40);
  assert.deepEqual(h.presses, ["bag", "bag", "skills", "skills"], "รู้อาชีพทีหลัง (ก่อนเปิด) ใช้ค่าล่าสุด");
});

test("รอภาพหน้าต่างครบก่อน · รอนานเกินเลิก (ไม่ค้างจอโหลด)", () => {
  let ready = false;
  const h = fakeHud({ ready: () => ready });
  const w = new WindowWarm(h.deps);
  w.plan("warrior");
  run(w, 10);
  assert.deepEqual(h.presses, []);
  ready = true;
  w.frame(true);
  assert.deepEqual(h.presses, ["bag"]);
  const slow = fakeHud({ ready: () => false });
  const s = new WindowWarm(slow.deps);
  s.plan("warrior");
  run(s, WINDOW_WAIT_FRAMES + 1);
  assert.equal(s.done, true);
  assert.equal(s.stopped, "timeout");
  assert.deepEqual(slow.presses, []);
  assert.deepEqual(s.items(), { done: 1, total: 1 });
});

test("จอโหลดหายตอนหน้าต่างเปิด: ปิดคืนทันทีแล้วเลิก · กดแล้วไม่ขึ้นไม่กดซ้ำ", () => {
  const h = fakeHud();
  const w = new WindowWarm(h.deps);
  w.plan("warrior");
  run(w, 2);
  assert.equal(h.open, "bag");
  w.frame(false);
  assert.equal(h.open, undefined);
  assert.equal(w.stopped, "cover");
  run(w, 30);
  assert.deepEqual(h.presses, ["bag", "bag"]);

  const n = fakeHud({ noOpen: ["skills"] });
  const v = new WindowWarm(n.deps);
  v.plan("warrior");
  run(v, 40);
  assert.deepEqual(n.presses, ["bag", "bag", "skills"], "หน้าต่างสกิลไม่ขึ้น = ไม่กดซ้ำ (กดซ้ำจะเปิดค้าง)");
  assert.deepEqual(v.log.at(-1), { action: "skills", waited: 0, opened: false });
});

test("หน้าต่างอื่นเปิดอยู่ = รอ · ?winwarm=0 ไม่ทำเลย · thin โปร่งเฉพาะช่วงเปิด", () => {
  const h = fakeHud();
  h.deps.press("skills");
  h.presses.length = 0;
  const w = new WindowWarm(h.deps);
  w.plan("warrior");
  run(w, 5);
  assert.deepEqual(h.presses, [], "ไม่แตะหน้าต่างที่เปิดอยู่");

  const o = fakeHud();
  const off = new WindowWarm(o.deps, "off");
  off.plan("warrior");
  run(off, 40);
  assert.deepEqual([o.presses, off.items()], [[], { done: 0, total: 0 }]);

  const t = fakeHud();
  const thin = new WindowWarm(t.deps, "thin");
  thin.plan("warrior");
  w.frame(true);
  thin.frame(true);
  assert.equal(t.thin.at(-1), true);
  run(thin, 40);
  assert.equal(t.thin.at(-1), false, "จบแล้วจอโหลดกลับทึบ");
  const u = fakeHud();
  const under = new WindowWarm(u.deps);
  under.plan("warrior");
  run(under, 40);
  assert.ok(!u.thin.includes(true), "ค่าเริ่มไม่แตะความทึบของจอโหลด");
});

test("ต่อเข้าเกม: ตัวเตรียมได้ HUD จาก art/index.ts · เดินทุกเฟรม · นับในจอโหลด", () => {
  const index = readFileSync(new URL("../src/art/index.ts", import.meta.url), "utf8");
  assert.match(index, /createFirstUseWarm\(scene, hud\)/);
  const drv = readFileSync(new URL("../src/art/first-use-warm.ts", import.meta.url), "utf8");
  assert.match(drv, /win\?\.frame\(active\);/);
  assert.match(drv, /win\?\.plan\(cls\);/);
  assert.match(drv, /win\?\.items\(\)/);
});

test("เสียงหน้าต่าง: ช่วงเงียบตามเวลา ไม่ค้าง", async () => {
  const { hushWindowSounds, windowSoundsHushed } = await import("../src/ui/ui-sounds.ts");
  assert.equal(windowSoundsHushed(), false);
  hushWindowSounds(40);
  assert.equal(windowSoundsHushed(), true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(windowSoundsHushed(), false);
  const drv = readFileSync(new URL("../src/art/first-use-warm.ts", import.meta.url), "utf8");
  assert.match(drv, /hush: \(\) => hushWindowSounds\(\d+\)/);
});
