import {createCanvas,person,silhouette,title,label,actual,names,zoom,save,bg,rule,text,forest,paper,gold} from './review.mjs'
import {scenery} from '../walk-marker-v96/scenery.mjs'
import {times} from './motion.mjs'

const roster=Object.keys(names),mages=roster.slice(1)
const titles=['ชุดเริ่มต้น','ไม้เท้าเฉียง · ผ้าคลุมสั้น','ตำราเปิด · ปกพับ','ไม้โค้ง · ชายผ้าใบไม้']
function gallery(){
  const w=1536,h=760,sheet=createCanvas(w,h),c=sheet.getContext('2d')
  bg(c,w,h)
  title(c,w,'สามแนวทางของนักเวท','ภาพขยายบนเส้นพื้นเดียวกัน   •   รอเลือกแบบ','01   LOOK')
  c.fillStyle='#dacda8';c.fillRect(60,595,w-120,1.5)
  for(let i=0;i<4;i++){
    const k=roster[i],x=197+i*377
    if(i){
      const g=c.createLinearGradient(0,145,0,700)
      g.addColorStop(0,'#b9ac7c00');g.addColorStop(.4,'#b9ac7c7a');g.addColorStop(1,'#b9ac7c00')
      c.fillStyle=g;c.fillRect(x-188,133,1.6,587)
    }
    person(c,k,x+(i===1?28:i===2?8:i===3?8:0),595,.91)
    label(c,k,x,663,29)
    rule(c,x,682,155,'#b29455')
    text(c,titles[i],x,719,20,'#655947','center','Prompt',500)
  }
  save(sheet,'01-lineup')
}
function poses(){
  const w=1280,h=996,sheet=createCanvas(w,h),c=sheet.getContext('2d')
  bg(c,w,h)
  title(c,w,'จากรวบพลังถึงปล่อยเวท','ปิดแสงทุกภาพ   •   เวลาทดลอง','02   POSE')
  c.fillStyle='#dad3b6';c.fillRect(44,460,w-86,1);c.fillRect(44,762,w-86,1)
  for(const [i,label] of ['รวบพลัง','ปล่อยเวท','เงาดำ'].entries()){
    const y=[305,609,866][i]
    text(c,label,102,y,26,forest)
    text(c,['400 ms','560 ms','ท่ายืน'][i],102,y+33,17,'#846d42')
    rule(c,102,y-42,76,'#beaa78')
  }
  for(const [i,k] of mages.entries()){
    const x=343+370*i
    label(c,k,x,148,26)
    person(c,k,x,434,.54,{t:times[1]})
    person(c,k,x,735,.54,{t:times[2]})
    silhouette(c,k,x+(i===0?9:0),956,.32)
    for(const y of [434,735,956])rule(c,x,y+10,226,'#cbb88e')
  }
  save(sheet,'03-poses')
}
async function field(w,h,number){
  const y0=1970,cx=3770,cy=y0-60
  const scene=await scenery({origin:{y:y0}},w,h,zoom,cx,cy)
  const sheet=createCanvas(w,h),c=sheet.getContext('2d')
  const lineup=(ctx,x,y)=>{
    for(const [i,k] of roster.entries()){
      const px=x+(i-1.5)*195
      person(ctx,k,px,y,actual,{wolf:true})
      ctx.save();ctx.shadowColor='#0f2327';ctx.shadowBlur=4;ctx.shadowOffsetY=2
      text(ctx,k==='W'?'Warrior':k,px,y+36,19,'#fffae3');ctx.restore()
    }
  }
  const y=scene.sy(y0)
  c.drawImage(scene.floor,0,0);lineup(c,w/2,y);c.drawImage(scene.front,0,0)
  save(sheet,'field-'+number)
  if(number===1366){
    const card=createCanvas(916,253),g=card.getContext('2d')
    g.drawImage(sheet,458-w/2,187-Math.round(y))
    g.fillStyle=forest;g.fillRect(0,0,916,46);g.fillStyle=gold;g.fillRect(0,44,916,2)
    text(g,'ทุ่งใบอ่อน    /    กล้อง 100%',26,30,19,paper,'left')
    text(g,'Warrior  V99g     •     Mage   A    B    C',890,30,17,paper,'right')
    save(card,'02-field')
  }
}
gallery()
poses()
for(const w of [1366,1920])await field(w,w===1366?768:1080,w)
