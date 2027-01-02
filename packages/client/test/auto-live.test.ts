// (G12.15 แชมป์ 23 ธ.ค.) เจ้าของสั่ง: ตั้งค่า AUTO มีผลทันที ไม่มีปุ่มบันทึก/ตกลง · เปิดหน้าตั้งค่าไม่หยุดล่า
// และ (G12.13) สัญญาณหรือสถานะห้องหายชั่วครู่ไม่จบการล่า (รอได้ราว 2 วินาที)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_STALL_MS, AUTO_STALL_SKIP_MS, AUTO_STALL_SLOW_MS, StallWatch, releaseStalled } from "../src/logic/auto-live.ts";
import { RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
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

test("G12.13 a state or link blip shorter than 20 s does not end the hunt (G12.37)", () => {
  assert.equal(AUTO_BLIP_MS, 20_000);
  assert.ok(AUTO_BLIP_MS < RECONNECT_WINDOW_SECONDS * 1000, "gives up before the room gives the seat away");
  let r = autoBlip(undefined, false, 1000);
  assert.deepEqual(r, { lostAt: 1000, stop: false }, "first missing frame only starts the clock");
  r = autoBlip(r.lostAt, false, 20_999);
  assert.deepEqual(r, { lostAt: 1000, stop: false }, "19.999 s later: still waiting");
  assert.deepEqual(autoBlip(1000, true, 2500), { stop: false }, "back in time: the clock resets");
  assert.deepEqual(autoBlip(undefined, false, 2600), { lostAt: 2600, stop: false }, "a new blip starts a new clock");
  assert.deepEqual(autoBlip(1000, false, 21_000), { lostAt: 1000, stop: true }, "20 s without the room or the link: stop");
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
  assert.equal(win.match(/apply\(/g)?.length, 9, "targets, skills, sliders, checkboxes, three area buttons (G12.30), both loot-timing buttons (G12.27) call apply");
  assert.match(win, /const problem = ctx\.change\(structuredClone\(draft\)\);\s*if \(problem\) note\(/, "a setting that cannot hunt says why in the window");
  assert.match(win, /go\.textContent = autoGoLabel\(running\);/);
});

test("G12.15 AUTO control: settings keep the hunt, changes are live, the start point stays, blips wait", () => {
  const control = src("scenes/auto-control.ts");
  const toggle = control.slice(control.indexOf("  private toggle("), control.indexOf("  pickupFailed("));
  assert.match(toggle, /const press = autoPress\(!!this\.run, settings\);\s*if \(press === "stop"\) return this\.stop\("หยุดล่าแล้ว"\);/);
  assert.match(toggle, /if \(!this\.run\) h\.cancel\(\);/, "opening the settings while hunting does not cancel the walk");
  assert.match(toggle, /const config = autoLiveChoice\(draft, types\);\s*this\.config = config;\s*this\.saver\.push\(\{mapId, config, types:this\.allTypes\(\)\}\);/, "every change is used at once and saved soon");
  assert.equal(control.match(/origin:\{x:me\.x,y:me\.y\}/g)?.length, 1, "the start point is set only when the hunt starts");
  assert.match(control, /saveAuto\(playerStorage, playerSlot\(\), mapId, config, types\)/);
  assert.match(control, /private load\(mapId:string, types:readonly string\[\], keep = false\) \{\s*this\.saver\.flush\(\);/, "a pending write lands before reloading");
  assert.match(control, /destroy\(\) \{\s*this\.saver\.flush\(\);/);
  const tick = control.slice(control.indexOf("  tick(now:number)"));
  assert.match(tick, /if \(!state \|\| !me \|\| !connected\) \{\s*const blip = autoBlip\(r\.lostAt, false, now\);/);
  assert.match(tick, /delete r\.lostAt;\s*if \(state\.mapId !== r\.mapId\) return this\.stop\("ออกจากพื้นที่ล่า"\);/, "a real map change still stops at once");
  assert.match(tick, /const step = autoProblemStep\(problem, this\.win\.isOpen \|\| this\.range\.isOpen\);\s*if \(step === "stop"\) this\.finish\(problem!, now\);/);
  assert.doesNotMatch(tick, /canHunt\(c,skills\)/, "canHunt is only used inside problem(), which pauses or stops with the reason");
  const link = control.slice(control.indexOf("  linkStatus("), control.indexOf("  destroy()"));
  assert.match(link, /status === "reconnecting" \|\| status === "offline" \|\| status === "connecting"/);
  assert.match(link, /autoBlip\(r\.lostAt, false, now\)\.stop\) return this\.lose\("ขาดการเชื่อมต่อ"\)/, "back after more than 2 s: stop");
});

test("G12.15 FieldScene hands link status and hidden-tab blips to AUTO instead of stopping at once", () => {
  const field = src("scenes/FieldScene.ts");
  assert.match(field, /this\.auto\.linkStatus\(status, performance\.now\(\)\);/);
  assert.match(src("scenes/auto-control.ts"), /private lose\(reason:string\) \{\s*const farm = this\.farm;\s*this\.stop\(reason\);/, "(G12.49) lost = stopped, but the spot is kept for an update");
  assert.doesNotMatch(field, /if \(status !== "connected"\) this\.auto\.stop\("ขาดการเชื่อมต่อ"\);/);
  assert.match(field, /this\.link\.status !== "connected"\) \{\s*this\.auto\.tick\(now\);\s*return;\s*\}/);
  assert.match(field, /if \(this\.transferTo !== undefined\) \{\s*this\.auto\.stop\("ออกจากพื้นที่ล่า"\);/, "a map transfer still stops at once");
});

test("G12.16 a target healed back to full after every hit (shot across the stream) is skipped after about 8 s of attacking", () => {
  const w = new StallWatch();
  const max = 120;
  let skippedAt: number | undefined;
  // AUTO decides about every 250 ms; each arrow lands for 18 but the server restores full HP on its next tick
  for (let t = 0; t <= 12_000 && skippedAt === undefined; t += 250) if (w.attack({ id: "m1", hp: t % 500 === 0 ? max : max - 18 }, t)) skippedAt = t;
  assert.ok(skippedAt !== undefined, "skipped");
  assert.ok(skippedAt! >= AUTO_STALL_MS && skippedAt! <= AUTO_STALL_MS + 500, `about 8 s after the first hit (${skippedAt})`);
  assert.equal(AUTO_STALL_SKIP_MS, 20_000);
  assert.equal(w.attack({ id: "m2", hp: 50 }, 12_000), false, "the next monster starts a fresh count");
});

test("G12.16 slow but steady progress is never skipped, and shield damage counts as progress", () => {
  const slow = new StallWatch();
  // a strong monster: 1 HP lost every 7 s over 90 s
  for (let t = 0, hp = 900; t <= 90_000; t += 250) {
    if (t > 0 && t % 7000 === 0) hp -= 1;
    assert.equal(slow.attack({ id: "boss", hp }, t), false, `not skipped at ${t}`);
  }
  const shield = new StallWatch();
  // HP stays full while the shield is chipped down, then HP starts dropping
  for (let t = 0, sh = 60, hp = 100; t <= 40_000; t += 250) {
    if (t % 4000 === 0 && t > 0) { if (sh > 0) sh -= 10; else hp -= 5; }
    assert.equal(shield.attack({ id: "goblin", hp, shield: sh }, t), false, `not skipped at ${t}`);
  }
});

test("G12.16 only time spent attacking counts: walking, picking up or waiting between attacks does not", () => {
  const w = new StallWatch();
  w.attack({ id: "m1", hp: 100 }, 0);
  // long gaps (approaching, picking up a drop): at most 1 s of each gap counts
  let t = 0;
  for (let i = 0; i < 7; i++) assert.equal(w.attack({ id: "m1", hp: 100 }, (t += 5000)), false, `gap ${i}`);
  assert.equal(w.attack({ id: "m1", hp: 100 }, (t += 5000)), true, "eight seconds of counted attacking");
  const c = new StallWatch();
  c.attack({ id: "a", hp: 100 }, 0);
  c.attack({ id: "a", hp: 100 }, 7000);
  c.clear();
  assert.equal(c.attack({ id: "a", hp: 100 }, 7500), false, "clear (a new hunt) starts over");
});

test("G12.16 a monster that dies and respawns with the same id starts a fresh count (found in the browser run 23 Dec)", () => {
  // the browser run: band-m17 fought down to 42 and died; respawned at full HP and was skipped at 164 -> 138 because the old low was kept
  const w = new StallWatch();
  let t = 0;
  for (const life of [291, 243, 211, 185, 121, 73, 42]) assert.equal(w.attack({ id: "band-m17", hp: life }, (t += 1000)), false);
  // dead for 7 s: AUTO sees its focus gone and clears (auto-control.ts), then the same id comes back
  w.clear();
  t += 7000;
  for (const life of [307, 290, 259, 228, 164, 138, 100, 60, 20]) assert.equal(w.attack({ id: "band-m17", hp: life }, (t += 1000)), false, `not skipped at ${life}`);
  const src = readFileSync(new URL("../src/scenes/auto-control.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(src, /else if \(r\.focus && !mobs\.some\(m=>m\.id===r\.focus\)\) \{[^}]*delete r\.focus;\s*this\.stall\.clear\(\);/, "AUTO clears the count when its target dies");
});

/** ป้อนค่าเลือด+โล่ทีละ 250 ms · คืนเวลาที่ถูกข้าม หรือ undefined */
function feed(w: StallWatch, id: string, lives: (t: number) => number, until: number, from = 0): number | undefined {
  for (let t = from; t <= until; t += 250) if (w.attack({ id, hp: lives(t) }, t)) return t;
  return undefined;
}

test("G12.16 lead cases: respawn with the same id, healed mid-fight, reset on every hit, damage equal to healing", () => {
  // 1. ตายแล้วเกิดใหม่รหัสเดิม แล้วสู้ปกติ (แม้ไม่ได้ clear: เลือดเต็มใหม่นับเป็นคืนเกือบเต็ม)
  const a = new StallWatch();
  assert.equal(feed(a, "m", (t) => Math.max(10, 300 - t / 40), 11_500), undefined, "first life fought down");
  assert.equal(feed(a, "m", (t) => Math.max(5, 300 - (t - 16_000) / 40), 30_000, 16_000), undefined, "respawn at full, fought down: no skip");
  // 2. ฟื้นกลางไฟต์ครั้งเดียว (เซิร์ฟเวอร์คืนเลือดตอนอยู่ข้ามน้ำ หรือกลับบ้าน) แล้วสู้ปกติช้า ๆ ไม่ลงต่ำกว่าค่าก่อนฟื้นนาน 25 วินาที
  const b = new StallWatch();
  const healed = (t: number) => t < 3000 ? 300 - t / 20 : 300 - (t - 3000) / 200; // ก่อนฟื้นลงถึง 150 · หลังฟื้นลง 5 ต่อวินาที ถึง 150 ราว 30 วินาที
  assert.equal(feed(b, "m", healed, 33_000), undefined, "healed once then a fair slow fight: no skip");
  // 3. คืนเต็มทุกครั้งที่ตี (ยิงข้ามลำธาร)
  const c = new StallWatch();
  const skipC = feed(c, "m", (t) => (t % 500 === 0 ? 338 : 300), 20_000);
  assert.ok(skipC !== undefined && skipC >= AUTO_STALL_MS && skipC <= AUTO_STALL_MS + 1000, `reset on every hit: skip about 8 s (${skipC})`);
  // 4. ตีเท่าที่ฟื้น (เลือดวนอยู่กลาง ๆ ไม่เคยเกือบเต็ม)
  const d = new StallWatch();
  const skipD = feed(d, "m", (t) => (t < 1000 ? 300 - t / 10 : 200 + ((t / 250) % 2) * 10), 40_000);
  assert.ok(skipD !== undefined && skipD >= AUTO_STALL_SLOW_MS && skipD <= AUTO_STALL_SLOW_MS + 1500, `damage equal to healing: skip after the longer limit (${skipD})`);
});

test("G12.16 a skipped monster that dies or respawns can be targeted again; expired skips leave the list", () => {
  const avoid = new Map<string, number>([["m1", 30_000], ["m2", 30_000], ["drop-9", 3_000]]);
  const stalled = new Set(["m1", "m2", "m3"]);
  const alive = new Set(["m2"]);
  releaseStalled(stalled, avoid, (id) => alive.has(id));
  assert.equal(avoid.has("m1"), false, "m1 died (another player killed it): skip lifted, its respawn is a target again");
  assert.equal(avoid.has("m2"), true, "m2 still alive: still skipped");
  assert.equal(avoid.has("drop-9"), true, "other avoid entries are untouched");
  assert.deepEqual([...stalled], ["m2"], "m3 had already expired from avoid");
  const src = readFileSync(new URL("../src/scenes/auto-control.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.match(src, /releaseStalled\(this\.stalled, this\.avoid, id => mobs\.some\(m => m\.id === id\)\);/, "checked every decision");
  assert.match(src, /this\.avoid\.set\(order\.target\.id, now \+ AUTO_STALL_SKIP_MS\);\s*this\.stalled\.add\(order\.target\.id\);/);
});

test("G12.16 AUTO skips a stalled target through the avoid list for 20 s, without stopping or a notice", () => {
  const src = readFileSync(new URL("../src/scenes/auto-control.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const at = src.indexOf("this.stall.attack(order.target, now, isFieldBoss(order.target.typeId))");
  assert.ok(at > 0, "every attack decision goes through the stall check");
  const block = src.slice(at, at + 280);
  assert.match(block, /this\.avoid\.set\(order\.target\.id, now \+ AUTO_STALL_SKIP_MS\);\s*this\.stalled\.add\(order\.target\.id\);\s*delete r\.focus;\s*return;/);
  assert.doesNotMatch(block, /this\.stop\(|notice\(/, "not a stop and no notice");
  assert.match(src, /this\.avoid\.clear\(\);\s*this\.stalled\.clear\(\);\s*this\.stall\.clear\(\);/, "a new hunt starts with a fresh count");
});
