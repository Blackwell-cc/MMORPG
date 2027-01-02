import { GEAR_RECIPES } from "../../src/data/workshop.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { PAIRS, KNIVES } from "../../src/data/assassin-pairs.ts";
import { ASSASSIN_SET_BY_ID, KNIFE_SETS, SETS } from "../../src/data/field-catalog.ts";
import { activeEquipment, equipmentOf } from "../../src/data/equipment.ts";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { accessoryOf } from "../../src/data/accessories.ts";
import { OAK_LOOT } from "../../src/data/oakheart.ts";
import { wildCrowdPlans } from "../../src/data/wild-crowd.ts";
import { rollForestQuality } from "../../src/data/meadow-quality.ts";
import { BLADE_HUNTS, fieldDrops } from "../../src/rules/assassin-drops.ts";
import { dropOdds, rollDrops } from "../../src/rules/combat.ts";
import { gearSets } from "../../src/rules/gear-sets.ts";
import { activeGearTotals } from "../../src/rules/gear-stats.ts";
import { checkSoulShare, isSoulGear } from "./soul-rows.ts";

test("G7.138 all 42 hand drops are reachable, symmetric, inside equipment budget and roll separately",()=>{
  const available=new Set<string>(OAK_LOOT.map(row=>row.id));
  // (G7.193) เครื่องประดับประจำแมพใช้ส่วนที่เดิมไม่ตกของ จึงนับแยก
  const total=(m:ReadonlyMap<string,number>)=>Array.from(m).reduce((n,[id,p])=>n+(accessoryOf(id)?0:p),0);
  for(const [map,hunts] of Object.entries(BLADE_HUNTS)){
    const monsters=map==="wind-rise-01"?wildCrowdPlans(map).map(site=>site.def):Object.values(MONSTER_TYPES);
    for(const [key,arts] of Object.entries(hunts)){
      const sources=monsters.filter(m=>m.codexKey===key);
      assert.ok(sources.length,key);
      for(const monster of sources){
        const rows=fieldDrops(map,monster);
        const odds=dropOdds(rows,monster.level);
        const old=dropOdds(monster.drops,monster.level);
        // (G7.214) a Soul Binder piece takes at most one sixth of the equipment odds; without one the total stays the same
        const soul=rows.some(r=>isSoulGear(r.itemTypeId));
        const gear=(m:ReadonlyMap<string,number>)=>total(m)-monster.drops.reduce((n,r)=>n+(r.pool!=="equipment"&&!accessoryOf(r.itemTypeId)?m.get(r.itemTypeId)??0:0),0);
        const native=new Map([...odds].filter(([id])=>!isSoulGear(id)));
        if(soul)assert.ok(gear(native)<=gear(old)+1e-10&&gear(native)>=gear(old)*5/6-1e-10,key+" "+gear(native)/gear(old));
        else assert.ok(Math.abs(total(old)-total(odds))<1e-10,key);
        assert.ok(total(odds)>total(old)-1e-10,key);
        for(const row of monster.drops)if(row.pool!=="equipment"&&!accessoryOf(row.itemTypeId))assert.equal(odds.get(row.itemTypeId),old.get(row.itemTypeId));
        for(const art of arts){
          const {id}=PAIRS.find(x=>x.art===art)!;
          assert.ok((odds.get(id)??0)>0,id);
          assert.equal(odds.get(id),odds.get(id+"-off"));
          for(const name of [id,id+"-off"]){
            const index=rows.findIndex(r=>r.itemTypeId===name);
            const target=rows.slice(0,index).reduce((s,r)=>s+r.chance,0)+rows[index]!.chance/2;
            const draws=[target,0];
            assert.deepEqual(rollDrops(rows,()=>draws.shift()!,monster.level),[{itemTypeId:name,qty:1}]);
            available.add(name);
          }
        }
      }
    }
  }
  // Native Wind Rise tables split main and off across different mobs. Compare
  // their aggregate probabilities with the equal population of each species.
  const wind=[0,0];
  for(const {def} of wildCrowdPlans("wind-rise-01")){
    const rows=fieldDrops("wind-rise-01",def);
    const odds=dropOdds(rows,def.level);
    // (G7.214) same table as approved, except what one Soul Binder piece may take
    const gear=new Set(def.drops.filter(r=>r.pool==="equipment").map(r=>r.itemTypeId));
    checkSoulShare(new Map([...odds].filter(([id])=>!accessoryOf(id))),dropOdds(def.drops,def.level),id=>gear.has(id),def.typeId);
    for(const [i,id] of ["wind-compass-dagger","wind-compass-dagger-off"].entries()){
      const p=odds.get(id)??0;
      if(p>0)available.add(id);
      wind[i]=wind[i]!+p;
    }
  }
  assert.ok(Math.abs(wind[0]!-wind[1]!)<1e-10);
  assert.equal(new Set(KNIVES.map(k=>k.id)).size,42);
  for(const k of KNIVES){
    assert.ok(available.has(k.id),k.id);
    assert.ok(activeEquipment(k.slot,k.id,"assassin"));
    assert.ok(!activeEquipment(k.slot,k.id,"warrior"));
    for(const [roll,count] of [[0,0],[.7,1],[.95,2]] as const){
      const q=rollForestQuality(k.id,k.id,()=>roll)!;
      assert.equal(q.options.length,count);
      const t=activeGearTotals([{itemTypeId:k.id,slot:k.slot,quality:q}],"assassin");
      assert.equal(t.stats.agi,k.stats.agi);
      assert.equal(t.stats.luk,k.stats.luk);
      assert.equal(t.atk,"atk" in k.bonus?k.bonus.atk:0);
      assert.equal(t.def,"def" in k.bonus?k.bonus.def:0);
    }
  }
});

test("G7.138 full Assassin tiers are attainable for every pair and shared clothes alone grant no exclusive bonus",()=>{
  for(const {id,family} of PAIRS){
    const hands=[{itemTypeId:id,slot:"right-hand"},{itemTypeId:id+"-off",slot:"left-hand"}];
    const clothes=new Map<string,string>();
    for(const [item,key] of Object.entries(ASSASSIN_SET_BY_ID)){
      const slot=equipmentOf(item)!.slot;
      if(key===family&&!slot.endsWith("hand")&&activeEquipment(slot,item,"assassin"))clothes.set(slot,item);
    }
    const shared=Array.from(clothes,([slot,itemTypeId])=>({slot,itemTypeId}));
    const set=gearSets([...hands,...shared],"maple","assassin");
    assert.equal(set.active,family);
    assert.equal(set.counts[family],shared.length+1);
    // (G7.193) สามเซ็ตนี้ไม่มีหมวกของ Assassin จึงขาดขั้นสูงสุดหนึ่งขั้นตามกติกา 3/4/5 · รอเจ้าของตัดสินว่าจะเพิ่มหมวกหรือยกเว้น
    const noHat=["crystal","pollen","warden"].includes(family);
    assert.equal(set.counts[family]>=Math.max(...SETS[family].tiers.map(t=>t.count)),!noHat,id);
    assert.equal(clothes.has("head"),!noHat&&!(family in KNIFE_SETS),id);
    if("legacy" in SETS[family] && ["training","wolf","traveler","tracker","moon","wasp"].includes(family)){
      assert.equal(gearSets(shared,"maple","warrior").active,null);
      assert.equal(gearSets(shared,"maple","assassin").active,null);
    }
  }
});

test("G7.138 workshop offers both hands under the same regional gate and cost as the sword",()=>{
  for(const [sword,id] of Object.entries({"oakheart-sword":"oakheart-dagger","wt-saber":"wt-dagger","cc-saber":"cc-dagger","wb-saber":"wb-dagger","ag-saber":"ag-dagger"})){
    const reference=GEAR_RECIPES.find(r=>r.output===sword);
    for(const output of [id,id+"-off"]){
      assert.deepEqual(GEAR_RECIPES.find(r=>r.output===output),reference&&{...reference,output});
    }
  }
});
