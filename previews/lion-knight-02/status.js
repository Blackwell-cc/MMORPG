export const info=[
 'กวาดแสง 7 ตัว ใช้เดช 1 ขั้นเพิ่ม 60% ATK',
 'กระโดดปักโล่ 8 ตัวรอบจุดตก ชะงัก 0.7 วิ เปิดเกราะ 5 วิ บอสลดครึ่งและไม่ชะงัก',
 'ดึง 8 ตัว ฟ้าผ่าและยั่วยุ 4 วิ บอสไม่ถูกดึง',
 'โล่ตาม HP สูงสุด ลดดาเมจและกันกระเด็นจากมอนทั่วไป 10 วิ',
 'จบคอมโบปล่อยคลื่นทะลุแนว แรงขึ้นถ้าเปิดเกราะ',
 'ถูกตีระหว่างปราการ ปล่อยสายฟ้าสวน 5 ตัว',
 'เพิ่ม HP สูงสุด เมื่อ HP ต่ำกว่า 30% ได้เกราะ 5 วิ',
 'ผ่าพื้นแล้วระเบิด 10 ตัว ใช้เดชทั้งหมด +40% ATK ต่อขั้น'
]
export const elementName=id=>['แสง','ดิน','สายฟ้า','ดิน','แสง','สายฟ้า','ติดตัว','แสง'][ids.indexOf(id)]
export function details(id,actual,planned,milestone){
 const i=ids.indexOf(id),max=limits[i]
 const label=['ปกติ / เดช (% ATK)','ATK / ลด DEF','พลังสายฟ้า (% ATK)','ลดดาเมจ / เกราะ','ปกติ / เปิดเกราะ','สะท้อน (% ATK)','เพิ่ม HP / เกราะ','ฟัน / ระเบิด (% ATK)'][i]
 const val=r=>{const [a,b]=values(id,r);return a+'%'+([2,5].includes(i)?'':' / '+b+'%')}
 const col=(kind,title,rank)=>({kind,title,rank,value:val(rank)})
 const columns=[col('actual','ปัจจุบัน',actual)]
 if(planned>actual)columns.push(col('plan','ในแผน',planned))
 if(planned<max)columns.push(col('next','ถัดไป',planned+1))
 return {columns,label,delta:planned>=max?'ระดับสูงสุด':['+15% ATK','+25% / +2%','+20% ATK','+3% / +2%','+10% / +15%','+15% ATK','+2% / +3%','+60% / +30%'][i],bonuses:[max===10?5:3,max].map(r=>milestone(r,val(r),actual,planned))}
}
export function guide(board){
 const card=document.createElement('div')
 card.style.cssText='position:absolute;left:490px;top:324px;width:222px;padding:13px;border:1px solid #c09653;border-radius:10px;background:#fff5d9dc;color:#72431d;font:500 14px/1.65 Prompt,Tahoma;text-align:center'
 card.innerHTML='<b style="color:#184a4e;font-size:17px">เดชราชสีห์ · 5 ขั้น</b><br>จบคอมโบหรือปักโล่โดน +1<br>ตั้งโล่รับทันท่วงที +2<br>ใช้เดชทั้งหมดกับท่าใหญ่<br>เปิดผ่าปฐพีเมื่อใช้ 15 แต้ม<br>และครบเงื่อนไขทั้งสองสาย'
 board.append(card)
}
let wall=0,life=0,pulse=-1e6,energy=0,charge=0
const events=[],marks=new Map()
export const spent=()=>charge
export function castEvent(e,sid){if(e.actorId===sid&&e.lion)charge=e.lion.used||0}
export function hitEvent(e,sid){
 const at=performance.now()
 if(e.lionBreak)marks.set(e.targetId,{pct:e.lionBreak,until:at+5000})
 if(e.targetId===sid&&e.lionHeart)pulse=at
 if(e.lionProc?.owner===sid)events.push({...e.lionProc,amount:e.damage,at,target:e.targetId})
}
export function sync(mine,now){
 wall=mine?.hp>0?Math.max(0,mine.guardUntil-now):0
 life=mine?.hp>0&&mine.rootShieldUntil>now?mine.rootShield:0
 energy=wall>0?mine.rallyShield??0:0
}

export function fork(el,a,b){
 const n=document.createElement('div')
 n.style.cssText='position:absolute;left:147px;top:28px;width:324px;height:60px;border:2px solid #a15a20;border-bottom:none;border-radius:6px 6px 0 0;pointer-events:none'
 n.innerHTML='<span style="position:absolute;top:-10px;left:162px;border-radius:4px;background:#a15a20;color:#fff5da;font:600 13px/21px Prompt;padding:0 7px">Lv. 5</span><i style="position:absolute;top:55px;left:-64px;width:64px;height:2px;background:#a15a20"></i><i style="position:absolute;right:-2px;top:56px;width:99px;height:78px;transform:translateX(97px);border-left:2px solid #a15a20;border-bottom:2px solid #a15a20"></i>'
 el.append(n)
}
function arc(c,x,y,r,col,w,start=0,end=6.284){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke()
}
function spark(c,x,y,r,col){
 c.fillStyle=col;c.beginPath()
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,d=i%2?r*.2:r
  c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)
 }
 c.fill()
}
function bolt(c,x,y,age,calm){
 const seed=calm?0:Math.floor(age/69)
 c.beginPath();c.moveTo(0,-48)
 for(let i=1;i<9;i++)c.lineTo(x*i/9+Math.sin(seed+i*5)*12,-48+(y+48)*i/9+Math.cos(seed+i*3)*14)
 c.lineTo(x,y)
 for(const [color,w] of [['#451cad9e',15],['#c875ff',7],['#fffbe7',2.6]]){
  c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 spark(c,x,y,22,'#f7d3ff')
}
function aegis(c,t,hp,calm){
 c.save()
 c.translate(0,-53)
 const ink=hp?'#ff5178':'#42deff'
 const g=c.createRadialGradient(0,0,30,0,0,84)
 g.addColorStop(0,'#19155400');g.addColorStop(.82,ink+'25');g.addColorStop(1,ink+'a2')
 c.fillStyle=g;c.beginPath();c.arc(0,0,84,0,6.284);c.fill()
 arc(c,0,0,83,ink,2.3)
 for(let i=0;i<6;i++){
  const a=i*1.047+(calm?0:t*.0014)
  arc(c,0,0,88,'#ffe28a',2,a,a+.73)
  const x=Math.cos(a)*86,y=Math.sin(a)*67
  spark(c,x,y,i%2?7:13,'#fff8ce')
 }
 c.restore()
}
// Keep the original monster meter, including stun and damage trail, beside the airborne head.
export function clearFace(p,m,now,calm,unit){
 if(!p||m.hidden||m.hp<=0||Math.abs(m.x-p.x)>=65)return 0
 const up=labelRise(p.action,now,calm)/unit
 const stunned=m.stunLook(now)
 if(!up&&!stunned)return 0
 const y=m.y+(stunned?52:-m.barOffset())
 const gap=Math.abs(y-(p.y-up-74))
 return Math.sign(m.x-p.x||1)*(65-Math.abs(m.x-p.x))*Math.min(stunned?1:Math.min(1,up/14),Math.max(0,(54-gap)/17))
}
export function foreground(c,p,monsters,calm,numbers,now,unit){
 if(!p)return
 const t=performance.now()
 c.save();c.translate(p.x,p.y);c.lineJoin='round'
 if(wall>0||life>0){
  c.save();c.translate(0,-labelRise(p.action,now,calm)/unit)
  aegis(c,t,life>0,calm);c.restore()
 }
 if(t-pulse<980){
  const f=(t-pulse)/980
  c.save();c.globalAlpha*=Math.min(1,(1-f)*3)
  c.translate(-108,-70-43*f)
  c.fillStyle='#ff295b';c.strokeStyle='#ffe486';c.lineWidth=3
  c.beginPath();c.moveTo(0,19);c.bezierCurveTo(-47,-6,-12,-33,0,-12);c.bezierCurveTo(12,-33,47,-6,0,19);c.fill();c.stroke()
  spark(c,0,-4,14,'#fff6b2');c.restore()
 }
 for(const [id,m] of marks){
  const mob=monsters.get(id)
  if(!mob||mob.hp<=0||m.until<t){marks.delete(id);continue}
  c.save();c.translate(mob.x-p.x+24,mob.y-p.y-19)
  c.strokeStyle='#4c241c';c.fillStyle='#ffc14c';c.lineWidth=3
  c.beginPath();c.moveTo(-9,-9);c.lineTo(9,-9);c.lineTo(7,3);c.lineTo(0,10);c.lineTo(-7,3);c.closePath();c.fill();c.stroke()
  c.beginPath();c.moveTo(3,-10);c.lineTo(-3,0);c.lineTo(2,0);c.lineTo(-1,9);c.stroke()
  c.restore()
 }
 if(numbers){
  for(const [i,id] of [reflect,edge].entries()){
   const group=events.filter(e=>e.id===id&&t-e.at<700)
   if(group.length){
    const sum=group.reduce((s,e)=>s+e.amount,0),x=p.facing<0?159:-159
    c.save();c.textAlign="center";c.lineWidth=4;c.strokeStyle="#201227"
    c.font="600 16px Prompt,Tahoma";c.fillStyle=i?"#ffe488":"#edbcff"
    const str=(i?"พิพากษา ":"สะท้อน ")+sum
    c.strokeText(str,x,-53+i*24);c.fillText(str,x,-53+i*24);c.restore()
   }
  }
 }
 const seen=new Set()
 while(events.length&&t-events[0].at>516)events.shift()
 for(const e of events){
  const age=t-e.at,m=monsters.get(e.target)
  if(!m)continue
  c.save();c.globalAlpha*=Math.min(1,(516-age)/238)*(calm?.6:1)
  if(e.id===reflect)bolt(c,m.x-p.x,m.y-p.y-22,age,calm)
  else if(!seen.has(e.actionId)){
   seen.add(e.actionId)
   c.translate(e.x/1.23-p.x,e.y/1.23-p.y-34);c.rotate(e.angle)
   const x=296*Math.min(1,.3+age/234)
   const g=c.createLinearGradient(0,0,x,0)
   g.addColorStop(0,'#ffb03200');g.addColorStop(.7,'#ff9827ce');g.addColorStop(1,'#fff6b3')
   c.beginPath();c.moveTo(0,-6);c.lineTo(x-42,-11);c.lineTo(x,0);c.lineTo(x-42,11);c.lineTo(0,6)
   c.fillStyle=g;c.fill()
   c.strokeStyle='#fffaca';c.lineWidth=3;c.beginPath();c.moveTo(32,0);c.lineTo(x,0);c.stroke()
   arc(c,x-50,0,46,'#ffed85',4,-1.35,1.35)
   spark(c,x,0,27,'#fff')
  }
  c.restore()
 }
 c.restore()
}
export const passiveAction=id=>events.some(e=>e.actionId===id)
export const shake=id=>matchMedia('(prefers-reduced-motion: reduce)').matches?0:id===king?14:id===roar?9:8
export const first=id=>{
 const name=['ดาบกวาด','กระแทกโล่','คำรามท้ารบ','ตั้งโล่','ดาบกวาด','สวนจังหวะ','ตั้งหลัก','โล่สะเทือนปฐพี'][ids.indexOf(id)]
 return name?'Warrior · '+name+' Lv. 5 (ห้องทดลองปลดให้แล้ว)':undefined
}
export function emblem(btn,id){
 const type=elements[ids.indexOf(id)]
 if(!type)return
 const [sym,bg]=({light:['✦','#bd7317'],earth:['▲','#935235'],lightning:['ϟ','#713fbd'],none:['♥','#bd3648']})[type]
 const el=document.createElement('span')
 el.style.cssText='position:absolute;left:-7px;top:-6px;color:white;border-radius:50%;font:700 14px/17px Georgia;width:18px;height:18px;z-index:3;border:1px solid #ffe8ac;box-shadow:0 1px 2px #231328;text-align:center;background:'+bg
 el.textContent=sym;el.title=elementName(id);btn.append(el)
}

// Shield occupies only its share of effective health, even at full HP.
export const shieldHp=()=>life+energy
export function lifeBar(draw,c,x,y,w,h,hp,max,panel,self=true){
 const shield=self&&max>0?shieldHp()/max:0
 const span=Math.max(1,hp.fill+shield)
 draw(c,x,y,w,h,hp.fill/span,panel?'health':'life',panel,hp.trail/span,hp.flash)
 if(!shield)return
 const rim=panel?2.5:1.7,inner=w-2*rim,b=h-2*rim
 const from=inner*hp.fill/span
 c.save();c.translate(x+rim,y+rim)
 c.beginPath();c.roundRect(0,0,inner,b,b/2);c.clip()
 const silver=c.createLinearGradient(0,0,0,b)
 for(const [i,color] of ['#ffffff','#e0e4eb','#a4abb9','#727884'].entries())silver.addColorStop(i/3,color)
 c.fillStyle=silver;c.fillRect(from,0,inner*shield/span,b)
 c.fillStyle='#424757';c.fillRect(from-1,0,1,b)
 c.restore()
}

// The defensive aura expires with the server buff, even after its shield breaks.
export function guardFloor(c,p,calm){
 if(!(wall>0))return
 const f=Math.min(1,wall/moves.GUARD.guard.durationMs),tau=2*Math.PI
 const end=-Math.PI/2+tau*f,t=calm?0:performance.now()*.00038
 const col=wall<=3000?'#ffbb61':'#89fffa'
 c.save();c.translate(p.x,p.y);c.scale(1,.48)
 const g=c.createRadialGradient(0,0,6,0,0,117)
 g.addColorStop(0,'#0a398726');g.addColorStop(.76,'#128eec73');g.addColorStop(1,'#85ebff00')
 c.fillStyle=g;c.beginPath();c.arc(0,0,117,0,tau);c.fill()
 arc(c,0,0,98,'#0d244aa6',8)
 arc(c,0,0,98,col,5,-Math.PI/2,end)
 arc(c,0,0,87,'#ffdf87',1.8)
 arc(c,0,0,63,'#a5f7ff',1.6)
 for(let i=0;i<10;i++){
  c.save();c.rotate(i*tau/10)
  c.fillStyle='#193350';c.fillRect(93,-1.8,10,3.6)
  c.rotate(t);c.translate(75,0)
  c.beginPath();c.moveTo(-9,0);c.lineTo(4,-9);c.lineTo(8,0);c.lineTo(4,9);c.closePath()
  c.lineWidth=2;c.strokeStyle=i%2?'#ffecaa':col;c.stroke()
  c.restore()
 }
 spark(c,98*Math.cos(end),98*Math.sin(end),14,'#fff9db')
 c.restore()
}
