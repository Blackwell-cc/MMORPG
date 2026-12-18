import '../../data/Item/gear-quality-v1/book.js'
import '../../data/Item/gear-quality-v1/route.js'
import '../../data/Item/gear-quality-v1/pacing.js'
import '../../data/Item/gear-quality-v1/field-trial.js'
import {MEADOW_DROPS} from '../../packages/shared/src/data/youngleaf.ts'
import {ITEM_TYPES} from '../../packages/shared/src/data/items.ts'
import {equipmentOf} from '../../packages/shared/src/data/equipment.ts'
import {sellPriceOf} from '../../packages/shared/src/data/shop.ts'
import {bundle} from '../mage-b-fit/bridge.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const file=f=>new URL(f,import.meta.url),read=f=>readFileSync(file(f),'utf8').replaceAll('\r',''),json=f=>JSON.parse(read(f))
const src='../../data/Monster/',hw=src+'loot/hollowwood-01/',folder=src+'hollowwood-levels/'
const final='../../art/final/',proposed='../../art/proposals/meadow-materials/'
const forest=Object.values(json(hw+'catalog.json').items)
const {FieldTrial:trial}=globalThis
const gear=trial.items
// G7.32 renderer indices are local to its atlas, never item IDs.
const order=forest.filter(a=>a.slot).sort((a,b)=>a.icon.localeCompare(b.icon)).concat(gear.filter(a=>a.mapId==='meadow-01')).map(a=>a.catalogKey)
const registry=new Map(),monsters={}
function source(m){
 const {min,max}=m.design.levelRange
 monsters[m.key]={name:m.name,range:[min,max]}
 return m.key
}
const old={'mat.slime-jelly':'jelly','meadow.purple-mushroom':'violet','meadow.young-leaf':'leaf','ring.amber':'amber'}
const missing=['meadow.shell-shard','meadow.acorn-husk','meadow.old-cloth']
function add(a){
 assert(!registry.has(a.key))
 const g=gear.find(t=>t.catalogKey===a.key)
 if(g){
   const weights=trial.rules.field[a.key]?.grades??trial.rules.relicWeights
   assert.equal(weights.reduce((x,y)=>x+y,0),10000)
   if(a.id)assert.equal(equipmentOf(a.id).slot,g.slot)
   Object.assign(a,{fit:order.indexOf(a.key)+1,slot:g.slot,level:g.minLevel,trial:g.chance,gradeOdds:weights.map(w=>w*g.chance/10000)})
   assert(a.fit>0)
 }
 registry.set(a.key,a)
}
for(const [monster,rows] of Object.entries(MEADOW_DROPS)){
 const m=source(json(src+monster+'.json'))
 for(const {itemTypeId:key,chance,min,max,pool} of rows){
   if(!registry.has(key)){
     const g=gear.find(t=>t.catalogKey===key),suffix=key.split('.')[1]+'.png'
     const fresh=missing.includes(key)
     const icon=g?g.icon.replace('../../../art/','../../art/'):old[key]?final+'items-v93/png/'+old[key]+'.png':fresh?proposed+suffix:final+'youngleaf-icons-v1/png/'+suffix
     add({key,id:key,name:ITEM_TYPES[key].name,map:'meadow-01',pool,icon,fresh,sell:sellPriceOf(key),sources:[]})
   }
   registry.get(key).sources.push({monster:m,chance,min,max})
 }
}
const details={}
for(const f of json(folder+'index.json').files){
 const m=json(folder+f);details[source(m)]=m.design.drops
}
for(const a of forest){
 const sources=a.sources.map(s=>{
   const drop=details[s.monster].find(x=>x.catalogKey===a.catalogKey)
   assert(drop,a.catalogKey)
   return {...s,min:drop.min,max:drop.max}
 })
 add({key:a.catalogKey,id:a.itemTypeId,name:a.name,map:'hollowwood-01',pool:a.pool,icon:hw+a.icon,sell:a.sellPrice,stats:a.stats,description:a.description,sources})
}
const items=[...registry.values()]
for(const a of items){
 assert(a.name&&a.sources.length&&a.sell>=0,a.key)
 assert(a.sources.every(s=>s.min>0&&s.max>=s.min&&s.chance>0&&s.chance<=1),a.key)
 assert(existsSync(file(a.icon)),a.icon)
}
assert.equal(items.length,69)
assert.equal(items.filter(a=>a.fit).length,16)
assert.equal(items.filter(a=>a.fresh).length,3)
assert.equal(new Set(items.map(a=>a.icon)).size,69)
const six=items.filter(a=>a.fit&&a.map==='meadow-01').map(a=>{
 assert.equal(a.level,equipmentOf(a.id).minLevel)
 assert.equal(a.sources.length,1)
 assert(a.level<10 && a.gradeOdds.slice(3).every(n=>!n))
 const options=Object.keys(trial.rules.slots[a.slot]).map(key=>{
   const {values,unit}=trial.rules.affixes[key]
   return {key,values:values.map(v=>unit==='bp'?v/100:v),unit:unit==='bp'?'%':''}
 })
 return {...a,options,sources:a.sources.map(s=>({...s,...monsters[s.monster]}))}
})
assert.equal(six.length,6)
const review=read('six.template.html').replace('/*SIX*/',()=>JSON.stringify(six))
const data={monsters,items}
const app=await bundle('../drop-sources/view.mjs','iife')
const refs=items.filter(t=>t.fresh||['bottom.traveler-pants','top.traveler-outfit'].includes(t.key)).map(a=>({...a,sources:a.sources.map(s=>({...s,...monsters[s.monster]}))}))
const card=read('reference.template.html').replace('/*ITEMS*/',()=>JSON.stringify(refs))
const html=read('template.html').replace('/*DATA*/',()=>JSON.stringify(data)).replace('/*APP*/',()=>app)
for(const [key,value] of Object.entries({'index.html':html,'six.html':review,'reference.html':card,'registry.json':JSON.stringify(data,null,2)+'\n'})){
 if(process.argv.includes('--write'))writeFileSync(file(key),value)
 else assert.equal(read(key),value)
}
console.log('Checked',items.length,'items',items.reduce((n,a)=>n+a.sources.length,0),'source rows',Object.keys(monsters).length,'monsters')
