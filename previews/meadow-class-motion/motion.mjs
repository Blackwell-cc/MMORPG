import * as archer from '../../packages/client/src/art/world/codex/archer/archer.mjs'
import * as mage from '../../packages/client/src/art/world/codex/mage/mage.mjs'
import {MAGE_RATE,MAGE_SPEED} from '../../packages/shared/src/data/mage.ts'
import {ARCHER_SPEED} from '../../packages/shared/src/data/archer.ts'
import {at,focus} from './grip.mjs'
export const stages=[0,1800,4400,6700],duration=10100,attacks=[7100,8650]
const clamp=u=>Math.min(1,Math.max(0,u))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const speed=mage.scale*280/950
export function distance(t){
  return Math.min(2600,Math.max(t-1800,0))*speed+Math.min(2300,Math.max(t-4400,0))*.22
}
function state(t,i,id,age=-1,book=true){
  const bow=id===0
  const kit=bow?{...archer.defaults.archer}:mage.sets().mage
  if(!book&&!bow)kit['left-hand']='none'
  const ms=age*(bow?1:MAGE_RATE),active=age>=0&&ms<(bow?800:1250)
  const s={kit,time:t,moving:i===1||i===2,walked:distance(t),gait:i===2?'jog':'walk',hero:{x:0,y:0,side:1},targets:[],cast:active?{angle:0}:null}
  const r=(bow?archer:mage).skeleton(s,active?ms:0)
  if(bow){
    const k=active?1-ease(ms/155)+ease((ms-580)/220):1
    r.left.hand.x+=k*14
    r.left.elbow.x+=k*4
    if(r.arrow && ms>=195 && ms<444){
      const depth=Math.max(35,-r.string.x)
      Object.assign(r.arrow,at(r.left.hand,-depth,-24))
    }
  }
  if(!bow&&book){
    // Maintain a shallow cradle even when the torso leans to cast.
    const lift=active?ease(ms/330)*(1-ease((ms-510)/430)):0
    const {shoulder:s,elbow:e,hand:h}=r.left
    h.x+=31+lift*2
    h.y-=10+lift*9
    h.a-=lift*5
    const x=h.x-s.x,y=h.y-s.y,d=Math.hypot(x,y)
    const a=Math.atan2(y,x)+Math.acos(Math.min(1,(2500+d*d-2209)/(100*d)))
    s.a=a*180/Math.PI
    e.x=s.x+50*Math.cos(a);e.y=s.y+50*Math.sin(a)
    e.a=Math.atan2(h.y-e.y,h.x-e.x)*180/Math.PI
  }
  return {r,kit,ms,active}
}
function blend(r,from,f){
  function point(p,q){
    if(!p||!q)return
    for(const key of ['x','y','a']){
      const diff=p[key]-q[key]
      if(Number.isFinite(diff))p[key]=q[key]+f*(key==='a'?((diff+540)%360)-180:diff)
    }
  }
  for(const j of ['neck','head','root','chest'])point(r[j],from[j])
  for(const limb of ['left','right','near','far'])for(const j of Object.keys(r[limb]))point(r[limb][j],from[limb][j])
}
export function sample(t,id,book=true){
  const i=stages.findLastIndex(n=>t>=n)
  const start=attacks.findLast(n=>t>=n),age=start===undefined?-1:t-start
  const q=state(t,i,id,age,book)
  const elapsed=t-stages[i]
  if(i&&elapsed<145)blend(q.r,state(stages[i],i-1,id,-1,book).r,ease(elapsed/145))
  if(q.active){
    const fade=Math.min(ease(q.ms/(id?64:14)),ease(((id?1250:800)-q.ms)/75))
    if(fade<1)blend(q.r,state(t,i,id,-1,book).r,fade)
  }
  if(t>duration-180)blend(q.r,state(0,0,id,-1,book).r,ease((t-duration+180)/180))
  if(id)q.r.crystal=focus(q.r)
  if(age>=0){
    const launch=id?500/MAGE_RATE:444
    if(age>=launch && age-launch<400){
      const release=state(start+launch,3,id,launch,book).r
      q.origin=id?focus(release):at(release.left.hand,-35,-24)
      q.travel=(age-launch)*(id?MAGE_SPEED:ARCHER_SPEED)/1000/mage.scale
    }
  }
  return {...q,id,i}
}
export function paint(c,img,q,light){
  const {id,kit,r,active,ms,travel,origin}=q
  if(!id){
    archer.actor(c,img,'archer',kit,0,0,1,1,false,active?{
      pose:r,drawHand:archer.fingers,arrow:(c,r)=>archer.arrow(c,r,false)
    }:{pose:r})
    if(origin)archer.arrow(c,{arrow:{x:origin.x+travel,y:origin.y,a:0},shot:444},false)
  }else{
    mage.draw(c,img,'mage',kit,r,0,0,1,1)
    if(active&&light)mage.charge(c,r,ms,false)
    if(origin&&light){
      c.save()
      c.translate(origin.x+travel,origin.y)
      c.scale(1/mage.scale,1/mage.scale)
      mage.bolt(c,{x:0,y:0,d:travel*mage.scale,angle:0},false)
      c.restore()
    }
  }
}
