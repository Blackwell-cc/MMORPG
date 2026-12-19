import assert from "node:assert/strict";
import test from "node:test";
import { FIRE_RAIN, STORM } from "@upclass/shared/data/archer.ts";
import { BurstArt, fireOrbit } from "../src/art/world/archer-burst.ts";
import { RootArt } from "../src/art/world/archer-roots.ts";
import { DewArt } from "../src/art/world/archer-dew.ts";
import { EmberArt } from "../src/art/world/archer-fire.ts";
import { SeedArt } from "../src/art/world/archer-seed.ts";
import { ThornArt, thornDraw, thornFlight } from "../src/art/world/archer-thorns.ts";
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
        fireOrbit(c,left,calm,front,5);
        assert.equal(depth,0);
        if(left>0) assert.ok(points.length>before);
      }
      if(left>0) assert.equal(points.length,3);
      return points.slice();
    };
    const early=draw(8000),late=draw(2300);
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

for (const calm of [false,true]) {
  test(`Seed follows the local lock until its renewed expiry or death (calm=${calm})`, () => {
    const art=new SeedArt();
    let depth=0;
    const c=new Proxy({
      globalAlpha:1,
      save(){ depth++; },
      restore(){ depth--; },
      createRadialGradient(){return {addColorStop(){}};},
    },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
    const point={x:180,y:200};
    const seed={x:110,y:220,remaining:3000,own:true};
    const frame=(now:number,alive=true)=>{
      art.draw(c,now,calm,id=>{
        assert.equal(id,"slime");
        return alive ? point : undefined;
      });
      assert.equal(depth,0);
      return art.active;
    };
    art.impact("other",point,{...seed,own:false},0,true);
    assert.equal(frame(.1),true);
    assert.equal(frame(.51),false);
    art.impact("slime",point,seed,1,false);
    assert.equal(frame(1.2),true);
    art.impact("slime",point,seed,2,true);
    assert.equal(frame(4.9),true);
    assert.equal(frame(5),false);
    art.impact("slime",point,seed,6,false);
    assert.equal(frame(6.6,false),false);
    assert.equal(frame(7),false);
    art.impact("slime",point,seed,8,false);
    art.impact("slime",point,{...seed,remaining:0},9,false);
    assert.equal(frame(9.6),false);
    art.impact("slime",point,seed,10,false);
    art.clearMarks();
    assert.equal(frame(10.6),false);
  });
}

for (const calm of [false,true]) {
  test(`Thorns links only confirmed victims, keeps a soft footprint and cleans up (calm=${calm})`,()=>{
    const art=new ThornArt();
    let depth=0,stems=0,flowers=0;
    const c=new Proxy({
      globalAlpha:1,
      save(){depth++;}, restore(){depth--;},
      set strokeStyle(value:string){ if(value==="#073e34") stems++; },
      set fillStyle(value:string){ if(value==="#c52459") flowers++; },
      arc(){assert.fail("No hard target radius");},
      createRadialGradient(){return {addColorStop(){}};},
      createLinearGradient(){return {addColorStop(){}};},
    },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
    const draw=(at:number)=>{
      stems=flowers=0;
      art.ground(c,at,calm); art.draw(c,at,calm);
      assert.equal(depth,0);
    };
    thornDraw(c,.5);
    thornFlight(c,260,.17,calm);
    const lock={x:180,y:210,tx:180,ty:210,casterId:"owner",combo:true};
    art.impact(lock,0,1);
    art.impact({...lock,tx:310},1,1);
    art.impact({...lock,ty:300},2,1);
    draw(1.22);
    assert.equal(stems,2);
    assert.ok(flowers>0);
    draw(1.85);
    assert.equal(art.active,false);
    art.impact({...lock,combo:false},0,2);
    draw(2.15);
    assert.equal(stems+flowers,0);
    draw(3);
    assert.equal(art.active,false);
  });
}

for(const calm of [false,true]){
  test(`Dew follows the caster, separates actual gains from caps and clears on exit (calm=${calm})`,()=>{
    const labels:string[]=[], anchors:number[][]=[];
    let depth=0;
    const ctx=new Proxy({
      globalAlpha:1,
      save(){ depth++; },
      restore(){ depth--; },
      translate(x:number,y:number){ if(depth===1) anchors.push([x,y]); },
      fillText(s:string){ labels.push(s); },
      measureText(s:string){ return {width:s.length*8}; },
      createRadialGradient(){ return {addColorStop(){}}; },
      createLinearGradient(){ return {addColorStop(){}}; },
    },{get:(obj,key)=>Reflect.get(obj,key) ?? (()=>{})}) as unknown as CanvasRenderingContext2D;
    const fx=new DewArt();
    const actor={id:"me",x:200,y:100,life:{kind:"alive"}};
    const actors=new Map([[actor.id,actor]]);
    fx.restore({casterId:"me",hp:2,mp:1},1);
    fx.draw(ctx,1.3,calm,actors,true);
    actor.x+=44;
    fx.draw(ctx,1.4,calm,actors,false);
    assert.deepEqual(anchors,[[200,100],[244,100]]);
    fx.caption(ctx,1.4,calm,{...actor,id:"other"},"sans-serif",true,false);
    assert.deepEqual(labels.splice(0),[]);
    fx.caption(ctx,1.4,calm,actor,"sans-serif",true,true);
    assert.deepEqual(labels.splice(0),["น้ำค้างเลี้ยงชีพ","HP +2","MP +1"]);
    assert.ok(anchors.at(-1)![1]!>180);
    fx.caption(ctx,1.5,calm,actor,"sans-serif",false,false);
    assert.deepEqual(labels.splice(0),["น้ำค้างเลี้ยงชีพ"]);
    fx.restore({casterId:"me",hp:0,mp:1},3);
    fx.caption(ctx,3.5,calm,actor,"sans-serif",true,false);
    assert.deepEqual(labels.splice(0),["น้ำค้างเลี้ยงชีพ","HP เต็ม","MP +1"]);
    actor.life.kind="dead";
    fx.draw(ctx,3.6,calm,actors,true);
    actor.life.kind="alive";
    fx.caption(ctx,3.7,calm,actor,"sans-serif",true,false);
    fx.restore({casterId:"me",hp:2,mp:0},4);
    fx.draw(ctx,5.6,calm,actors,true);
    fx.caption(ctx,5.6,calm,actor,"sans-serif",true,false);
    assert.deepEqual(labels,[]);
    assert.equal(depth,0);
  });
}

for (const calm of [false,true]){
  test(`Roots wraps living targets, tracks the shield and releases both layers (calm=${calm})`,()=>{
    const fx=new RootArt(), anchors:number[][]=[];
    let depth=0, atOrigin=true;
    const c=new Proxy({
      globalAlpha:1,
      save(){depth++;},restore(){if(--depth===0) atOrigin=true;},
      translate(x:number,y:number){
        if(atOrigin) anchors.push([x,y]);
        atOrigin=false;
      },
      createRadialGradient(){return {addColorStop(){}};},
      createLinearGradient(){return {addColorStop(){}};},
    },{get:(obj,key)=>Reflect.get(obj,key)??(()=>{})}) as unknown as CanvasRenderingContext2D;
    const m={x:293,y:135,bodyHeight:()=>58,alive:true};
    const p={x:200,y:135,life:{kind:"alive"},disconnected:false};
    fx.setRoot(m,1500,0);
    fx.setShield(p,4000,8,0);
    for(const front of [false,true]){
      fx.monster(c,m,.75,calm,front);
      fx.player(c,p,.75,calm,front);
    }
    assert.deepEqual(anchors.splice(0),[[293,135],[200,135],[293,135],[200,135]]);
    m.alive=false;
    fx.monster(c,m,1,calm,true);
    m.alive=true;
    fx.monster(c,m,1.51,calm,true);
    p.x=136;
    fx.setShield(p,2000,2,2);
    fx.player(c,p,2.2,calm,true);
    assert.deepEqual(anchors.splice(0),[[136,135]]);
    fx.setShield(p,1500,0,2.5);
    fx.player(c,p,2.91,calm,true);
    fx.setShield(p,500,4,3.5);
    p.disconnected=true;
    fx.player(c,p,3.7,calm,false);
    p.disconnected=false;
    fx.player(c,p,4.1,calm,true);
    assert.deepEqual(anchors,[]);
    assert.equal(depth,0);
  });
}
