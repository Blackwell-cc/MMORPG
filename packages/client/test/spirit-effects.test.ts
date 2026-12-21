import assert from "node:assert/strict";
import { test } from "node:test";
import {hem,spiritPosition} from "../src/art/world/paint-spirit.ts";
test("sail stays pinned and the free tail moves",()=>{
  for(let t=0;t<64;t+=.13){
    assert(Math.hypot(...Object.values(hem(0,t,4)))===0);
    const p=hem(1,t,4);
    assert(Math.abs(p.x)<.5&&p.y>.8&&p.y<1);
  }
  assert.notDeepEqual(hem(1,0,4),hem(1,1,4));
});
test("wisps drift locally and repeat a static frame when time is frozen",()=>{
  assert.deepEqual(spiritPosition(7,0),spiritPosition(7,0));
  assert.notDeepEqual(spiritPosition(7,0),spiritPosition(7,1));
  for(let t=0;t<50;t+=.05){
    const p=spiritPosition(7,t);
    assert(Math.abs(p.x)<=160 && p.y<0 && p.y>=-105);
  }
});
