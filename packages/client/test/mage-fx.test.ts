import { test } from "node:test";
import assert from "node:assert/strict";
import { MAGE_BUFF_DURATION } from "@upclass/shared/data/mage-541.ts";
import { affinity, buffAura } from "../src/art/world/mage-aura.ts";
import { ultimate, ultimateGround } from "../src/art/world/mage-ultimate.ts";

const actor={x:340,y:280}, target={x:540,y:260};
const elements=["fire","ice","lightning","earth"] as const;

// Count drawing operations in both layers and check canvas state boundaries.
function paints(draw:(c:CanvasRenderingContext2D)=>void) {
  let depth=0,count=0;
  const c=new Proxy({} as CanvasRenderingContext2D,{
    get:(_,name)=>(...args:unknown[])=>{
      for(const arg of args) if(typeof arg==="number") assert.ok(Number.isFinite(arg),String(name));
      if(name==="save")depth++;
      if(name==="restore")assert.ok(--depth>=0);
      if(name==="stroke"||name==="fill"||name==="fillRect")count++;
      if(name==="createRadialGradient"||name==="createLinearGradient")return {addColorStop(){}};
    }
  });
  draw(c);
  assert.equal(depth,0);
  return count;
}

test("Mage buff orbits begin on release and expire at the shared timeout",()=>{
  for(const kind of ["cooldown","haste","mana"] as const) for(const calm of [true,false]){
    const frame=(age:number)=>paints(c=>{
      for(const back of [true,false])buffAura(c,kind,actor,age,age/1000,back,calm);
    });
    assert.equal(frame(-1),0);
    assert.ok(frame(0)>0);
    assert.ok(frame(MAGE_BUFF_DURATION-1)>0);
    assert.equal(frame(MAGE_BUFF_DURATION),0);
  }
});

test("Mage crests require learned affinity and clear after release",()=>{
  for(const kind of elements){
    const frame=(level:number,ms:number)=>paints(c=>affinity(c,"mage541."+kind+".advanced",level,actor,ms,800,false));
    assert.equal(frame(0,530),0);
    assert.ok(frame(1,530)>0);
    assert.ok(frame(5,530)>frame(1,530));
    assert.equal(frame(5,1120),0);
  }
});

test("Mage finishers paint every hit at both cast speeds and clear both layers",()=>{
  for(const kind of elements) for(const calm of [true,false]) for(const speed of [1,.71]){
    const beats=[1000,1350,1700].map(ms=>ms*speed);
    const frame=(ms:number)=>paints(c=>{
      ultimateGround(c,kind,actor,target,ms,beats[0]!,145,beats,calm);
      ultimate(c,kind,target,ms,145,beats,calm);
    });
    assert.equal(frame(-1),0);
    for(const beat of beats) assert.ok(frame(beat+40)>0);
    assert.equal(frame(beats[2]!+950),0);
  }
});
