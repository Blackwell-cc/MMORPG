import assert from "node:assert/strict";
import test from "node:test";
import { EQUIPMENT, equipmentOf } from "../../src/data/equipment.ts";
import { PAIRS } from "../../src/data/assassin-pairs.ts";
import { forgeStat, FORGE_MAX } from "../../src/data/forge.ts";
import { rollForestQuality, rollMeadowQuality } from "../../src/data/meadow-quality.ts";
import { activeGearTotals } from "../../src/rules/gear-stats.ts";
import { noviceCombat } from "../../src/rules/novice.ts";

function worn(itemTypeId:string, forgeLevel = 0) {
  const quality = rollForestQuality(itemTypeId,itemTypeId,()=>0) ?? rollMeadowQuality(itemTypeId,itemTypeId,()=>0);
  return {itemTypeId, slot:equipmentOf(itemTypeId)!.slot, forgeLevel, ...(quality && {quality})};
}

test("G7.139 every registered main dagger works alone, forge increases ATK only on main",()=>{
  const hands = Object.values(EQUIPMENT).filter(e=>e.hand==="dagger"||e.hand==="offDagger");
  assert.equal(hands.length,61); // G6.192 +2 Gale Dancer · G6.105 +2 Shadow Fang · G6.103 G6.104 +4 มีดผู้พิทักษ์คราสและผู้ผนึกอัสนี · G6.143 +2 มีดเตาหลอม · รวมมีดป่าสน bp-assassin-3/4 และภูเขาบ๊วย pr-assassin-3/4 ที่ main เพิ่ม
  for(const {itemTypeId:id,hand} of hands){
    const stat=hand==="dagger"?"atk":"def";
    const role=id.startsWith("cw-gale-")?"gale-dancer":id.startsWith("sv-assassin-")?"shadow-fang":"assassin";
    const base=activeGearTotals([worn(id)],role);
    assert.ok(base[stat]>0,id);
    assert.equal(forgeStat(id)?.stat,stat,id);
    assert.equal(forgeStat(id)?.base,base[stat],id);
    const max=activeGearTotals([worn(id,FORGE_MAX)],role);
    assert.equal(max[stat],base[stat]+FORGE_MAX,id);
    if(hand==="offDagger"){
      assert.equal(max.atk,0,id);
      assert.equal(max.stats.agi+max.stats.str,id==="cw-gale-dagger-left"?2:0,id);
    }
    const wrong=activeGearTotals([worn(id,FORGE_MAX)],"warrior");
    assert.equal(wrong.atk+wrong.def,0,id);
  }
});

test("G7.139 main-only attack matches same-tier physical weapons, including boss weapons",()=>{
  const peers:Record<string,string>={
    tracker:"weapon.tracker-sword",training:"weapon.tracker-sword",young:"weapon.acorn-bow",wasp:"hw-wasp-foil",crystal:"cv-crystal-longsword",
    pollen:"pb-petal-longsword",maple:"hw-maple-saber",slate:"hw-slate-saber",warden:"cv-warden-sword",
    oak:"oakheart-sword",ember:"fs-ember-blade",solar:"fs-solar-blade",tower:"wt-saber",camp:"cc-saber",
    mill:"wb-saber",amber:"ag-saber",ring:"wt-saber",wind:"ag-saber",wolf:"hw-wasp-foil",moon:"hw-maple-saber",
  };
  const compare=(id:string,peer:string)=>{
    const level=equipmentOf(id)!.minLevel;
    assert.equal(equipmentOf(peer)!.minLevel,level,id);
    for(const forge of [0,FORGE_MAX]){
      const gain=(item:string,role:"warrior"|"archer"|"assassin")=>
        noviceCombat(level,role,{},activeGearTotals([worn(item,forge)],role)).atk-noviceCombat(level,role,{}).atk;
      assert.equal(gain(id,"assassin"),gain(peer,equipmentOf(peer)!.hand==="bow"?"archer":"warrior"),id);
    }
  };
  compare("wtfb-dagger","wtfb-sword");
  compare("fsq-dagger","fsq-sword");
  compare("guardian-dagger","guardian-sword");
  for(const {art,id,level} of PAIRS){
    if(level>=5)compare(id,peers[art]!);
    const main=activeGearTotals([worn(id)],"assassin");
    const both=activeGearTotals([worn(id),worn(id+"-off")],"assassin");
    const before=noviceCombat(level,"assassin",{},main);
    const after=noviceCombat(level,"assassin",{},both);
    assert.equal(after.atk,before.atk,id);
    assert.ok(after.def>before.def,id);
    if(level>=10)assert.ok(after.critPct>before.critPct,id);
  }
});

test("G7.139 support stays between a quiver and a shield in physical defense",()=>{
  for(const [id,quiver,shield] of [
    ["hw-wasp-dagger-off","cv-orewing-quiver","hw-log-buckler"],
    ["hw-maple-dagger-off","hw-maple-quiver","hw-maple-wall"],
    ["fs-solar-dagger-off","fs-solar-quiver","fs-tide-wall"],
    ["wt-dagger-off","wt-guard-quiver","wt-wall"],
    ["cc-dagger-off","cc-guard-quiver","cc-wall"]
  ] as const) {
    const defense=(item:string,role:"assassin"|"archer"|"warrior")=>{
      const gear=activeGearTotals([worn(item)],role);
      return gear.def+gear.stats.vit;
    };
    const gain=defense(id,"assassin");
    assert.ok(gain>defense(quiver,"archer") && gain<defense(shield,"warrior"),id);
  }
});
