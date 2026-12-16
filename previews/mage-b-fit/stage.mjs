import {pose,person,director,length,screen,period,speed,stride} from './rig.mjs'
import {scale} from '../warrior-gait-v99c/gait.mjs'
export {director,length,speed,period,stride}
export const size=[1280,720],base=469,stageScale=.813
export function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
export function type(c,value,x,y,px,color,align='center',font='Prompt',weight=600){
  c.save();c.textAlign=align;c.fillStyle=color;c.font=weight+' '+px+'px "'+font+'"';c.fillText(value,x,y);c.restore()
}
export const deep='#133d38',gold='#eec17c',cream='#fff2d5'
export function spark(c,x,y,k,color){
 c.save();c.translate(x,y);c.beginPath();c.moveTo(0,-k)
 for(let i=0;i<4;i++){c.quadraticCurveTo(k*.16,-k*.16,k,0);c.rotate(Math.PI/2)}
 c.closePath();c.fillStyle=color;c.fill();c.restore()
}
export function ivory(c,w,h){
 const g=c.createLinearGradient(0,60,0,h)
 g.addColorStop(0,'#f4e6c9');g.addColorStop(.52,'#fffaf0');g.addColorStop(1,'#f2e3c1')
 rect(c,0,0,w,h,g)
}
export function header(c,w,label,sub){
 rect(c,0,0,w,62,deep);rect(c,0,60,w,2,gold)
 spark(c,38,30,16,gold);type(c,'MAGE',71,43,36,cream,'left','Georgia',700)
 rect(c,201,15,1,31,'#779286')
 type(c,label,225,40,23,cream,'left');type(c,sub,w-33,39,21,gold,'right')
}
function tag(mask){
  if(!mask)return 'ชุดเดิม'
  if(mask===7)return 'สลับชุด'
  if(mask===31)return 'สลับครบทุกชิ้น'
  return 'ชุดผสม'
}
function desc(mask,i){
  const names=['หมวก','เสื้อ','กางเกง','มือขวา','มือซ้าย']
  if(!(mask&7))return i?'เกราะเริ่มต้น':'ชุดนักปราชญ์'
  if((mask&7)===7)return i?'ชุดนักปราชญ์':'เกราะเริ่มต้น'
  return 'สลับ'+names.slice(0,3).filter((n,j)=>mask&(1<<j)).join(' + ')
}
export function stage(c,img,s,show=false){
 const [w,h]=size
 ivory(c,w,h)
 header(c,w,'นักปราชญ์    /    ขั้น 3',s.action+'     •     '+tag(s.mask))
 const v=c.createLinearGradient(0,80,0,500)
 v.addColorStop(0,'#c8ab7300');v.addColorStop(.56,'#c8ab7388');v.addColorStop(1,'#c8ab7300')
 rect(c,w/2,80,1,430,v)
 spark(c,w/2,275,10,'#c39c5f')
 rect(c,28,base,w-56,1,'#cfb991')
 // Horizontal camera tracking. Marks move in the same space as the planted sole.
 const ppu=stageScale/scale,follow=(ppu-1.17)*s.x
 for(let xx=40-((follow%70)+70)%70;xx<w-30;xx+=70){
   if(xx<27)continue
   rect(c,xx,base+1,1.4,4,'#ceb58b')
 }
 rect(c,0,523,w,39,deep);rect(c,0,522,w,2,gold)
 type(c,'ทุ่งใบอ่อน     /     กล้อง 100%',31,550,17,cream,'left')
 type(c,show?'กระดูกและจุดยึด    •    คทา  /  มือ  /  เท้า':'UPCLASS    ONLINE',w-31,550,16,gold,'right',show?'Prompt':'Georgia')
 c.drawImage(img.map,0,562)
 for(const [i,id] of ['mage','warrior'].entries()){
   const mid=w*(.25+i*.5),x=mid+ppu*s.x-follow
   const r=pose(id,s.mask,s.walk,s.distance,s.time)
   person(c,img,r,x,base,stageScale,s.face,show)
   person(c,img,r,mid+s.x*.805,695,screen,s.face,false)
   const name=i?'Warrior':'Mage'
   type(c,name+'     /     '+desc(s.mask,i),mid,505,22,i?'#704632':'#34467d')
 }
}
