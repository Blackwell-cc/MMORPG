// Trial only. Import the same final distribution as the review page and exercise all intervals.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ITEM_TYPES} from '../../packages/shared/src/data/items.ts'
import {FIELD_MONSTER_TYPE_IDS} from '../../packages/shared/src/data/slime.ts'
import {createDurableServices} from '../../packages/server/src/persistence/index.ts'
import {candidates} from '../meadow-class-drops/drops.ts'

const {policies:{paired}}=JSON.parse(readFileSync(new URL('../meadow-drop-balance/results.js',import.meta.url),'utf8')
  .replace(/^const review = /,'')) as {policies:{paired:Record<string,number>[]}}
const s=createDurableServices(':memory:',{sqlite:{checkpointWorker:false}})
const seen=new Set<string>()
let count=0,empty=0
try{
  for(const c of candidates){
    assert.ok(!ITEM_TYPES[c.item.itemTypeId])
    Object.assign(ITEM_TYPES,{[c.item.itemTypeId]:c.item})
  }
  for(const [i,weights] of paired.entries()){
    const {playerId}=await s.save.loadOrCreatePlayer('g769-'+i,'Trial')
    const pick=(u:number)=>{
      let upper=0
      for(const [id,p] of Object.entries(weights)){
        upper+=p
        if(u<upper)return id==='none'?undefined:id
      }
      throw Error('probability gap')
    }
    let lo=0
    for(const [key,p] of Object.entries(weights)){
      assert.ok(p>=0&&p<=1)
      if(!p)continue
      const id=pick(lo+p/2)
      lo+=p
      if(key==='none'){
        assert.equal(id,undefined)
        empty++
        continue
      }
      assert.equal(id,key)
      const [item]=s.loot.spawnDrops({monsterId:FIELD_MONSTER_TYPE_IDS[i]!,x:0,y:0,topDamagePlayerId:playerId,
        drops:[{itemTypeId:key,qty:1,ownerId:playerId}],now:1000})
      assert.equal(item!.itemTypeId,key)
      const req={playerId,playerX:0,playerY:0,dropId:item!.dropId,requestId:'trial-'+count,now:1100}
      assert.ok((await s.loot.pickup(req)).ok)
      assert.ok((await s.loot.pickup(req)).ok)
      seen.add(key)
      count++
    }
    assert.ok(Math.abs(1-lo)<1e-10)
    const bag=await s.save.getInventory(playerId)
    assert.deepEqual(bag.map(r=>r.itemTypeId).sort(),Object.keys(weights).filter(id=>id!=='none'&&weights[id]!>0).sort())
    assert.ok(bag.every(r=>r.qty===1))
  }
  assert.deepEqual([count,empty,seen.size],[66,6,36])
  console.log('66 monster/item combinations, 6 empty outcomes, 36 IDs. SQLite pickup retries OK')
}finally{
  for(const c of candidates)Reflect.deleteProperty(ITEM_TYPES,c.item.itemTypeId)
  await s.save.close()
}
