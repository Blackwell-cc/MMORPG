import assert from "node:assert/strict";
import { test } from "node:test";
import { Footsteps } from "../src/art/world/paint-moon.ts";

const walker = (wx:number,id="a") => ({wx,wy:80,id,life:{kind:"alive"}});
test("A wake follows steps in water, never standing, dry ground or teleports",()=>{
  const steps = new Footsteps();
  const sample = (x:number,t:number)=>steps.update([walker(x)],t,x=>x>100).length;
  assert.equal(sample(0,0),0);
  assert.equal(sample(90,.2),0);
  assert.equal(sample(112,.3),0);
  assert.equal(sample(123,.4),1);
  assert.equal(sample(123,.8),1);
  assert.equal(sample(123,1.3),0);
  assert.equal(sample(500,1.4),0);
  assert.equal(sample(550,1.6),1);
  steps.clear();
  assert.equal(sample(600,1.7),0);
});
test("Nearby players have independent footsteps and do not trail after removal or death",()=>{
  const steps = new Footsteps();
  const wet = ()=>true;
  steps.update([walker(10),walker(30,"b")],0,wet);
  assert.deepEqual(steps.update([walker(55),walker(80,"b")],.25,wet).map(w=>w.x),[55,80]);
  assert.equal(steps.update([{...walker(100),life:{kind:"dead"}}],1.5,wet).length,0);
  assert.equal(steps.update([walker(145),walker(160,"b")],1.6,wet).length,0);
});
