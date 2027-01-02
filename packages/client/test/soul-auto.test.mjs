import { test } from "node:test";
import assert from "node:assert/strict";
import { soulLayout,soulReady,defaults } from "../src/logic/soul-auto.mjs";
import { autoChoice,huntingSkills,autoSkillOk } from "../src/logic/auto-hunt.ts";
import { SOUL_SKILLS } from "@upclass/shared/data/soul-skills.ts";
import { byId } from "@upclass/shared/data/soul-plan.mjs";

const r=Object.fromEntries(defaults.slice(0,9).map(id=>[id,1]));
const ranks=Object.fromEntries(Object.keys(r).map(k=>["soul."+k,1]));
const state={r,mp:120,souls:5,ready:{},units:[],events:[]};
test("G5-c112 AUTO uses the visible Soul Binder skill bar, learning and toggles",()=>{
  const bar=[...defaults];
  [bar[0],bar[3]]=[bar[3],bar[0]];
  const slots=soulLayout(bar,{"0":{kind:"item",id:"potion.hp-s"},"1":{kind:"skill",id:"novice.slash"}});
  assert.equal(slots["1"].id,"soul.crescent");
  assert.equal(slots["0"].kind,"item");
  const base=autoChoice({});
  assert.equal(huntingSkills(base,slots,ranks).length,9);
  assert.deepEqual(huntingSkills({...base,skills:["soul.grasp","soul.crescent","soul.edge"]},slots,{...ranks,"soul.grasp":0}),["soul.crescent","soul.edge"]);
  for(const [index,[id,def]] of [...SOUL_SKILLS].entries()){
    assert.equal(byId[id.slice(5)].index,index);
    assert.equal(autoSkillOk(id),def.kind!=="passive");
  }
});
test("G5-c112 Soul Binder AUTO enforces cost, cooldown, channel, active summon and buff gates",()=>{
  for(const id of Object.keys(r))assert.ok(soulReady(state,100,"soul."+id)>0);
  for(const [id,patch] of [["grasp",{mp:0}],["seeker",{souls:0}],["edge",{edge:{until:400}}],["ward",{ward:{until:150}}],["keeper",{units:[{hp:1,until:155}]}],["recall",{souls:2}],["hook",{ready:{hook:201}}],["grasp",{events:[{at:30,id:"ward"}]}],["crescent",{r:{}}]]){
    assert.equal(soulReady({...state,...patch},100,"soul."+id),0);
  }
  assert.equal(soulReady({...state,ready:{grasp:100}},100,"soul.grasp"),520);
});
