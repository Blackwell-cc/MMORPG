import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LIVE_MAPS, SWITCH_MAPS, switchesFor } from "../../../../tools/test-live-maps.mts";

test("the online map roster prevents entry and atlas travel to closed fields", () => {
  const closed = Object.values(SWITCH_MAPS).flat().filter(map => !LIVE_MAPS.includes(map));
  const code = `
    import assert from "node:assert/strict";
    import { MAP_ROOMS, roomForMap, layoutForMap, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
    import { entryMapFor } from "./packages/server/src/world/entry.ts";
    import { checkLinks } from "./packages/server/src/world/links.ts";
    import { atlasMapIds, atlasRoute } from "./packages/client/src/ui/atlas.ts";
    import { gateLegs } from "./packages/client/src/logic/world-journey.ts";
    const targets = ${JSON.stringify(LIVE_MAPS)};
    const locked = ${JSON.stringify(closed)};
    assert.deepEqual(Object.keys(MAP_ROOMS).sort(), [...targets].sort());
    for (const id of locked) {
      assert.equal(roomForMap(id), undefined, id);
      assert.equal(layoutForMap(id), undefined, id);
      assert.equal(entryMapFor(id), TOWN_MAP_ID, id);
    }
    const keyFor = id => Object.keys(atlasMapIds).find(key => atlasMapIds[key] === id);
    for (const from of targets) {
      assert.equal(entryMapFor(from), from);
      for (const gate of layoutForMap(from).links ?? []) {
        if (!gate.to || locked.includes(gate.to)) {
          assert.equal(checkLinks(gate, layoutForMap(from)), null, from+" "+gate.id);
        }
      }
      for (const to of targets) {
        if (from === to) continue;
        const path = atlasRoute(keyFor(from), keyFor(to)).map(key => atlasMapIds[key]);
        assert.ok(gateLegs(from,path).length > 0, from+" -> "+to);
        assert.ok(path.every(id => targets.includes(id)));
      }
      for (const to of locked) {
        const path = atlasRoute(keyFor(from),keyFor(to)).map(key => atlasMapIds[key]);
        assert.equal(gateLegs(from,path).length,0,from+" -> "+to);
        assert.equal(gateLegs(from,[from,to]).length,0);
      }
    }
    const wind=layoutForMap("wind-rise-01");
    assert.equal(wind.links.find(g=>g.id==="sun-banners").to,targets.includes("sun-ruins-01")?"sun-ruins-01":null);
    assert.deepEqual(wind.links.filter(g=>g.to).map(g=>g.to).sort(),["hollowwood-01","pollen-bells-01",...(targets.includes("sun-ruins-01")?["sun-ruins-01"]:[])].sort());
  `;
  const env = Object.fromEntries(Object.entries(process.env).filter(([name])=>!name.startsWith("UPCLASS_")));
  const root = fileURLToPath(new URL("../../../../", import.meta.url));
  const result = spawnSync(process.execPath,["--import","tsx","--input-type=module","-e",code],{
    cwd:root,env:{...env,...switchesFor(LIVE_MAPS)},encoding:"utf8"
  });
  assert.equal(result.status,0,result.stderr || result.stdout);
});
