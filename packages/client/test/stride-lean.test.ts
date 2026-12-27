import assert from "node:assert/strict";
import { test } from "node:test";
import { leanStride, StrideLean } from "../src/art/world/stride-lean.ts";
import { locomotion, profiles, scale } from "../src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs";
import * as hunter from "../src/art/world/codex/archer/archer.mjs";

const dist = (p:{x:number;y:number},q:{x:number;y:number})=>Math.hypot(p.x-q.x,p.y-q.y);
const close = (a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6);
for (const role of ["novice","warrior","archer"] as const) {
  test(role+" leans in either direction without moving feet, stretching arms or twisting gear",()=>{
    for(let i=-40; i<=40; i++) {
      const phase = i/40, walked=profiles.jog.stride*scale*phase;
      const base=role==="archer"
        ? hunter.skeleton({kit:hunter.defaults.archer, moving:true, walked, time:0, gait:"jog"},0)
        : locomotion("jog",walked);
      const before=structuredClone(base);
      const adjusted=leanStride(base,role,phase,1);
      assert.deepEqual(base,before);
      assert.equal(adjusted.near,base.near);
      assert.equal(adjusted.far,base.far);
      assert.equal(adjusted.root,base.root);
      assert.ok(adjusted.chest.a>9 && adjusted.chest.a<15);
      assert.ok(adjusted.neck.a>4 && adjusted.neck.a<7);
      assert.ok(adjusted.head.x>base.head.x);
      close(dist(adjusted.neck,adjusted.head),dist(base.neck,base.head));
      for (const side of ["left","right"] as const) {
        const a=adjusted[side], b=base[side];
        close(dist(a.shoulder,a.elbow),dist(b.shoulder,b.elbow));
        close(dist(a.elbow,a.hand),dist(b.elbow,b.hand));
        close(dist(a.shoulder,adjusted.chest),dist(b.shoulder,base.chest));
        assert.equal(a.hand.a,b.hand.a);
      }
      if (role==="archer") for (const end of ["nock","tail"]) {
        const a=Reflect.get(adjusted,end),b=Reflect.get(base,end);
        close(a.x-adjusted.left.hand.x,b.x-base.left.hand.x);
        close(a.y-adjusted.left.hand.y,b.y-base.left.hand.y);
      }
      assert.equal(leanStride(base,role,phase,0),base);
    }
  });
}

test("start, brake, resume and interruption leave other characters and action poses alone",()=>{
  const a=new StrideLean(), b=new StrideLean();
  assert.equal(a.sample(0,false),0);
  close(a.sample(.11,true),.5);
  close(a.sample(.22,true),1);
  close(a.sample(.35,false),.5);
  close(a.sample(.46,true),1);
  assert.equal(b.sample(.46,true),0);
  assert.equal(a.sample(.48,true,true),0);
  close(a.sample(.71,true),1);
  assert.equal(a.sample(1.1,true),0);
  for(let i=0;i<24;i++) a.sample(1.1+i/60,i<6);
  assert.equal(a.sample(1.5,false),0);
});
