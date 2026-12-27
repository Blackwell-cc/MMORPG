import assert from "node:assert/strict";
import { test } from "node:test";
import { MAGE_BASIC, MAGE_RELEASE_MS } from "@upclass/shared/data/mage.ts";
import * as studio from "../src/art/world/codex/archer/archer.mjs";
import { skeleton } from "../src/art/world/codex/mage/mage.mjs";
import { carryWeight, MAGE_JOG_STRIDE, firePhase, mageClock, magePose } from "../src/art/world/mage-motion.ts";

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
    for (const [id,time] of [["fire.advanced",1000],["ice.advanced",1000],["lightning.advanced",1000],["earth.advanced",1000],["earth.1",500],["earth.2",500],["ice.1",600],["ice.2",300],["lightning.1",400],["lightning.2",600]] as const) {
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

test("Mage staff follows the opposite foot without changing the shared jog or stretching the arm",()=>{
  const kit=studio.defaults.mage;
  const motion={kit,moving:true,gait:"jog" as const,time:750,walked:0};
  const pose=(walked:number)=>magePose(studio,{...motion,walked});
  const forward=pose(0), back=pose(MAGE_JOG_STRIDE/2);
  assert.ok(forward.right.hand.x+18<back.right.hand.x);
  assert.ok(forward.right.shoulder.a-back.right.shoulder.a>25);
  assert.ok(forward.right.hand.a+5<back.right.hand.a);
  const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
  for(let i=-60;i<=60;i++){
    const walked=MAGE_JOG_STRIDE*i/60;
    const p=pose(walked), original=studio.skeleton({...motion,walked},0);
    assert.ok(p.chest.a-original.chest.a>10 && p.chest.a-original.chest.a<14);
    assert.ok(p.neck.x-original.neck.x>20 && p.head.x-original.head.x>28);
    assert.ok(p.head.a-original.head.a<7);
    assert.deepEqual(p.root,original.root);
    assert.ok(Math.abs(distance(p.chest,p.left.hand)-distance(original.chest,original.left.hand))<1e-6);
    assert.ok(p.right.hand.a>58 && p.right.hand.a<72);
    assert.ok(p.tip && p.tip.x>p.head.x+50 && p.tip.y<p.right.hand.y);
    assert.ok(Math.abs(distance(p.tip,p.right.hand)-165)<1e-6);
    for(const leg of ["near","far"])assert.deepEqual(Reflect.get(p,leg),Reflect.get(original,leg));
    const {shoulder,elbow,hand}=p.right;
    assert.ok(Math.abs(distance(shoulder,elbow)-50)<1e-6);
    assert.ok(Math.abs(distance(elbow,hand)-47)<1e-6);
    assert.ok(Reflect.get(p,"butt").y<0);
    assert.ok(distance(hand,pose(walked+MAGE_JOG_STRIDE).right.hand)<1e-6);
    assert.deepEqual(p.right,magePose(studio,{...motion,walked,time:1999}).right);
  }
  const empty={...motion,kit:{...kit,"right-hand":"none"}};
  assert.deepEqual(magePose(studio,empty),studio.skeleton(empty,0));
});

test("Mage staff eases into the stride and settles after stopping, including quick reversals",()=>{
  const partial=carryWeight(0,true,.11);
  assert.equal(partial,.5);
  assert.equal(carryWeight(partial,false,.065),.25);
  assert.equal(carryWeight(.25,true,.22),1);
  assert.equal(carryWeight(1,false,.26),0);
  const motion={kit:studio.defaults.mage,moving:false,gait:"jog" as const,time:750,walked:45};
  assert.deepEqual(magePose(studio,{...motion,carry:0}),studio.skeleton(motion,0));
  for(const carry of [0,.25,.5,.9,1]){
    const m={...motion,carry};
    assert.deepEqual(magePose(studio,m,500),skeleton({...m,cast:true},500));
  }
});

test("Mage carries the staff clear of the ground through turns, starting, braking and cast blends",()=>{
  for (const moving of [true,false]) for (const carry of [.05,.2,.4,.6,.8,1]) {
    for (let i=-10;i<=10;i++) {
      const move={kit:studio.defaults.mage,moving,carry,time:825,walked:i*MAGE_JOG_STRIDE/10,gait:"jog" as const};
      const rest=magePose(studio,move);
      for (const phase of [undefined,0,20,48,72,95,106,1160,1215,1250]) {
        const r=magePose(studio,move,phase);
        if (phase===0 || phase===1250) {
          assert.deepEqual(r.chest,rest.chest);
          assert.deepEqual(r.neck,rest.neck);
          assert.deepEqual(r.head,rest.head);
        }
        const h=r.right.hand, rad=h.a*Math.PI/180, scale=r.projection??1;
        assert.ok(h.y+190*scale*Math.cos(rad)<1e-6);
        assert.ok(r.tip && Math.abs(r.tip.x-h.x-165*scale*Math.sin(rad))<1e-6);
        assert.ok(r.tip && Math.abs(r.tip.y-h.y+165*scale*Math.cos(rad))<1e-6);
        assert.ok(Math.abs(Math.hypot(h.x-r.right.elbow.x,h.y-r.right.elbow.y)-47)<1e-6);
      }
    }
  }
});
