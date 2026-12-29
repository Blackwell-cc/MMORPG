import * as art from '../src/art/world/assassin-art.ts'
import {lookBits} from '../src/logic/warrior-look.ts'
import {WarriorView} from '../src/art/world/warrior.ts'
import {outfitReady} from '../src/art/world/outfit-layers.ts'
import {noviceReady} from '../src/art/world/novice-outfit.mjs'
import {PAIRS} from '@upclass/shared/data/assassin-pairs.ts'
import {ITEM} from '@upclass/shared/data/items.ts'
import {SETS} from '@upclass/shared/data/field-catalog.ts'
import {activeEquipment} from '@upclass/shared/data/equipment.ts'
import {gearSets} from '@upclass/shared/rules/gear-sets.ts'
import {optionText} from '@upclass/shared/data/meadow-quality.ts'
import {pickItemIcon} from '../src/art/ui/item-art.ts'
import bg from '../../../previews/creator-b/village-clean.webp?url'

const outfits={
  young: ["ทุ่งใบอ่อน","ใบโอ๊ก","hat.leather-cap","top.traveler-outfit","bottom.traveler-pants"],
  wasp: ["ป่าโพรงไม้","เหล็กในปีกใส","hw-moss-crown","hw-fin-collar","hw-burr-knees"],
  crystal: ["ถ้ำผลึก","นักสำรวจผลึก",null,"cv-explorer-jacket","cv-explorer-trousers"],
  pollen: ["ทุ่งกระดิ่งเกสร","ผู้เฝ้าทุ่งเกสร",null,"pb-meadow-coat","pb-meadow-trousers"],
  maple: ["ป่าโพรงไม้","เมเปิลชาด","fs-maple-band","hw-scarlet-mantle","hw-maple-legs"],
  slate: ["ป่าโพรงไม้","เกล็ดศิลา","hw-moss-crown","hw-slate-body","hw-slate-legs"],
  warden: ["ถ้ำผลึก","ผู้พิทักษ์แกนผลึก",null,"cv-warden-coat","cv-warden-legs"],
  oak: ["ทุ่งใบอ่อน · บอส","ราชันรากโอ๊ก","oakheart-crown","oakheart-cuirass","oakheart-breeches"],
  ember: ["บันไดป่า","เมเปิลชาด · สนไฟ","fs-maple-band","hw-scarlet-mantle","fs-maple-legs"],
  solar: ["บันไดป่า","เกล็ดศิลา · สุริยัน","fs-slate-helm","fs-slate-vest","fs-slate-legs"],
  tower: ["หอคอย","ยามปีกชาด","wt-crest","wt-coat","wt-legs"],
  camp: ["ค่ายกระโจม","ขบวนล้อทอง","cc-crest","cc-coat","cc-legs"],
  mill: ["กังหันกลางผา","ผู้พิทักษ์ช่องผา","wb-crest","wb-coat","wb-legs"],
  amber: ["ป่ารากอำพัน","ผู้เฝ้ารากแก้ว","ag-crest","ag-coat","ag-legs"],
}
const designs=PAIRS.map(pair=>{
 const [map,theme,...clothes]=outfits[pair.art]
 const icon=pickItemIcon(pair.id,64).url
 if(!icon||icon!==pickItemIcon(pair.id+'-off',64).url)throw Error(pair.id)
 return {...pair,map,theme,clothes,icon,label:'Lv.'+pair.level}
})
// Concepts are for fitting only, with no inventory IDs, stat awards or invented set tiers.
const concepts=[
  {art:'ring',name:'มีดเขี้ยวโพรงดำ',map:'ป่าโพรงไม้ · บอส',theme:'ผู้พิทักษ์วงปี',label:'Lv.25',clothes:["hw-moss-crown","oakheart-cuirass","oakheart-breeches"],icon:new URL('../src/art/ui/knives/ring.svg',import.meta.url).href},
  {art:'wind',name:'มีดเข็มทิศชาด',map:'เนินรวงลม',theme:'ผู้ชี้ทางวายุ',label:'แบบร่าง',clothes:["wb-crest","wb-coat","wb-legs"],icon:new URL('../src/art/ui/knives/wind.svg',import.meta.url).href},
  {art:'traveler',name:'มีดทางไกล',map:'ชุดเดิม',theme:'นักเดินทาง',label:'ชุด 03',clothes:["hat.leather-cap","top.traveler-outfit","bottom.traveler-pants"],icon:new URL('../src/art/ui/knives/traveler.svg',import.meta.url).href},
  {art:'tracker',name:'มีดรอยใบไม้',map:'ชุดเดิม',theme:'พรานป่า',label:'ชุดพราน',clothes:[null,"top.tracker-outfit","bottom.tracker-pants"],icon:new URL('../src/art/ui/knives/tracker.svg',import.meta.url).href},
  {art:'training',name:'มีดเหล็กฝึกหัด',map:'ชุดเดิม',theme:'ฝึกหัด',label:'ชุดฝึก',clothes:["hat.training-cap","top.training-shirt","bottom.training-pants"],icon:new URL('../src/art/ui/knives/training.svg',import.meta.url).href},
  {art:'wolf',name:'มีดเขี้ยวคราม',map:'ชุดเดิม',theme:'หมาป่าคราม',label:'ชุดหมาป่า',clothes:[null,"top.azure-wolf-outfit","bottom.azure-wolf-pants"],icon:new URL('../src/art/ui/knives/wolf.svg',import.meta.url).href},
  {art:'moon',name:'มีดเสี้ยวจันทรา',map:'ชุดเดิม',theme:'จ่าฝูงจันทรา',label:'ชุดจันทรา',clothes:[null,"top.moon-alpha-outfit","bottom.moon-alpha-pants"],icon:new URL('../src/art/ui/knives/moon.svg',import.meta.url).href},
]
const all=[...designs,...concepts]
const $=id=>document.getElementById(id)
const byArt=new Map(all.map(x=>[x.art,x]))
const player=new WarriorView('pair-fitting',true)
player.starterOutfit=true
const backdrop=new Image();backdrop.src=bg
const ctx=$('view').getContext('2d')
const locationKey=location.hash.slice(1)
let design=byArt.get(locationKey)||byArt.get('slate')
let group=design.id?0:1,sex=false,mode=0,t=0,preview={}
const button=(parent,text,cb)=>{
 const b=document.createElement('button');b.textContent=text;b.onclick=cb;parent.append(b);return b
}
function sync(){
 window.pairReady=false
 const right=byArt.get($('right').value),left=byArt.get($('left').value)
 const [head,body,legs]=design.clothes
 const worn={head,body,legs,'right-hand':right&&(right.id||ITEM.shadeDagger),'left-hand':left&&(left.id?left.id+'-off':ITEM.shadeOffhand)}
 const items=Object.entries(worn).filter(([,id])=>id).map(([slot,itemTypeId])=>{
  if(!activeEquipment(slot,itemTypeId,'assassin'))throw Error('Invalid gear '+itemTypeId)
  return {slot,itemTypeId}
 })
 player.rigBits=lookBits(worn)
 preview={}
 if(right&&!right.id)preview.dagger=right.img
 if(left&&!left.id)preview.offDagger=left.img
 const {counts,active,bonus}=gearSets(items,design.family||'maple','assassin')
 $('title').textContent=design.theme
 $('level').textContent=design.map+' • '+design.label
 const concept=!design.id||[right,left].some(x=>x&&!x.id)
 $('status').textContent=concept?'ลองทรงมีดเท่านั้น · ชุดประกอบใช้ของเดิม':active?
  SETS[active].name+' · '+counts[active]+' กลุ่ม · '+Object.entries(bonus).map(([id,value])=>optionText({id,value})).join(' · '):
  'ยังไม่มีโบนัสเซ็ต'
 $('why').textContent=right===design&&left===design?(design.description||'แบบเสริมสำหรับดูท่าจับและสัดส่วน ยังไม่มีค่าสเตตัส'):
  'ขวา '+(right?.name||'มือเปล่า')+'  ·  ซ้าย '+(left?.name||'มือเปล่า')
 window.pairState={key:design.art,worn,bits:player.rigBits,active,counts,bonus}
}
function wear(pair){
 design=pair
 $('right').value=$('left').value=pair.art
 for(const b of $('cards').children)b.classList.toggle('on',b.dataset.art===pair.art)
 history.replaceState(null,'','#'+pair.art)
 sync()
}
function show(index){
 group=index
 for(const [j,b] of [...$('groups').children].entries())b.classList.toggle('on',j===index)
 $('cards').replaceChildren()
 for(const pair of index?concepts:designs){
  const b=button($('cards'),pair.name,()=>wear(pair))
  b.dataset.art=pair.art;b.classList.toggle('on',design===pair)
  const image=pair.img.cloneNode();image.alt=''
  const label=document.createElement('small');label.textContent=pair.map+' · '+pair.label
  b.prepend(image);b.append(label)
 }
}
function draw(time,state){
 const c=ctx,sw=Math.min(backdrop.width,backdrop.height)*.415
 c.save();c.scale(1.8,1.8)
 c.drawImage(backdrop,backdrop.width/2-sw,backdrop.height/2-sw,sw*2,sw*2,0,0,500,445)
 c.fillStyle='rgba(9,30,28,.28)';c.fillRect(0,0,500,445)
 player.moving=state===1;player.wx=state===1?time*132:0
 player.action=state===2?{kind:'basic',move:{moveId:'assassin.basic'},startAt:time-time%1.1,facing:player.facing,angle:0}:undefined
 c.translate(250,406);c.scale(3.68,3.68);c.translate(-player.x,-player.y)
 art.paint(c,player,time,false,preview)
 c.restore()
}
async function init(){
 await Promise.all([art.ready(),backdrop.decode(),...all.map(async pair=>{
  pair.img=new Image();pair.img.src=pair.icon;await pair.img.decode()
 })])
 art.set(player,true);player.look.set('M01:3:0')
 for(const side of ['right','left']){
  const select=$(side)
  select.add(new Option('มือเปล่า',''))
  for(const x of all)select.add(new Option((x.id?x.label:'แบบเสริม')+' '+x.name,x.art))
  select.onchange=sync
 }
 ;['ยืน','เดิน','โจมตี'].forEach((label,i)=>button($('motion'),label,()=>{
  mode=i;t=0
  for(const [j,b] of [...$('motion').children].entries())b.classList.toggle('on',i===j)
 }))
 $('motion').firstChild.click()
 button($('motion'),'กลับด้าน',()=>player.facing*=-1)
 button($('motion'),'ชาย / หญิง',()=>{sex=!sex;player.look.set(sex?'F01:3:0':'M01:3:0');window.pairReady=false})
 button($('groups'),'ตามแมพ · '+designs.length,()=>show(0))
 button($('groups'),'แบบเสริม · '+concepts.length,()=>show(1))
 show(group);wear(design)
 let last=0
 function frame(now){
  window.pairReady=outfitReady(player.rigBits)&&noviceReady(player.rigBits,true)&&!!player.look.head
  if(window.pairReady){t+=Math.min(.05,(now-last)/1000);draw(t,mode)}
  last=now;requestAnimationFrame(frame)
 }
 window.pairFrame=draw
 requestAnimationFrame(frame)
}
init().catch(e=>{$('error').textContent=e.message;console.error(e)})
