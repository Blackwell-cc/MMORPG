import {cave} from './cave.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {geometry as g} from '../../packages/client/src/ui/atlas-geometry.ts'
import {MAX_LEVEL} from '../../packages/shared/src/data/progression.ts'

const file = f => new URL(f, import.meta.url)
const read = f => fs.readFileSync(file(f), 'utf8')
// Zone, label centre, optional inclusive range and target equipment levels.
const pins = {
  town:['c',819,469], meadow:['ne',831,341], 'crystal-cavern':['e',1042,348,10,17,10,15],
  hollowwood:['n',620,349], 'forest-stairs':['nw',596,466], watchtower:['w',599,568],
  'caravan-camp':['sw',810,594], 'windmill-bluff':['s',1033,575], 'amber-root':['se',1045,468],
  'pollen-bells':['w-05',394,484,35,44,40], 'wind-rise':['w-03',399,353,36,42,40],
  'sun-ruins':['w-02',380,219,42,52,45,50], wildwood:['w-01',158,281,50,62,55,60],
  'moon-mirror':['w-07',380,594,38,46,40,45], 'bell-pines':['n-05',838,201,36,43,40],
  'plum-ridge':['n-04',583,160,40,49,45], 'jadecrag-valley':['n-06',1110,182,43,53,45,50],
  'thunder-plateau':['s-02',550,688,39,48,40,45], 'embercliff-flats':['s-01',310,737,47,58,50,55],
  'ironwhorl-quarry':['s-03',818,716,36,44,40], 'spirit-wreck':['s-04',1080,687,39,47,40,45],
  'frostglass-basin':['e-05',1286,592,42,51,45,50], 'shadowveil-pavilion':['e-03',1279,458,45,57,50,55],
  'winterstorm-pass':['e-01',1310,284,55,68,60,65], 'whitecrown-glacier':['n-03',1373,108,60,75,65,70,75]
}
const rows = JSON.parse(read('base.json')).map(r => {
  const [zone,x,y,min,high,...gear] = pins[r.id.slice(0,-3)]
  const ring = zone.includes('-') ? 2 : zone === 'c' ? 0 : 1
  const plan = min ? [min,high] : r.levels
  return {...r,zone,x,y,ring,plan,gear}
})
const byId = Object.fromEntries(rows.map(r=>[r.id,r]))
const outer = rows.filter(r=>r.ring===2)
const max = Math.max(...rows.filter(r=>r.ring===1).map(r=>r.levels[1]))
assert.equal(outer.length,16)
assert.equal(rows.length,25)
assert.equal(new Set(rows.map(r=>r.zone)).size,25)
assert.equal(max,42)
assert.equal(MAX_LEVEL,49) // existing player cap, independent of the proposed monster range
assert.deepEqual(byId['crystal-cavern-01'].plan,byId['hollowwood-01'].levels)
for(let level=35;level<=75;level++)assert.ok(outer.some(r=>r.plan[0]<=level && r.plan[1]>=level))
for(const r of rows.filter(r=>r.gear.length))assert.ok(r.gear.every(l=>l%5===0 && l>=r.plan[0] && l<=r.plan[1]))
let count=0, gates=0
for(const r of outer){
  assert.ok(r.plan[0]>=35 && r.plan[1]<=75 && r.gear.length)
  for(const id of r.exits){
    const n=byId[id]
    assert.ok(n.exits.includes(r.id))
    if(n.ring===2){
      assert.ok(n.plan[0]<=r.plan[1] && r.plan[0]<=n.plan[1],r.name+' / '+n.name)
      count++
    } else gates++
  }
}
const starts = outer.filter(r=>r.plan[0]<=37 && r.exits.some(id=>byId[id].ring===1))
const reached=new Set(starts)
for(const r of reached) for(const id of r.exits){
  const n=byId[id]
  if(n.ring===2 && n.plan[0]>=r.plan[0]) reached.add(n)
}
assert.equal(reached.size,16)
assert.equal(count,28)
assert.equal(gates,8)
const routes = [
 ['forest-stairs','pollen-bells','wind-rise','sun-ruins','wildwood'],
 ['caravan-camp','ironwhorl-quarry','spirit-wreck','frostglass-basin','shadowveil-pavilion','winterstorm-pass','whitecrown-glacier'],
 ['watchtower','thunder-plateau','embercliff-flats'],
 ['meadow','bell-pines','plum-ridge','sun-ruins'],
 ['bell-pines','jadecrag-valley'], ['pollen-bells','moon-mirror']
]
for(const route of routes)for(let i=1;i<route.length;i++){
  assert.ok(byId[route[i-1]+'-01'].exits.includes(route[i]+'-01'))
}

console.log({maps:rows.length,outer:outer.length,internalPairs:count/2,gates,starts:starts.length,reached:reached.size})
const paths=rows.map(r=>{
  const d=g.zones[r.zone] || g.outer.find(o=>o.id===r.zone).d
  assert.ok(d && r.name)
  return '<path data-id="'+r.id+'" class="r'+r.ring+'" d="'+d+'"/>'
}).join('')
const art=fs.readFileSync(file('../../packages/client/public/art/atlas/world-v9.webp')).toString('base64')
const html=read('template.html').replace('%%CAVE%%',JSON.stringify(cave)).replace('%%ROWS%%',JSON.stringify(rows)).replace('%%PATHS%%',paths).replace('%%ART%%',art)
fs.writeFileSync(file('review.html'),html)
