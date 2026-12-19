// Standalone process. All catalog overrides live only for this test.
import assert from 'node:assert/strict'
import {mkdtempSync,unlinkSync,rmdirSync,existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gear,monsters,tables} from './audit.mts'
import {EQUIPMENT,HAND_RULES,type EquipmentClass} from '../../packages/shared/src/data/equipment.ts'
import {ITEM_TYPES} from '../../packages/shared/src/data/items.ts'
import {planKillDrops} from '../../packages/shared/src/rules/party.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {candidates} from '../meadow-class-drops/drops.ts'

const roles=['warrior','mage','archer'] as const
const novice='hunter-trainee'
const dir=mkdtempSync(join(tmpdir(),'upclass-meadow-'))
const db=join(dir,'fixture.sqlite')
const open=()=>createDurableServices(db,{sqlite:{checkpointWorker:false}})
let seq=0
const key=()=>'meadow-'+(++seq)
for(const c of candidates){
  Object.assign(ITEM_TYPES,{[c.item.itemTypeId]:c.item})
  Object.assign(EQUIPMENT,{[c.item.itemTypeId]:c.equipment})
}
Object.assign(HAND_RULES,{sword:{...HAND_RULES.sword,roles:['warrior']}})
for(const g of gear)Object.assign(EQUIPMENT,{[g.id]:{...EQUIPMENT[g.id],minLevel:g.level}})
async function stage(step:number){
  const s=open()
  try{
    for(const role of roles){
      const {playerId}=await s.save.loadOrCreatePlayer('fixture-'+role,role)
      async function equip(id:string,level:number,as:EquipmentClass,ok:boolean){
        const stack=(await s.save.getInventory(playerId)).find(v=>v.itemTypeId===id)!
        const response=await s.equipment.answer({playerId,kind:'equip',requestId:key(),role:as,
          level,stackId:stack.stackId,dead:false})
        assert.equal(response.ok,ok,[id,level,as].join(' '))
      }
      if(step===0)for(const {id,role:required} of gear){
        const index=tables.findIndex(t=>t.some(d=>d.itemTypeId===id))
        const table=tables[index]!
        let i=0
        const drops=planKillDrops({table,shares:[{playerId,damage:1}],partyOf:()=>undefined,
          stackCap:()=>1,rng:()=>table[i++]!.itemTypeId===id?0:.99999})
        assert.equal(drops[0]!.itemTypeId,id)
        const [item]=s.loot.spawnDrops({monsterId:monsters[index]!.typeId,x:0,y:0,topDamagePlayerId:playerId,drops,now:1000})
        const pickup={requestId:key(),playerId,playerX:0,playerY:0,dropId:item!.dropId,now:1100}
        assert.ok((await s.loot.pickup(pickup)).ok)
        assert.ok((await s.loot.pickup(pickup)).ok)
        if(required==='all'){
          await equip(id,4,novice,false)
          await equip(id,5,novice,true)
        }else await equip(id,10,novice,false)
      }
      if(step===1)for(const g of gear.filter(g=>g.role!=='all')){
        await equip(g.id,9,role,false)
        await equip(g.id,10,role,g.role===role)
      }
      const bag=await s.save.getInventory(playerId)
      const worn=await s.equipment.getEquipped(playerId)
      const expected=new Map<string,string>()
      for(const g of gear)if(g.role==='all'||(step>0&&g.role===role))expected.set(EQUIPMENT[g.id]!.slot,g.id)
      assert.deepEqual(worn.map(v=>v.itemTypeId).sort(),[...expected.values()].sort())
      assert.deepEqual([...bag,...worn].map(v=>v.itemTypeId).sort(),gear.map(g=>g.id).sort())
    }
  }finally{await s.save.close()}
}
try{
  for(const step of [0,1,2])await stage(step)
  console.log('3 saves × 9 drops, retry pickups, level and role gates, 2 reopens OK')
}finally{
  for(const suffix of ['','-shm','-wal'])if(existsSync(db+suffix))unlinkSync(db+suffix)
  rmdirSync(dir)
}
