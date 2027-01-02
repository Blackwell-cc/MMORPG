import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {JADECRAG_SPECIES,JADECRAG_TYPES,JADECRAG_MOVES,JADECRAG_ART} from "../../src/data/jadecrag-monsters.ts";
import {JADECRAG_ITEMS,JADECRAG_GEAR,JADECRAG_CLASS2_ITEMS,JADECRAG_CLASS2_ARMOR,JADECRAG_FAMILIES,JADECRAG_ROLES,JADECRAG_SETS,JADECRAG_CLASS2_SET} from "../../src/data/jadecrag-gear.ts";
import {jadecragPopulation,JADECRAG_CROWD_RULES} from "../../src/data/jadecrag-population.ts";
import {JADECRAG_GROUPS,JADECRAG_ROADS} from "../../src/data/jadecrag-groups.generated.ts";
import {roadGapOf} from "../../src/data/field-packs.ts";
import {JADECRAG_BASE} from "../../src/data/jadecrag-valley.generated.ts";
import {compileCollision,isBlocked} from "../../src/rules/collision.ts";
import {openGround} from "../../src/data/field-crowd.ts";
import {dropOdds} from "../../src/rules/combat.ts";
import {accessoryOf} from "../../src/data/accessories.ts";
import type {DropChance} from "../../src/data/slime.ts";

const proposal=JSON.parse(fs.readFileSync(new URL("../../../../coord/jadecrag-monsters/drops.json",import.meta.url),"utf8")) as {
 groups:Array<{name:string;variants:Array<{lo:number;hi:number;rows:Array<{itemTypeId:string;rate:number;status?:string;level?:number;pool:string}>}>}>;
};

test("G6.191 all six native species use accepted profiles and contact splits",()=>{
 assert.equal(JADECRAG_SPECIES.length,6);
 assert.equal(JADECRAG_TYPES.length,19);
 assert.equal(JADECRAG_MOVES.length,19);
 assert.equal(JADECRAG_ART.length,19);
 assert.equal(new Set(JADECRAG_TYPES.map(t=>t.typeId)).size,19);
 for(const species of JADECRAG_SPECIES)for(const profile of species.profiles){
  const def=JADECRAG_TYPES.find(t=>t.codexKey===species.key&&t.level===profile.level)!;
  const move=def.attackCycle[0]!.move;
  assert.equal(def.maxHp,profile.hp);assert.equal(def.exp,profile.exp);
  assert.equal(def.shield!.max,profile.shield);assert.equal(def.shield!.stunMs,profile.stun);
  assert.equal(move.cooldownMs,species.period);
  assert.deepEqual(move.beats.map(b=>b.atMs),profile.split.map((_,i)=>species.delay+i*species.echo));
  assert.equal(move.beats.reduce((sum,b)=>sum+b.damage,0),profile.hit);
  assert.ok(move.durationMs<=move.cooldownMs);
 }
});

test("G6.191 current loot keeps exact accepted odds; class-2 and accessory registry are separate",()=>{
 const registered=new Set<string>(JADECRAG_ITEMS.map(i=>i.id));
 assert.equal(registered.size,21);assert.equal(JADECRAG_GEAR.length,5);
 assert.equal(JADECRAG_CLASS2_ITEMS.length,3);assert.equal(JADECRAG_CLASS2_ARMOR.length,3);
 assert.deepEqual(JADECRAG_SETS.jadeseal.tiers.map(t=>t.count),[3,4]);
 assert.deepEqual(JADECRAG_CLASS2_SET.tiers.map(t=>t.count),[3,4]);
 assert.equal(accessoryOf("acc-jade-sky")?.mapId,JADECRAG_BASE.id);
 for(const def of JADECRAG_TYPES){
  const variant=proposal.groups.find(g=>g.name===def.name)!.variants.find(v=>def.level!>=v.lo&&def.level!<=v.hi)!;
  const ring:DropChance={itemTypeId:"acc-jade-sky",chance:.0001,winnerChance:.0001,pool:"mapRare",selection:"spare",min:1,max:1};
  const odds=dropOdds([...def.drops,ring],def.level);
  for(const row of variant.rows){
   const id=row.itemTypeId.replace(/^draft-/,"");
   const deferred=row.status==="reserved-budget"||(row.level===50&&row.pool==="equipment");
   if(deferred){assert.equal(odds.has(id),false);continue;}
   if(id!=="acc-jade-sky")assert.ok(registered.has(id));
   assert.ok(Math.abs((odds.get(id)??0)-row.rate)<1e-10,`${def.typeId}: ${id}`);
  }
 }
 for(const gear of JADECRAG_GEAR){
  assert.equal(gear.level,45);
  assert.equal(JADECRAG_FAMILIES[gear.id],"jadeseal");
  assert.deepEqual(JADECRAG_ROLES[gear.id],gear.kind?["cleric","mage"]:["cleric"]);
 }
});

test("G6.191 216 map-native spawns are unique, outside the safe areas and collision free",()=>{
 const plans=jadecragPopulation(),world=compileCollision(JADECRAG_BASE);
 const open=openGround(JADECRAG_BASE,world,JADECRAG_CROWD_RULES,JADECRAG_BASE.spawn);
 assert.equal(plans.length,216);assert.equal(new Set(plans.map(p=>p.id)).size,plans.length);
 for(const species of JADECRAG_SPECIES){
  const local=plans.filter(p=>p.def.codexKey===species.key);
  assert.equal(local.length,36);
  assert.deepEqual([...new Set(local.map(p=>p.def.level))].sort(),species.profiles.map(p=>p.level));
 }
 const gap=roadGapOf(JADECRAG_ROADS);
 const packs=JADECRAG_GROUPS.filter(g=>g.kind==="pack");
 assert.ok(packs.every(g=>g.members.length>=3&&g.members.length<=5));
 for(const group of packs){
   const linked=new Set<{n:number;x:number;y:number}>([group.members[0]!]);
   for(const member of linked)for(const candidate of group.members)if(Math.hypot(member.x-candidate.x,member.y-candidate.y)<=150)linked.add(candidate);
   assert.equal(linked.size,group.members.length,"pack return adjacency "+group.id);
 }
 assert.ok(plans.filter(p=>p.kind==="pack").length<=Math.round(plans.length*.45));
 assert.ok(plans.some(p=>p.kind==="solo")&&plans.some(p=>p.kind==="pair"));
 assert.ok(JADECRAG_GROUPS.filter(g=>g.kind==="solo").every(g=>g.members.length===1));
 assert.ok(JADECRAG_GROUPS.filter(g=>g.kind==="pair").every(g=>g.members.length===2));
 for(const [i,{home,def,groupId,kind}] of plans.entries()){
  assert.equal(isBlocked(world,home.x,home.y,def.bodyRadius+25),false);assert.equal(open(home),true);
  assert.ok(Math.hypot(home.x-JADECRAG_BASE.spawn.x,home.y-JADECRAG_BASE.spawn.y)>=480);
  for(const link of JADECRAG_BASE.links!)assert.ok(Math.hypot(home.x-link.x,home.y-link.y)>=link.radius+230);
  assert.equal(!!def.loose,kind!=="pack");assert.equal(def.wanderRadius,kind==="pack"?40:120);
  assert.ok(gap(home)>=(kind==="pack"?220:40));
  for(const other of plans.slice(0,i)){const d=Math.hypot(home.x-other.home.x,home.y-other.home.y);
    if(other.groupId===groupId)assert.ok(d>=100);
    else if(kind==="pack"&&other.kind==="pack")assert.ok(d>=340);
    else if(kind==="pack"||other.kind==="pack")assert.ok(d>=220);
    else assert.ok(d>=100);
  }
 }
});
