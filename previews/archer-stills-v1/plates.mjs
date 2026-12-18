// Static review boards. All four characters share the same floor, without changing any source art.
import {createCanvas,loadImage,img,mod,save} from '../mage-folio/io.mjs'
import {scenery} from '../walk-marker-v96/scenery.mjs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('./',import.meta.url))
const {actor,defaults,type,spark,screen,rect}=await mod('stage')
assert(Math.abs(screen-.228*1.23*.805)<1e-8)
const pine='#123c38',ink='#163832',gold='#edc17f',cream='#fff3d7'
const models=[
 {key:'A',title:'นักล่าพงไพร',sub:'ผมปล่อย  ·  ผ้าคลุมมอส  ·  ธนูไม้ลายใบ',tone:'#4b602c',x:525,y:1412,k:.350,eye:558,belt:919},
 {key:'B',title:'เงาสนธยา',sub:'ฮู้ดเขียวหม่น  ·  ตาสีเทา  ·  ธนูปลายเงิน',tone:'#17565b',x:493,y:1451,k:.329,eye:540,belt:935},
 {key:'C',title:'เหยี่ยวแดง',sub:'ผมรวบ  ·  ผ้าพันคอแดง  ·  ธนูปลายทอง',tone:'#903b2b',x:551,y:1382,k:.360,eye:551,belt:905}
]
for(const m of models){
 m.image=await loadImage(dir+m.key.toLowerCase()+'.png')
 const metric=h=>Number(((m.y-h)*m.k*screen).toFixed(2))
 console.log(m.key,'eyes and belt above ground (px)',metric(m.eye),metric(m.belt))
 assert(Math.abs(metric(m.eye)-298*screen)<1 && Math.abs(metric(m.belt)-174*screen)<1.7)
}
function board(w,h,right){
 const sheet=createCanvas(w,h),c=sheet.getContext('2d')
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 const g=c.createLinearGradient(0,0,0,h)
 for(const [d,v] of [[0,'#f4e4c3'],[.62,'#fffaf0'],[1,'#ecd7b0']])g.addColorStop(d,v)
 rect(c,0,0,w,h,g);rect(c,0,0,w,84,pine);rect(c,0,81,w,3,gold)
 spark(c,49,41,17,gold)
 type(c,'ARCHER',85,56,43,cream,'left','Georgia',700)
 rect(c,316,22,1,38,'#61857a')
 type(c,'นักธนู  ·  คลาส 1',344,51,26,cream,'left')
 type(c,right,w-44,50,23,gold,'right')
 return {sheet,c}
}
function place(c,m,x,floor,scale){
 if(!m){actor(c,img,'warrior',defaults.warrior,{},x,floor,scale);return}
 const u=m.k*scale
 c.drawImage(img.shadow,x-171*scale,floor-34*scale,355*scale,69*scale)
 c.drawImage(m.image,x-m.x*u,floor-m.y*u,m.image.width*u,m.image.height*u)
}
function lozenge(c,x,y,r,fill){
 c.save();c.translate(x,y);c.rotate(Math.PI/4);rect(c,-r/2,-r/2,r,r,fill);c.restore()
}
{
 const w=1590,h=984,base=823,zoom=1.44
 const {sheet,c}=board(w,h,'UPCLASS ONLINE     /     01')
 for(let i=0;i<3;i++){
  const x=265+i*530,m=models[i]
  if(i){rect(c,x-265,120,1,820,'#bba16c88');lozenge(c,x-265,base,9,'#b89354')}
  const g=c.createRadialGradient(x,453,60,x,453,371)
  g.addColorStop(0,'#fffdf6');g.addColorStop(1,'#fffdf600')
  rect(c,x-264,86,528,base-86,g)
  c.strokeStyle='#bd96554f';c.lineWidth=1.5;c.beginPath();c.arc(x,457,234,0,2*Math.PI);c.stroke()
  for(const sign of [-1,1])lozenge(c,x+sign*234,457,8,'#b99559')
  rect(c,x-229,base,458,1,'#b49861')
  place(c,m,x+[14,0,16][i],base,zoom)
  const width= i===0?210:183,tx=x-width/2
  lozenge(c,tx,890,42,m.tone);lozenge(c,tx,890,38,'#f5ddae');lozenge(c,tx,890,35,m.tone)
  type(c,m.key,tx,899,26,cream,'center','Georgia',700)
  type(c,m.title,tx+47,902,36,m.tone,'left')
  type(c,m.sub,x,949,21,'#664d36')
 }
 save(sheet,dir+'choices.png')
}
{
 const w=1384,h=881,y=594
 const cols=[205,537,860,1187],ids=[null,...models]
 const {sheet,c}=board(w,h,'เทียบร่างฐาน     /     WARRIOR')
 const rows=[['ตา',298],['คอ',258],['เอว',174],['พื้น',0]]
 for(const [label,t] of rows){
  c.save();c.strokeStyle=t?'#8c7b5469':'#ad8953';c.lineWidth=1
  if(t)c.setLineDash([6,8])
  c.beginPath();c.moveTo(85,y-t+.5);c.lineTo(w-30,y-t+.5);c.stroke();c.restore()
  type(c,label,48,y-t+6,18,'#7c6544')
 }
 ids.forEach((m,i)=>{
   place(c,m,cols[i],y,1)
   type(c,m?m.key+'   '+m.title:'Warrior',cols[i],652,27,m?.tone??ink)
 })
 const top=684
 const {floor,front}=await scenery({origin:{y:1927}},w,h-top,.805,3730,1927)
 c.drawImage(floor,0,top);c.drawImage(front,0,top)
 rect(c,0,top,w,3,'#bd935a')
 const pad=c.createLinearGradient(0,top,0,top+70)
 pad.addColorStop(0,'#18332d7a');pad.addColorStop(1,'#18332d00')
 rect(c,0,top+3,w,67,pad)
 c.shadowBlur=5;c.shadowColor='#0d241c'
 type(c,'กล้อง 100%',27,top+36,20,'#fff5da','left')
 c.shadowBlur=0
 ids.forEach((m,i)=>place(c,m,cols[i],top+146,screen))
 save(sheet,dir+'scale.png')
}
