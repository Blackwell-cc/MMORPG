// V99g joint solving + V99b equipment layers. No item is attached until equip is acknowledged.
import {solve} from '../warrior-rig-v99/skeleton.mjs'
import {locomotion,scale} from '../warrior-gait-v99c/gait.mjs'
import {poseAt,socket,rollPose} from '../warrior-play-v99f/poses.mjs'
import {leg,armParts,pivot,torso,head,glove,sword} from '../warrior-rig-v99b/wardrobe.mjs'

async function pic(src){
  const im=new Image();im.src=src;await im.decode();return im
}
const [face,parts]=await Promise.all([pic('../../art/final/warrior-v8/idle.png'),pic('../../art/raw/warrior-v2/rig.png')])
const sprites={face,parts}
function draw(c,r,armed){
  c.save();c.lineCap='round';c.lineJoin='round'
  leg(c,r.far,false,false);leg(c,r.near,false,true)
  armParts(c,r.left,false)
  pivot(c,r.chest,()=>torso(c,sprites,false))
  pivot(c,r.neck,()=>head(c,sprites))
  pivot(c,r.left.hand,()=>glove(c))
  armParts(c,r.right,false)
  pivot(c,r.right.hand,()=>armed?sword(c,false):glove(c))
  c.restore()
}
function portrait(armed){
  const el=document.createElement('canvas');el.width=352;el.height=512
  const c=el.getContext('2d');c.translate(176,460);draw(c,solve(),armed)
  return el.toDataURL()
}
const portraits=[portrait(false),portrait(true)]
export const avatar=armed=>portraits[Number(!!armed)]
export function paintHero(c,armed,walking,distance,cut,t,calm,dash){
  const skill=cut&&{kind:'basic',combo:cut.style,move:cut.move}
  const elapsed=skill?t-cut.start:0
  const roll=dash>=0&&dash<1?rollPose(dash):null
  const rig=roll?roll.pose:skill?poseAt(skill,elapsed):walking?locomotion('jog',distance):solve({y:calm?-151:-151+3*Math.sin(t*.003)})
  c.save();c.scale(scale,scale)
  if(roll){c.translate(0,roll.center-roll.lift);c.rotate(roll.angle);c.translate(0,-roll.center)}
  draw(c,rig,armed)
  const beat=skill?.move.beats[0],end=beat?.atMs+117
  if(!roll&&skill&&elapsed>beat.swingAtMs&&elapsed<end){
    c.globalAlpha=Math.min(1,(end-elapsed)/80)
    c.beginPath()
    const tail=Math.max(beat.swingAtMs,elapsed-96)
    for(let i=0;i<=12;i++){
      const moment=tail+(elapsed-tail)*i/12
      c.lineTo(...socket(poseAt(skill,moment),0).tip)
    }
    c.strokeStyle='#ffefba';c.lineWidth=calm?4:9
    c.shadowColor='#ffad32';c.shadowBlur=calm?0:13;c.lineCap='round';c.stroke()
  }
  c.restore()
}
