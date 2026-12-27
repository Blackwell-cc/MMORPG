import {trails,drawSlashes} from './slash.mjs'
import {strike,first,second,third,duration} from './attack.mjs'
import {load,draw,pose,screen,speed,stride,gaitScale,sets,options} from './rig.mjs'
import {StrideLean} from '../../packages/client/src/art/world/stride-lean.ts'
const paths=trails(pose(0,0))
const strideLean=new StrideLean()
const el=id=>document.getElementById(id)
const names={assassin:'Assassin',warrior:'Warrior',archer:'Archer',mage:'Mage'}
const img=await load(window.artSources)
const kits=structuredClone(sets)
const clothes=['body','cape','legs','boots','gloves','head']
const held=new Set(), samples={}
const views=['solo','original','pair','zoom']
let view='solo',face=1,auto=false,paused=false,slow=false,guide=false
let time=0,amount=0,distance=0,x=0,y=0,previous=0
let phase=.47,lean=0,walking=false,start=0,legTime=0,scroll=0
let effects=true
el('fx').onclick=()=>{effects=!effects;update()}
let chestAngle=0
let attacking=false,loop=false,elapsed=0
const ready=()=>kits.assassin.right==='dagger' && kits.assassin.left==='dagger'
const seek=el('seek')
seek.max=duration
function startAttack(repeat,at=0,freeze=false){
 if(!ready()) return
 held.clear()
 auto=false
 attacking=true
 loop=repeat
 elapsed=at
 paused=freeze
 update()
}
function cancelAttack(){
 attacking=loop=false
 elapsed=0
}
el('attack').onclick=()=>startAttack(false)
el('loop').onclick=()=>loop?motion(false):startAttack(true)
seek.oninput=()=>startAttack(false,Number(seek.value),true)
function advance(dt){
 if(attacking && dt>0){
  elapsed+=dt
  if(loop) elapsed%=duration+300
  else if(elapsed>=duration){cancelAttack();update()}
 }
 const ms=Math.min(duration,Math.round(elapsed))
 seek.value=ms
 const label=ms===0 || ms===duration?'พัก':ms<first-50?'เตรียม':ms<second-75?'1 ขวา '+(face>0?'↖':'↗')
  :ms<third-95?'2 ซ้าย '+(face>0?'→':'←'):ms<third+110?'3 ขวา '+(face>0?'↙':'↘'):'คืนท่า'
 const value=ready()?label+' · '+(ms/1000).toFixed(2)+' วิ':'ใส่มีดทั้งสองมือ'
 if(el('beat').value!==value) el('beat').value=value
}
const partner=()=>el('partner').value
const moving=()=>auto||held.size>0
function pressed(id,on){el(id).setAttribute('aria-pressed',String(on))}
function setView(id){
 view=id
 x=0
 y=0
 legTime=0
 for(const key of views) pressed(key,view===key)
 const labels=view==='original'?['ภาพ A ที่รับไว้','โครง Assassin']:view==='pair'?['Assassin',names[partner()]]:[]
 el('legend').replaceChildren(...labels.map(label=>{
  const span=document.createElement('span')
  span.textContent=label
  return span
 }))
}
function update(){
 const kit=kits.assassin
 for(const key in options) el('slot-'+key).value=kit[key]
 for(const id in sets) pressed('set-'+id,clothes.every(key=>kit[key]===sets[id][key]))
 pressed('walk',moving())
 if(!ready()) cancelAttack()
 for(const id of ['attack','loop','seek']) el(id).disabled=!ready()
 pressed('idle',!moving()&&!attacking)
 pressed('loop',loop)
 pressed('attack',attacking&&!loop)
 pressed('slow',slow)
 pressed('pause',paused)
 pressed('rig',guide)
 pressed('fx',effects)
 pressed('left',face<0)
 pressed('right',face>0)
 el('pause').textContent=paused?'เล่นต่อ':'หยุดภาพ'
 el('mode').textContent=(paused?'หยุดภาพ':attacking?'ฟันขวา → ซ้าย → ขวา':moving()?'เดิน':'ยืนพัก')+' · หัน'+(face>0?'ขวา':'ซ้าย')+' · '+options.body[1][kit.body]
}
for(const id in names){
 const b=document.createElement('button')
 b.id='set-'+id
 samples[id]=document.createElement('canvas')
 b.append(samples[id],names[id])
 b.onclick=()=>{
  for(const key of clothes) kits.assassin[key]=sets[id][key]
  update()
 }
 el('sets').append(b)
 if(id!=='assassin'){
  el('partner').add(new Option(names[id],id))
  kits[id].right=kits[id].left='none'
 }
}
for(const [key,[label,choices]] of Object.entries(options)){
 const row=document.createElement('label')
 row.className='slot'
 const select=document.createElement('select')
 select.id='slot-'+key
 for(const [value,name] of Object.entries(choices)) select.add(new Option(name,value))
 select.onchange=()=>{
  kits.assassin[key]=select.value
  update()
 }
 row.append(label,select)
 el('slots').append(row)
 if(clothes.includes(key)) el('part').add(new Option(label,key))
}
for(const v of views) el(v).onclick=()=>setView(v)
el('partner').onchange=()=>setView('pair')
el('part').onchange=()=>{
 el('swap').textContent='⇄ สลับ'+(el('part').value==='all'?'ชุด':options[el('part').value][0])
 setView('pair')
}
el('swap').onclick=()=>{
 const a=kits.assassin,b=kits[partner()]
 const part=el('part').value
 for(const key of part==='all'?clothes:[part]) [a[key],b[key]]=[b[key],a[key]]
 if(view!=='pair') setView('pair')
 update()
}
el('reset').onclick=()=>{
 for(const id in kits) for(const key of clothes) kits[id][key]=sets[id][key]
 kits.assassin.left=kits.assassin.right='dagger'
 update()
}
function motion(walk){
 cancelAttack()
 legTime=0
 auto=walk
 paused=false
 held.clear()
 update()
}
function turn(dir){
 legTime=0
 face=dir
 update()
}
el('idle').onclick=()=>motion(false)
el('walk').onclick=()=>motion(true)
el('left').onclick=()=>turn(-1)
el('right').onclick=()=>turn(1)
el('rig').onclick=()=>{guide=!guide;update()}
el('pause').onclick=()=>{paused=!paused;update()}
el('slow').onclick=()=>{slow=!slow;update()}
const keys={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,KeyW:0,ArrowUp:0,KeyS:0,ArrowDown:0}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey) return
 if(e.target.tagName==='SELECT' && !['KeyA','KeyD','KeyW','KeyS'].includes(e.code)) return
 if(e.code==='KeyJ' && !e.repeat) startAttack(false)
 if(e.target===seek && e.code.startsWith('Arrow')) return
 if(e.code==='Space' && e.target.tagName!=='BUTTON'){
  e.preventDefault()
  if(!e.repeat) el('pause').click()
 }
 if(!(e.code in keys)) return
 e.preventDefault()
 if(e.repeat) return
 if(keys[e.code]===0 && view!=='zoom') setView('zoom')
 cancelAttack()
 held.add(e.code)
 legTime=0
 auto=paused=false
 turn(keys[e.code]||face)
})
window.addEventListener('keyup',e=>{
 if(!held.delete(e.code)) return
 for(const code of held) if(keys[code]) face=keys[code]
 update()
})
window.addEventListener('blur',()=>{held.clear();update()})

function surface(cv){
 const width=cv.clientWidth,height=cv.clientHeight
 const density=Math.max(2,devicePixelRatio)
 if(cv.width!==Math.round(width*density)||cv.height!==Math.round(height*density)){
  cv.width=Math.round(width*density)
  cv.height=Math.round(height*density)
 }
 const c=cv.getContext('2d')
 c.setTransform(density,0,0,density,0,0)
 c.clearRect(0,0,width,height)
 c.imageSmoothingQuality='high'
 return {c,width,height}
}
function thumbnails(){
 for(const [id,cv] of Object.entries(samples)){
  const {c,width,height}=surface(cv)
  draw(c,img,sets[id],width/2,height-5,Math.min((height-9)/530,width/340),1,pose(0,0))
 }
}
function paint(dt){
 const {c,width,height}=surface(el('hero'))
 const pair=view==='original'||view==='pair'
 const field=view==='zoom'
 const column=pair?width/2:width
 const ground=height*(field ? .64 : pair ? .85 : .91)
 const size=field?screen:Math.min((ground-20)/515,column/660)
 // In the magnified views the camera follows both heroes. At 100% walk
 // across the field with the same world units per second as the client.
 time+=dt
 legTime+=dt
 const limit=Math.max(0,width/2-330*size)
 const key=(a,b)=>Number(held.has(a)||held.has(b))
 const dx=auto?face:key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
 const dy=field?key('KeyS','ArrowDown')-key('KeyW','ArrowUp'):0
 const step=speed*dt/1000/Math.max(1,Math.hypot(dx,dy))
 let travel=Math.hypot(dx,dy)*step
 if(field){
  const lastX=x,lastY=y
  const px=screen/gaitScale
  x=Math.min(limit,Math.max(-limit,x+dx*step*px))
  y=Math.min(height-ground-12,Math.max(115-ground,y+dy*step*px))
  travel=Math.hypot(x-lastX,y-lastY)/px
  if(auto && x*face>=limit && dt>0) turn(-face)
 }else{
  scroll+=dx*step*size/gaitScale
  if(auto && legTime>=2100) turn(-face)
 }
 if(dt>0){
  const stepping=travel>0
  if(stepping!==walking){
   walking=stepping
   start=time
   if(walking) phase=.47
  }
  amount=walking?Math.min(1,(time-start)/92):0
  distance+=travel
  phase=(phase+travel/stride)%1
  lean=strideLean.sample(time/1000,walking)
 }
 if(field){
  const factor=Math.max(width/img.field.width,height/img.field.height)
  const w=img.field.width*factor,h=img.field.height*factor
  c.drawImage(img.field,(width-w)/2,(height-h)*.64,w,h)
 }else{
  c.save()
  c.globalAlpha=.06
  c.drawImage(img.field,0,0,width,height)
  c.restore()
  c.strokeStyle='#b6995c77'
  c.beginPath()
  const interval=70*size
  for(let i=interval-scroll%interval;i<width-22;i+=interval){
   if(i<22) continue
   c.moveTo(i,ground)
   c.lineTo(i,ground+5)
  }
  c.moveTo(22,ground)
  c.lineTo(width-22,ground)
  if(pair){c.moveTo(column,20);c.lineTo(column,height-20)}
  c.stroke()
 }
 advance(dt)
 const base=pose(time,phase*stride,amount,lean)
 const r=attacking?strike(elapsed,pose(time,0)):base
 chestAngle=r.chest.a
 if(view==='original'){
  c.save()
  c.translate(column/2,ground)
  c.scale(size*face,size)
  c.drawImage(img.shadow,-171,-34,355,69)
  const unit=69.3/(screen*(1440-450))
  c.scale(unit,unit)
  c.drawImage(img.approved,-554,-1440)
  c.restore()
 }
 const center=view==='original'?1.5*column:column/2
 draw(c,img,kits.assassin,center+x,ground+y,size,face,r,guide)
 if(effects && attacking) drawSlashes(c,paths,elapsed,r,center+x,ground+y,size,face)
 if(view==='pair'){
  const other=partner()==='archer'?pose(time,phase*stride,amount,lean,'archer'):base
  draw(c,img,kits[partner()],column*1.5+x,ground,size,face,other,guide,partner())
 }
}

function frame(ms){
 const delta=previous?Math.min(65,ms-previous):0
 previous=ms
 paint(paused?0:delta*(slow ? .25 : 1))
 requestAnimationFrame(frame)
}
setView('solo')
if(matchMedia('(prefers-reduced-motion: reduce)').matches) motion(false)
else startAttack(true)
new ResizeObserver(thumbnails).observe(el('sets'))
thumbnails()
requestAnimationFrame(frame)
window.preview={
 get attacking(){return attacking},
 get elapsed(){return elapsed},
 get kit(){return {...kits.assassin}},
 get other(){return {...kits[partner()]}},
 get face(){return face},
 get moving(){return moving()},
 get distance(){return distance},
 get amount(){return amount},
 get lean(){return lean},
 get chestAngle(){return chestAngle},
 get phase(){return phase},
 get y(){return y}
}
