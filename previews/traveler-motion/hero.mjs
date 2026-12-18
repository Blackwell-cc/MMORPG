import {head,leg,sword} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {RAD} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'
import {traveler,transforms} from '../traveler-body-slot/item.mjs'

const ink='#361f24'
export function warrior(img){
 const shirt=traveler(img.shirt)
 return (c,r,clothOnly=false)=>{
   const [far,body,near]=transforms(r)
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
   // The far sleeve is foreshortened in the standing illustration.
   // Give it enough reach to cover the same upper-arm interval in profile.
   c.save()
   c.translate(far.x,far.y);c.rotate(r.left.shoulder.a*RAD)
   shape('M32 -14 L-1 -18 Q-23 -18 -20 0 Q-20 18 -2 18 L28 16Z','#d49b73','#663928',2)
   c.clip(new Path2D('M63 -35 L-2 -21 Q-24 -19 -22 1 Q-22 21 -2 22 L63 37Z'))
   c.scale(1.1,1)
   c.rotate(-r.left.shoulder.a*RAD);c.translate(-far.x,-far.y)
   shirt.part(c,far)
   c.restore()
   node(r.chest,()=>{
     const cloth=c.createLinearGradient(0,-104,0,-52)
     cloth.addColorStop(0,'#ffe4bd');cloth.addColorStop(.65,'#dba479');cloth.addColorStop(1,'#854930')
     shape('M-39 -38 Q-66 -85 -46 -101 Q-36 -106 -22 -108 L25 -110 Q57 -104 53 -62 L44 -35Z',cloth,'#49261e',3.4)
   })
   if(!clothOnly)node(r.chest,()=>shape('M-27 -101 L-20 -123 L24 -119 L36 -95 L25 -73 L-25 -77Z',skin(120)))
   // Keep the torso edge rounded even when yaw pulls the sleeve across the chest.
   c.save()
   c.translate(r.chest.x,r.chest.y);c.rotate(r.chest.a*RAD)
   c.clip(new Path2D('M-56 21 L-48 -47 Q-60 -91 -45 -100 L-20 -127 L30 -128 Q58 -109 53 -54 L48 -26 L61 24Z'))
   c.rotate(-r.chest.a*RAD);c.translate(-r.chest.x,-r.chest.y)
   shirt.part(c,body)
   c.restore()
   if(!clothOnly){node(r.neck,()=>head(c,img));arm(r.right)}
   // Round the overlap over the outer shoulder so the sleeve has a finished edge even across the chest.
   node(r.right.shoulder,()=>{
     const g=c.createLinearGradient(-23,0,31,0)
     g.addColorStop(0,'#ffeacc');g.addColorStop(.5,'#efc59c');g.addColorStop(1,'#bd875f')
     shape('M32 -15 Q18 -21 -3 -19 C-27 -19 -32 21 -1 22 Q12 22 30 17Z',g,'#754334',2.3)
   })
   c.save()
   c.translate(near.x,near.y);c.rotate(r.right.shoulder.a*RAD)
   c.clip(new Path2D('M64 -40 L0 -21 Q-25 -21 -24 1 Q-24 23 -2 24 L64 39Z'))
   c.rotate(-r.right.shoulder.a*RAD);c.translate(-near.x,-near.y)
   shirt.part(c,near)
   c.restore()
   if(!clothOnly)hand(r.right,false)
   c.restore()
 }
}
