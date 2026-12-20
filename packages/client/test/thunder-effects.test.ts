import assert from "node:assert/strict";
import { test } from "node:test";
import { paintCharge, shardLift } from "../src/art/world/paint-thunder.ts";

test("Floating shards stay near the canopy and reduced motion holds them still",()=>{
  assert.equal(shardLift(6150,3,true),0);
  assert.notEqual(shardLift(6150,3,false),shardLift(6150,4,false));
  for(let i=0;i<300;i++)assert(Math.abs(shardLift(6020,i/30,false))<=22);
});
test("Only the left rod emits the linking bolt, never the gate or paths",()=>{
  const strokes:number[][]=[];
  const c={save(){},restore(){},scale(){},moveTo(){},lineTo(x:number,y:number){strokes.push([x,y])},
    beginPath(){},stroke(){},globalAlpha:1} as unknown as CanvasRenderingContext2D;
  for(const name of ["rod-80","flag-52","post-43","rock-21"])paintCharge(c,name,1024,341,1);
  assert.equal(strokes.length,0);
  paintCharge(c,"rod-80",708,341,1);
  assert(strokes.some(([x,y])=>x===73&&y===-66));
});
