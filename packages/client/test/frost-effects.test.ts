import assert from "node:assert/strict";import{test}from"node:test";
import{glint,saltMote}from"../src/art/world/paint-frost.ts";
test("salt motes remain inside the field and freeze when time is fixed",()=>{
 for(let i=0;i<48;i++)for(let t=0;t<120;t+=1.43){
  const p=saltMote(i,t);assert(p.x>=12&&p.x<=1652&&p.y>=45&&p.y<=895);
 }
 assert.deepEqual(saltMote(3,0),saltMote(3,0));assert.notDeepEqual(saltMote(3,0),saltMote(3,1));
});
test("crystal glints stay bounded without whole-screen flashes",()=>{
 for(let t=0;t<40;t+=.07){const a=glint(453,t);assert(a>=0&&a<=1)}
 assert.notEqual(glint(453,0),glint(453,1));
});