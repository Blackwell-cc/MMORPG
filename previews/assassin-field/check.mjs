import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt} from './room.mjs'
import {range,ground,beats} from './motion.mjs'

function engaged(){
 const s=new Hunt()
 s.input({op:'nearest'})
 for(let i=0;i<500&&!s.cast;i++)s.advance(10)
 assert.ok(s.cast)
 assert.ok(ground(s.hero,s.living(s.lock).state)<=range)
 return s
}
test('24 meadow spawns, all six species reachable and fight back',()=>{
 const actors=new Hunt().mobs
 assert.equal(actors.size,24)
 const types=new Set()
 for(const m of actors.values()){
  const s=new Hunt()
  if(ground(s.hero,m.state)>1100)continue
  types.add(m.def.typeId)
  s.input({op:'lock',id:m.id+'@1'})
  for(let i=0;i<160&&!s.kills;i++)s.advance(100)
  assert.equal(s.kills,1,m.id)
  assert.ok(s.hero.hp<100)
  assert.equal(s.lock,null)
  const hits=s.hits
  s.advance(1000)
  assert.equal(s.hits,hits)
 }
 assert.equal(types.size,6)
})
test('every accent scores once, no click spam or client damage',()=>{
 const s=engaged(),start=s.cast.start
 for(const [i,beat] of beats.entries()){
  s.advance(start+beat-s.time-1)
  s.input({op:'lock',id:s.lock})
  s.input({op:'hit',id:s.lock,damage:9999})
  assert.equal(s.hits,i)
  s.advance(1)
  assert.equal(s.hits,i+1)
 }
 assert.deepEqual(s.pops.filter(p=>!p.player).map(p=>p.index),[0,1,2])
})
test('a monster leaving range after cut one is not hit remotely',()=>{
 const s=engaged()
 s.advance(200)
 const m=s.living(s.lock)
 m.state.x-=260
 s.advance(430)
 assert.equal(s.hits,1)
})
test('movement, unequip, dash and clear cancel follow-up hits',()=>{
 for(const command of [{op:'dir',x:1,y:0},{op:'gear',slot:'right',value:'none'},
   {op:'gear',slot:'left',value:'none'},{op:'dash'},{op:'clear'}]){
  const s=engaged()
  s.advance(185)
  s.input(command)
  assert.ok(!s.cast&&!s.lock)
  s.advance(860)
  assert.equal(s.hits,1)
 }
})
test('outfit swap keeps combo, stale spawn cannot retarget',()=>{
 const s=engaged()
 s.input({op:'gear',slot:'body',value:'armor'})
 s.advance(565)
 assert.equal(s.hits,3)
 const old=s.lock
 s.living(old).spawnSeq++
 s.advance(500)
 s.input({op:'lock',id:old})
 assert.ok(!s.lock)
})
