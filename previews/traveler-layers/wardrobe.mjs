import {head,leg,boot} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {RAD} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'
import {portrait} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
import {tank} from '../shared-shirt/actor.mjs'
import atlas from './pieces.json'
const ink='#361f24'
export function wardrobe(img){
 for(const [id,[sheet,x,y,w,h]] of Object.entries(atlas)){
   const image=img[sheet]
   if(!image||x<0||y<0||x+w>image.width||y+h>image.height)throw Error('Invalid crop '+id)
 }
 return (c,r,mage,shirt,kit,action=0)=>{
   function piece(id){
     const [sheet,x,y,w,h,...dst]=atlas[id]
     c.drawImage(img[sheet],x,y,w,h,...dst)
   }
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
     const {hand:h,elbow:e}=b
     if(kit.guard)node(e,()=>piece('guard'))
     if(!back&&kit.main){
       node(h,()=>{
         if(mage){c.scale(1,r.projection??1);piece('staff')}
         else{
           // Class motion sets the grip. Only the ready angle changes in this study.
           c.rotate((90-(1-action)*54)*RAD)
           piece('blade')
         }
       })
     }
     if(kit.glove)node(h,()=>{
       c.rotate((e.a-h.a-90)*RAD)
       if(back)c.scale(-1,1)
       piece('glove')
     })
     else node(h,()=>{
       shape('M-17 -9 Q-15 -23 3 -21 Q19 -23 21 -5 Q23 10 16 14 Q10 21 4 17 Q-1 21 -6 16 Q-16 18 -18 6Z',skin(22))
       shape('M-8 14 L-10 9 M3 17 L1 10 M13 14 L12 8',null,'#964c36',2)
     })
   }
   function lower(b,near){
     if(!kit.pants&&!kit.boots)return leg(c,b,false,near)
     // A short fabric lining bridges the two cutouts even at maximum knee bend.
     if(kit.pants)node(b.knee,()=>{
       const g=c.createLinearGradient(-21,0,21,0)
       g.addColorStop(0,'#24233b');g.addColorStop(.48,'#3e4168');g.addColorStop(1,'#151325')
       shape('M-21 -4 Q-20 -23 0 -23 Q19 -23 21 -4 L21 13 Q0 27 -21 13Z',g,'#251a25',3)
     })
     node(b.hip,()=>{
       c.rotate(-Math.PI/2)
       if(kit.pants){
         c.clip(new Path2D('M-33 85 L-33 9 Q-33 -4 -12 -4 H12 Q33 -4 33 9 V85Z'))
         piece('thigh')
       }
       else{
         const g=c.createLinearGradient(-26,0,25,15)
         for(const [i,col] of ['#996b54','#deb997','#cca88e','#a07761'].entries())g.addColorStop(i/3,col)
         shape('M-25 -6 Q-21 -21 5 -22 Q27 -23 28 -6 L30 50 Q35 78 22 86 Q2 101 -22 84 Q-31 72 -27 53Z',g)
         shape('M-26 23 Q-14 33 12 36 L-5 41 L12 49 Q-13 45 -25 40 L-22 56 L-28 59Z','#9a735d',null)
       }
     })
     if(!kit.boots)return boot(c,b,false,near)
     // The shaft follows the shin. Only the foot turns with ankle roll.
     node(b.knee,()=>{
       c.rotate(-Math.PI/2)
       shape('M-26 10 L26 10 L23 63 Q0 83 -23 63Z','#582919')
       c.save();c.translate(0,16);c.scale(1,36);piece('shin');c.restore()
     })
     node(b.ankle,()=>piece('foot'))
     node(b.knee,()=>{
       c.rotate(-Math.PI/2)
       c.clip(new Path2D('M-35 -1 L-25 2 Q-3 10 25 2 L35 -1 V40 H-35Z'))
       piece('cuff')
     })
   }
   arm(r.left);hand(r.left,true)
   lower(r.far,false);lower(r.near,true)
   if(!kit.pants){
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
   node(r.chest,()=>shape('M-27 -101 L-20 -123 L24 -119 L36 -95 L25 -73 L-25 -77Z',skin(120)))
   if(shirt)shirt.chest(c,r)
   else node(r.chest,()=>tank(c))
   if(kit.pants)node(r.root,()=>{
     c.clip(new Path2D('M-68 -1 L-47 -6 Q-16 1 1 -2 Q28 -1 50 -6 H68 V42 H-68Z'))
     piece('waist')
   })
   if(kit.off)node(r.left.hand,()=>{
     c.rotate((-r.left.hand.a*.8+(mage?-10:6))*RAD)
     c.translate(7,-2)
     piece(mage?'book':'shield')
   })
   node(r.neck,()=>{
     if(mage)portrait(c,r.blink,r.focus)
     else head(c,img)
     if(kit.hat)piece('cap')
   })
   arm(r.right)
   if(shirt){shirt.right(c,r,true);shirt.right(c,r)}
   hand(r.right,false)
   c.restore()
 }
}
