// Design tables only. Never modify the imported live definitions.
import assert from 'node:assert/strict'
import {FOREST_TYPES as forest} from '../../packages/shared/src/data/forest-monsters.ts'
import {FOREST_ITEMS} from '../../packages/shared/src/data/forest-loot.generated.ts'
import {CRYSTAL_TYPES as species} from '../../packages/shared/src/data/crystal-monsters.generated.ts'
import {CRYSTAL_ITEMS as items,CRYSTAL_GEAR as gear} from '../../packages/shared/src/data/crystal-gear.generated.ts'
import {wildCrowdPlans} from '../../packages/shared/src/data/wild-crowd.ts'
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts'

const spawns=wildCrowdPlans('crystal-cavern-01')
const tiers=[
 ['ด้วงมอสแร่','เกาลัดหนาม',[6,5,3],0,0,0],
 ['ดอกปริซึมกลิ้ง','แตนปีกยาว',[4,4,3],0,0,0],
 ['ปูกระดองจีโอด','ปลาครีบค้ำ',[14,13,12],-15,32,0],
 ['ภูตโคมเหมือง','หนอนขอนไม้',[3,3,7],-15,-20,-2],
 ['ตุ่นหน้าผลึก','ตัวนิ่มเกล็ดหิน',[6,6,4],20,-30,0],
 ['เมล็ดอำพันตื่น','เขี้ยวเมเปิล',[9,12,12],0,0,4]
]
const fight=[],loot=[],equipment=[],split=[]
const pct=n=>(100*n).toFixed(3)+'%'
const pools=['material','trade','collectible','treasure']
const elements={plant:'พืช',earth:'ดิน',normal:'ธรรมดา'}
const weights=new Map()
for(const [name,ref,counts,hp,shield,atk] of tiers){
 const m=species.find(a=>a.name===name)
 const profiles=forest.filter(a=>a.name===ref)
 const total=counts.reduce((a,b)=>a+b)
 assert.equal(spawns.filter(v=>v.def.name===name).length,total)
 assert.equal(profiles.length,3)
 const move=m.attackCycle[0].move
 for(const [i,p] of profiles.entries()){
   const base=p.attackCycle[0].move
   fight.push([m.name,elements[m.element],p.level,counts[i],p.maxHp+hp,p.shield.max+shield,base.beats[0].damage+atk,p.exp,jobExpFromBaseExp(p.exp),base.cooldownMs,move.name,m.shield.stunMs,'+'+m.shield.bonusPct+'%'])
 }
 for(const pool of pools){
   const src=m.drops.find(d=>d.pool===pool && d.itemTypeId.startsWith('cv-'))
   const item=items.find(a=>a.id===src.itemTypeId)
   const target=FOREST_ITEMS.find(a=>a.id===profiles[0].drops.find(d=>d.pool===pool).itemTypeId)
   loot.push([name,item.name,['วัตถุดิบ','ของขาย','สะสม','สมบัติ'][pools.indexOf(pool)],pct(src.winnerChance),item.sell,target.sell])
 }
 const late=counts.reduce((v,n,i)=>v+(profiles[i].level>=15?n:0),0)
 const entries=m.drops.filter(d=>gear.some(g=>g.id===d.itemTypeId))
 assert.equal(entries.length,5)
 assert.ok(m.drops.reduce((n,d)=>n+d.winnerChance,0)<=1)
 for(const e of entries){
   const w=weights.get(e.itemTypeId)??{all:0,late:0}
   w.all+=total*e.winnerChance
   w.late+=late*e.winnerChance
   weights.set(e.itemTypeId,w)
 }
 split.push({name,entries,late})
}
assert.equal(spawns.length,126)
assert.equal(loot.length,24)
assert.equal(weights.size,11)
assert.equal(fight.length,18)
const targets=[
 ['VIT +3','DEF +4',300],['STR +3 DEX +1 AGI +1','ATK +12',400],['VIT +3 STR +1','DEF +9',340],
 ['INT +3','MP +12',300],['INT +4 DEX +1','MATK +11',400],['VIT +2 INT +1 DEX +1','MP +21 DEF +2',340],
 ['AGI +1 DEX +2','HP +12',300],['DEX +3 AGI +2','ATK +12',400],['AGI +2 DEX +1 VIT +1','HP +15',340],
 ['VIT +3','DEF +5 HP +10',375],['AGI +1 VIT +2','DEF +3',275]
]
for(const [i,g] of gear.entries()){
 const item=items.find(a=>a.id===g.id)
 const [stats,bonus,sell]=targets[i]
 equipment.push([item.name,g.level,15,stats,bonus,sell])
}
// Reallocate 12% of each item's total expected wins to its new tier at level 15+ only.
const chances=[]
for(const {name,entries,late} of split){
 for(const e of entries){
   const item=items.find(a=>a.id===e.itemTypeId)
   const w=weights.get(item.id)
   const p=late?e.winnerChance*0.12*w.all/w.late:0
   assert.ok(p>=0 && p<=e.winnerChance)
   chances.push([name,item.name,pct(e.winnerChance),late?pct(e.winnerChance-p):'—',late?pct(p):'—'])
 }
}
const budget=[...weights.values()].reduce((s,w)=>s+w.all,0)/spawns.length
console.log({cave:spawns.length,profiles:fight.length,gear:equipment.length,loot:loot.length,gearPerKill:budget})
export const cave=[
 {title:'มอนสเตอร์ 6 ชนิด · 18 ระดับย่อย · 126 ตัว',notes:'ค่าก่อนปรับตามผู้เล่นและปาร์ตี้ ใช้คูลดาวน์จากคู่เทียบป่าโพรงไม้และท่าเดิมของถ้ำ ดาเมจเป็นต่อการโจมตีหลัก 1 ครั้ง ระยะเวลามีหน่วยเป็นมิลลิวินาที',columns:['มอนสเตอร์','ธาตุ','Lv.','ตัว','HP','Shield','ดาเมจ','Base','Job','คูลดาวน์','ท่า','ชะงัก','ดาเมจเมื่อแตก'],rows:fight},
 {title:'ของท้องถิ่น 24 ชิ้น',notes:'คงอัตราได้ของต่อมอน 1 ตัว ปรับราคาขายเป็นเหรียญตามกลุ่มของป่าโพรงไม้ที่เลเวลเดียวกัน',columns:['มอนสเตอร์','ไอเทม','ประเภท','โอกาส','ขายเดิม','ขายใหม่'],rows:loot},
 {title:'นักสำรวจผลึก · อุปกรณ์รุ่นใหม่ 11 ชิ้น',notes:'คงไอเทม Lv.10 เดิม แยกรุ่น Lv.15 ต่างรหัสและแยกนับเซ็ต ตัวเลขก่อนสุ่มออปชัน ขาว 60% เขียว 25% ฟ้า 15% ตามลำดับ 0/1/2 ออปชัน',columns:['ต้นแบบ','เดิม','รุ่นใหม่','สเตตัสใหม่','พลังใหม่','ขายรุ่นใหม่'],rows:equipment},
 {title:'โอกาสดรอปอุปกรณ์นักสำรวจผลึก',notes:'มอน 10–14 คงเรทเดิม มอน 15–17 แบ่งโอกาสเดิมไปยังของรุ่นใหม่ โดยคิดให้แต่ละชิ้นมีรุ่นใหม่ 12% เมื่อถ่วงตามจำนวนจุดเกิดทั้งถ้ำ ปัดแสดงสามตำแหน่ง ไม่รวมของนอกเซ็ต',columns:['มอนสเตอร์','ไอเทม','เรทรวม','มอน 15+ ได้ของ 10','มอน 15+ ได้ของ 15'],rows:chances}
]
