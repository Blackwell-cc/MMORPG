import assert from "node:assert/strict";
import test from "node:test";
import { FIRE_RAIN, STORM } from "@upclass/shared/data/archer.ts";
import { BurstArt, fireOrbit } from "../src/art/world/archer-burst.ts";
import { EmberArt } from "../src/art/world/archer-fire.ts";
import { drawRain } from "../src/art/world/archer-rain.ts";
import { drawTempest } from "../src/art/world/archer-wind.ts";

// Exercise both rendering passes at the same world point. Small particles and
// the caster's seal are allowed. A hard outline of the target area is not.
for (const calm of [false, true]) {
  for (const draw of [drawRain, drawTempest]) {
    test(`${draw.name} keeps a soft target through the last hit and clears both layers (calm=${calm})`, () => {
      let depth=0, lights=0;
      const ctx=new Proxy({
        globalAlpha:1,
        save(){ depth++; },
        restore(){ depth--; },
        arc(_x:number,_y:number,r:number){ assert.ok(r<80, "large circular outline"); },
        ellipse(_x:number,_y:number,w:number,h:number){ assert.ok(Math.max(w,h)<80, "large elliptical outline"); },
        createRadialGradient(){ lights++; return {addColorStop(){}}; },
        createLinearGradient(){ return {addColorStop(){}}; },
      },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
      const rain=draw===drawRain;
      const shot={start:2,x:300,y:200,bow:{x:15,y:170},flightMs:rain?FIRE_RAIN.flightMs:190};
      const interval=rain?FIRE_RAIN.intervalMs:STORM.intervalMs;
      const beats=rain?FIRE_RAIN.waves:STORM.pulses+1;
      for(const ground of [true,false]){
        for(let i=0;i<beats;i++){
          const at=shot.start+(shot.flightMs+i*interval)/1000;
          for(const t of [at-.09,at+.08]){
            ctx.globalAlpha=1;
            assert.equal(draw(ctx,shot,t,calm,ground),true);
            assert.equal(depth,0);
          }
        }
        assert.equal(draw(ctx,shot,shot.start+2,calm,ground),false);
      }
      assert.ok(lights>0);
    });
  }
}

for (const calm of [false,true]) {
  test(`Ember shows one local cue, no percentage with numbers off, and expires (calm=${calm})`, () => {
    const art=new EmberArt();
    const labels:string[]=[];
    let lights=0, depth=0;
    const ctx=new Proxy({
      globalAlpha:1,
      save(){ depth++; },
      restore(){ depth--; },
      measureText(){ return {width:48}; },
      fillText(text:string){ labels.push(text); },
      createRadialGradient(){ lights++; return {addColorStop(){}}; },
    },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
    const cue=(now:number,numbers=true)=>{
      labels.length=0;
      art.caption(ctx,now,calm,{x:250,y:190},"sans-serif",numbers);
      assert.equal(depth,0);
      return labels.join("");
    };
    art.ignite("ally",15,false,42,0,1);
    art.draw(ctx,1.2,calm);
    assert.equal(lights,1);
    assert.equal(cue(1.2),"");
    art.ignite("own",10,true,55,5,2);
    art.ignite("own",10,true,89,0,2);
    lights=0;
    art.draw(ctx,2.1,calm);
    assert.equal(lights,2);
    assert.equal(cue(2.1),"เชื้อใต้เถ้า +10%");
    assert.equal(cue(2.2,false),"เชื้อใต้เถ้า");
    art.ignite("own",10,true,110,0,2.76);
    assert.equal(cue(3.1),"");
    lights=0;
    art.draw(ctx,3.4,calm);
    assert.equal(lights,0);
    assert.equal(depth,0);
  });
}

for(const calm of [false,true]) {
  test(`Fire wisps orbit in front and behind for the full buff (calm=${calm})`,()=>{
    let depth=0;
    let origin:number[]=[];
    const points:number[][]=[];
    const c=new Proxy({
      globalAlpha:1,
      save(){ depth++; },
      restore(){ depth--; },
      translate(x:number,y:number){ if(depth===2) origin=[x,y]; },
      createRadialGradient(...args:number[]){
        if(args[5]===34) points.push(origin);
        return {addColorStop(){}};
      },
    },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
    const draw=(left:number)=>{
      points.length=0;
      for(const front of [false,true]) {
        const before=points.length;
        fireOrbit(c,left,calm,front);
        assert.equal(depth,0);
        if(left>0) assert.ok(points.length>before);
      }
      if(left>0) assert.equal(points.length,3);
      return points.slice();
    };
    const early=draw(58_000),late=draw(12_300);
    if(calm) assert.deepEqual(early,late);
    else assert.notDeepEqual(early,late);
    draw(1);
    assert.deepEqual(draw(0),[]);
  });

  test(`Burst draws a soft footprint and clears sparks even in reduced motion (calm=${calm})`,()=>{
    const art=new BurstArt();
    let depth=0, lights=0;
    const c=new Proxy({
      globalAlpha:1,
      save(){ depth++; },
      restore(){ depth--; },
      arc(){ assert.fail("hard target outline"); },
      createRadialGradient(){lights++; return {addColorStop(){}};},
    },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
    art.ignite(150,140,1);
    art.contact(174,188,1);
    art.ground(c,1.18,calm);
    art.draw(c,1.18,calm);
    assert.ok(lights>=4);
    assert.equal(depth,0);
    lights=0;
    art.ground(c,2.1,calm);
    art.draw(c,2.1,calm);
    assert.equal(lights,0);
    assert.equal(depth,0);
  });
}
