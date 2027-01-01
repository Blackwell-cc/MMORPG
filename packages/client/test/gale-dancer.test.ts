import { test } from "node:test";
import assert from "node:assert/strict";
import { ASSASSIN_LINE } from "@upclass/shared/data/assassin-line.ts";
import { ASSASSIN_BASIC } from "@upclass/shared/data/moves.ts";
import { useGaleTiming } from "@upclass/shared/data/gale-dancer.ts";
import { galeTrial, trialDirection } from "../src/logic/gale-trial.ts";
import { createGale } from "../src/art/world/codex/gale-dancer/gale.mjs";

test("base game keeps Assassin unlocked only at class I and its original clock",()=>{
  assert.equal(ASSASSIN_LINE["gale-dancer"].open,false);
  assert.equal(galeTrial,false);
  assert.deepEqual(trialDirection({x:1,y:-1}),{x:1,y:-1});
  assert.equal(ASSASSIN_BASIC.durationMs,800);
  assert.deepEqual(ASSASSIN_BASIC.beats.map(b=>b.atMs),[170,350,540]);
});

test("Gale uses the accepted three cuts without changing damage or reach",()=>{
  const m=structuredClone(ASSASSIN_BASIC);
  useGaleTiming(m);
  const {duration,beats}=withRig(r=>r);
  assert.equal(duration,1140);
  assert.deepEqual(beats,[350,535,760]);
  assert.equal(m.durationMs,duration);
  assert.deepEqual(m.beats,ASSASSIN_BASIC.beats.map((b,i)=>({...b,atMs:beats[i]})));
  assert.throws(()=>useGaleTiming({...m,moveId:"warrior.basic"}));
});

function withRig<T>(run:(rig:ReturnType<typeof createGale>)=>T){
  const original=globalThis.Path2D;
  try {
    globalThis.Path2D=class {} as typeof Path2D;
    return run(createGale({gale:{},shadow:{},approved:{},partsAtlas:{}}));
  } finally {
    if(original)globalThis.Path2D=original;
    else Reflect.deleteProperty(globalThis,"Path2D");
  }
}

test("both facings use individual fitted layers and hands, including unequipping",()=>withRig(rig=>{
  let depth=0;
  const log:string[]=[];
  const noop=()=>{};
  const gradient={addColorStop:noop};
  const c=new Proxy<Record<string,unknown>>({
    save:()=>depth++,restore:()=>depth--,
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    drawImage:(img:{id?:string})=>{if(img.id)log.push(img.id);},
  },{get:(o,k:string)=>o[k]??noop}) as unknown as CanvasRenderingContext2D;
  const layers={
    arm:(_:unknown,_r:unknown,key:string)=>log.push(key),
    legs:()=>log.push("legs"), chest:()=>log.push("chest"),head:()=>log.push("head"),
    hand:(_:unknown,key:string,on:boolean)=>log.push(key+":"+on),
    dagger:{id:"main"},offDagger:{id:"off"},
  };
  for(const side of [-1,1])for(const ms of [0,185,...rig.beats,1140]){
    for(const right of ["dagger","none"])for(const left of ["dagger","none"]){
      log.length=0;
      rig.draw(c,{layers},{right,left},{ms,side,mode:"attack",cycles:0,calm:false,swap:false,x:0,y:0,size:1});
      assert.equal(depth,0);
      for(const layer of ["chest","legs","head","right","left","right:"+(right!=="none"),"left:"+(left!=="none")]){
        assert.equal(log.filter(v=>v===layer).length,1,layer);
      }
      assert.equal(log.includes("main"),right!=="none");
      assert.equal(log.includes("off"),left!=="none");
    }
  }
}));
