// (G12.15 แชมป์ 23 ธ.ค.) เจ้าของสั่ง: ตั้งค่า AUTO มีผลทันที ไม่มีปุ่มบันทึก/ตกลง · เปิดหน้าตั้งค่าไม่หยุดล่า
// และ (G12.13) สัญญาณหรือสถานะห้องหายชั่วครู่ไม่จบการล่า (รอได้ราว 2 วินาที)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_BLIP_MS, AUTO_SAVE_DELAY_MS, SaveSoon, autoBlip, autoGoLabel, autoLiveChoice, autoPress, autoProblemStep } from "../src/logic/auto-live.ts";
import { AUTO_DEFAULT, AUTO_SAVE_VERSION, autoLoad, autoSaved, canHunt } from "../src/logic/auto-hunt.ts";
import { FIELD_MONSTER_TYPE_IDS } from "@upclass/shared/data/slime.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("G12.15 the gear button opens the settings and never stops a running hunt; the AUTO button starts or stops", () => {
  assert.equal(autoPress(true, true), "open", "settings while hunting: keep hunting");
  assert.equal(autoPress(false, true), "open");
  assert.equal(autoPress(true, false), "stop");
  assert.equal(autoPress(false, false), "start");
  assert.equal(autoGoLabel(false), "▶   เริ่มล่า");
  assert.equal(autoGoLabel(true), "■   หยุดล่า");
});

test("G12.15 a setting that cannot hunt pauses while the window is open and stops with its reason once closed", () => {
  assert.equal(autoProblemStep(undefined, true), "go");
  assert.equal(autoProblemStep(undefined, false), "go");
  assert.equal(autoProblemStep("เลือกมอนสเตอร์อย่างน้อย 1 ชนิด", true), "pause");
  assert.equal(autoProblemStep("เลือกมอนสเตอร์อย่างน้อย 1 ชนิด", false), "stop");
});

test("G12.15 unticking every target live leaves none (pause with a reason), not all six in silence", () => {
  const types = [...FIELD_MONSTER_TYPE_IDS];
  const none = autoLiveChoice({ ...AUTO_DEFAULT, targets: [] }, types);
  assert.deepEqual(none.targets, [], "the window shows 0 / 6 and AUTO agrees");
  assert.equal(canHunt(none, []), "เลือกมอนสเตอร์อย่างน้อย 1 ชนิด", "the reason shown in the window and on stop");
  assert.deepEqual(autoLiveChoice({ ...AUTO_DEFAULT, targets: ["old.removed"] }, types).targets, [], "only unknown ids also counts as none");
  assert.deepEqual(autoLiveChoice({ ...AUTO_DEFAULT, targets: [types[2]!] }, types).targets, [types[2]], "one ticked stays one");
  assert.deepEqual(autoLiveChoice({ ...AUTO_DEFAULT, radius: 25, targets: [...types] }, types).radius, 25, "other values pass through autoChoice");
});

test("G12.15 an empty target list saved now or by any older version loads as every target, so AUTO can start", () => {
  const types = [...FIELD_MONSTER_TYPE_IDS];
  const savedNow = JSON.parse(JSON.stringify(autoSaved(autoLiveChoice({ ...AUTO_DEFAULT, targets: [] }, types))));
  assert.deepEqual(savedNow.targets, [], "the window's empty choice is what gets written");
  assert.equal(savedNow.v, AUTO_SAVE_VERSION);
  for (const saved of [savedNow, { ...savedNow, v: undefined }, { ...savedNow, v: 2 }, { ...savedNow, v: 4 }, { targets: [] }]) {
    const loaded = autoLoad(saved, types);
    assert.deepEqual(loaded.targets, types, `v=${saved.v}: all six after reload`);
    assert.equal(canHunt(loaded, []), undefined, "nothing blocks the start after reload");
  }
});

test("G12.13 a state or link blip shorter than about 2 s does not end the hunt", () => {
  assert.equal(AUTO_BLIP_MS, 2000);
  let r = autoBlip(undefined, false, 1000);
  assert.deepEqual(r, { lostAt: 1000, stop: false }, "first missing frame only starts the clock");
  r = autoBlip(r.lostAt, false, 2999);
  assert.deepEqual(r, { lostAt: 1000, stop: false }, "1.999 s later: still waiting");
  assert.deepEqual(autoBlip(1000, true, 2500), { stop: false }, "back in time: the clock resets");
  assert.deepEqual(autoBlip(undefined, false, 2600), { lostAt: 2600, stop: false }, "a new blip starts a new clock");
  assert.deepEqual(autoBlip(1000, false, 3000), { lostAt: 1000, stop: true }, "2 s without the room or the link: stop");
});

test("G12.15 settings write to the browser once the player stops changing them for about 200 ms", () => {
  assert.equal(AUTO_SAVE_DELAY_MS, 200);
  const writes: number[] = [];
  const timers: { fn: () => void; ms: number; live: boolean }[] = [];
  const save = new SaveSoon<number>((v) => writes.push(v), AUTO_SAVE_DELAY_MS,
    (fn, ms) => { const t = { fn, ms, live: true }; timers.push(t); return t; },
    (t) => { (t as { live: boolean }).live = false; });
  for (const v of [10, 15, 20, 25]) save.push(v); // ลากแถบเลื่อน 4 ช่อง
  assert.deepEqual(writes, [], "nothing written while dragging");
  assert.equal(timers.filter((t) => t.live).length, 1, "one pending write, earlier ones cancelled");
  assert.equal(timers.at(-1)!.ms, 200);
  timers.at(-1)!.fn();
  assert.deepEqual(writes, [25], "only the last value is written");
  save.flush();
  assert.deepEqual(writes, [25], "flush with nothing pending writes nothing");
  save.push(30);
  assert.ok(save.waiting);
  save.flush();
  assert.deepEqual(writes, [25, 30], "flush (map change, reload, scene end) writes at once");
  assert.equal(save.waiting, false);
});

test("G12.15 the AUTO window has no save, cancel or OK button and sends every change at once", () => {
  const win = src("ui/auto-window.ts");
  assert.doesNotMatch(win, /au-save|"บันทึก"|"ยกเลิก"|"ตกลง"|บันทึกแล้ว/);
  assert.match(win, /<button class="au-back" hidden>‹ กลับ<\/button><button class="au-go"><\/button>/, "one main button plus back");
  assert.match(win, /<button class="au-party-button">เปิดเมนูปาร์ตี้ <b>›<\/b><\/button>/);
  assert.match(win, /r\.oninput = \(\) => \{ draft\[key\] = Number\(r\.value\); update\(\); apply\(""\); \};/, "sliders apply while dragged");
  assert.match(win, /toggle\.onchange = \(\) => \{ draft\[key\] = toggle\.checked; update\(\); apply\(""\); \};/, "checkboxes apply at once");
  assert.equal(win.match(/apply\(/g)?.length, 6, "targets, skills, sliders, checkboxes, both area buttons call apply");
  assert.match(win, /const problem = ctx\.change\(structuredClone\(draft\)\);\s*if \(problem\) note\(/, "a setting that cannot hunt says why in the window");
  assert.match(win, /go\.textContent = autoGoLabel\(running\);/);
});

test("G12.15 AUTO control: settings keep the hunt, changes are live, the start point stays, blips wait", () => {
  const control = src("scenes/auto-control.ts");
  const toggle = control.slice(control.indexOf("  private toggle("), control.indexOf("  pickupFailed("));
  assert.match(toggle, /const press = autoPress\(!!this\.run, settings\);\s*if \(press === "stop"\) return this\.stop\("หยุดล่าแล้ว"\);/);
  assert.match(toggle, /if \(!this\.run\) h\.cancel\(\);/, "opening the settings while hunting does not cancel the walk");
  assert.match(toggle, /const config = autoLiveChoice\(draft, types\);\s*this\.config = config;\s*this\.saver\.push\(\{mapId, config\}\);/, "every change is used at once and saved soon");
  assert.equal(control.match(/origin:\{x:me\.x,y:me\.y\}/g)?.length, 1, "the start point is set only when the hunt starts");
  assert.match(control, /localStorage\.setItem\(this\.keyOf\(mapId\), JSON\.stringify\(autoSaved\(config\)\)\)/);
  assert.match(control, /private load\(mapId:string, types:readonly string\[\]\) \{\s*this\.saver\.flush\(\);/, "a pending write lands before reloading");
  assert.match(control, /destroy\(\) \{\s*this\.saver\.flush\(\);/);
  const tick = control.slice(control.indexOf("  tick(now:number)"));
  assert.match(tick, /if \(!state \|\| !me \|\| !connected\) \{\s*const blip = autoBlip\(r\.lostAt, false, now\);/);
  assert.match(tick, /delete r\.lostAt;\s*if \(state\.mapId !== r\.mapId\) return this\.stop\("ออกจากพื้นที่ล่า"\);/, "a real map change still stops at once");
  assert.match(tick, /const step = autoProblemStep\(problem, this\.win\.isOpen\);\s*if \(step === "stop"\) return this\.stop\(problem!\);/);
  assert.doesNotMatch(tick, /canHunt\(c,skills\)/, "canHunt is only used inside problem(), which pauses or stops with the reason");
  const link = control.slice(control.indexOf("  linkStatus("), control.indexOf("  destroy()"));
  assert.match(link, /status === "reconnecting" \|\| status === "offline" \|\| status === "connecting"/);
  assert.match(link, /autoBlip\(r\.lostAt, false, now\)\.stop\) return this\.stop\("ขาดการเชื่อมต่อ"\)/, "back after more than 2 s: stop");
});

test("G12.15 FieldScene hands link status and hidden-tab blips to AUTO instead of stopping at once", () => {
  const field = src("scenes/FieldScene.ts");
  assert.match(field, /this\.auto\.linkStatus\(status, performance\.now\(\)\);/);
  assert.doesNotMatch(field, /if \(status !== "connected"\) this\.auto\.stop\("ขาดการเชื่อมต่อ"\);/);
  assert.match(field, /this\.link\.status !== "connected"\) \{\s*this\.auto\.tick\(now\);\s*return;\s*\}/);
  assert.match(field, /if \(this\.transferTo !== undefined\) \{\s*this\.auto\.stop\("ออกจากพื้นที่ล่า"\);/, "a map transfer still stops at once");
});
