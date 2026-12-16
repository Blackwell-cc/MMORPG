import {actor,sets,swap,screen,stride,period} from './rig.mjs'
import {frame,destination,arrive,release} from '../mage-prism/motion.mjs'
import {lights} from '../mage-prism/fx.mjs'
import {type,spark,rect} from '../mage-b-fit/stage.mjs'
export * from './rig.mjs'
export {type,spark,rect}
export const length={idle:3700,walk:3680,cast:1250}
export const state=()=>({mode:'idle',ms:0,side:1,fx:true,pair:sets(),guide:false,calm:false,emitted:null})
export const cream='#fff6dd',green='#123c38',gold='#efc280',navy='#314f8e',russet='#85462d'
export function paper(c,w,h){
 const g=c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,'#f8e9cc');g.addColorStop(.61,'#fff9e9');g.addColorStop(1,'#ecd7ac')
 rect(c,0,0,w,h,g)
}
export function banner(c,w,title,note){
 rect(c,0,0,w,63,green);rect(c,0,61,w,2,gold)
 spark(c,39,31,15,gold);type(c,'MAGE',70,43,36,cream,'left','Georgia',700)
 rect(c,203,15,1,31,'#759087')
 type(c,title,226,40,23,cream,'left');type(c,note,w-33,39,20,gold,'right')
}
export function travel(s){
 const a=s.ms%length.walk
 const m=1840,step=a%m,walk=step>=190&&step<1530
 const forward=a<m,part=Math.max(0,Math.min(1340,step-190))
 const dx=(part-670)*stride/(period*1000)
 return {...s,ms:walk?s.ms:0,mode:walk?'walk':'idle',side:(forward?1:-1)*s.side,
  distance:part*stride/(period*1000),offset:(forward?1:-1)*dx*s.side/.28044}
}
export function pairScene(c,img,s,width,height,k,floor,labels){
 const p=s.mode==='walk'?travel(s):{...s,offset:0}
 const gap=width*.235
 for(const id of ['mage','warrior']){
   const sign=id==='mage'?-1:1
   const x=width/2+sign*gap
   actor(c,img,id,s.pair[id],p,x+p.offset*k,floor,k,p.side)
   if(labels)type(c,id==='mage'?'Mage':'Warrior',x+p.offset*k,height-25,29,id==='mage'?navy:russet,'center','Georgia',700)
 }
}
// At release capture whether the equipped focus was present. A later swap
// cannot spawn an extra projectile or redirect a projectile already in flight.
export function latch(s,previous){
 if(s.mode!=='cast'||s.ms<release){s.emitted=null;return}
 if(previous<release||s.emitted===null)s.emitted=s.pair.mage['right-hand']==='staff'
}
export function cast(c,img,s,x,y,k){
 const hasStaff=s.pair.mage['right-hand']==='staff'
 const live=s.ms<release?hasStaff:(s.emitted??hasStaff)
 c.save();c.translate(x,y);c.scale(k*s.side,k)
 const t=s.ms-arrive
 const pulse=live&&s.fx&&!s.calm&&t>0&&t<256?Math.sin(t/256*Math.PI)*Math.exp(-t/140):0
 c.save();c.translate(destination.x,destination.y+77)
 const shade=c.createRadialGradient(0,0,16,0,0,125)
 shade.addColorStop(0,'#08192c94');shade.addColorStop(1,'#07182b00')
 c.save();c.scale(1,.24);rect(c,-125,-125,250,250,shade);c.restore()
 c.translate(21*pulse,0);c.scale(1+.12*pulse,1-.14*pulse)
 const sl=.44*125/.28044/349
 c.drawImage(img.leaf,-184*sl,-363*sl,370*sl,380*sl)
 c.restore()
 const r=actor(c,img,'mage',s.pair.mage,s,0,0,1)
 if(live&&s.fx){
   if(!hasStaff){c.beginPath();c.rect(248,-540,1030,550);c.clip()}
   lights(c,hasStaff?r:frame(s.ms),{...s,count:1,result:'hit'})
 }
 c.restore()
}
export function panel(c,img,s){
 c.save()
 if(s.mode==='cast'){
   c.drawImage(img.range,0,0)
   cast(c,img,s,s.side===1?214:1066,515,.86)
 }else{
   paper(c,1280,576)
   rect(c,58,496,1164,1,'#c9a272')
   const k=s.mode==='walk'?.765:.945
   pairScene(c,img,s,1280,576,k,496,true)
   if(s.mode==='idle'){
     rect(c,639,146,1,266,'#cbaa7955')
     spark(c,640,135,9,'#b99153');spark(c,640,423,9,'#b99153')
   }
 }
 c.restore()
}
export function field(c,img,s,w=1280){
 c.save();c.drawImage(img.field,(w-1280)/2,0)
 if(s.mode==='cast')cast(c,img,s,w/2-110*s.side,149,screen)
 else {
   const p=s.mode==='walk'?travel(s):{...s,offset:0}
   for(const [i,id] of ['mage','warrior'].entries()){
     const x=w/2+(i-.5)*236
     actor(c,img,id,s.pair[id],p,x+p.offset*screen,146,screen,p.side)
     c.shadowColor='#142030';c.shadowBlur=5
     type(c,i?'Warrior':'Mage',x+p.offset*screen,174,16,cream)
     c.shadowBlur=0
   }
 }
 c.restore()
}
export function sequence(sec){
 const s=state()
 if(sec<2.3)return {...s,ms:sec*1000,title:'ท่าพักใหม่',note:'คทาคริสตัล   /   ตำราเวท'}
 if(sec<3.85){swap(s.pair,['left-hand']);return {...s,ms:sec*1000,title:'สลับมือซ้าย',note:'โล่   /   ตำราเวท'}}
 if(sec<5.4){swap(s.pair,['right-hand','left-hand']);return {...s,ms:sec*1000,title:'สลับของถือทั้งสองมือ',note:'ดาบและโล่   /   คทาและตำรา'}}
 if(sec<7.35){swap(s.pair);return {...s,ms:sec*1000,title:'สลับทั้งชุด',note:'ไอเทมเดียวกัน   /   โครงร่วม'}}
 if(sec<11.03)return {...s,mode:'walk',ms:(sec-7.35)*1000,title:'เดิน หยุด และหัน',note:'ชุดเริ่มต้นของทั้งสองอาชีพ'}
 const d=sec-11.03
 if(d>=8.35)return {...s,ms:0,title:'ท่าพักใหม่',note:'คทาคริสตัล   /   ตำราเวท'}
 const slow=d>=3.1,phase=slow?(d-3.1)/4:d%1.55
 return {...s,mode:'cast',ms:Math.min(1250,Math.max(0,phase*1000-90)),side:d>=1.55&&!slow?-1:1,fx:d<1.55||slow,title:'ท่าโจมตีที่รับแล้ว',note:(slow?'¼×':'1×')+'   /   '+(d<1.55||slow?'เปิดแสง':'ปิดแสง')}
}