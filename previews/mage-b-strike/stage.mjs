import {strike,draw,screen,timing} from './action.mjs'
import {ivory,header,rect,type,spark,deep,gold,cream} from '../mage-b-fit/stage.mjs'
export {timing,strike,draw,screen}
export const fps=60,frameMs=1000/fps,last=54,cue=21
export function phase(t){
  if(t<=0||t>=timing.end)return 'ยืนพัก'
  if(t<=timing.drive)return 'ยกคทา'
  if(t<timing.release)return 'สับไปข้างหน้า'
  if(t<timing.release+16.65)return 'จังหวะปล่อย'
  if(t<=timing.follow)return 'ส่งแรงต่อ'
  return 'คืนท่า'
}
// Number of 60 Hz output frames, speed, held source ms, viewing direction.
export const shots=[
 [30,0,0,1],[54,1,0,1],[24,0,900,1],
 [54,1,0,1],[24,0,900,1],
 [216,.25,0,1],[18,0,900,1],
 [84,0,350,1],
 [24,0,0,-1],[54,1,0,-1],[18,0,900,-1]
]
export const count=shots.reduce((sum,s)=>sum+s[0],0)
export function showAt(i){
  for(const [n,rate,start,face] of shots){
    if(i<n)return {ms:start+i*rate*1000/fps,face,rate}
    i-=n
  }
  throw RangeError('Review time')
}
export function view(c,img,{ms,face=1,rate=1,mask=0},custom){
  const pose=strike(ms,mask), t=Math.round(ms),release=t===timing.release
  const ink='#263e42',muted='#73604d',red='#9a4828'
  ivory(c,1280,720)
  header(c,1280,'การโจมตีปกติ   /   สับคทา','ขั้น 4     •     ปิดเอฟเฟกต์')
  const sx=face===1?355:445
  rect(c,52,585,698,1,'#c9b482')
  const paintAt=(x,y,s)=>custom?custom(c,pose,x,y,s,face):draw(c,img,pose,x,y,s,face)
  paintAt(sx,585,.908)
  rect(c,797,99,1,466,'#d2c09e')
  const status=rate===.25?'ภาพช้า ¼×':rate===0?'หยุดภาพ':'ความเร็วปกติ 1×'
  type(c,status,849,129,22,muted,'left')
  type(c,phase(ms),846,194,44,release?red:deep,'left')
  type(c,(t/1000).toFixed(3)+'  วินาที',848,246,29,ink,'left')
  rect(c,848,276,370,1,'#c4ac7c')
  type(c,release?'ลูกแก้วชี้ตรงไปข้างหน้า':'จังหวะปล่อย  0.350 วินาที',849,326,23,release?red:deep,'left')
  type(c,release?'ปล่อยจากปลายคทา':'จบท่า  0.900 วินาที',849,363,20,muted,'left')
  rect(c,844,403,384,179,deep)
  type(c,'ทุ่งใบอ่อน     /     กล้อง 100%',862,433,17,cream,'left')
  c.drawImage(img.field,846,445,380,135)
  paintAt(face===1?1008:1066,572,screen)
  rect(c,0,606,1280,114,deep)
  rect(c,0,606,1280,2,gold)
  const px=t=>60+1160*t/timing.end
  const y=649
  rect(c,60,y-1,1160,3,'#61817a')
  rect(c,60,y-1,px(ms)-60,3,gold)
  for(const [time,label]of [[0,'เริ่ม'],[200,'ยกคทา'],[350,'ปล่อย'],[450,'ตามแรง'],[900,'คืนท่า']]){
    const x=px(time),hot=time===350
    if(hot){rect(c,x-1,y-19,2,35,gold);spark(c,x,y,12,gold)}
    else{c.beginPath();c.arc(x,y,4,0,2*Math.PI);c.fillStyle='#cbd7c8';c.fill()}
    type(c,label,x,695,19,hot?gold:cream)
  }
  c.beginPath();c.arc(px(ms),y,8,0,2*Math.PI);c.fillStyle=cream;c.fill()
}
