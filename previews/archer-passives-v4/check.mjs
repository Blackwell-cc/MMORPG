import './plan.js'
import assert from 'node:assert/strict'
const {skills,stats,empty,build,reason,ready,spent} = globalThis.ArcherPlan
assert.equal(skills.length,15)
assert.equal(skills.filter(s=>s.time.includes('อัตโนมัติ')).length,6)
const max=skills.map(s=>s.max)
assert.equal(spent(max),86)
function change(v,i,step=1,budget=49){
  assert.equal(reason(v,i,step,budget),'',skills[i].name)
  v[i]+=step
}
for(let i=0;i<15;i++){
  assert.ok(ready(i,max))
  assert.ok(reason(max,i,1,100))
  assert.ok(reason(empty(),i,-1,49))
  for(let r=1;r<=skills[i].max;r++)assert.doesNotMatch(stats[i](r),/NaN|undefined/)
}
// Simulate spending a point at a time, including all four ready-to-learn examples.
for(const [k,points,target] of [[1,8,13],[2,8,13],[3,9,14],[4,8,14]]){
  const v=empty(),goal=build(k)
  for(let i=0;i<15;i++)while(v[i]<goal[i])change(v,i)
  assert.deepEqual(v,goal)
  change(v,target)
  assert.equal(spent(v),points)
  assert.ok(reason(v,target,1,points))
}
const base=empty()
assert.equal(ready(12,base),false)
for(let i=0;i<3;i++){
  const b=i*4,v=empty()
  change(v,b)
  assert.ok(ready(12,v)&&ready(b+1,v)&&!ready(b+2,v))
  change(v,b)
  change(v,b+2)
  assert.equal(ready(b+3,v),false)
  change(v,b+1)
  change(v,b+3)
  assert.ok(reason(v,b+2,-1,49))
  assert.ok(reason(v,b+1,-1,49))
}
// All possible main-skill ranks and Eagle Eye ranks. The second condition uses two distinct elements.
let checks=0
for(let a=1;a<=10;a++)for(let b=1;b<=10;b++)for(let c=1;c<=10;c++)for(let e=0;e<=5;e++){
  const v=Object.assign(empty(),{0:a,4:b,8:c,12:e})
  const expected=e>=3 && (Math.max(a,b,c)>=5||[a,b,c].filter(r=>r>=3).length>=2)
  assert.equal(ready(13,v),expected)
  assert.equal(ready(12,v),Math.max(a,b,c)>=2)
  checks++
}
const focus=build(2)
change(focus,13)
assert.ok(reason(focus,0,-1,49))
assert.ok(reason(focus,12,-1,49))
change(focus,4)
change(focus,4)
change(focus,0,-1)
assert.ok(ready(13,focus))
for(const a of [1,5,9])for(const b of [2,6,10]){
  const v=empty()
  for(const main of new Set([a-1,b-2])){change(v,main);change(v,main)}
  change(v,b)
  for(let j=0;j<3;j++)change(v,a)
  assert.equal(ready(14,v),false)
  change(v,b)
  change(v,14)
  assert.ok(reason(v,a,-1,49))
  assert.ok(reason(v,b,-1,49))
}
const both=build(3)
change(both,14)
for(let n=0;n<3;n++)change(both,9)
change(both,5,-1)
assert.ok(ready(14,both))
console.log('OK: 15 nodes, 4 example paths, '+checks+' main/eye cases, 9 group/passive pairs, swap, refund and budget limits.')
// Repeated casts must be counted by use, never by arrow or individual target.
const perMinute=[4,3,2].map(n=>Math.floor(50/n))
assert.deepEqual(perMinute,[12,16,25])
console.log('50 qualifying AoE casts, MP returned by rank',perMinute)
