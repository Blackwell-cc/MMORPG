// (G18.73 แชมป์ E 23 ธ.ค. 2026 · หัวหน้าสั่งหลังอ่านโค้ด) AUTO เมื่อห้องส่งเฉพาะมอนใกล้ตัว: สามจุดที่ทำให้ "AUTO ยืนเฉย"
// 1. พื้นที่ล่าส่งซ้ำทุก 5 วินาที ทันทีเมื่อห้องใหม่ และเมื่อห้องย้ายตัวเรา (ห้องปฏิเสธเงียบ ๆ ได้ จึงไม่ต้องมีข้อความตอบ)
// 2. ห้องย้ายตัวเราเกิน 2,500 จากจุดเริ่มระหว่าง AUTO: ใช้ตำแหน่งใหม่เป็นจุดเริ่ม (ย้ายแมพ = หยุดเหมือนเดิม)
// 3. ชนิดเป้าไม่ถูกตัดก่อนจุดเกิดจากห้องมาถึง ทั้งรอบล่าและค่าที่บันทึก
// สวิตช์ปิด (ห้องไม่ส่งจุดเกิด): ทุกข้อทำงานเหมือนเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AREA_GAP_MS, AREA_REFRESH_MS, AUTO_JUMP, AreaSync, autoJump, autoLoad, huntTypes } from "../src/logic/auto-hunt.ts";
import { autoLiveChoice } from "../src/logic/auto-live.ts";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const a = { x: 0, y: 0, r: 640 };

test("area kept alive: an unchanged area is sent again every AREA_REFRESH_MS when near is on, never when it is off", () => {
  assert.equal(AREA_REFRESH_MS, 5000);
  const sent: unknown[] = [];
  const send = (x: unknown) => (sent.push(x), true);
  const on = new AreaSync();
  on.push(a, 0, send, true);
  on.push(a, AREA_REFRESH_MS - 1, send, true);
  assert.equal(sent.length, 1);
  on.push(a, AREA_REFRESH_MS, send, true);
  assert.deepEqual(sent, [a, a], "sent again after 5 s (covers a silent rejection)");
  on.push(undefined, AREA_REFRESH_MS + 1, send, true);
  on.push(undefined, 60_000, send, true);
  assert.deepEqual(sent, [a, a, undefined], "AUTO stopped: the off is not repeated");

  const offSent: unknown[] = [];
  const off = new AreaSync();
  off.push(a, 0, (x) => (offSent.push(x), true), false);
  off.push(a, 60_000, (x) => (offSent.push(x), true), false);
  assert.deepEqual(offSent, [a], "switch off: as before, no repeat");
});

test("area kept alive: invalidate (new session, moved by the server) sends at the next push, within the 1 s gap", () => {
  const sent: unknown[] = [];
  const send = (x: unknown) => (sent.push(x), true);
  const s = new AreaSync();
  s.push(a, 0, send, true);
  s.invalidate();
  s.push(a, AREA_GAP_MS - 1, send, true);
  assert.equal(sent.length, 1, "still inside the send gap");
  s.push(a, AREA_GAP_MS, send, true);
  assert.deepEqual(sent, [a, a], "same area sent again");
  s.push(a, AREA_GAP_MS + 1, send, true);
  assert.equal(sent.length, 2, "once only");
  const idle = new AreaSync();
  idle.invalidate();
  idle.push(undefined, 0, send, true);
  assert.equal(sent.length, 2, "no area and nothing sent before: nothing to resend");
});

test("moved by the server more than 2,500 px from the start point: the new position becomes the start point (near on only)", () => {
  const origin = { x: 1000, y: 1000 };
  assert.deepEqual(autoJump({ x: 1000, y: 1000 }, { x: 4000, y: 1000 }, origin, true), { moved: true, origin: { x: 4000, y: 1000 } });
  assert.deepEqual(autoJump({ x: 1000, y: 1000 }, { x: 4000, y: 1000 }, origin, false), { moved: true, origin }, "switch off: start point unchanged");
  assert.deepEqual(autoJump({ x: 1000, y: 1000 }, { x: 1000 + AUTO_JUMP - 1, y: 1000 }, origin, true), { moved: false, origin }, "a walk or a dash is not a server move");
  assert.deepEqual(autoJump({ x: 1000, y: 1000 }, { x: 2500, y: 2000 }, origin, true), { moved: true, origin }, "moved, but still within 2,500 px: keep the start point");
  assert.deepEqual(autoJump(undefined, { x: 9000, y: 1000 }, origin, true), { moved: false, origin }, "first tick: nothing to compare");
});

test("target types are not trimmed before the site list has arrived, for the run and for the saved settings", () => {
  const valid = (id: string) => id !== "gone.type";
  const saved = { targets: ["hollow.a", "hollow.b", "hollow.c", "gone.type"] };
  const early = huntTypes(["hollow.a"], [], false, saved, valid);
  assert.deepEqual([...early].sort(), ["hollow.a", "hollow.b", "hollow.c"], "sites not here yet: saved types stay, unknown ids dropped");
  const config = autoLoad(saved, early);
  assert.deepEqual(config.targets, ["hollow.a", "hollow.b", "hollow.c"], "the run keeps all three");
  const reopened = autoLiveChoice(config, early);
  assert.deepEqual(reopened.targets, ["hollow.a", "hollow.b", "hollow.c"], "opening and closing the window saves all three");
  assert.deepEqual([...huntTypes(["hollow.a"], ["hollow.b"], true, saved, valid)].sort(), ["hollow.a", "hollow.b"], "sites arrived: known and site types only, as before");
  assert.deepEqual([...huntTypes(["hollow.a", "hollow.b"], [], true, null, valid)].sort(), ["hollow.a", "hollow.b"], "switch off (empty site list arrived): as before");
});

test("AUTO control wiring: keep-alive and re-anchor only when the room sends near monsters, types wait for the site list", () => {
  const ctl = src("scenes/auto-control.ts");
  assert.match(ctl, /const near = state\.nearMonsters === true;/);
  assert.match(ctl, /this\.area\.push\(next, now, a => this\.host\.sendArea\?\.\(a\) \?\? false, near\)/);
  assert.match(ctl, /this\.syncArea\(autoArea\(c, anchor\), now, near\);/);
  assert.match(ctl, /if \(session !== this\.areaSession\) \{\n\s+this\.areaSession = session;\n\s+if \(near\) this\.area\.invalidate\(\);/);
  assert.match(ctl, /const jump = autoJump\(r\.lastAt, me, r\.origin, near && !c\.follow\);/);
  assert.match(ctl, /if \(jump\.moved && near\) this\.area\.invalidate\(\);/);
  assert.match(ctl, /huntTypes\(known, sites\.map\(\(\[typeId\]\) => typeId\), this\.host\.sitesReady\?\.\(\) \?\? true, this\.saved\(mapId\), \(id\) => !!MONSTER_TYPES\[id\]\)/);
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /sitesReady: \(\) => this\.link\.state\?\.nearMonsters !== true \|\| this\.monsterSites\?\.mapId === this\.mapId,/, "switch off: ready at once, types as before");
  assert.match(scene, /sessionId: \(\) => this\.link\.sessionId,/);
});
