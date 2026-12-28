import fs from 'node:fs'
import assert from 'node:assert/strict'
import {wildCrowdPlans} from '../../packages/shared/src/data/wild-crowd.ts'
import {ITEM_TYPES} from '../../packages/shared/src/data/items.ts'
import {sellPriceOf} from '../../packages/shared/src/data/shop.ts'
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts'
import {POLLEN_GEAR} from '../../packages/shared/src/data/pollen-gear.ts'
const map='wind-rise-01',sites=wildCrowdPlans(map)
const groups=Object.groupBy(sites,p=>p.def.typeId+':'+p.def.level)
const data=[
 ['oat','เมล็ดวิ่งใบพัด','พืช','เนินหญ้าทางใต้',[1958,3011],54,'หมุนใบพัดแล้วเตะเป็นพัดสั้นด้านหน้า ถอยออกหนึ่งช่วงตัว',['hollow.thorn-chestnut.10:10','hollow.thorn-chestnut.11:11'],['ปีกเมล็ดรวงลม','เปลือกรวงแห้ง','ช่อข้าวลมทอง','เมล็ดอำพันแรกฤดู']],
 ['crab','ปูเข็มทิศ','ธรรมดา','ลานเข็มทิศตะวันตก',[1436,2424],72,'เข็มสีแดงชี้เป้าก่อนหนีบก้ามเป็นพัดแคบ อ้อมข้างตอนยกก้าม',['goblin.rookie:11','goblin.rookie:12'],['กระดองดาวทิศ','ก้ามแดง','เข็มชี้ทิศ','เข็มทิศเจ้าลาน']],
 ['whale','วาฬกระดิ่งลม','ลม','ศิลากระดิ่งลม',[2154,1212],72,'หลอดกระดิ่งเรียงตรงใต้ท้องแล้วพุ่งเป็นเส้น หลบออกด้านข้าง',['hollow.longwing-hornet.12:12'],['ครีบเมฆ','หยาดไอเวหา','หลอดกระดิ่งทอง','กระดิ่งหางวาฬ']],
 ['wyrm','มังกรว่าวหยก','ลม','สันเนินเหนือศิลากระดิ่ง',[2742,734],82,'ขดตัวเป็นรูปตัว S แล้วเหยียดพุ่งตามแนวหัว หางแดงเป็นสัญญาณ ไม่ตีซ้ำ',['hollow.longwing-hornet.13:13'],['เกล็ดว่าวหยก','ริ้วหางชาด','เขามังกรว่าว','ว่าวดาวมรกต']],
 ['silk','หนอนไหมหางว่าว','พืช','ต้นว่าวฝั่งตะวันออก',[4831,2020],76,'ยกปล้องและกางใบหางก่อนทุบพื้นรอบตัว ถอยพ้นวงแล้วสวน',['hollow.log-grub.13:13','hollow.log-grub.14:14'],['ไหมรับลม','เขี้ยวทองแดง','ใบหางว่าว','รังไหมลายทอง']],
 ['ram','แกะเขาศิลา','ดิน','แนวหินเหนือฝั่งตะวันตก',[783,551],92,'ก้มเขา ไถพื้นแล้วพุ่งชนไกล หลบข้างตอนก้มเขาแล้วโจมตีเมื่อหยุด',['hollow.slate-pangolin.14:14'],['แผ่นหินงาช้าง','กีบหินดำ','เขาเกลียวศิลา','ศิลาศรทอง']]
]
const monsters=data.map(([id,name,element,area,anchor,size,tell,keys,loot],i)=>({id:'wr-'+id,n:i+1,name,element,area,anchor,size,tell,keys,loot,count:keys.reduce((s,k)=>s+groups[k].length,0)}))
const take=indices=>indices.map(n=>monsters[n-1].count).reduce((a,b)=>a+b,0)
assert.equal(take([1,2,3,4,5,6]),180)
const gear=[
 ['ram-helm','หมวกเกราะเขาทิศ','Warrior',[2,6],{str:1,vit:1}],
 ['needle-sword','ดาบยาวเข็มชาด','Warrior',[2,4,5],{str:2,dex:1}],
 ['compass-shield','โล่เข็มทิศ','Warrior',[2,6],{vit:1,agi:1}],
 ['oat-hat','หมวกเวทรวงลม','Mage',[1,3],{int:1,dex:1}],
 ['fin-staff','คทาครีบเวหา','Mage',[1,3,4],{int:2,agi:1}],
 ['atlas','ตำราทิศดารา','Mage',[2,3],{int:1,luk:1}],
 ['kite-hood','ฮู้ดปีกว่าว','Archer',[4,5],{agi:1,dex:1}],
 ['horn-bow','ธนูเขาศิลา','Archer',[4,5,6],{dex:2,agi:1}],
 ['oat-quiver','ซองลูกธนูรวงทอง','Archer',[1,5],{dex:1,vit:1}],
 ['jacket','เสื้อผู้ชี้ทางวายุ','ทุกอาชีพ',[1,3,5],{agi:1,vit:1}],
 ['trousers','กางเกงผู้ชี้ทางวายุ','ทุกอาชีพ',[1,2,6],{dex:1,luk:1}]
].map(([id,name,role,sources,stats],i)=>{
 const {slot,bonus}=POLLEN_GEAR[i]
 const average=[.0012,.0015,.0017,.0025,.0025][i<9?i%3:i-6]
 return {id:'wr-'+id,name,role,slot,level:10,stats,bonus,sources,probability:average*sites.length/take(sources),sell:i<9?[45,75,60][i%3]:i===9?65:55}
})
for(const role of ['Warrior','Mage','Archer']){
 const kit=gear.filter(g=>[role,'ทุกอาชีพ'].includes(g.role))
 assert.equal(new Set(kit.map(g=>g.slot)).size,5)
 assert.equal(kit.flatMap(g=>Object.values(g.stats)).reduce((a,b)=>a+b),11)
}
const rare={id:'wr-pole-star',name:'วงแหวนดาวนำลม',pool:'mapRare',probability:.0001,sell:250}
let before=0,after=0,avg=0
const pools=['material','trade','collectible','treasure']
for(const m of monsters){
 m.profiles=m.keys.map(key=>{
 const a=groups[key],d=a[0].def,b=d.attackCycle[0],h=b.move.beats[0]
 const original=d.drops.map(x=>{
  const i=pools.indexOf(x.pool)
  assert.ok(x.min===1&&x.max===1&&sellPriceOf(x.itemTypeId)>0)
  return {id:i<0?x.itemTypeId:m.id+'-'+x.pool,source:x.itemTypeId,name:i<0?ITEM_TYPES[x.itemTypeId].name:m.loot[i],sell:sellPriceOf(x.itemTypeId),probability:x.winnerChance,pool:x.pool}
 })
 const extra=gear.filter(g=>g.sources.includes(m.n)).map(({id,name,probability,sell})=>({id,name,probability,sell,pool:'equipment'}))
 const drops=[...original,...extra,rare],noDrop=1-drops.reduce((s,r)=>s+r.probability,0)
 assert.ok(noDrop>0&&drops.every(r=>r.probability>0))
 const ev=rows=>rows.reduce((s,r)=>s+r.probability*r.sell,0)*a.length/sites.length
 before+=ev(original);after+=ev(drops);avg+=extra.reduce((s,r)=>s+r.probability,0)*a.length/sites.length
 return {source:key,count:a.length,level:d.level,hp:d.maxHp,shield:d.shield,damage:h.damage,exp:d.exp,job:jobExpFromBaseExp(d.exp),windup:h.atMs,range:h.reach,cycle:b.move.cooldownMs,shape:b.move.targeting,charge:b.motion?.distance,local:pools.map(pool=>original.find(r=>r.pool===pool)),drops,noDrop}
 })
}
assert.ok(Math.abs(avg-.0182)<1e-8)
const result={status:'proposal',revision:'7611e63d',map,population:sites.length,monsters,gear,rare,set:{name:'ผู้ชี้ทางวายุ',groups:['head','body','legs','hand'],tiers:[{count:2,bonus:{hp:8}},{count:3,bonus:{crit:35,guard:30}}]},grade:{common:.6,uncommon:.25,rare:.15,options:[0,1,2]},average:{before,after,gear:avg}}
fs.writeFileSync(new URL('catalog.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
console.log(result.average,gear.map(g=>g.probability*100),monsters.map(m=>m.profiles.map(p=>p.noDrop)))
