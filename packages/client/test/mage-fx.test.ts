import { test } from "node:test";
import assert from "node:assert/strict";
import { affinity } from "../src/art/world/mage-aura.ts";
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

test("Meteor Fall keeps three distinct scales and one descending direction",()=>{
  // Observe the transforms of the flying heads, excluding the impact particles.
  const beats=[1000,1350,1700];
  const sample=(index:number,age:number)=>{
    let depth=0,x=0,y=0,angle:number|undefined;
    const heads:{x:number;y:number;angle:number;size:number}[]=[];
    const c=new Proxy({} as CanvasRenderingContext2D,{
      get:(_,key)=>(a:number,b:number)=>{
        if(key==="save"){depth++;if(depth===2)angle=undefined;}
        if(depth===2){
          if(key==="translate"){x=a;y=b;}
          if(key==="rotate")angle=a;
          if(key==="scale" && angle!==undefined)heads.push({x,y,angle,size:a});
        }
        if(key==="restore")depth--;
        if(key==="createRadialGradient")return {addColorStop(){}};
      }
    });
    ultimate(c,"fire",target,beats[index]!+age,142,beats,false);
    return heads[0]!;
  };
  const sizes=new Set<number>();
  for(let index=0;index<3;index++){
    const from=sample(index,-300), to=sample(index,-10);
    assert.ok(to.x>from.x && to.y>from.y);
    assert.ok(Math.abs(to.x)<35 && Math.abs(to.y)<60);
    assert.equal(to.angle,sample(0,-10).angle);
    assert.ok(Math.abs(Math.atan2(to.x-from.x,to.y-from.y)+to.angle)<.03);
    sizes.add(to.size);
  }
  assert.equal(sizes.size,3);
});
