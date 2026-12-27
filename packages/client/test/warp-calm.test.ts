// (G8.42 เจ้าของสั่ง 27 ธ.ค. 2026) หน้าแผนที่โลก: ปุ่มวาร์ปนับถอยหลังหลังสู้ แล้วกลับมากดได้เอง
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { WARP_CALM_MS } from "@upclass/shared/data/warp.ts";
import { WarpCalm } from "../src/logic/warp-calm.ts";
import { Atlas } from "../src/ui/atlas.ts";

test("counts down in whole seconds, starts again on every hit, ends by itself", () => {
  const c = new WarpCalm();
  assert.equal(c.text(0, false), undefined, "เพิ่งเข้าแมพ กดได้เลย");
  c.acted("warrior.basic", 1000);
  assert.equal(c.text(1000, false), "ออกจากการต่อสู้ก่อน · อีก 5 วิ");
  assert.equal(c.text(3001, false), "ออกจากการต่อสู้ก่อน · อีก 3 วิ");
  c.fought(4000);
  assert.equal(c.left(4000), WARP_CALM_MS);
  assert.equal(c.text(8999, false), "ออกจากการต่อสู้ก่อน · อีก 1 วิ");
  assert.equal(c.text(9000, false), undefined);
});

test("buffs do not count · AUTO gets its own words · a refusal uses the server's time · a new map starts clean", () => {
  const c = new WarpCalm();
  for (const id of ["warrior.guard", "warrior.rally", "warrior.valor", "novice.breath"]) c.acted(id, 0);
  assert.equal(c.left(0), 0);
  c.fought(0);
  assert.equal(c.text(0, true), "ปิด AUTO หรือหยุดสู้ก่อน · อีก 5 วิ");
  c.refused(1800, 100);
  assert.equal(c.left(100), 1800, "แทนที่นับเอง");
  c.reset();
  assert.equal(c.left(100), 0);
});

test("the open map: button off with the text under it, then on again without reopening; written only when it changes", () => {
  const go = { disabled: false };
  let writes = 0, text = "";
  const wait = { hidden: true, get textContent() { return text; }, set textContent(v: string) { text = v; writes++; } };
  const map = Object.assign(Object.create(Atlas.prototype) as object, { fight: undefined, panel: { querySelector: (s: string) => (s === ".ua-warp-go" ? go : wait) } }) as unknown as Atlas;
  map.setFight("อีก 2 วิ");
  map.setFight("อีก 2 วิ");
  assert.deepEqual([go.disabled, wait.hidden, text, writes], [true, false, "อีก 2 วิ", 1]);
  map.setFight(undefined);
  assert.deepEqual([go.disabled, wait.hidden, text], [false, true, ""]);
});

test("wiring in the scene", () => {
  const s = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  assert.match(s, /if \(own && !this\.town\) this\.warpCalm\.acted\(e\.moveId/);
  assert.match(s, /map\.setFight\(this\.warpCalm\.text\(performance\.now\(\), this\.auto\.active\)\)/);
  assert.match(s, /this\.mapId = mapId;\n\s*this\.warpCalm\.reset\(\);/);
  const ask = s.slice(s.indexOf("private requestWarp("), s.indexOf("private onWarpResult("));
  assert.ok(ask.indexOf("warpCalm.text") < ask.indexOf('auto.stop("วาร์ป")'), "ถูกห้ามแล้วไม่หยุด AUTO หรือนำทาง");
});
