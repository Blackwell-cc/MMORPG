import fs from "node:fs"
import {MONSTER_TYPES} from "../packages/shared/src/data/slime.ts"
import {MEADOW_LEVEL_PROFILES} from "../packages/shared/src/data/meadow-levels.ts"
import {wildCrowdPlans} from "../packages/shared/src/data/wild-crowd.ts"
import {PAIRS,KNIVES} from "../packages/shared/src/data/assassin-pairs.ts"
import {SETS} from "../packages/shared/src/data/field-catalog.ts"
import {optionText} from "../packages/shared/src/data/meadow-quality.ts"
import {dropOdds} from "../packages/shared/src/rules/combat.ts"
import {fieldDrops,BLADE_HUNTS} from "../packages/shared/src/rules/assassin-drops.ts"
import {OAK_LOOT,OAK_NAME} from "../packages/shared/src/data/oakheart.ts"
const regions={"meadow-01":"ทุ่งใบอ่อน","hollowwood-01":"ป่าโพรงไม้","crystal-cavern-01":"ถ้ำผลึก","pollen-bells-01":"ทุ่งกระดิ่งเกสร","forest-stairs-01":"บันไดป่า","watchtower-01":"หอคอย","caravan-camp-01":"ค่ายกระโจม","windmill-bluff-01":"กังหันกลางผา","amber-root-01":"ป่ารากอำพัน","wind-rise-01":"เนินรวงลม"}
const rows=[]
for(const p of [...PAIRS].sort((a,b)=>a.level-b.level)){
 const {art,id,family,name,level}=p
 const right=KNIVES.find(g=>g.id===id),left=KNIVES.find(g=>g.id===id+"-off")
 const found=[]
 for(const [map,sources] of Object.entries(BLADE_HUNTS)){
  for(const [key,arts] of Object.entries(sources)){
   if(!arts.includes(art))continue
   const mons=(map==="wind-rise-01"?wildCrowdPlans(map).map(s=>s.def):Object.values(MONSTER_TYPES)).filter(m=>m.codexKey===key)
   const odds=new Set()
   for(const m of mons){
    for(const l of MEADOW_LEVEL_PROFILES[key]??[m]){
     const rate=dropOdds(fieldDrops(map,m),l.level).get(id)
     if(rate>0)odds.add(+(rate*100).toFixed(4))
    }
   }
   if(!odds.size)throw Error(id)
   found.push(regions[map]+" · "+mons[0].name+" "+[...odds].sort((a,b)=>a-b).join("–")+"%")
  }
 }
 if(art==="oak")found.push("ทุ่งใบอ่อน · "+OAK_NAME+" "+OAK_LOOT.find(d=>d.id===id).chancePct+"%")
 const set=SETS[family]
 const effects=set.tiers.map(t=>t.count+" ส่วน "+Object.entries(t.bonus).map(([id,value])=>optionText({id,value})).join(" · ")).join("<br>")
 if(!found.length)throw Error(id)
 rows.push('| <img width="58" src="../packages/client/src/art/ui/knives/'+art+'.png"> | '+level+' | '+name+' | ATK +'+right.bonus.atk+(right.stats.agi?' · AGI +'+right.stats.agi:'')+(right.stats.dex?' · DEX +'+right.stats.dex:'')+' | DEF +'+left.bonus.def+(left.stats.vit?' · VIT +'+left.stats.vit:'')+(left.stats.luk?' · LUK +'+left.stats.luk:'')+' | '+set.name+'<br>'+effects+' | '+found.join("<br>")+' |')
}
fs.writeFileSync('coord/assassin-hunts.md',[
'# คู่มือล่ามีด Assassin · 21 แบบ','',
'ตัวเลขเป็นโอกาสได้มีด **ต่อข้าง** เมื่อล่าคนเดียว ไม่มีบัฟดรอป คิดเพดานดรอปตามเลเวลมอนแล้ว ช่วงตัวเลขแสดงค่าน้อยสุดถึงมากสุดของมอนสเตอร์ชนิดนั้น มอนปกติให้ของได้ไม่เกินหนึ่งชิ้นต่อครั้ง บอสสไลม์ราชันรากโอ๊กสุ่มแยกชิ้นให้ผู้มีสิทธิ์แต่ละคน','',
'มือขวาและซ้ายเลือกต่างแบบได้ สองมือในเซ็ตเดียวกันนับเป็นอาวุธหนึ่งส่วน ใส่เสื้อและกางเกงเข้าชุดเพื่อรับโบนัสเพิ่มตามขั้น ระบบเปิดโบนัสเซ็ตเดียวในเวลาเดียวกัน ชุดนักเดินทาง พรานป่า ฝึกหัด หมาป่าคราม จ่าฝูงจันทรา และเหล็กในปีกใสต้องมีมีดเข้าชุดอย่างน้อยหนึ่งเล่ม','',
'เกรดขาว 60% ไม่มีออปชัน เขียว 25% มี 1 ออปชัน ฟ้า 15% มี 2 ออปชัน สุ่มแยกทุกเล่ม คราฟต์แยกข้างได้ที่พริมสำหรับชุดราชันรากโอ๊ก ยามปีกชาด ขบวนล้อทอง ผู้พิทักษ์ช่องผา และผู้เฝ้ารากแก้ว ใช้วัตถุดิบและค่าใช้จ่ายต่อเล่มเท่ากับดาบของเซ็ตนั้น','',
'| ภาพ | Lv. | มีด | มือขวา | มือซ้าย | โบนัสสะสม | แผนที่และมอนสเตอร์ |','|---|---|---|---|---|---|---|',...rows,'',
'ค่าสเตตัส G7.139 รอรวมเข้าเกม · [ภาพรวมไอคอน](assassin-pairs-icons.jpg) · [ภาพสวมใส่](assassin-pairs-mirrored.jpg)',''
].join('\n'))
