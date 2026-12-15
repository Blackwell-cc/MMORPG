import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createCanvas,person,text,actual,zoom,paper,gold,forest,title,out,save} from './review.mjs'
import {scenery} from '../walk-marker-v96/scenery.mjs'
import {durationS} from './motion.mjs'

const w=1280,h=800,fps=30,seconds=6
const map=await scenery({origin:{y:1970}},w,210,zoom,3720,1915)
const layout=createCanvas(w,h),g=layout.getContext('2d')
const sky=g.createLinearGradient(0,80,0,560)
sky.addColorStop(0,'#132833');sky.addColorStop(.69,'#27514e');sky.addColorStop(1,'#193939')
g.fillStyle=sky;g.fillRect(0,0,w,h)
g.drawImage(map.floor,0,590)
g.fillStyle=forest;g.fillRect(0,538,w,52)
g.fillStyle=gold;g.fillRect(0,538,w,2);g.fillRect(0,588,w,2)
text(g,'ทุ่งใบอ่อน    /    กล้อง 100%',35,572,20,paper,'left')
text(g,'ขนาดและจังหวะเดียวกันทั้งสามแบบ',w-35,572,18,'#cde5da','right')
const set=['A','B','C']
const labels=['นักเวทเดินทาง','นักเวทแห่งหอสมุด','นักเวทแห่งพงไพร']
const anchor=i=>194+410*i
set.forEach((k,i)=>text(g,k+'    '+labels[i],anchor(i),145,26,paper))
function frame(t,speed,lights){
  const page=createCanvas(w,h),c=page.getContext('2d')
  c.drawImage(layout,0,0)
  title(c,w,lights?'ทดลองแสงที่มือ':'ดูท่าร่ายเมื่อปิดแสง',
    'รวบพลัง   /   ปล่อย   /   คืนท่า      •      '+(speed===1?'ความเร็วปกติ':'ภาพช้า  0.5×'),'03   CAST')
  for(const [i,k] of set.entries()){
    const x=anchor(i)
    person(c,k,x,453,.54,{t,lit:lights})
    person(c,k,x,744,actual,{t,lit:lights})
  }
  c.drawImage(map.front,0,590)
  return page
}

save(frame(.4,1,true),'04-light')
const encoder=spawn('ffmpeg',['-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-i','-',
  '-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart','-y',out+'05-cast.mp4'],
  {windowsHide:true,stdio:['pipe','ignore','inherit']})
const done=once(encoder,'exit')
for(let i=0;i<fps*seconds;i++){
  const now=i/fps,speed=now>=3.5?.5:1
  const t=Math.max(0,Math.min(durationS,(now-(now<1.8?.43:now<3.5?2.06:3.69))*speed))
  if(!encoder.stdin.write(frame(t,speed,now>=1.8).toBuffer('image/png')))await once(encoder.stdin,'drain')
}
encoder.stdin.end()
if((await done)[0]!==0)throw Error('FFmpeg encode failed')
