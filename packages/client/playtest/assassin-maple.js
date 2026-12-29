import * as art from '../src/art/world/assassin-art.ts'
import {lookBits} from '../src/logic/warrior-look.ts'
import {WarriorView} from '../src/art/world/warrior.ts'
import {outfitReady} from '../src/art/world/outfit-layers.ts'
import {noviceReady} from '../src/art/world/novice-outfit.mjs'
import {ITEM,ITEM_TYPES} from '@upclass/shared/data/items.ts'
import {activeGearTotals} from '@upclass/shared/rules/gear-stats.ts'
import {SETS} from '@upclass/shared/data/field-catalog.ts'
import {EQUIPMENT,allowsEquipment,equipmentOf} from '@upclass/shared/data/equipment.ts'
import {gearSets} from '@upclass/shared/rules/gear-sets.ts'
import {MEADOW_GRADES,optionText,rollForestQuality} from '@upclass/shared/data/meadow-quality.ts'
import {pickItemIcon} from '../src/art/ui/item-art.ts'
import bg from '../../../previews/creator-b/village-clean.webp?url'

const $=id=>document.getElementById(id)
const keys=['head','body','legs','right-hand','left-hand']
const labels=['ศีรษะ','เสื้อ','กางเกง','มือขวา','มือซ้าย']
const full=['fs-maple-band','hw-scarlet-mantle','hw-maple-legs','hw-maple-dagger','hw-maple-dagger-off']
const prior=[ITEM.leatherCap,ITEM.travelerOutfit,ITEM.travelerPants,ITEM.shadeDagger,ITEM.shadeOffhand]
const mixed=[full[0],prior[1],full[2],prior[3],full[4]]
const presets=[full,mixed,prior,[null,null,null,null,null]]
const gear=[],buttons=[],player=new WarriorView('fit',true)
player.starterOutfit=true
const backdrop=new Image();backdrop.src=bg
let sex='M01:3:0',mode=0,clock=0
const clicked=(parent,text,cb)=>{const b=document.createElement('button');b.textContent=text;b.onclick=cb;parent.appendChild(b);return b}
let sample=false
const rolled=new Map(),selectors=[]
function sync(){
 window.fitReady=false
 const worn=gear.flatMap((itemTypeId,i)=>itemTypeId?[{itemTypeId,slot:keys[i]}]:[])
 player.rigBits=lookBits(Object.fromEntries(worn.map(x=>[x.slot,x.itemTypeId])))
 selectors.forEach((select,i)=>select.value=gear[i]??'')
 const {counts,bonus,active}=gearSets(worn,'maple','assassin')
 const family=active??'maple',count=counts[family]
 for(const {btn,i,id} of buttons)btn.classList.toggle('on',gear[i]===id)
 for(const [i,btn] of [...$('presets').children].entries())btn.classList.toggle('on',presets[i].every((item,j)=>item===gear[j]))
 $('bonus').innerHTML='<b>'+SETS[family].name+'　'+count+' / 4 กลุ่ม</b><small>นับอาวุธสองมือรวมเป็นหนึ่งกลุ่ม</small>'+SETS[family].tiers.map(t=>'<div style="opacity:'+(count>=t.count?1:.45)+'">'+(count>=t.count?'✓ ':'○ ')+t.count+' กลุ่ม　'+Object.entries(t.bonus).map(([id,value])=>optionText({id,value})).join(' · ')+'</div>').join('')
 const equipped=worn.map(w=>({...w,quality:(sample&&rolled.get(w.itemTypeId))||rollForestQuality(w.itemTypeId,w.itemTypeId,()=>0)}))
 const {stats:attrs,atk,def,hp,mp,bonus:total}=activeGearTotals(equipped,'assassin')
 $('rolls').firstChild.classList.toggle('on',!sample)
 $('rolls').lastChild.classList.toggle('on',sample)
 $('extra').textContent=sample?equipped.filter(w=>rolled.has(w.itemTypeId)).map(w=>{
  const {grade,options}=w.quality
  return labels[keys.indexOf(w.slot)]+'  •  '+MEADOW_GRADES[grade].name+'  '+options.map(optionText).join(' · ')
 }).join('\n')||'ยังไม่ได้สวมเมเปิลชาด':''
 if(sample&&total){
  const combat=Object.entries(total).filter(([id,v])=>v&&id!=='hp'&&id!=='mp').map(([id,value])=>optionText({id,value}))
  if(combat.length)$('extra').textContent+='\nรวมโบนัสเซ็ตแล้ว  '+combat.join(' · ')
 }
 const stats={...attrs,atk,def,hp,mp}
 $('stats').textContent='ค่าจากชิ้นที่สวม　'+Object.entries(stats).filter(([,n])=>n).map(([key,v])=>key.toUpperCase()+' +'+v).join(' · ')
 window.fitState={gear:[...gear],bonus,bits:player.rigBits,equipped}
}
function set(ids){gear.splice(0,gear.length,...ids);sync()}
function draw(c,t,m=mode){
 const w=c.canvas.width,h=c.canvas.height
 c.save();c.scale(w/500,h/484)
 const a=backdrop.width/2,b=backdrop.height/2,sw=Math.min(a,b)*.83
 c.drawImage(backdrop,a-sw,b-sw,sw*2,sw*2,0,0,500,484)
 c.fillStyle='rgba(10,28,25,.23)';c.fillRect(0,0,500,484)
 player.moving=m===1
 player.wx=m===1?t*132:0
 player.action=m===2?{kind:'basic',move:{moveId:'assassin.basic'},startAt:t-t%1.1,facing:player.facing,angle:0}:undefined
 c.translate(250,431);c.scale(3.82,3.82);c.translate(-player.x,-player.y)
 art.paint(c,player,t,false)
 c.restore()
}
async function init(){
 await Promise.all([art.ready(),backdrop.decode()])
 art.set(player,true)
 player.look.set(sex)
 for(const [i,label] of labels.entries()){
  const row=document.createElement('div');row.className='row'
  row.innerHTML='<div>'+label+'<small>'+(i===3?'มือหลัก':i===4?'มือรอง':'ทุกคลาส')+'</small></div>'
  $('items').appendChild(row)
  if(i<3){
   const select=document.createElement('select')
   select.setAttribute('aria-label',label)
   select.add(new Option(label+'  •  ถอด',''))
   const available=Object.values(EQUIPMENT).filter(def=>def.slot===keys[i]&&def.minLevel<=15&&!def.itemTypeId.includes('novice-b-')&&allowsEquipment(def,'assassin'))
   for(const {itemTypeId:id,minLevel} of available.sort((a,b)=>a.minLevel-b.minLevel)){
    select.add(new Option(label+'  •  Lv.'+minLevel+'  '+ITEM_TYPES[id].name,id))
   }
   select.onchange=()=>{gear[i]=select.value||null;sync()}
   $('others').appendChild(select);selectors.push(select)
  }
  for(const id of [full[i],prior[i],null]){
   const btn=clicked(row,id?ITEM_TYPES[id].name:'ถอด',()=>{gear[i]=id;sync()})
   if(id){
    const def=equipmentOf(id)
    if(!def||def.slot!==keys[i]||!allowsEquipment(def,'assassin'))throw Error(id)
    const img=new Image();img.src=pickItemIcon(id,64).url;btn.prepend(img)
   }else btn.className='out'
   buttons.push({btn,id,i})
  }
 }
 ;['ครบเซ็ต','ผสมชุด','ชุด 03','ถอดทั้งหมด'].forEach((name,i)=>clicked($('presets'),name,()=>set(presets[i])))
 ;['ยืน','เดิน','โจมตี'].forEach((name,i)=>clicked($('motion'),name,()=>{mode=i;clock=0;for(const [j,b] of [...$('motion').children].entries())b.classList.toggle('on',i===j)}))
 $('motion').firstChild.click()
 clicked($('motion'),'กลับด้าน',()=>player.facing*=-1)
 clicked($('motion'),'ชาย / หญิง',()=>{sex=sex.startsWith('M')?'F01:3:0':'M01:3:0';player.look.set(sex)})
 clicked($('rolls'),'ค่าพื้นฐาน',()=>{sample=false;sync()})
 clicked($('rolls'),'สุ่มตัวอย่างออปชัน',()=>{
  for(const id of full)rolled.set(id,rollForestQuality(id,id,Math.random))
  sample=true;sync()
 })
 set(full)
 const context=$('field').getContext('2d')
 let last=0
 function frame(now){
  const ready=outfitReady(player.rigBits)&&noviceReady(player.rigBits)&&!!player.look.head
  window.fitReady=ready
  if(ready){
   clock+=Math.min(.05,(now-last)/1000)
   draw(context,clock)
  }
  $('waiting').hidden=ready
  last=now;requestAnimationFrame(frame)
 }
 window.fitFrame=(m,t)=>draw(context,t,m)
 requestAnimationFrame(frame)
}
init().catch(e=>{$('waiting').textContent=e.message;console.error(e)})
