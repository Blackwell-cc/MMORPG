import assert from "node:assert/strict";
import test from "node:test";
import { DamageSounds } from "../src/art/world/damage-sounds.ts";
import { sfxFor } from "../src/art/world/sfx-bank.ts";
import { soundGroup } from "../src/logic/sound-settings.ts";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";

test("damage audio groups a crowd, allows successive ticks and skips dodges / misses", () => {
  const sounds = new DamageSounds();
  const hit = {amount:25,actionId:"A",moveId:"stoneII.shock"};
  assert.equal(sounds.accept({...hit,amount:0},1),false);
  assert.equal(sounds.accept({...hit,dodged:true},1),false);
  assert.equal(sounds.accept(hit,1),true);
  assert.equal(sounds.accept(hit,1.01),false);
  assert.equal(sounds.accept(hit,1.03),false);
  assert.equal(sounds.accept(hit,1.06),true);
  assert.equal(sounds.accept({...hit,actionId:"B"},1.09),true);
  assert.equal(sounds.accept(hit,1.5),true);
});

test("combat mixer and real sample pools cover ranged, melee, passive hits and both Mage paths", () => {
  for (const move of [...MAGE_SKILLS.map(s=>s.id), ...ASSASSIN_SKILL_BOOK.keys(),
    "warrior.thrust","novice.slash","cleric.light","archer.rain","frostII.ice","frostII.burn",
    "stoneII.shock","stoneII.earth","berserker.fang","lion.sword","archerII.mark"]) {
    for (const cue of ["sweepHit","basicHit"]) {
      assert.ok(sfxFor(cue,0,false,move)?.pool,move);
      assert.equal(soundGroup(cue),"combat");
    }
  }
  assert.equal(sfxFor("basicHit",0,false,"frostII.ice")?.pool,"guardBreak");
  assert.equal(sfxFor("basicHit",0,false,"stoneII.earth")?.pool,"land");
  assert.equal(sfxFor("basicHit",0,false,"frostII.burn")?.pool,"skillBurst");
});
