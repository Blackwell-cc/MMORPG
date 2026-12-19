import assert from "node:assert/strict";
import test from "node:test";
import { FIRE_RAIN, STORM } from "@upclass/shared/data/archer.ts";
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
