import {test} from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {PAIRS} from "@upclass/shared/data/assassin-pairs.ts";
import {SET_BY_ID,SETS,FOREST_GEAR} from "@upclass/shared/data/field-catalog.ts";
import {ITEM} from "@upclass/shared/data/items.ts";
import {rollForestQuality} from "@upclass/shared/data/meadow-quality.ts";
import {gearSets} from "@upclass/shared/rules/gear-sets.ts";
import {activeGearTotals} from "@upclass/shared/rules/gear-stats.ts";
import {createDurableServices} from "../../src/persistence/index.ts";

test("G7.138 Assassin swaps each blade independently, shares clothing, keeps rolls and one set hand group",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"assassin-maple-"));
 const open=()=>createDurableServices(join(dir,"fit.sqlite"),{sqlite:{checkpointWorker:false}});
 let s=open();
 try{
  const {playerId}=await s.save.loadOrCreatePlayer(randomUUID(),"Maple");
  const right="hw-maple-dagger", left="hw-maple-dagger-off";
  const clothes=["fs-maple-band","hw-scarlet-mantle","hw-maple-legs"];
  for(const id of [right,left,...clothes,ITEM.shadeDagger,ITEM.shadeOffhand,ITEM.travelerOutfit,ITEM.travelerPants]){
   const quality=rollForestQuality(id,randomUUID(),() => (id===right || id===left) ? .95 : 0);
   const [drop]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,
    drops:[{itemTypeId:id,qty:1,x:1,y:1,...(quality?{quality}:{})}]});
   assert.ok((await s.loot.pickup({requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:drop!.dropId,now:1})).ok,id);
  }
  const base={playerId,dead:false,level:15,role:"assassin" as const};
  const equip=async(id:string,level=15,role:"assassin"|"warrior"="assassin")=>{
   const stack=(await s.save.getInventory(playerId)).find(item=>item.itemTypeId===id)!;
   return (await s.equipment.answer({...base,level,role,requestId:randomUUID(),kind:"equip",stackId:stack.stackId})).ok;
  };
  const worn=()=>s.equipment.getEquipped(playerId);
  for(const id of [right,left]){
   assert.equal(await equip(id,14),false);
   assert.equal(await equip(id,15,"warrior"),false);
   assert.ok(await equip(id));
  }
  const pair=await worn();
  assert.ok(pair.every(w=>w.quality?.options.length===2));
  const hands=activeGearTotals(pair,"assassin");
  assert.deepEqual([hands.atk,hands.def,hands.stats.agi,hands.stats.luk],[12,5,3,2]);
  assert.equal(gearSets(pair).counts.maple,1);
  assert.equal(gearSets(pair).active,null);
  for(const id of clothes)assert.ok(await equip(id));
  const full=await worn();
  assert.equal(gearSets(full).counts.maple,4);
  assert.deepEqual(gearSets(full).bonus,{damage:100,crit:75,break:150});
  assert.ok(await equip(ITEM.shadeDagger));
  assert.deepEqual((await worn()).find(w=>w.slot==="left-hand"),pair.find(w=>w.slot==="left-hand"));
  assert.ok(await equip(right));
  assert.ok(await equip(ITEM.shadeOffhand));
  assert.deepEqual((await worn()).find(w=>w.slot==="right-hand"),pair.find(w=>w.slot==="right-hand"));
  assert.ok(await equip(left));
  await s.save.close();s=open();
  for(const item of full)assert.deepEqual((await worn()).find(w=>w.slot===item.slot),item);
  // (G7.193) เมเปิลเริ่มที่ 3 ชิ้น: เปลี่ยนกางเกงเหลือ 3 · เปลี่ยนเสื้อด้วยเหลือ 2 จึงไม่ได้โบนัส
  assert.ok(await equip(ITEM.travelerPants));
  assert.deepEqual(gearSets(await worn()).bonus,{damage:100});
  assert.ok(await equip(ITEM.travelerOutfit));
  assert.equal(gearSets(await worn()).active,null);
  for(const slot of ["right-hand","left-hand"] as const){
   assert.ok((await s.equipment.answer({...base,requestId:randomUUID(),kind:"unequip",slot})).ok);
   assert.equal((await worn()).some(w=>w.slot===slot),false);
  }
  assert.equal(gearSets(await worn()).active,null);
  // Only seeded drops in the disposable database. The drop tables are tested separately.
  for(const {id,level,family} of PAIRS){
   for(const itemTypeId of [id,id+"-off"]){
    if(id!==right){
     const quality=rollForestQuality(itemTypeId,randomUUID(),()=>.95)!;
     const [drop]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,
      drops:[{itemTypeId,qty:1,x:1,y:1,quality}]});
     assert.ok((await s.loot.pickup({requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:drop!.dropId,now:1})).ok,itemTypeId);
    }
    assert.equal(await equip(itemTypeId,level-1),false);
    assert.ok(await equip(itemTypeId,level),itemTypeId);
    assert.equal(SET_BY_ID[itemTypeId]??null,family);
   }
   const weapons=(await worn()).filter(w=>w.slot.endsWith("-hand"));
   assert.equal(weapons.length,2);
   assert.ok(weapons.every(w=>w.quality?.options.length===2));
   const counts=gearSets(weapons,"maple","assassin").counts;
   if(family)assert.equal(counts[family],1);
   assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),family?1:0);
  }
 }finally{await s.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("G7.138 All existing set families and sword tiers have matching Assassin hands",()=>{
 // Guardian drops a single paired weapon. Its mirrored grip is cosmetic.
 const guardian=FOREST_GEAR.find(g=>g.id==="guardian-dagger");
 assert.ok(guardian && guardian.kind==="dagger" && guardian.slot==="right-hand");
 assert.equal(SET_BY_ID[guardian.id],"guardian");
 // (G7.153) มีดรองราชินีไม่นับเข้าเซ็ต จึงนับจากมีดหลัก
 const nativeHands=FOREST_GEAR.filter(g=>g.kind==="dagger" && g.id!==guardian.id && (g.id==="fsq-dagger" || g.id==="wtfb-dagger" || FOREST_GEAR.some(off=>off.kind==="offDagger" && off.level===g.level && SET_BY_ID[off.id]===SET_BY_ID[g.id])));
 const families=new Set(nativeHands.map(g=>SET_BY_ID[g.id]).filter(id=>id!==undefined));
 const supported=new Set<string>([...families,"guardian"]);
 // (G6.105) ชุดผู้พิทักษ์เตาเกลียว (coilguard) มีของ Warrior กับ Cleric เท่านั้น · ชุดผู้นำทางวิญญาณ (spiritguide) มีของ Mage กับ Cleric
 const noHands=["coilguard","spiritguide","rimelion","jadeseal","moltenfury","whitecrownlion","whitecrowndrake","solarscribe","solarlion","mistbell","amberspear"]; // (G6.168) mistbell = Mage only · amberspear = Archer only · rimelion = Warrior only · jadeseal = Cleric only · (G6.104) solarscribe = Mage only · solarlion = Lion Knight only
 assert.deepEqual(supported,new Set(Object.keys(SETS).filter(id=>!noHands.includes(id))));
 for(const gear of FOREST_GEAR){
  if(gear.kind!=="sword")continue;
  const key=SET_BY_ID[gear.id];
  if(key==="guardian")assert.equal(guardian.level,gear.level);
  else if(key&&!noHands.includes(key))assert.ok(nativeHands.some(pair=>SET_BY_ID[pair.id]===key&&pair.level===gear.level),gear.id);
 }
});
