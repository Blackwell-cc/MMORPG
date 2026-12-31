import {WarriorView} from '../src/art/world/warrior.ts'
import {MageArt} from '../src/art/world/mage-art.ts'
import {ArcherArt} from '../src/art/world/archer-art.ts'
import * as cleric from '../src/art/world/cleric-art.ts'
import * as assassin from '../src/art/world/assassin-art.ts'
import {MapArt} from '../src/art/world/map-art.ts'
import {outfitReady} from '../src/art/world/outfit-layers.ts'
import {noviceReady} from '../src/art/world/novice-outfit.mjs'
import {lookBits,FOREST_GEAR} from '../src/logic/warrior-look.ts'
import {UNIT} from '../src/art/world/units.ts'
import {FOREST_STAIRS,WATCHTOWER} from '@upclass/shared/data/maps.ts'
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts'
import {MAGE_BASIC} from '@upclass/shared/data/mage.ts'
import {ARCHER_BASIC} from '@upclass/shared/data/archer.ts'
import {ITEM,ITEM_TYPES} from '@upclass/shared/data/items.ts'
import queenLoot from '../../../previews/forest-stairs-loot/loot.json'
import {forestIcons} from '../src/art/ui/forest-icons.ts'
import {pickItemIcon} from '../src/art/ui/item-art.ts'
const forge=location.pathname.endsWith('/furnace-fit.html')
const loot=forge?(await import('../../../previews/watchtower-loot/loot.json')).default:queenLoot
const icons=import.meta.glob('../../../previews/forest-stairs-loot/icons/*.png',{eager:true,query:'?url',import:'default'})
const $=id=>document.getElementById(id),canvas=$('view'),c=canvas.getContext('2d')
const image=async src=>{const i=new Image();i.src=src;await i.decode();return i}
const names=['Warrior','Mage','Archer','Assassin','Cleric'],slots=['head','body','legs','right-hand','left-hand']
const slotLabels=['รัดเกล้า','เกราะ','กางเกง','มือหลัก','มือรอง']
const mage=new MageArt(),archer=new ArcherArt(),targets=new Map(),imgs={}
const actors=names.map(id=>new WarriorView(id,true))
const field=new MapArt(forge?WATCHTOWER:FOREST_STAIRS,()=>1.5)
const view=forge?{x:460,y:1790,width:1280,height:680}:{x:533,y:2530,width:1280,height:680}
const main=['sword','staff','bow','dagger','staff']
const off=[ITEM.travelerShield,ITEM.puffcapBook,ITEM.oakQuiver,'fsq-dagger-off',ITEM.puffcapBook]
const ids=i=>forge?['wtfb-crown','wtfb-cuirass','wtfb-legs','wtfb-'+main[i],'wtfb-'+['shield','book','quiver','dagger-off','book'][i]]:['fsq-crown','fsq-cuirass','fsq-legs','fsq-'+main[i],off[i]]
const small=()=>innerWidth<660
let selected=small()?0:-1,mode=0,face=1,t=0,lastAttack=-10,dx=0,dy=0,target,zoom=1,paused=false,loaded=false
const keys=new Set(),worn=actors.map(()=>slots.map(()=>true))
function button(group,label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;$(group).append(b);return b
}
function pressed(b,on){b.setAttribute('aria-pressed',on)}
function sync(){
 const all=selected<0
 canvas.height=small()?(all?1050:2060):(all?870:1110)
 const index=all?0:selected
 actors.forEach((a,i)=>{
   if(!worn[i][3]){archer.cancel(a.id);mage.cancel(a.id);a.action=undefined}
   a.setGear(lookBits(Object.fromEntries(ids(i).map((id,s)=>[slots[s],worn[i][s]?id:undefined]))))
 })
 for(const [id,choice] of [['roles',selected+1],['moves',mode]]) Array.from($(id).children).forEach((b,j)=>pressed(b,choice===j))
 $('slots').replaceChildren()
 ids(index).forEach((id,s)=>{
   const piece=loot.items.find(row=>row.id===id)
   const title=all&&s>=3?['อาวุธประจำอาชีพ','อุปกรณ์มือรอง'][s-3]:piece?.name||ITEM_TYPES[id].name
   const on=all?worn.every(row=>row[s]):worn[index][s]
   const b=button('slots','',()=>{worn.forEach((row,k)=>{if(all||k===index)row[s]=!on});sync()})
   const im=new Image()
   if(forge)im.src=forestIcons[id]
   else if(piece)im.src=icons['../../../previews/forest-stairs-loot/'+piece.icon]
   else im.src=pickItemIcon(id,64).url
   im.alt='';const text=document.createElement('div'),tag=document.createElement('em')
   tag.textContent=slotLabels[s]+' · '+(on?'สวมอยู่':'สวมใส่')
   text.append(tag,title);b.append(im,text);pressed(b,on)
 })
}
function reset(){dx=dy=0;target=undefined;keys.clear()}
function setMode(m){reset();mode=m;paused=false;lastAttack=-10;actors.forEach(p=>p.action=undefined);archer.cancel("Archer");mage.cancel("Mage");mage.cancel("Cleric");sync()}
;['เทียบ 5 อาชีพ',...names].forEach((v,i)=>button('roles',v,()=>{selected=i-1;reset();sync()}))
;['ยืน','เดิน','วิ่ง','โจมตี'].forEach((v,i)=>button('moves',v,()=>setMode(i)))
button('actions','กลับด้าน',()=>face*=-1)
const pause=button('actions','หยุดภาพ',()=>{paused=!paused})
button('actions','ถอดทั้งหมด',()=>{worn.forEach((r,i)=>{if(selected<0||selected===i)r.fill(false)});sync()})
button('actions','ใส่ครบชุด',()=>{worn.forEach((r,i)=>{if(selected<0||selected===i)r.fill(true)});sync()})
addEventListener('resize',sync)
addEventListener('keydown',e=>{
 if(e.repeat)return
 if(e.code==='Space'){e.preventDefault();setMode(3)}
 if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){e.preventDefault();target=undefined;if(selected<0){selected=0;sync()}keys.add(e.code);if(mode||paused){mode=0;paused=false;actors.forEach(p=>p.action=undefined);sync()}}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>keys.clear())
canvas.onpointerdown=e=>{
 const r=canvas.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
 if(selected<0){selected=Math.min(4,Math.floor(x*5));reset();sync();return}
 setMode(0);target=[(x-.5)*canvas.width/zoom,(y-.81)*canvas.height/zoom]
}
function attack(){
 lastAttack=t
 actors.forEach((a,i)=>{
  if(!worn[i][3]&&!(i===3&&worn[i][4]))return
  const move=i===0?WARRIOR_BASIC_COMBO[0]:i===2?ARCHER_BASIC:i===3?{moveId:'assassin.basic'}:MAGE_BASIC
  if(i===0||i===3)a.action={kind:'basic',move,combo:0,startAt:t,hitStopped:false,angle:face>0?0:Math.PI,facing:face}
  else (i===2?archer:mage).cast({moveId:move.moveId,angle:face>0?0:Math.PI,actorId:a.id,actionId:a.id+t},t,1)
 })
}
function draw(dt){
 t+=dt
 const all=selected<0
 zoom=all?(mode===3?3.03:4.25):small()?(mode===3?8.35:10.95):5.85
 const axis=(a,b)=>Number(keys.has('Key'+a)||keys.has('Arrow'+b))
 let x=axis('D','Right')-axis('A','Left'),y=axis('S','Down')-axis('W','Up')
 if(target){x=target[0]-dx;y=target[1]-dy;if(Math.hypot(x,y)<4){x=y=0;target=undefined}}
 const len=Math.hypot(x,y)
 if(len){if(Math.abs(x)>1e-5)face=Math.sign(x)
   dx=Math.max(-canvas.width*.34/zoom,Math.min(canvas.width*.34/zoom,dx+x/len*dt*70))
   dy=Math.max(-canvas.height*.046/zoom,Math.min(canvas.height*.07/zoom,dy+y/len*dt*70))
   if(target&&(Math.abs(dx)>=canvas.width*.34/zoom||Math.abs(dy)>=canvas.height*.07/zoom))target=undefined
 }
 if(mode===3&&t-lastAttack>1.22)attack()
 const bgScale=Math.max(canvas.width/view.width,canvas.height/view.height)
 c.save();c.scale(bgScale,bgScale);c.translate(canvas.width/2/bgScale-(forge?1100:1172),canvas.height/2/bgScale-(forge?2130:2890))
 field.drawGround(c,view);field.drawFlat(c,view)
 const objects=field.depthSortables(view,undefined,performance.now())
 objects.sort((a,b)=>a.y-b.y).forEach(o=>o.draw(c));c.restore()
 c.fillStyle='#081e2070';c.fillRect(0,0,canvas.width,canvas.height)
 actors.forEach((a,i)=>{
  if(!all&&selected!==i)return
  a.moving=a.walkIntent=mode===1||mode===2||len>0
  a.wx+=dt*face*(mode===1?85:mode===2?235:len?142:0)
  a.facing=face
  const px=(all?(mode===3?385+i*435:(i+.5)*480):1200)+(all?0:dx*zoom),py=canvas.height*.81+dy*zoom
  c.save();c.translate(px,py);c.scale(zoom*UNIT,zoom*UNIT);c.translate(-a.x,-a.y)
  if(i===0)a.rig.draw(a,c,imgs,t,a.x,a.y,null,false)
  else if(i===3)assassin.paint(c,a,t,false)
  else (i===2?archer:mage).draw(c,imgs,a,t,false,targets)
  c.restore()
  c.save();c.translate(px,py+canvas.height*.092);c.scale(small()&&!all?2.6:1,small()&&!all?2.6:1)
  c.fillStyle='#092522e8';c.strokeStyle='#d4a264';c.lineWidth=2;c.beginPath();c.roundRect(-121,-35,242,69,34);c.fill();c.stroke()
  c.font='36px Prompt';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe1a6';c.fillText(a.id,0,1);c.restore()
 })
}
async function init(){
 if(!FOREST_GEAR.some(x=>x.id===ids(0)[3]))throw Error('เปิดด้วย node tools/'+(forge?'furnace':'queen')+'-room.mjs')
 for(const a of actors)a.starterOutfit=true
 mage.set('Mage',true);mage.set('Cleric',true,true);archer.set('Archer',true);assassin.set(actors[3],true)
 sync()
 await Promise.all([assassin.ready(),cleric.ready(),...Object.entries({idle:'v62/warrior/idle',rig:'v99g/rig',wolfShield:'v93-extra/azure-wolf-shield',travelerShield:'v93-extra/traveler-shield',shadow:'v62/warrior/shadow'}).map(async ([k,v])=>imgs[k]=await image('/art/'+v+'.png'))])
 let last=0
 function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now
  field.update(view)
  const s=field.stats()
  const ok=actors.map(p=>outfitReady(p.rigBits)&&noviceReady(p.rigBits,true)).every(Boolean)&&mage.ready()&&archer.ready()&&s.ready&&s.tilesLoaded>0
  loaded=ok
  if(ok){
    $('loading').textContent=''
    draw(paused?0:dt)

  }
  if(pause.textContent!==(paused?'เล่นต่อ':'หยุดภาพ'))pause.textContent=paused?'เล่นต่อ':'หยุดภาพ'
  requestAnimationFrame(frame)
 }
 window.fitState=()=>({loaded,mode,selected,face,t,age:t-lastAttack,worn,bits:actors.map(a=>a.rigBits),map:field.stats(),dx,dy})
 requestAnimationFrame(frame)
}
init().catch(e=>{$('loading').textContent=e.message;console.error(e)})
