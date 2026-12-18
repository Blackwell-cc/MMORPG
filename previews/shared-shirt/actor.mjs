import {head,leg,sword} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {RAD} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'
import {portrait,staff2} from '../../packages/client/src/art/world/codex/mage/mage.mjs'

const ink='#361f24'
function tank(c){
 function gradient(x,y,u,v,...colors){
   const g=c.createLinearGradient(x,y,u,v)
   colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
   return g
 }

 function p(d,color,border=ink,w=3.6){
   const path=new Path2D(d)
   if(color){c.fillStyle=color;c.fill(path)}
   if(border){c.strokeStyle=border;c.lineWidth=w;c.stroke(path)}
 }
 const fill=(d,color)=>p(d,color,null)
 const line=(d,color,w)=>p(d,null,color,w)


   p('M-48 -98 L-20 -111 Q-5 -87 13 -88 Q28 -88 28 -106 L48 -97 Q40 -75 54 -55 L47 -15 L51 3 Q6 16 -49 4 L-45 -12 L-53 -54 Q-38 -76 -48 -98Z',gradient(-50,-43,54,-59,'#2b2c3a','#465167','#626f83','#4d596c','#292e40'))
   fill('M-44 -55 Q-18 -43 21 -50 L-17 -42 Q-3 -26 29 -23 L-36 -28 Q-26 -18 6 -11 L-42 -15Z','#2e344777')
   fill('M-24 -70 Q7 -54 37 -70 Q19 -56 -10 -60Z','#b9cce345')
   line('M-24 -108 Q-9 -81 14 -82 Q32 -83 33 -102 M-42 -95 Q-31 -69 -47 -52 M43 -95 Q36 -71 50 -54','#252837',2.6)
   line('M-17 -101 Q1 -81 17 -86 M-37 -3 Q2 4 42 -4','#a8b2c8',1.7)
   fill('M-43 -14 Q-37 -6 15 -6 L-23 -12Z M49 -16 L26 -11 L47 -22Z','#222637')
}

export function actor(img,mage){
 return (c,r,shirt,clothOnly=false)=>{
   c.save()
   c.lineCap=c.lineJoin='round'
   function shape(path,color,stroke=ink,width=3.6){
     const p=new Path2D(path)
     if(color){c.fillStyle=color;c.fill(p)}
     if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
   }
   function node(b,draw){
     c.save();c.translate(b.x,b.y);c.rotate(b.a*RAD);draw();c.restore()
   }
   function skin(axis){
     const g=c.createLinearGradient(0,-axis,0,axis)
     g.addColorStop(0,'#b96851');g.addColorStop(.36,'#f7b68f');g.addColorStop(.8,'#ffddb6');g.addColorStop(1,'#ec9878')
     return g
   }
   // A continuous arm outline keeps the joint hidden as the elbow bends.
   function arm(b){
     const {elbow:e,shoulder:s,hand:h}=b
     const joint='M'+s.x+' '+s.y+'L'+e.x+' '+e.y+'L'+h.x+' '+h.y
     shape(joint,null,ink,34)
     shape(joint,null,'#f6ba8e',27)
     node(s,()=>shape('M8 -15 L48 -15 L48 15 L8 15Z',skin(16),null))
     node(e,()=>{
       shape('M-5 -15 L43 -14 L44 14 L0 15 Q-13 16 -15 1 Q-15 -13 -5 -15Z',skin(16),null)
       shape('M6 11 Q13 14 24 11 L15 10Z','#fff1d9',null)
       shape('M0 -11 Q3 -10 6 -10',null,'#b26a55',1.4)
     })
   }
   function hand(b,back){
     if(mage&&!back)return staff2(c,b.hand,r.projection??1)
     node(b.hand,()=>{
       if(!back)return sword(c,false)
       shape('M-17 -9 Q-15 -23 3 -21 Q19 -23 21 -5 Q23 10 16 14 Q10 21 4 17 Q-1 21 -6 16 Q-16 18 -18 6Z',skin(22))
       shape('M-8 14 L-10 9 M3 17 L1 10 M13 14 L12 8',null,'#964c36',2)
     })
   }
   if(!clothOnly){
     arm(r.left);hand(r.left,true)
     leg(c,r.far,false,false);leg(c,r.near,false,true)
     node(r.root,()=>{
       const g=c.createLinearGradient(-56,0,58,0)
       g.addColorStop(0,'#95664f');g.addColorStop(.55,'#dfb794');g.addColorStop(1,'#aa785f')
       shape('M-55 -9 Q-54 -21 -28 -22 H33 Q55 -22 56 -6 L56 11 Q16 27 -5 24 Q-41 24 -54 15Z',g,null)
       shape('M-40 9 Q10 19 49 9 L48 14 Q5 23 -40 13Z','#99614788',null)
       shape('M-5 24 L3 18 L14 16 M3 18 L-6 15',null,'#774631',2.7)
     })
   }
   if(shirt){
     shirt.left(c,r,true)
     shirt.left(c,r)
     shirt.chest(c,r,true)
   }
   if(!clothOnly)node(r.chest,()=>shape('M-27 -101 L-20 -123 L24 -119 L36 -95 L25 -73 L-25 -77Z',skin(120)))
   if(shirt)shirt.chest(c,r)
   else if(!clothOnly)node(r.chest,()=>tank(c))
   if(!clothOnly){
     node(r.neck,()=>mage?portrait(c,r.blink,r.focus):head(c,img))
     arm(r.right)
   }
   if(shirt){
     shirt.right(c,r,true)
     shirt.right(c,r)
   }
   if(!clothOnly)hand(r.right,false)
   c.restore()
 }
}
