import test from 'node:test'
import assert from 'node:assert/strict'
import {rootGroup,rootBeat,rootStats,scaleRank,collectScales,vineStats,bindVine,cataclysmStats,cataclysmBeat,bloodPercent,bloodRank,ignite,eruption,flareStats,flareFracture,sweep,shatter,skyStats,fan,stacks,mark,stats,penetration,adjusted,trialRank} from './rules.mjs'
const mob=(id,x,y)=>({id,spawnSeq:1,state:{x,y},def:{bodyRadius:16},alive:true,shieldedFrom:()=>false})
const flight=()=>({pierced:new Set(),ray:{x:0,y:0,length:760,dx:1,dy:0}})
test('board rank endpoints and curve',()=>{
  assert.deepEqual(stats(1),{main:180,side:30,limit:5,mp:13})
  assert.deepEqual(stats(10),{main:315,side:75,limit:7,mp:19})
  assert.equal(stats(5).limit,6)
})
test('two wings, corridor priority, no duplicate, wall and death checks',()=>{
  const f=flight(),a=mob(1,125,0),b=mob(2,135,10)
  const mobs=[a,b,mob(3,132,-104),mob(4,132,109),mob(5,181,2),mob(6,140,90),mob(7,123,77),mob(8,144,95)]
  mobs[6].alive=false;mobs[7].shieldedFrom=()=>true
  const rows=[],go=direct=>fan(f,direct,mobs,1,(_,p)=>p.y!==90,(m,i,p)=>rows.push([m.id,i,p]))
  go([{m:a},{m:b}]);go([{m:mobs[4]}])
  assert.deepEqual(rows,[[1,0,180],[2,1,180],[3,2,30],[4,3,30],[5,4,180]])
})
test('pierce cap includes wings and is shared between sweeps',()=>{
  for(const level of [1,5,10]){
    const f=flight(),hits=[]
    for(let i=0;i<12;i++)fan(f,[{m:mob(i,40*i,0)}],[],level,()=>true,m=>hits.push(m.id))
    assert.equal(hits.length,stats(level).limit)
  }
})
test('fractures refresh, saturate, expire, and never cross spawns or owners',()=>{
  const a={},b={},m=mob('m',0,0)
  assert.equal(mark(a,m,0).count,1)
  assert.equal(stacks(b,m,1),0)
  assert.equal(mark(a,m,4999).count,2)
  assert.equal(mark(a,m,5010).count,3)
  assert.equal(mark(a,m,7020).count,3)
  assert.equal(stacks(a,m,12019),3)
  assert.equal(stacks(a,m,12020),0)
  assert.equal(mark(a,m,15000).count,1)
  m.spawnSeq++
  assert.equal(stacks(a,m,15001),0)
})

test('penetration scales by rank, resets each shot and caps after three passes',()=>{
  for(let rank=0;rank<=5;rank++){
    assert.ok(trialRank(rank))
    const ray=flight()
    for(let i=0;i<7;i++){
      const hit=penetration(ray,rank)
      assert.equal(hit.order,i+1)
      assert.equal(adjusted(100,hit.pct),100+rank*2*Math.min(3,i))
    }
    assert.equal(penetration(flight(),rank).pct,0)
  }
  for(const bad of [null,undefined,5.5,'5',-1,6,{},NaN])assert.equal(trialRank(bad),false)
})
test('a wing cannot advance the shaft or receive a penetration bonus',()=>{
  const f=flight(),a=mob('a',100,0),b=mob('b',230,0),c=mob('c',100,100)
  const result=[]
  for(const m of [a,b])fan(f,[{m}],[a,b,c],5,()=>true,(victim,index,pct,wing)=>{
    result.push([victim.id,wing?null:penetration(f,5).pct])
  })
  assert.deepEqual(result,[['a',0],['c',null],['b',10]])
})

test('sky shot uses the board curve, shares penetration across ticks and cannot hit twice',()=>{
  assert.deepEqual(skyStats(1),{main:420,burst:90,targets:8,mp:30})
  assert.deepEqual(skyStats(5),{main:620,burst:150,targets:10,mp:38})
  const a={},f=flight(),mobs=Array.from({length:12},(_,i)=>({m:mob(i,i*55,0)})),hits=[]
  const take=(m,i,p,b,r)=>hits.push([i,p,b,r.pct])
  sweep(a,f,mobs.slice(0,2),5,5,100,take)
  sweep(a,f,mobs,5,5,110,take)
  assert.equal(hits.length,10)
  assert.deepEqual(hits[0],[0,620,0,0])
  assert.deepEqual(hits[9],[9,620,0,30])
})
test('only the shooter can detonate a live triple mark and only once on a confirmed hit',()=>{
  const a={},b={},m=mob('a',1,0),other=mob('b',2,0)
  for(let i=0;i<3;i++){mark(a,m,0);mark(b,m,0)}
  mark(a,other,0);mark(a,other,1)
  const result=[]
  sweep(a,flight(),[{m},{m:other}],5,5,200,(target,i,p,bonus)=>{
    result.push([p,bonus])
    if(bonus)assert.ok(shatter(a,target,200))
  })
  assert.deepEqual(result,[[770,150],[620,0]])
  assert.equal(shatter(a,m,201),false)
  assert.equal(stacks(a,other,201),2)
  assert.equal(stacks(b,m,201),3)
  assert.equal(shatter(b,m,5000),false)
  m.spawnSeq++
  assert.equal(shatter(b,m,300),false)
})

test('flare endpoints and single cast target budget',()=>{
  assert.deepEqual(flareStats(1),{first:145,second:65,targets:5,mp:15,radius:164,delay:450})
  assert.deepEqual(flareStats(10),{first:235,second:110,targets:6,mp:21,radius:164,delay:450})
  const group=Array.from({length:8},(_,i)=>mob('m'+i,i*12,0))
  const f=ignite(group[3],10,50),hits=[]
  const strike=(m,i,dmg)=>hits.push([m.id,i,dmg])
  eruption(f,1,group,()=>true,strike)
  assert.equal(hits.length,6)
  assert.deepEqual(hits[0],['m3',0,235])
  group[3].alive=false
  eruption(f,2,group,()=>true,strike)
  eruption(f,2,group,()=>true,strike)
  assert.equal(hits.length,11)
  assert.equal(new Set(hits.map(h=>h[0])).size,6)
  assert.equal(new Set(hits.map(h=>h[1])).size,11)
  assert.ok(hits.slice(6).every(h=>h[2]===110))
})
test('flare stays on ground, rechecks range, cover, death, respawn and newcomers',()=>{
  const lock=mob('a',10,0),moving=mob('b',12,0),stay=mob('c',20,0)
  const revive=mob('d',58,0),late=mob('e',175,0),wall=mob('f',33,0)
  const mobs=[wall,revive,late,lock,stay,moving],f=ignite(lock,1,0),owner={},hits=[]
  function strike(m,i,dmg){
    hits.push([m.id,dmg,flareFracture(f,owner,m,i<5?0:450)?.count])
  }
  eruption(f,1,mobs,m=>m!==wall,strike)
  assert.equal(hits.length,4)
  lock.alive=false; lock.state.x=999
  moving.state.x=175; revive.spawnSeq++; late.state.x=174
  eruption(f,2,mobs,m=>m!==wall,strike)
  assert.deepEqual(hits.slice(4),[['c',65,undefined],['e',65,1]])
  assert.equal(stacks(owner,stay,451),1)
  assert.equal(stacks(owner,revive,451),0)
  assert.equal(stacks(owner,stay,5000),0)
  assert.equal(stacks(owner,late,5000),1)
})

test('Blood requires both prerequisites and checks caster brand before each fire hit',()=>{
  assert.equal(bloodRank(4,5),0)
  assert.equal(bloodRank(10,4),0)
  assert.equal(bloodRank(5,5),5)
  assert.equal(bloodRank(5,5,0),0)
  const brand={spawn:2,until:3000}
  for(const rank of [0,1,2,3,4,5]){
    assert.equal(bloodPercent(rank,'fire',undefined,2,0),0)
    assert.equal(bloodPercent(rank,'fire',brand,2,450),rank*4)
    assert.equal(bloodPercent(rank,'fire',brand,2,3000),0)
    assert.equal(bloodPercent(rank,'fire',brand,3,2500),0)
    assert.equal(bloodPercent(rank,'wind',brand,2,500),0)
  }
  for(const rank of [6,-1,2.2,'5',NaN]){
    assert.equal(bloodPercent(rank,'fire',brand,2,100),0)
  }
})

test('Cataclysm grows by the board curve, only the closing hit can detonate three stacks',()=>{
  assert.deepEqual(cataclysmStats(1),{volley:100,final:180,burst:90,targets:8,mp:35})
  assert.deepEqual(cataclysmStats(5),{volley:150,final:280,burst:150,targets:10,mp:43})
  for(let index=0;index<3;index++){
    assert.deepEqual(cataclysmBeat(5,index,3),{percent:150,burst:0})
  }
  assert.deepEqual(cataclysmBeat(5,3,2),{percent:280,burst:0})
  assert.deepEqual(cataclysmBeat(5,3,3),{percent:430,burst:150})
  const owner={},m=mob('a',0,0)
  for(let i=0;i<3;i++)mark(owner,m,0)
  assert.equal(cataclysmBeat(5,3,stacks(owner,m,5000)).burst,0)
})

test('Vine follows the approved damage, slow, group and MP curves',()=>{
  assert.deepEqual(vineStats(1),{damage:140,slow:20,targets:4,mp:14})
  assert.deepEqual(vineStats(5),{damage:180,slow:29,targets:5,mp:17})
  assert.deepEqual(vineStats(10),{damage:230,slow:40,targets:6,mp:20})
})
test('Vine pulls to a safe distance, respecting a blocked path and boss immunity',()=>{
  const origin={x:15,y:30},world={}
  const victim={state:{x:215,y:30},def:{bodyRadius:22},
    vineSlow(until,pct){assert.equal(until,3050);assert.equal(pct,40)},
    knockBack(map,from,distance,ms,start){
      assert.equal(map,world)
      assert.deepEqual(from,{x:415,y:30})
      assert.deepEqual([distance,ms,start],[148,335,1050])
      return {x:165,y:30}
    }}
  assert.equal(bindVine(victim,origin,world,1050,10).pulled,50)
  victim.knockBack=()=>assert.fail('unexpected pull')
  victim.def.boss=true
  assert.equal(bindVine(victim,origin,world,1050,10).pulled,0)
  victim.def.boss=false
  victim.state=origin
  assert.equal(bindVine(victim,origin,world,1050,10).pulled,0)
})

// Individual contacts and cast state mirror the field room, without a client.
function scaleTrial(hp=80,mp=4){
  const rt={state:{hp,maxHp:200,archerTrial:true},growth:{mp,maxMp:120}}
  const hit=(cast,id,now=1000,rank=5)=>collectScales(rt,cast,id,{x:10,y:20},now,rank,
    ({growth:g},amount)=>{g.mp=Math.min(g.maxMp,g.mp+amount)})
  return {rt,hit}
}
test('Scales needs both prerequisites and a valid trial rank',()=>{
  assert.equal(scaleRank(5,5),5)
  for(const args of [[4,5],[5,4],[10,5,5.5],[10,5,6],[10,5,0]])assert.equal(scaleRank(...args),0)
})
test('Scales counts unique monsters in one cast and restores only once per five seconds',()=>{
  const {rt,hit}=scaleTrial()
  const cast={}
  for(const id of ['a','a','b'])assert.equal(hit(cast,id),undefined)
  assert.equal(hit({},'c'),undefined)
  const gain=hit(cast,'c')
  assert.deepEqual([gain.hp,gain.mp,gain.ready],[6,5,6000])
  for(const id of ['d','e','f'])assert.equal(hit(cast,id,6000),undefined)
  const next={}
  for(const id of ['a','b','c'])assert.equal(hit(next,id,5999),undefined)
  assert.deepEqual([rt.state.hp,rt.growth.mp],[86,9])
  const ready={}
  for(const id of ['a','b','c'])hit(ready,id,6000)
  assert.deepEqual([rt.state.hp,rt.growth.mp],[92,14])
})
test('Scales pays the chosen rank, clamps to each cap and cannot revive',()=>{
  for(let rank=1;rank<=5;rank++){
    const {rt,hit}=scaleTrial()
    const cast={}
    for(const id of [1,2,3])hit(cast,id,1000,rank)
    assert.deepEqual([rt.state.hp,rt.growth.mp],[81+rank,4+rank])
  }
  for(const [hp,mp,expected] of [[0,19,[0,19]],[200,0,[200,5]],[199,119,[200,120]],[80,120,[86,120]]]){
    const {rt,hit}=scaleTrial(hp,mp),cast={}
    for(const id of [1,2,3])hit(cast,id)
    assert.deepEqual([rt.state.hp,rt.growth.mp],expected)
  }
})

test('Grove holds the locked centre, checks sight, picks nearest neighbours and caps count',()=>{
  const source={x:0,y:0}
  const pool=Array.from({length:14},(_,i)=>({id:String(i),alive:true,spawnSeq:i,state:{x:i*10,y:0},shieldedFrom:()=>false}))
  pool[4].alive=false
  pool[7].shieldedFrom=()=>true
  const seen=(a,b)=>b.x!==60
  const group=rootGroup(pool,source,'5',100,370,10,seen)
  assert.deepEqual(group.origin,{x:50,y:0})
  assert.equal(group.targets.length,10)
  assert.deepEqual(group.targets[0],{id:'5',spawn:5})
  assert.ok(group.targets.every(t=>!['4','6','7'].includes(t.id)))
  assert.equal(rootGroup(pool,source,'13',100,15,10,seen).targets.length,2)
  assert.equal(rootGroup(pool,source,'5',100,370,10,()=>false),undefined)
})
test('Roots scale by rank, never hit a replacement, and only wave four gets a full fracture bonus',()=>{
  assert.deepEqual(rootStats(1),{pct:95,burst:90,hold:1500,shield:8,targets:8,mp:32})
  const stats=rootStats(5)
  assert.deepEqual(stats,{pct:135,burst:150,hold:2500,shield:16,targets:10,mp:40})
  const owner={sessionId:'A',state:{}},m={alive:true,spawnSeq:8,shieldedFrom:()=>false}
  for(let i=0;i<3;i++)mark(owner,m,100)
  const beat=i=>rootBeat(owner,m,8,200+i*650,i,stats)
  assert.deepEqual([0,1,2,3].map(i=>beat(i).pct),[135,135,135,285])
  assert.equal(rootBeat({},m,8,200,3,stats).burst,0)
  assert.equal(rootBeat(owner,m,8,5200,3,stats).burst,0)
  assert.equal(shatter(owner,m,2150),true)
  assert.equal(beat(3).burst,0)
  m.alive=false
  assert.equal(beat(3),undefined)
  m.alive=true;m.spawnSeq++
  assert.equal(beat(3),undefined)
})

import {sharedRanks,legacyStats,legacyHit,unseal,unsealed} from './rules.mjs'
test('each shared passive needs its own Archer prerequisite, seal needs any elemental passive',()=>{
  const all=[5,5,5],none=[4,0,4]
  assert.deepEqual(sharedRanks(null,all,all,all),{eye:5,pierce:5,seal:5})
  assert.deepEqual(sharedRanks({eye:4},all,all,none),{eye:4,pierce:0,seal:0})
  assert.deepEqual(sharedRanks(null,[4,5,5],all,[0,5,0]),{eye:0,pierce:0,seal:5})
  assert.deepEqual(sharedRanks(null,[5,0,4],all,all),{eye:5,pierce:0,seal:0})
  assert.deepEqual(sharedRanks(null,all,none,none),{eye:0,pierce:0,seal:0})
})
test('critical power uses pre-hit fractures on the same spawn and shooter only',()=>{
  const rt={},m=mob('slime',0,0),ranks={eye:5,pierce:5}
  mark(rt,m,0);mark(rt,m,20)
  assert.equal(legacyStats(rt,m,30,ranks).critPower,0)
  mark(rt,m,50)
  assert.deepEqual(legacyStats(rt,m,60,ranks),{crit:.05,critPower:.15,pen:0,atk:1})
  assert.equal(legacyStats({},m,70,ranks).critPower,0)
  assert.equal(legacyStats(rt,m,5050,ranks).critPower,0)
  m.spawnSeq++
  assert.equal(legacyStats(rt,m,80,ranks).critPower,0)
})
test('fourth accepted set adds one fracture and a four second personal armor window',()=>{
  const rt={},m=mob('slime',0,0),ranks={eye:5,pierce:5}
  for(let i=1;i<=4;i++){
    const hit={damage:25,huntMark:{count:i,bonusPct:i===4?100:0}}
    legacyHit(rt,m,i,hit,{},false,5,0)
    assert.equal(stacks(rt,m,i),i===4?1:0)
  }
  assert.equal(legacyStats(rt,m,4003,ranks).pen,15)
  assert.equal(legacyStats({},m,4003,ranks).pen,0)
  assert.equal(legacyStats(rt,m,4004,ranks).pen,0)
})
test('seal counts successful normal shots once per cast, respects expiry, does not mark a corpse',()=>{
  assert.deepEqual(unseal(1,1),{atk:8,speed:5,shots:0,until:8001})
  assert.equal(unseal(6,0),undefined)
  const rt={drakeSeal:unseal(5,0)},m=mob('slime',0,0)
  const land=(at,cast={},flags={},basic=true)=>legacyHit(rt,m,at,{damage:25,...flags},cast,basic,5,0)
  assert.deepEqual(rt.drakeSeal,{atk:20,speed:15,shots:0,until:12000})
  const cast={}
  land(1,cast);land(2,cast);land(3,{}, {dodged:true});land(4,{},{},false);land(5,{},{damage:0})
  assert.equal(rt.drakeSeal.shots,1)
  land(6);land(7)
  assert.equal(stacks(rt,m,8),1)
  land(8);land(9);land(10,{}, {killed:true})
  assert.equal(stacks(rt,m,10),1)
  assert.equal(legacyStats(rt,m,11999,{eye:0,pierce:0}).atk,1.2)
  land(12000)
  assert.equal(unsealed(rt,12000),undefined)
  assert.equal(rt.drakeSeal.shots,0)
})
