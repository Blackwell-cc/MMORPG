import {MEADOW_BASE_DROPS} from '../../packages/shared/src/data/youngleaf.ts'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {FIELD_MONSTER_TYPE_IDS,MONSTER_TYPES,type DropChance} from '../../packages/shared/src/data/slime.ts'
import {ITEM} from '../../packages/shared/src/data/items.ts'
import {EXP_TO_NEXT} from '../../packages/shared/src/data/progression.ts'
import {planKillDrops,splitKillExp} from '../../packages/shared/src/rules/party.ts'
import {candidates} from '../meadow-class-drops/drops.ts'

const catalog=readFileSync(new URL('../meadow-equip-levels/catalog.js',import.meta.url),'utf8')
export const gear: {id:string,role:string,level:number,chance:number}[]=JSON.parse(catalog.replace(/^const drops = /,''))
export const monsters=FIELD_MONSTER_TYPE_IDS.map(k=>MONSTER_TYPES[k]!)
assert.deepEqual(monsters.map(m=>m.codexKey),['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'])
const partyOf=()=>undefined
const shares=[{playerId:'solo',damage:1}]
export const tables=monsters.map(m=>candidates.find(c=>c.monster===m.codexKey)?.table??MEADOW_BASE_DROPS[m.codexKey!]!)
const exp=monsters.map(m=>splitKillExp(m.exp,shares,partyOf,'solo')[0]!.exp)
assert.ok(exp.every(x=>x>0))
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10)

// Integrate all pass/fail combinations through the same single-winner roll used by the server.
function weights(table:readonly DropChance[]){
  const prob:Record<string,number>={}
  assert.ok(table.length<=12)
  for(let mask=0;mask<2**table.length;mask++){
    let mass=1,i=0
    const drops=planKillDrops({table,shares,partyOf,stackCap:()=>1,rng(){
      const p=table[i]!.chance,hit=!!(mask & (1<<i++))
      assert.ok(p>0&&p<1)
      mass*=hit?p:1-p
      return hit?0:p
    }})
    assert.equal(i,table.length)
    assert.ok(drops.length<=1)
    const id=drops[0]?.itemTypeId??'none'
    prob[id]=(prob[id]??0)+mass
  }
  close(Object.values(prob).reduce((a,b)=>a+b),1)
  close(prob[ITEM.amberRing]!,0.0005)
  return gear.map(g=>prob[g.id]??0)
}
const current=monsters.map(m=>weights(MEADOW_BASE_DROPS[m.codexKey!]!)),approved=tables.map(weights)
assert.equal(current.flat().filter(Boolean).length,6)
assert.equal(approved.flat().filter(Boolean).length,9)
for(const [j,item] of gear.entries()){
  const sources=tables.flat().filter(d=>d.itemTypeId===item.id)
  assert.equal(sources.length,1)
  assert.equal(sources[0]!.chance,item.chance)
  assert.equal(item.level,item.role==='all'?5:10)
  assert.ok(approved.some(row=>row[j]!>0))
}
function route(mixed:boolean){
  const counts=exp.map(()=>0),out=[]
  let earned=0,target=0,n=0
  for(let lv=2;lv<=10;lv++){
    target+=EXP_TO_NEXT[lv-2]!
    while(earned<target){
      const j=mixed?n%6:[0,1,2,2,3,3,4,5,5][lv-2]!
      earned+=exp[j]!
      counts[j]=counts[j]!+1
      n++
    }
    if(lv===5||lv===10)out.push({lv,target,earned,counts:[...counts]})
  }
  return out
}
const paths=[route(false),route(true)]
const data={names:monsters.map(m=>m.name),exp,current,approved,paths}
const content='const meadow = '+JSON.stringify(data,null,2)+'\n'
const file=new URL('./results.js',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(file,content)
else assert.equal(readFileSync(file,'utf8').replaceAll('\r',''),content)
for(const [i,path] of paths.entries())for(const {lv,counts,earned} of path){
  const chance=(filter:(id:string)=>boolean)=>100*(1-approved.reduce((p,row,k)=>
    p*(1-row.reduce((s,v,j)=>s+(filter(gear[j]!.id)?v:0),0))**counts[k]!,1))
  console.log(i,lv,counts,earned,'any / clothing / sword / staff / bow / any weapon',
    [chance(()=>true),chance(id=>gear.some(g=>g.id===id&&g.role==='all')),
    ...['sword','staff','bow'].map(k=>chance(id=>id.endsWith(k))),chance(id=>id.startsWith('weapon.'))].map(v=>v.toFixed(3)))
}

// Separate what-if only. No edits to either catalog or to the default dashboard.
const staff=candidates.find(c=>c.icon==='staff')!
const crab=monsters.findIndex(m=>m.codexKey==='pebble-crab')
const alt=weights([...tables[crab]!,{...staff.drop,chance:.006}])
const staffIndex=gear.findIndex(g=>g.id===staff.item.itemTypeId)
const shieldIndex=gear.findIndex(g=>g.id===ITEM.travelerShield)
for(const path of paths){
  const {counts}=path[1]!
  for(const j of [staffIndex,shieldIndex]){
    const p=1-approved.reduce((acc,row,i)=>acc*(1-(i===crab?alt:row)[j]!)**counts[i]!,1)
    console.log('Optional crab source',gear[j]!.id,(alt[j]!*100).toFixed(4),(p*100).toFixed(2))
  }
}
