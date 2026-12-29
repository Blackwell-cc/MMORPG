import fs from 'node:fs'
import assert from 'node:assert/strict'
import {geometry as g} from '../../packages/client/src/ui/atlas-geometry.ts'
import {MAX_LEVEL} from '../../packages/shared/src/data/progression.ts'

const file = f => new URL(f, import.meta.url)
const read = f => fs.readFileSync(file(f), 'utf8')
// Atlas zone, label centre, proposed minimum if outer. All intervals include both ends.
const pins = {
  town:['c',819,469], meadow:['ne',831,341], 'crystal-cavern':['e',1042,348],
  hollowwood:['n',620,349], 'forest-stairs':['nw',596,466], watchtower:['w',599,568],
  'caravan-camp':['sw',810,594], 'windmill-bluff':['s',1033,575], 'amber-root':['se',1045,468],
  'pollen-bells':['w-05',394,484,43], 'wind-rise':['w-03',399,353,45],
  'sun-ruins':['w-02',380,219,46], wildwood:['w-01',158,281,47],
  'moon-mirror':['w-07',380,594,44], 'bell-pines':['n-05',838,201,43],
  'plum-ridge':['n-04',583,160,44], 'jadecrag-valley':['n-06',1110,182,45],
  'thunder-plateau':['s-02',550,688,43], 'embercliff-flats':['s-01',310,737,45],
  'ironwhorl-quarry':['s-03',818,716,44], 'spirit-wreck':['s-04',1080,687,45],
  'frostglass-basin':['e-05',1286,592,46], 'shadowveil-pavilion':['e-03',1279,458,46],
  'winterstorm-pass':['e-01',1310,284,47], 'whitecrown-glacier':['n-03',1373,108,47]
}
const rows = JSON.parse(read('base.json')).map(r => {
  const [zone,x,y,min] = pins[r.id.slice(0,-3)]
  const ring = min ? 2 : zone === 'c' ? 0 : 1
  const plan = min ? [min,min+2] : r.levels
  return {...r,zone,x,y,ring,plan}
})
const byId = Object.fromEntries(rows.map(r=>[r.id,r]))
const outer = rows.filter(r=>r.ring===2)
const max = Math.max(...rows.filter(r=>r.ring===1).map(r=>r.levels[1]))
assert.equal(outer.length,16)
assert.equal(rows.length,25)
assert.equal(new Set(rows.map(r=>r.zone)).size,25)
assert.equal(max,42)
assert.equal(MAX_LEVEL,49)
let count=0, gates=0
for(const r of outer){
  assert.ok(r.plan[0]>max && r.plan[1]<=MAX_LEVEL)
  for(const id of r.exits){
    const n=byId[id]
    assert.ok(n.exits.includes(r.id))
    if(n.ring===2){
      assert.ok(n.plan[0]<=r.plan[1] && r.plan[0]<=n.plan[1],r.name+' / '+n.name)
      count++
    } else gates++
  }
}
const starts = outer.filter(r=>r.plan[0]===max+1 && r.exits.some(id=>byId[id].ring===1))
const reached=new Set(starts)
for(const r of reached) for(const id of r.exits){
  const n=byId[id]
  if(n.ring===2 && n.plan[0]>=r.plan[0]) reached.add(n)
}
assert.equal(reached.size,16)
console.log({maps:rows.length,outer:outer.length,internalPairs:count/2,gates,starts:starts.length,reached:reached.size})
const paths=rows.map(r=>{
  const d=g.zones[r.zone] || g.outer.find(o=>o.id===r.zone).d
  assert.ok(d && r.name)
  return '<path data-id="'+r.id+'" class="r'+r.ring+'" d="'+d+'"/>'
}).join('')
const art=fs.readFileSync(file('../../packages/client/public/art/atlas/world-v9.webp')).toString('base64')
const html=read('template.html').replace('%%ROWS%%',JSON.stringify(rows)).replace('%%PATHS%%',paths).replace('%%ART%%',art)
fs.writeFileSync(file('review.html'),html)
