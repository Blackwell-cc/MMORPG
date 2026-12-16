import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import {joint,beret,book,staff,underHat,mageFace,shape} from './cutouts.mjs'
import {pant,lining,coat,collar,sleeve} from './coat.mjs'
export * from './motion.mjs'
export const layers=['lining','legFar','legNear','sleeveFar','torso','sleeveNear','collar','face','head','left','right']
export function paint(c,img,r,only){
  c.save();c.lineCap='round';c.lineJoin='round';c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
  const on=(id,fn)=>{if(!only||id===only)fn()}
  const {head,body,legs,left,right}=r.kit,hat=head==='beret',robe=body==='coat'
  const leg=(b,near)=>{
    if(legs==='linen')w.leg(c,b,false,near)
    else {pant(c,b,near);w.boot(c,b,false,near)}
  }
  if(robe)on('lining',()=>lining(c,r))
  on('legFar',()=>leg(r.far,false));on('legNear',()=>leg(r.near,true))
  on('sleeveFar',()=>robe?sleeve(c,r.left,false):w.armParts(c,r.left,false))
  on('torso',()=>robe?coat(c,r):joint(c,r.chest,()=>w.torso(c,img,false)))
  if(robe)on('sleeveNear',()=>sleeve(c,r.right,true))
  if(robe)on('collar',()=>collar(c,r))
  joint(c,r.neck,()=>{
    on('face',()=>{
      if(r.actor==='mage')mageFace(c,img.source,hat)
      else if(hat)underHat(c,()=>w.head(c,img))
      else w.head(c,img)
    })
    if(hat)on('head',()=>beret(c,img.source))
  })
  on('left',()=>joint(c,r.left.hand,()=>left==='book'?book(c,img.source):w.shield(c,img,false)))
  if(!robe)on('sleeveNear',()=>w.armParts(c,r.right,false))
  on('right',()=>joint(c,r.right.hand,()=>right==='staff'?staff(c,img.source):w.sword(c,false)))
  c.restore()
}
export function bones(c,r){
  c.save();c.lineCap='round';c.lineJoin='round'
  function link(color,...points){
    const line=new Path2D()
    points.forEach(({x,y},i)=>i?line.lineTo(x,y):line.moveTo(x,y))
    shape(c,line,null,'#102636dd',8)
    shape(c,line,null,color,3.8)
    for(const {x,y} of points){
      c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.fillStyle=color;c.fill()
      c.strokeStyle='#102636';c.lineWidth=2.3;c.stroke()
    }
  }
  link('#90f4ff',r.root,r.neck,r.head)
  for(const b of [r.left,r.right])link('#ffdc75',r.neck,b.shoulder,b.elbow,b.hand)
  for(const b of [r.far,r.near])link('#91ffbe',r.root,b.hip,b.knee,b.ankle)
  if(r.orb)link('#ffabcc',r.orb,r.right.hand,r.base)
  c.restore()
}
export function person(c,img,r,x,y,scale,face=1,show=false){
  c.save();c.translate(x,y);c.scale(scale*face,scale)
  c.drawImage(img.shadow,-171,-34,355,69);paint(c,img,r)
  if(show)bones(c,r)
  c.restore()
}
