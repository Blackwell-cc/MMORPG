import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEADOW_DROP_WEIGHTS } from "../../src/data/youngleaf.ts";
import { ITEM } from "../../src/data/items.ts";
import { EXP_TO_NEXT } from "../../src/data/progression.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "../../src/data/slime.ts";
import { planKillDrops } from "../../src/rules/party.ts";

// G7.68 review stores the final probability of each item, including the empty outcome.
// Check every success/failure combination against the resolver actually used by the room.
test("G7.101 current meadow class kits reproduce each approved row winner with one-drop behavior", () => {
  const file = new URL("../../../../previews/meadow-drop-balance/results.js", import.meta.url);
  const review = JSON.parse(readFileSync(file,"utf8").replace(/^const review = /,"").trim().replace(/;$/,"")) as {
    policies: {paired: Record<string, number>[]}; target: number; goal: number; exp: number[];
  };
  const close = (a:number,b:number,id:string) => assert.ok(Math.abs(a-b) < 1e-10, id + " " + a + " vs " + b);
  // The drop weights are frozen (youngleaf.ts): the 18% goal was set for the 2460 EXP that Lv 10 needed in the G7.68 review.
  // Since G4.27 Lv 10 needs 4240, so the chance of one kill is unchanged and a player makes more kills on the way.
  // (G6.92 team H 25 Dec) Monster packs and group hits: Lv 10 now needs 13,010; quests give 9,720 of it, drop chances per kill unchanged.
  // (G4.31 owner 26 Dec "level up faster") Lv 10 now needs 6,390: fewer kills on the way, drop chances per kill unchanged.
  const xp = review.target;
  assert.equal(xp,2460);
  assert.equal(EXP_TO_NEXT.slice(0,9).reduce((s,n)=>s+n,0),6390);
  for (const [i, key] of FIELD_MONSTER_TYPE_IDS.entries()) {
    const monster = MONSTER_TYPES[key]!;
    const table = monster.drops;
    const weight = MEADOW_DROP_WEIGHTS[monster.codexKey!]!;
    assert.equal(weight, review.exp[i]);
    assert.equal(monster.exp,[12,15,16,21,24,31][i]);
    assert.equal(table.length, [10, 14, 10, 13, 13, 12][i]);
    const result = new Map<string,number>();
    for (let mask=0; mask<2**table.length; mask++) {
      let j=0, mass=1;
      const drops=planKillDrops({
        table, level:monster.level, shares:[{playerId:"solo", damage:1}], partyOf:()=>undefined, stackCap:()=>1,
        rng:()=>{
          if (j===table.length) return 0; // (G6.109) the keep roll after the table: always keep, so this still checks the approved winners
          const t=table[j]!.chance;
          const hit=(mask & (1<<j++))!==0;
          mass*=hit?t:1-t;
          return hit?0:t;
        }
      });
      assert.ok(drops.length<=1);
      if (drops.length) assert.equal(drops[0]!.qty,1);
      const id=drops[0]?.itemTypeId??"none";
      result.set(id,(result.get(id)??0)+mass);
    }
    // The G7.68 comparison predates class hats and quivers. The accepted live table records the current final probabilities.
    for (const item of table) close(item.winnerChance!, result.get(item.itemTypeId)!,item.itemTypeId);
    for (const id of [ITEM.acornBow,ITEM.leafStaff,ITEM.trackerSword]) {
      close(result.get(id)!,1-(1-review.goal)**(weight/xp),id);
    }
    close(result.get(ITEM.amberRing)!,0.0005,key);
  }
});
