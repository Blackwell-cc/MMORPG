import {pivot} from './ink.mjs'
import {face,backHair,fringe,hat} from './portrait.mjs'
import {leg,boot,tails,shirt,mantle,sleeve} from './clothes.mjs'
import {focus,hand,hold} from './hands.mjs'
import {poseAt,sockets} from './motion.mjs'

export const look=k=>({head:k,body:k,legs:k,boots:k,'right-hand':k,'left-hand':null})
export function layers(r,gear,style){
  const {body,legs,head,boots}=gear, right=gear['right-hand'],left=gear['left-hand']
  const leftSign=style==='B'?'point':'cup'
  const dress=[
    ['back', {...r.chest,a:r.chest.a+r.tail}, c=>tails(c,body)],
    ['far-leg',r.far.hip,c=>leg(c,r.far,legs,false)],
    ['far-boot',r.far.ankle,c=>boot(c,r.far,boots,false)],
    ['near-leg',r.near.hip,c=>leg(c,r.near,legs,true)],
    ['near-boot',r.near.ankle,c=>boot(c,r.near,boots,true)],
    ['left-sleeve',r.left.shoulder,c=>sleeve(c,r.left,body)],
    ['body',r.chest,c=>shirt(c,body)],
    ['right-sleeve',r.right.shoulder,c=>sleeve(c,r.right,body)],
    ['mantle',r.chest,c=>mantle(c,body)],
    ['hair-back',r.neck,backHair],['face',r.neck,face],['fringe',r.neck,fringe],
    ['head',r.neck,c=>hat(c,head)],
    ['left-focus',r.left.hand,c=>focus(c,left)],
    ['left-hand',r.left.hand,c=>left?hold(c,left):hand(c,leftSign)],
    ['right-focus',r.right.hand,c=>focus(c,right)],
    ['right-hand',r.right.hand,c=>hold(c,right)]
  ]
  return dress.map(([name,joint,draw])=>({name,joint,paint(c){
    if(/-(leg|boot|sleeve)$/.test(name))draw(c)
    else pivot(c,joint,()=>draw(c))
  }}))
}
export function sample(k,t,gear=look(k)){
  const rig=poseAt(k,t)
  return {rig,k,gear,points:sockets(rig,gear['right-hand'],k==='B'),layers:layers(rig,gear,k)}
}
export function paintMage(c,frame,show=()=>true){
  c.save()
  c.lineCap=c.lineJoin='round'
  for(const layer of frame.layers)if(show(layer.name))layer.paint(c)
  c.restore()
}
