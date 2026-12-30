import { WEST_OPEN, PLUM_OPEN, WIND_OPEN } from "@upclass/shared/data/west-access.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { HOLLOWWOOD_01 as forest, MEADOW_01 as field } from "@upclass/shared/data/maps.ts";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/meadow-gates.ts";
import { roomForMap, ROOM_HOLLOWWOOD } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

const west = field.links!.find(g => g.id === "hollow-gate")!;
const east = forest.links!.find(g => g.id === "meadow-hollow")!;
const south = forest.links!.find(g => g.id === "moss-pass")!;

test("G9.32 • forest access requires the server flag, south pass requires additional opt-in", () => {
  assert.equal(roomForMap(forest.id), HOLLOWWOOD_OPEN ? ROOM_HOLLOWWOOD : undefined);
  assert.equal(west.to, HOLLOWWOOD_OPEN ? forest.id : null);
  assert.equal(checkLinks(west, field)?.to ?? null, west.to);
  assert.equal(entryMapFor(forest.id), HOLLOWWOOD_OPEN ? forest.id : "town-01");
  assert.equal(east.to, field.id);
  assert.equal(west.y, east.y);
  assert.ok(east.x > forest.width * .9 && west.x < field.width * .1);
  assert.equal(south.to, WEST_OPEN ? "forest-stairs-01" : null);
  assert.equal(checkLinks(south, forest)?.to ?? null, south.to);
  // (G6.104) ประตูฐาน 2 + ซุ้มรากไม้ของเนินเหมย 1 + ทางไปเนินรวงลม 1 · สองสวิตช์นี้แยกกันแล้ว (รุ่นที่เปิดอยู่มีเนินรวงลมแต่ไม่มีเนินเหมย = 3)
  assert.equal(forest.links!.length, 2 + Number(PLUM_OPEN) + Number(WIND_OPEN));
  assert.equal(field.links!.find(l => l.id === "cave")!.to, null);
});
test("G9.32 • body and full rings fit, no re-entry or duplicate tickets", () => {
  for (const map of [field, forest]) {
    const world = compileCollision(map);
    for (const g of map.links!) {
      assert.ok(!isBlocked(world, g.x, g.y, g.radius), g.id);
      assert.ok(!isBlocked(world, g.arrive.x, g.arrive.y, PLAYER.bodyRadius), g.id);
      assert.equal(checkLinks(g.arrive, map), null);
    }
  }
  if (!HOLLOWWOOD_OPEN) return;
  assert.deepEqual(arrivalPoint(forest, field.id), east.arrive);
  assert.deepEqual(arrivalPoint(field, forest.id), west.arrive);
  const desk = new TransferDesk();
  for (const [map, gate] of [[forest, east], [field, west]] as const) {
    const watcher = new LinkWatcher(map.id, map, desk);
    watcher.arm("tester", gate.arrive);
    assert.equal(watcher.update("tester", gate.arrive, 100), null);
    assert.equal(watcher.update("tester", gate, 150)?.toMapId, gate.to);
    assert.equal(watcher.update("tester", gate, 200), null);
  }
});
