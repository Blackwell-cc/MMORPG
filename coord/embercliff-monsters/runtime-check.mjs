import assert from 'node:assert/strict';import fs from 'node:fs';
import {EMBERCLIFF_TYPES,EMBERCLIFF_ACCESSORY_GROUP} from '../../packages/shared/src/data/embercliff-monsters.ts';
import {EMBERCLIFF_GROUPS,EMBERCLIFF_ROADS} from '../../packages/shared/src/data/embercliff-groups.generated.ts';
import {embercliffPopulation,EMBERCLIFF_CROWD_RULES} from '../../packages/shared/src/data/embercliff-population.ts';
import {EMBER_BASE} from '../../packages/shared/src/data/embercliff-flats.generated.ts';
import {compileCollision} from '../../packages/shared/src/rules/collision.ts';
import {openGround} from '../../packages/shared/src/data/field-crowd.ts';
import {dropOdds} from '../../packages/shared/src/rules/combat.ts';
import {fieldDrops} from '../../packages/shared/src/rules/assassin-drops.ts';
import {wildCrowdPlans} from '../../packages/shared/src/data/wild-crowd.ts';
import {equipmentOf,allowsEquipment,activeEquipment} from '../../packages/shared/src/data/equipment.ts';
import {EMBERCLIFF_GEAR,EMBERCLIFF_ITEMS} from '../../packages/shared/src/data/embercliff-gear.ts';
import {ITEM_TYPES} from '../../packages/shared/src/data/items.ts';
import {gearSets} from '../../packages/shared/src/rules/gear-sets.ts';
import {FARM_CROWD_RESPAWN_MS,FARM_PACK_WANDER} from '../../packages/shared/src/data/farm-crowd.ts';
import {roadGapOf} from '../../packages/shared/src/data/field-packs.ts';
const accepted=JSON.parse(fs.readFileSync(new URL('drops.json',import.meta.url),'utf8'));const counts=JSON.parse(fs.readFileSync(new URL('runtime-spawn-checks.json',import.meta.url),'utf8'));
const world=compileCollision(EMBER_BASE),open=openGround(EMBER_BASE,world,EMBERCLIFF_CROWD_RULES,EMBER_BASE.spawn),gap=roadGapOf(EMBERCLIFF_ROADS);
const plans=embercliffPopulation();assert.equal(plans.length,252);assert.equal(new Set(plans.map(p=>p.id)).size,252);assert.equal(new Set(plans.map(p=>`${p.home.x},${p.home.y}`)).size,252);assert.equal(new Set(plans.map(p=>p.def.typeId)).size,19);
for(const p of plans){assert.ok(open(p.home));assert.ok(gap(p.home)>=(p.kind==='pack'?220:40));assert.ok(counts.reserved.every(s=>Math.hypot(s.x-p.home.x,s.y-p.home.y)>=380));assert.equal(p.def.respawnMs,FARM_CROWD_RESPAWN_MS);if(p.kind==='pack'){assert.ok(p.def.wanderRadius<=FARM_PACK_WANDER);assert.ok(!p.def.loose);}else assert.ok(p.def.loose);}
for(const group of EMBERCLIFF_GROUPS){assert.ok(group.kind!=='pack'||group.members.length>=3&&group.members.length<=5);assert.ok(group.members.every(p=>Math.hypot(p.x-group.x,p.y-group.y)<220));}
assert.equal(EMBERCLIFF_ACCESSORY_GROUP.typeIds.length,15);assert.equal(EMBERCLIFF_TYPES.length,19);
for(const [i,m] of EMBERCLIFF_TYPES.entries()){const g=accepted.groups.find(g=>g.name===m.name),v=g.variants.find(v=>m.level>=v.lo&&m.level<=v.hi);const table=fieldDrops('embercliff-flats-01',m);const odds=dropOdds(table,m.level);assert.ok(Math.abs([...odds.values()].reduce((a,b)=>a+b,0)-v.total)<1e-10);assert.ok(m.drops.every(d=>d.itemTypeId!=='acc-ember-core'));assert.ok(m.level>=50||m.drops.every(d=>d.pool!=='equipment'));}
assert.deepEqual(wildCrowdPlans('embercliff-flats-01').map(p=>p.id),plans.map(p=>p.id));
for(const row of EMBERCLIFF_ITEMS)assert.ok(ITEM_TYPES[row.id],row.id);
for(const row of EMBERCLIFF_GEAR){const def=equipmentOf(row.id);assert.ok(def);assert.equal(def.minLevel,50);assert.ok(allowsEquipment(def,'berserker'));for(const role of ['novice','warrior','mage','cleric','archer','assassin','shadow-fang'])assert.ok(!activeEquipment(row.slot,row.id,role),row.id+' '+role);}
const worn=EMBERCLIFF_GEAR.map(g=>({slot:g.slot,itemTypeId:g.id}));worn.push({slot:'accessory-1',itemTypeId:'acc-ember-core'},{slot:'accessory-2',itemTypeId:'acc-ember-core'});assert.equal(gearSets(worn,'moltenfury','berserker').counts.moltenfury,5);assert.equal(gearSets(worn,'moltenfury','warrior').counts.moltenfury,1);
console.log('PASS: 252 spawns, 19 profiles, exact approved loot odds, road and quest buffers, 20-second respawn and group flags.');
