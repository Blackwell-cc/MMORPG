import {test} from "node:test";
import assert from "node:assert/strict";
import {cartOffset, strikeAge} from "../src/art/world/paint-iron.ts";

test("cart follows both rail directions and reduced motion parks at centre",()=>{
  for(let ms=0;ms<=12800;ms+=16){
    const {dx,dy}=cartOffset(ms,false);
    assert(Math.abs(dx)<=454 && Math.abs(dy+.4*dx)<1);
    assert.deepEqual(cartOffset(ms,true),{dx:0,dy:0});
  }
  assert.equal(cartOffset(3200,false).dx,454);
  assert.equal(cartOffset(9600,false).dx,-454);
});
test("anvil has a double strike and a rest",()=>{
  for(const t of [0,680,3200,3880])assert.equal(strikeAge(t),0);
  for(const t of [630,1350,3100])assert(strikeAge(t)>600);
});
