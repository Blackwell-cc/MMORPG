import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {FIELD_MONSTER_TYPE_IDS,MONSTER_TYPES} from '../../packages/shared/src/data/slime.ts'
import {ITEM,ITEM_TYPES} from '../../packages/shared/src/data/items.ts'
import {EQUIPMENT,allowsEquipment} from '../../packages/shared/src/data/equipment.ts'
import {sellPriceAt} from '../../packages/shared/src/data/shop.ts'
import {itemWorldArt,pickItemIcon} from '../../packages/client/src/art/ui/item-art.ts'
import {youngleafArt} from '../../packages/client/src/art/ui/youngleaf-icons.ts'
import {lookBits} from '../../packages/client/src/logic/warrior-look.ts'
import {candidates} from '../meadow-class-drops/drops.ts'

type Rates=Record<string,number>
type Entry={id:string,name:string,sell:number,group:string}
const read=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8')
const data:{items:Entry[],policies:{paired:Rates[]},names:string[]}=JSON.parse(read('../meadow-drop-balance/results.js').replace(/^const review = /,''))
const trials=data.policies.paired
const mobs=FIELD_MONSTER_TYPE_IDS.map(k=>MONSTER_TYPES[k]!)
assert.deepEqual(mobs.map(m=>m.name),data.names)
const catalog:{id:string,icon:string,level:number}[]=JSON.parse(read('../meadow-equip-levels/catalog.js').replace(/^const drops = /,''))
const bytes=(path:string)=>readFileSync(new URL(path,import.meta.url))
const url=(src:string)=>src.startsWith('data:')?src:'../../packages/client/public'+src
const png=(path:string)=>{
  const b=bytes(path)
  assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a',path)
  assert.ok(b.readUInt32BE(16)>0&&b.readUInt32BE(20)>0)
}
const entries=data.items.map(item=>{
  const {id,name,sell}=item
  const sources=mobs.filter(m=>m.drops.some(d=>d.itemTypeId===id)).map(m=>m.name)
  const proposed=data.names.filter((_,i)=>trials[i]![id]!>0)
  const known=ITEM_TYPES[id],gear=EQUIPMENT[id],art=itemWorldArt(id)
  const bag=pickItemIcon(id,48,64),shop=pickItemIcon(id,48,48)
  const temporary=!!youngleafArt(id)?.temporary
  const g=catalog.find(g=>g.id===id)
  const candidate=candidates.find(c=>c.item.itemTypeId===id)
  const inTable=sources.length>0
  assert.ok(proposed.length)
  assert.equal(!!known,inTable,id)
  assert.equal(!!gear,!!g&&inTable,id)
  assert.deepEqual(sources,proposed,id)
  if(candidate)assert.equal(gear?.minLevel,10)
  assert.equal(sellPriceAt('town-buyer',id),inTable?sell:undefined,id)
  assert.equal(known?.name??candidate?.item.name,name)
  const current=[art?.url,bag.kind==='art'?bag.url:undefined,shop.kind==='art'?shop.url:undefined]
  for(const src of current){
    assert.equal(!!src,inTable,id)
    if(!src)continue
    if(temporary)assert.ok(src.startsWith('data:image/svg+xml'))
    else png(url(src))
  }
  const file=temporary?'../../art/proposals/meadow-materials/'+id.split('.')[1]+'.png':g?.icon??url(art!.url)
  png(file)
  if(g&&art)assert.ok(bytes(file).equals(bytes(url(art.url))),id)
  const bits=gear?lookBits({[gear.slot]:id}):null
  return {...item,sources,proposed,file,images:current.map(s=>s?url(s):null),
    status:temporary?'badge':!inTable?'trial':'ready',bits,level:g?.level??null,liveLevel:gear?.minLevel??null,
    novice:gear?allowsEquipment(gear,'hunter-trainee'):null}
})
assert.equal(entries.length,36)
assert.equal(new Set(entries.map(r=>r.id)).size,36)
assert.equal(new Set(entries.map(r=>r.file)).size,36)
assert.ok(mobs.every(m=>m.drops.every(d=>entries.some(r=>r.id===d.itemTypeId))))
assert.equal(entries.filter(r=>r.status==='ready').length,33)
assert.deepEqual(entries.filter(r=>r.status==='badge').map(r=>r.id).sort(),[ITEM.shellShard,ITEM.acornHusk,ITEM.oldCloth].sort())
assert.equal(entries.filter(r=>r.status==='trial').length,0)
assert.deepEqual(entries.filter(r=>r.bits===0).map(r=>r.id).sort(),[])
assert.equal(EQUIPMENT[ITEM.amberRing],undefined)
const js='const audit = '+JSON.stringify(entries,null,2)+'\n'
if(process.argv.includes('--write'))writeFileSync(new URL('./items.js',import.meta.url),js)
else assert.equal(read('./items.js').replaceAll('\r',''),js)
console.log('sources: current / trial',entries.reduce((s,e)=>s+e.sources.length,0),entries.reduce((s,e)=>s+e.proposed.length,0))
for(const r of entries.filter(r=>r.level||r.status!=='ready'))console.log(r.name,r.status,r.bits,r.liveLevel,r.level,r.novice)
