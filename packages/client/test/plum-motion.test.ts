import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLUM_ITEMS, PLUM_SPECIES } from "@upclass/shared/data/plum-ridge-monsters.ts";
import { plumMotionFrame } from "../src/art/world/plum-motion.ts";
import { forestIcons } from "../src/art/ui/forest-icons.ts";

test("Plum Ridge uses its contact pose at the server impact boundary",()=>{
  assert.equal(plumMotionFrame("idle",0,false,0),0);
  assert.equal(plumMotionFrame("move",0,true,0),1);
  assert.equal(plumMotionFrame("move",0,true,.15),2);
  assert.equal(plumMotionFrame("windup",1,false,0),3);
  assert.equal(plumMotionFrame("attack",.54,false,0),3);
  assert.equal(plumMotionFrame("attack",.55,false,0),4);
  assert.equal(plumMotionFrame("recover",1,false,0),0);
});

test("Plum Ridge has five aligned atlas cells and all native drop icons",()=>{
  for(const s of PLUM_SPECIES){
    const png=readFileSync(new URL(`../public/art/plum-ridge/monsters/${s.key}-motion.png`,import.meta.url));
    assert.equal(png.readUInt32BE(16),512*5,s.key);
    assert.equal(png.readUInt32BE(20),512,s.key);
    assert.equal(png[25],6,"RGBA "+s.key);
  }
  for(const item of PLUM_ITEMS){
    const png=readFileSync(new URL(`../public/art/plum-ridge/items/${item.id}.png`,import.meta.url));
    assert.equal(png.readUInt32BE(16),256,item.id);
    assert.equal(png.readUInt32BE(20),256,item.id);
    assert.ok(forestIcons[item.id]?.endsWith(`/art/plum-ridge/items/${item.id}.png`));
  }
});
