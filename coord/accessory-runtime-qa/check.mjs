// G7.193/G7.194 acceptance audit for the real shared runtime. No game or save writes.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('../../',import.meta.url);
const load=p=>import(new URL(`packages/shared/src/${p}`,root));
const c=JSON.parse(readFileSync(new URL('../../data/Item/accessories-v1/catalog.json',import.meta.url),'utf8'));
const baseline=JSON.parse(readFileSync(new URL('baseline.json',import.meta.url),'utf8'));
const {ITEM_TYPES}=await load('data/items.ts');
const {equipmentOf,activeEquipment}=await load('data/equipment.ts');
const {SET_BY_ID,ASSASSIN_SET_BY_ID,SETS}=await load('data/field-catalog.ts');
const {FIELD_BOSSES}=await load('data/field-bosses.ts');
const {MONSTER_TYPES}=await load('data/slime.ts');
const {fieldDrops}=await load('rules/assassin-drops.ts');
const {dropOdds}=await load('rules/combat.ts');
const quality=await load('data/meadow-quality.ts');
const {gearSets}=await load('rules/gear-sets.ts');
const {activeGearTotals}=await load('rules/gear-stats.ts');
const roles=['warrior','mage','archer','assassin','cleric'];
const allIds=new Set(c.items.map(i=>i.id));
const checks=new Map();
function assert(group,condition,message) {
  const row=checks.get(group)??{passed:0,failed:[]};
  if(condition)row.passed++;else row.failed.push(message);
  checks.set(group,row);
}
const close=(a,b)=>Math.abs(a-b)<1e-10;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const entriesSorted=v=>Object.entries(v??{}).sort(([a],[b])=>a.localeCompare(b));
const canonicalTiers=tiers=>tiers?.map(t=>({count:t.count,bonus:entriesSorted(t.bonus)}));
function rollAt(itemId,draw,id){
  let first=true;
  const qrand=()=>{if(first){first=false;return draw;}return .51;};
  return quality.rollAccessoryQuality?.(itemId,id,qrand)??quality.rollForestQuality(itemId,id,qrand)??quality.rollMeadowQuality(itemId,id,qrand);
}
for(const i of c.items){
  const e=equipmentOf(i.id);
  assert('registration',ITEM_TYPES[i.id]?.name===i.name,`${i.id} missing/wrong name`);
  assert('registration',e?.slot==='accessory-1'&&e.minLevel===i.level,`${i.id} missing/wrong slot or level`);
  if(!e)continue;
  for(const role of roles)assert('class eligibility',activeEquipment(e.slot,i.id,role),`${i.id}/${role}`);
  const common={version:1,instanceId:`qa-${i.id}`,grade:'common',options:[]};
  const base=activeGearTotals([{slot:'accessory-1',itemTypeId:i.id,quality:common}],'warrior');
  for(const k of ['str','agi','vit','int','dex','luk'])assert('base stats',base.stats[k]===(i.stats[k]??0),`${i.id}/${k} expected ${i.stats[k]??0}, got ${base.stats[k]}`);
  for(const k of ['hp','mp'])assert('base stats',base[k]===(i.baseBonus[k]??0),`${i.id}/${k} expected ${i.baseBonus[k]??0}, got ${base[k]}`);
  if(i.existingEffect){for(const [k,v]of Object.entries(i.existingEffect))assert('old passive retained',(k==='breakWindowPct'?base[k]:base.bonus?.[k])===v,`${i.id}/${k} expected ${v}`);}
  let low=0;
  for(const grade of c.grades){
    const draw=(low+grade.weight/2)/100;low+=grade.weight;
    const got=rollAt(i.id,draw,`qa-${i.id}-${grade.id}`);
    assert('grade weights',got?.grade===grade.id,`${i.id}/${grade.id} rolled ${got?.grade??'none'} at ${draw}`);
    for(const edge of [(low-grade.weight)/100+.00000001,low/100-.00000001]){
      const boundary=rollAt(i.id,edge,`qa-${i.id}-${grade.id}-${edge}`);
      assert('grade boundaries',boundary?.grade===grade.id,`${i.id}/${grade.id} at ${edge} rolled ${boundary?.grade??'none'}`);
    }
    if(!got)continue;
    assert('grade options',got.options.length===grade.options&&new Set(got.options.map(o=>o.id)).size===got.options.length,`${i.id}/${grade.id} option count/duplicate`);
    if(grade.unique&&got.grade===grade.id){
      const total=activeGearTotals([{slot:'accessory-1',itemTypeId:i.id,quality:got}],'warrior');
      const rolls=Object.fromEntries(got.options.map(o=>[o.id,o.value]));
      for(const [k,v]of Object.entries(i.orangeEffect))if(k!=='name'){
        const wanted=Math.min(quality.CAPS[k],(rolls[k]??0)+(i.existingEffect?.[k]??0)+v);
        const actual=['hp','mp'].includes(k)?total[k]-(i.baseBonus[k]??0):total.bonus?.[k];
        assert('orange unique power',actual===wanted,`${i.id}/${k} expected ${wanted}, got ${actual}`);
      }
    }
  }
}

for(const p of baseline.profiles){
  const monster=MONSTER_TYPES[p.typeId];
  if(!monster){assert('live profile',false,`${p.mapId}/${p.typeId} missing`);continue;}
  const odds=dropOdds(fieldDrops(p.mapId,monster),monster.level);
  const expected=c.items.filter(i=>i.mapId===p.mapId&&i.source.kind==='field-map-local'&&i.source.typeIds.includes(p.typeId));
  for(const id of allIds){
    const item=expected.find(i=>i.id===id);
    const wanted=item?item.dropPpm/1e6:0;
    assert('accessory drop odds',close(odds.get(id)??0,wanted),`${p.mapId}/${p.typeId}/${id}: ${odds.get(id)??0} != ${wanted}`);
  }
  for(const [id,old]of Object.entries(p.odds))if(!allIds.has(id)){
    assert('other drop odds unchanged',close(odds.get(id)??0,old),`${p.typeId}/${id}: ${odds.get(id)??0} != ${old}`);
  }
}
for(const item of c.items.filter(i=>i.source.kind==='boss-reward')){
  const boss=FIELD_BOSSES.find(b=>b.mapId===item.mapId&&item.source.typeIds.includes(b.type.typeId));
  assert('boss sources',boss?.loot.some(r=>r.id===item.id&&close(r.chancePct/100,item.dropPpm/1e6)),`${item.id} boss reward rate/source`);
}
for(const mapId of new Set(c.items.filter(i=>i.stage==='future-map').map(i=>i.mapId))){
  for(const sample of baseline.profiles.filter(p=>p.mapId==='meadow-01')){
    const monster=MONSTER_TYPES[sample.typeId];
    const odds=dropOdds(fieldDrops(mapId,monster),monster.level);
    for(const id of allIds)assert('future maps stay gated',close(odds.get(id)??0,0),`${mapId} borrowed ${sample.typeId} drops ${id}`);
  }
}

for(const s of c.setPlan){
  const runtime=SETS[s.id];
  if(s.releaseGate&&runtime?.tiers?.[0]?.count===2){
    assert('legacy set gate',runtime.tiers.length===2,`${s.id} old 3-group set`);
    continue;
  }
  assert('set tiers',same(canonicalTiers(runtime?.tiers),canonicalTiers(s.tiers)),`${s.id} thresholds/bonus values differ`);
  if(s.accessoryId)assert('set membership',SET_BY_ID[s.accessoryId]===s.id||ASSASSIN_SET_BY_ID[s.accessoryId]===s.id,`${s.id}/${s.accessoryId} not linked`);
  const ids=Object.entries(ASSASSIN_SET_BY_ID).filter(([,family])=>family===s.id).map(([id])=>id);
  let eligible=0;
  for(const role of roles){
    const groups=new Map();
    for(const id of ids){const d=equipmentOf(id);if(!d||!activeEquipment(d.slot,id,role)||d.slot==='accessory-1')continue;const group=d.slot.endsWith('-hand')?'hand':d.slot;groups.set(group,{slot:d.slot,itemTypeId:id});}
    if(!['head','body','legs','hand'].every(g=>groups.has(g)))continue;
    eligible++;
    const worn=['head','body','legs','hand'].map(g=>groups.get(g));
    assert('set equip flow',gearSets(worn.slice(0,2),s.id,role).active===null,`${s.id}/${role} unlocks early`);
    for(const count of [3,4]){const got=gearSets(worn.slice(0,count),s.id,role);assert('set equip flow',got.active===s.id&&got.counts[s.id]===count,`${s.id}/${role} at ${count}`);}
    if(s.accessoryId&&equipmentOf(s.accessoryId)){
      const five=gearSets([...worn,{slot:'accessory-1',itemTypeId:s.accessoryId}],s.id,role);
      assert('set equip flow',five.active===s.id&&five.counts[s.id]===5,`${s.id}/${role} at 5`);
      const expected={};for(const tier of s.tiers)for(const [key,v]of Object.entries(tier.bonus))expected[key]=(expected[key]??0)+v;
      assert('set cumulative bonuses',same(entriesSorted(five.bonus),entriesSorted(expected)),`${s.id}/${role} full bonus differs`);
    }
  }
  assert('set equip flow',eligible>0,`${s.id} has no attainable 4-group outfit`);
}

let failed=0;
for(const [group,row]of checks){
  failed+=row.failed.length;
  console.log(`${group}: ${row.passed} passed, ${row.failed.length} failed`);
  for(const message of row.failed.slice(0,5))console.log('  '+message);
}
console.log(`Accessory runtime ${failed?'NOT READY':'PASS'} (${failed} failed assertions). `+
  'Still requires server save/trade/equip e2e and real browser game checks before beta.');
if(failed)process.exitCode=1;
