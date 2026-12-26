import assert from "node:assert/strict";
import { test } from "node:test";
import { MAGE_BASIC, MAGE_RELEASE_MS } from "@upclass/shared/data/mage.ts";
import * as studio from "../src/art/world/codex/archer/archer.mjs";
import { skeleton } from "../src/art/world/codex/mage/mage.mjs";
import { firePhase, mageClock, magePose } from "../src/art/world/mage-motion.ts";

test("Mage keeps foot contacts and grip through cast edges, including backpedalling",()=>{
  for(const walked of [-119,-55,-3,0,28,61,93,130]) {
    const motion={kit:studio.defaults.mage, moving:true, gait:"jog" as const, time:777, walked};
    const rest=magePose(studio,motion);
    for(const phase of [0,48,500,1190,1250]) {
      const cast=magePose(studio,motion,phase);
      for(const leg of ["near","far"]) assert.deepEqual(Reflect.get(cast,leg).ankle,Reflect.get(rest,leg).ankle);
      if(phase===0 || phase===1250) {
        for(const arm of ["left","right"] as const) {
          const a=rest[arm].hand,b=cast[arm].hand;
          assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6);
        }
      }
      if(phase===500) assert.deepEqual(cast,skeleton({...motion,cast:true},500));
    }
  }
});

test("Mage release matches the room at any attack speed and does not retime spells",()=>{
  for(const speed of [1,1.25,1.6]){
    const basic=mageClock(MAGE_BASIC.moveId,speed);
    assert.ok(Math.abs(MAGE_RELEASE_MS/speed*basic.rate-500)<1e-6);
    assert.ok(Math.abs(basic.duration*basic.rate-1250)<1e-6);
    for (const [id,time] of [["haste",500],["mana",500],["cooldown",500],["fire.advanced",1000],["ice.advanced",1000],["lightning.advanced",1000],["earth.advanced",1000],["earth.1",500],["earth.2",500],["ice.1",600],["ice.2",300],["lightning.1",400],["lightning.2",600]] as const) {
      const cast=mageClock("mage541."+id,speed);
      assert.ok(Math.abs(firePhase(time/speed,cast.rate)-500)<1e-6);
    }
    for (const id of ["mage541.fire.1","mage541.fire.2"]) {
      const fire=mageClock(id,speed);
      const release=id==="mage541.fire.2" ? 900 : 800;
      assert.ok(Math.abs(firePhase(release/speed,fire.rate)-500)<1e-6);
      assert.ok(Math.abs(firePhase(fire.duration,fire.rate)-1250)<1e-6);
      assert.ok(firePhase(650/speed,fire.rate)<447);
    }
  }
});
