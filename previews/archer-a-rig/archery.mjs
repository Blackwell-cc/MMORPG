import {brush,ink,joint} from '../mage-folio/brush.mjs'
import {shot,free,loose,impact,shaft,end,ranges} from './shot.mjs'
import {actor,defaults,screen} from './rig.mjs'
import {letter} from './stage.mjs'
import {at} from '../warrior-rig-v99/skeleton.mjs'
export const W=1350,H=546
export const zoom=.925
function fingers(c,r,kind,glove){
 if(r.shot<63||r.shot>662)return glove(r.right)
 joint(c,r.right.hand,()=>{
  const {p,g,f}=brush(c),open=r.open
  const leather=()=>g(-9,-16,3,17,'#a06543','#7d4932','#532f26','#342020')
  p('M-20 -9 Q-14 -20 4 -16 Q13 -15 14 -8 L14 9 Q12 19 -4 17 Q-18 17 -20 10Z',leather(),ink,3.1)
  for(let i=0;i<3;i++){
   c.save();c.translate(4,-10+i*9);c.rotate(open*(i-1)*.27);c.scale(1+open*(i===1?.9:.63),1)
   p('M-4 -4 L9 -5 Q17 -4 14 2 Q11 5 -4 4',g(-1,-5,1,5,'#c3875c','#8f5538','#553128'),ink,2.1)
   c.restore()
  }
  p('M-15 -8 Q-10 -18 0 -19 Q10 -19 13 -12 Q14 -5 4 -7 L-3 -9',leather(),ink,2.6)
  f('M-12 -12 Q-5 -20 6 -16 L-6 -13Z','#ffd79191')
 })
}
export function arrow(c,r,white){
 if(!r.arrow)return
 const light=white&&r.shot>=free,hit=r.arrow.hit
 joint(c,r.arrow,()=>{
  const {p,f,g,brass}=brush(c)
  if(r.arrow.projection)c.scale(r.arrow.projection,1)
  if(light){
   c.save();c.globalAlpha=hit?.45:1
   c.scale(1,.22)
   const halo=c.createRadialGradient(159,0,1,159,0,109)
   halo.addColorStop(0,'#ffffffea');halo.addColorStop(.42,'#e8fbff94');halo.addColorStop(1,'#c0e9ff00')
   c.fillStyle=halo;c.fillRect(45,-118,230,236);c.restore()
   c.save();c.shadowColor='white';c.shadowBlur=12
   p('M10 0 H194',null,'#fffdf9',10);c.restore()
  }
  p('M-2 0 H194',null,'#311e21',7.4)
  p('M-1 0 H196',null,light?'#ffffff':'#d89a51',3.1)
  for(const sign of [-1,1]){
   c.save();c.scale(1,sign)
   p('M7 2 L-1 11 L31 11 L44 2Z',g(8,0,16,13,'#9e805c','#fff4d9','#fff9f0'),ink,2.1)
   p('M14 3 L8 10 M23 3 L18 10 M32 3 L27 10',null,'#b18866',1.4)
   c.restore()
  }
  p('M180 -4 H192 V4 H180Z',brass(179,-4,185,4),ink,1.8)
  p('M187 0 L181 -12 L211 0 L181 12Z',light?'#fff':'#bcc9cc',ink,2.8)
  f('M186 0 H208 L183 -9Z','#ffffff')
  f('M186 0 H208 L184 8Z',light?'#d2f1ff':'#53667c')
  if(light){
   c.shadowBlur=8;c.shadowColor='#fff'
   p('M28 0 H207',null,'white',3)
   p('M184 -10 L210 0 L184 10',null,'#fff',3)
  }
 })
}
export function player(c,img,{time=0,range=ranges.far,x=0,y=0,k=1,side=1,white=false,gear={},pose}){
 const r=pose??shot(time,range)
 return actor(c,img,'archer',{...defaults.archer,...gear},x,y,k,side,true,
  {pose:r,drawHand:fingers,arrow:(ctx,r)=>arrow(ctx,r,white)})
}
export function phase(t,range){
 if(t<=0||t>=end)return 'ท่าพัก'
 if(t<195)return 'ขึ้นสาย'
 if(t<334)return 'ง้าง'
 if(t<loose)return 'เล็ง'
 if(t<free)return 'ปล่อยสาย'
 if(t<impact(range))return 'ลูกศรพุ่ง'
 return 'คืนท่า'
}
export function dummy(c,x,y,kick=0){
 const {p,g,e,hide,brass}=brush(c)
 c.save();c.translate(x,y);c.lineJoin='round'
 const bottom=-y
 e(-10,bottom,105,10,'#271b2640')
 for(const [dx,w] of [[46,17],[-11,19],[-73,17]]){
  const path=new Path2D()
  path.moveTo(-17,23);path.lineTo(dx-w/2,bottom-4);path.lineTo(dx+w/2,bottom-4);path.lineTo(4,23);path.closePath()
  p(path,hide(dx-12,135,dx+16,136),ink,3.3)
 }
 if(bottom>178)p('M-54 166 L41 166 L45 178 L-58 178Z',hide(-48,163,45,176),ink,3.1)
 c.translate(kick,0)
 e(24,0,80,113,hide(-55,-65,46,99),ink,5)
 e(6,0,82,113,g(-69,-91,74,75,'#945636','#e5b976','#99623c','#6b392b'),ink,4.2)
 for(const [r,color] of [[96,'#fff0c8'],[75,'#365552'],[56,'#f8eac7'],[37,'#b54f39'],[15,brass(-6,-10,3,14)]]){
  e(6,0,.715*r,r,color,'#6c402b',2)
 }
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  e(6+74*Math.cos(a),104*Math.sin(a),2.7,3.5,'#f6d292','#72442f',1.7)
 }
 c.restore()
}
export function backdrop(c,img,field,dark,y){
 c.imageSmoothingQuality='high'
 if(field)c.drawImage(img.bg,0,0,W,H)
 else{
  const bg=c.createLinearGradient(0,0,0,H)
  const tones=dark?['#172c33','#254547','#193135']:['#f1dfbb','#fffaf0','#efddb8']
  bg.addColorStop(0,tones[0]);bg.addColorStop(.6,tones[1]);bg.addColorStop(1,tones[2])
  c.fillStyle=bg;c.fillRect(0,0,W,H)
  c.fillStyle=dark?'#738273':'#c2a270';c.fillRect(0,y,W,1.5)
  for(let i=36;i<W;i+=71)c.fillRect(i,y+1,1.4,7)
 }
}
export function scene(c,img,state){
 const {time,side=1,field=false,dark=false,near=false}=state
 const range=field?ranges.field:near?ranges.near:ranges.far
 const k=field?screen:zoom
 const ax=(W-range*k)/2+25*k,x=side===1?ax:W-ax,y=field?350:504
 c.save();backdrop(c,img,field,dark,y)
 const target=shot(800,range).arrow
 const tip=at(target,shaft,0)
 c.save();c.translate(x,y);c.scale(k*side,k)
 dummy(c,tip.x+1,tip.y);c.restore()
 const r=player(c,img,{...state,time,range,k,x,y,side})
 if(field){
  c.shadowBlur=6;c.shadowColor='#102520'
  letter(c,'Archer',x,y-125,17,'#fff1c8')
 }
 c.restore();return r
}
