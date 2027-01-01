import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { clericPaths, clericIITip } from "../../shared/src/data/cleric-ii.ts";
import { createRig, scale } from "../src/art/world/cleric-ii/rig.mjs";
import { attacks } from "../src/art/world/cleric-ii/attack.mjs";

function room(style, playtest = "1", env = "") {
  return JSON.parse(execFileSync(process.execPath, ["--import","tsx","--input-type=module","-e",`
    import {CLERIC_BASIC,clericTip} from "./packages/shared/src/data/cleric.ts";
    const tip = x => clericTip({x:0,y:0},{x,y:-28});
    console.log(JSON.stringify([CLERIC_BASIC.name,CLERIC_BASIC.beats[0].atMs,tip(250),tip(-250)]));
  `], {cwd:fileURLToPath(new URL("../../../",import.meta.url)),encoding:"utf8",
    env:{...process.env,UPCLASS_PLAYTEST:playtest,UPCLASS_ENV:env,UPCLASS_CLERIC_II:style}}));
}

test("Cleric II stays locked outside dedicated local playtests", () => {
  for(const config of [["dawn",""],["apostate","1","production"],["unknown"],[""]]){
    assert.deepEqual(room(...config).slice(0,2),["ลูกแสงสุริยัน",360]);
  }
});

for (const [style,profile] of Object.entries(clericPaths)) {
  test(profile.title+" — server release matches the animated staff in either direction", () => {
    const [name,release,right,left]=room(style);
    const rig=createRig([]), id=profile.id;
    assert.equal(name,profile.attack);
    assert.equal(release,attacks[id].release);
    assert.deepEqual(right,clericIITip(profile,0));
    assert.deepEqual(left,{x:-right.x,y:right.y});
    for (const aim of [-34,0,36]) {
      const pose=rig.pose(id,release);
      pose.right.a+=aim;
      const from=rig.source(id,pose),to=clericIITip(profile,aim);
      assert.ok(Math.hypot(from.x*scale-to.x,from.y*scale-to.y)<.001);
    }
  });
}
