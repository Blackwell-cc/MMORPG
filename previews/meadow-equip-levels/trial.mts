import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {EQUIPMENT,HAND_RULES,allowsEquipment,type EquipmentClass} from '../../packages/shared/src/data/equipment.ts'
import {ITEM_TYPES,ITEM} from '../../packages/shared/src/data/items.ts'
import {SELL_PRICES} from '../../packages/shared/src/data/shop.ts'
import {MEADOW_BASE_DROPS as MEADOW_DROPS} from '../../packages/shared/src/data/youngleaf.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {bagRulesOf} from '../../packages/server/src/shop/shop-service.ts'
import {candidates} from '../meadow-class-drops/drops.ts'
import {minimumLevel} from './policy.ts'

const base='../../packages/client/public/art/outfit03/'
const hand='../../art/final/items-v93/png/'
const existing = [
  [ITEM.leatherCap,'สไลม์ใบไม้',base+'oak-headband.png',{maxHp:10}],
  [ITEM.travelerPants,'เห็ดปุ๊กปิ๊ก',base+'traveler-pants.png',{def:2}],
  [ITEM.travelerOutfit,'กระต่ายใบอ่อน',base+'traveler-outfit.png',{def:3,maxHp:5}],
  [ITEM.travelerShield,'ปูหินลำธาร',hand+'traveler-shield.png',{def:3,maxHp:15}],
  [ITEM.trackerShield,'ด้วงลูกโอ๊ก',hand+'tracker-shield.png',{def:5}],
  [ITEM.trackerSword,'กอบลินฝึกหัด',hand+'tracker-sword.png',{atk:7}]
] as const
const roles:EquipmentClass[]=['hunter-trainee','warrior','mage','archer']
const catalog = existing.map(([id,source,icon,stats])=>{
  const def=EQUIPMENT[id]!
  const drops=Object.values(MEADOW_DROPS).flat().filter(d=>d.itemTypeId===id)
  assert.equal(drops.length,1)
  const level=minimumLevel(def.minLevel,!!def.hand)
  return {id,name:ITEM_TYPES[id]!.name,source,icon,stats,level,old:def.minLevel,slot:def.slot,
    role:def.hand?'warrior':'all',chance:drops[0]!.chance,sell:SELL_PRICES[id]}
})
const trial=[...catalog,...candidates.map(c=>({
  id:c.item.itemTypeId,name:c.item.name,source:c.source,icon:'../meadow-class-drops/icon-'+c.icon+'.png',
  stats:c.stats,level:c.equipment.minLevel,old:c.previousLevel,slot:c.equipment.slot,role:c.roles[0],
  chance:c.drop.chance,sell:c.sell
}))]

// Run in a dedicated process with an in-memory save. Only the meadow sword is in scope.
// Replace catalog entries just for this test, restoring all defaults on exit.
const s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}})
const originalSword=HAND_RULES.sword
const saved=trial.map(({id})=>({id,item:ITEM_TYPES[id],gear:EQUIPMENT[id]}))
let seq=0,checks=0
const key=()=> 'g765-'+(++seq)
try {
  assert.equal(new Set(trial.map(d=>d.id)).size,9)
  assert.equal(minimumLevel(15,true),15)
  assert.equal(minimumLevel(10,false),10)
  Object.assign(HAND_RULES,{sword:{...originalSword,roles:['warrior']}})
  for(const c of candidates){
    Object.assign(ITEM_TYPES,{[c.item.itemTypeId]:c.item})
    Object.assign(EQUIPMENT,{[c.equipment.itemTypeId]:c.equipment})
  }
  for(const row of trial){
    const def={...EQUIPMENT[row.id]!,minLevel:row.level}
    Object.assign(EQUIPMENT,{[row.id]:def})
    assert.equal(row.level,row.role==='all'?5:10)
    readFileSync(new URL(row.icon,import.meta.url))
    const {playerId}=await s.save.loadOrCreatePlayer(key(),'Trial')
    const pick={playerId,requestId:key(),dropId:key(),itemTypeId:row.id,qty:1}
    assert.ok((await s.save.commitPickup(pick,bagRulesOf()(row.id))).ok)
    for(const role of roles)for(const level of [1,4,5,9,10,11]){
      const allowed=row.role==='all'||role===row.role
      assert.equal(allowsEquipment(def,role),allowed)
      const bag=await s.save.getInventory(playerId)
      assert.equal(bag.length,1)
      const req={role,level,dead:false,playerId}
      const result=await s.equipment.answer({...req,kind:'equip',stackId:bag[0]!.stackId,requestId:key()})
      assert.equal(result.ok,allowed&&level>=row.level,[row.name,role,level].join(' '))
      if(result.ok){
        assert.equal((await s.equipment.getEquipped(playerId))[0]!.itemTypeId,row.id)
        assert.ok((await s.equipment.answer({...req,kind:'unequip',slot:row.slot,requestId:key()})).ok)
      }
      assert.equal((await s.save.getInventory(playerId))[0]!.itemTypeId,row.id)
      checks++
    }
  }
  const file=new URL('./catalog.js',import.meta.url)
  const js='const drops = '+JSON.stringify(trial,null,2)+'\n'
  if(process.argv.includes('--write'))writeFileSync(file,js)
  else assert.equal(readFileSync(file,'utf8').replaceAll('\r',''),js)
  console.log(checks,'pickup / class / level cases OK')
} finally {
  Object.assign(HAND_RULES,{sword:originalSword})
  for(const {id,item,gear} of saved){
    if(item)Object.assign(ITEM_TYPES,{[id]:item});else Reflect.deleteProperty(ITEM_TYPES,id)
    if(gear)Object.assign(EQUIPMENT,{[id]:gear});else Reflect.deleteProperty(EQUIPMENT,id)
  }
  await s.save.close()
}
