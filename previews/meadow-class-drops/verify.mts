import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {CLASS_MIN} from '../meadow-equip-levels/policy.ts'
import {candidates} from './drops.ts'
import {rollDrops} from '../../packages/shared/src/rules/combat.ts'
import {EQUIPMENT, activeEquipment, type EquipmentClass} from '../../packages/shared/src/data/equipment.ts'
import {ITEM_TYPES, ITEM} from '../../packages/shared/src/data/items.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {bagRulesOf} from '../../packages/server/src/shop/shop-service.ts'

// Register the candidate records only in this isolated test process. No player saves.
const s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}})
let seq=0
const request=()=> 'g762-'+(++seq)
try {
  const {playerId}=await s.save.loadOrCreatePlayer("fitting","Tester")
  const roles:EquipmentClass[]=['hunter-trainee','warrior','mage','archer']
  for(const row of candidates) {
    const {item,equipment,table,drop}=row
    const id=item.itemTypeId
    const role = row.icon==='bow'?'archer':'mage'
    assert.deepEqual(row.roles,[role])
    assert.equal(equipment.slot,row.icon==='staff'?'right-hand':'left-hand')
    assert.ok(!ITEM_TYPES[id]&&!EQUIPMENT[id])
    Object.assign(ITEM_TYPES,{[id]:item})
    Object.assign(EQUIPMENT,{[id]:equipment})
    const ring=table.find(r=>r.pool==='mapRare')!
    assert.equal(ring.chance,.0005)
    const draw=(hits:string[])=>{
      let i=0
      return rollDrops(table,()=>hits.includes(table[i++]!.itemTypeId)?0:.9999)
    }
    assert.equal(draw([id,ring.itemTypeId])[0]?.itemTypeId,ITEM.amberRing)
    assert.deepEqual(draw([]),[])
    const loot=draw([id])
    assert.deepEqual(loot,[{itemTypeId:id,qty:1}])
    // Exact probability over every hit/miss combination through the game's resolver.
    let p=0
    for(let mask=0;mask<2**table.length;mask++){
      let mass=1
      const hits=table.filter((r,j)=>{
        const yes=!!(mask & 2**j)
        mass*=yes?r.chance:1-r.chance
        return yes
      })
      if(draw(hits.map(d=>d.itemTypeId))[0]?.itemTypeId===id)p+=mass
    }
    assert.ok(Math.abs(row.probability-p)<1e-12 && p<=drop.chance)
    const pick={playerId,requestId:request(),dropId:request(),...loot[0]!}
    const rules=bagRulesOf()(id)
    assert.equal(rules.maxStackQty,1)
    assert.ok((await s.save.commitPickup(pick,rules)).ok)
    assert.ok((await s.save.commitPickup(pick,rules)).ok)
    const bag=(await s.save.getInventory(playerId)).filter(v=>v.itemTypeId===id)
    assert.equal(bag.length,1)
    const stackId=bag[0]!.stackId
    const equip=(role:EquipmentClass,level=equipment.minLevel)=>s.equipment.answer({
      playerId,requestId:request(),kind:'equip',role,stackId,level,dead:false})
    for(const other of roles)if(role!==other){
      assert.equal(activeEquipment(equipment.slot,id,other),false)
      assert.equal((await equip(other)).ok,false)
    }
    if(equipment.minLevel>1)assert.equal((await equip(role,equipment.minLevel-1)).ok,false)
    assert.ok((await equip(role)).ok)
    assert.ok(activeEquipment(equipment.slot,id,role))
    const worn=await s.equipment.getEquipped(playerId)
    assert.ok(worn.some(v=>v.slot===equipment.slot && v.itemTypeId===id))
    if(role==='archer') {
      assert.ok((await s.equipment.answer({playerId,requestId:request(),kind:'unequip',slot:equipment.slot,role,level:CLASS_MIN,dead:false})).ok)
    }
    console.log(id,role,equipment.slot,(p*100).toFixed(4)+'%')
  }
  assert.equal((await s.equipment.getEquipped(playerId)).length,2)
  for(const slot of ['right-hand','left-hand'] as const){
    assert.ok((await s.equipment.answer({playerId,requestId:request(),kind:'unequip',slot,role:'mage',level:CLASS_MIN,dead:false})).ok)
    assert.equal((await s.equipment.getEquipped(playerId)).length,slot==='right-hand'?1:0)
  }
  assert.equal((await s.save.getInventory(playerId)).length,3)
  const file=new URL('./catalog.js',import.meta.url)
  const js='const catalog = '+JSON.stringify(candidates.map(({table,...data})=>data),null,2)+'\n'
  if(process.argv.includes('--write'))writeFileSync(file,js)
  else assert.equal(readFileSync(file,'utf8').replaceAll('\r',''),js)
} finally { await s.save.close() }
