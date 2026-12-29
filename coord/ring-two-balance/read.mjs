import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const test=execFileSync('git',['show','7db79db6:packages/client/test/map-levels.test.ts'],{encoding:'utf8'})
for(const flag of JSON.parse(test.match(/for \(const name of (\[[^\]]+\])/)[1]))process.env['UPCLASS_'+flag]='1'
const imp=name=>import('../../packages/shared/src/data/'+name+'.ts')
const {MAP_LAYOUTS}=await imp('maps')
const {meadowCrowdPlans}=await imp('meadow-crowd')
const {FARM_CROWD,farmCrowdPlans}=await imp('farm-crowd')
const {WILD_CROWD,wildCrowdPlans}=await imp('wild-crowd')
const {AMBER_TYPES,CAMP_TYPES,FOREST_TYPES,MILL_TYPES,STAIRS_TYPES,TOWER_TYPES}=await imp('forest-monsters')
const base={'hollowwood-01':FOREST_TYPES,'forest-stairs-01':STAIRS_TYPES,'watchtower-01':TOWER_TYPES,'caravan-camp-01':CAMP_TYPES,'windmill-bluff-01':MILL_TYPES,'amber-root-01':AMBER_TYPES}
const names=fs.readFileSync("packages/client/src/logic/text-th.ts","utf8").split('mapNames: {')[1].split('}')[0]
const rows=[]
for(const [id,m] of Object.entries(MAP_LAYOUTS)){
 const crowd=id==='meadow-01'?meadowCrowdPlans():FARM_CROWD[id]?farmCrowdPlans(id):WILD_CROWD[id]?wildCrowdPlans(id):[]
 const levels=[...crowd.map(x=>x.def),...base[id]??[]].map(x=>x.level)
 const r={id,name:names.match(new RegExp('"'+id+'": "([^"]+)"'))?.[1],levels:levels.length?[Math.min(...levels),Math.max(...levels)]:[],exits:(m.links||[]).map(x=>x.to).filter(Boolean)}
 console.log(r.name,r.levels.join('-'),r.exits.map(i=>i.slice(0,-3)).join(','))
 rows.push(r)
}
fs.writeFileSync('coord/ring-two-balance/base.json',JSON.stringify(rows,null,2)+'\n')
