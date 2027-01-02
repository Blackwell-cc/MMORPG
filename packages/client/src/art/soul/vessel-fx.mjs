import {glyph,halo} from './execution-fx.mjs'
import {vesselCapacity} from "@upclass/shared/data/soul-plan.mjs"
const tau=Math.PI*2,clip=x=>Math.max(0,Math.min(1,x))
const flame='M-1 -13Q-1 -8 -5 -4C-12 6 -2 10 4 6Q10 2 6 -6L4 -2Q4 -8 -1 -13Z'
const core='M0 -6Q-1 -3 -3 0C-6 7 5 7 3 0L2 1Z'
const star='M0 -11L2 -2L8 0L2 2L0 11L-2 2L-8 0L-2 -2Z'

// A single ellipse split at the actor plane. The back arc passes under the cloak.
// Use the render clock so a quiet server snapshot interval never stalls the orbit.
export function soulPose(i,count,ms,calm){
 const a=tau*i/count+(calm ? .28 : ms*.00195)
 const depth=Math.sin(a),x=74*Math.cos(a)
 const bob=calm?0:3*Math.sin(a*3+ms*.003)
 return {x,y:-39+23*depth+x*.09+bob,depth,a}
}
function orbit(c,calm,hero,s,front){
 const n=Math.min(10,s.souls)
 if(!n)return
 const ms=hero.soulFrame
 const full=n===vesselCapacity(s.vessel)
 c.save();c.translate(hero.x,hero.y)
 for(let i=0;i<n;i++){
  const {x,y,a,depth}=soulPose(i,n,ms,calm)
  if((depth>=0)!==front)continue
  const violet=i>=5
  const tint=violet?'#bda5ff':'#69fff7'
  c.save()
  c.globalAlpha=.86+.13*depth
  if(!calm){
   // Taper each trail along the orbit, leaving a gap between successive wisps.
   const span=Math.min(.54,tau/n*.78)
   c.lineCap='round'
   for(let k=5;k>0;k--){
    const b=a-span*k/5,d=a-span*(k-1)/5
    const dy=y-23*depth-x*.09
    c.beginPath()
    c.moveTo(74*Math.cos(b),dy+23*Math.sin(b)+6.66*Math.cos(b))
    c.lineTo(74*Math.cos(d),dy+23*Math.sin(d)+6.66*Math.cos(d))
    c.strokeStyle=tint;c.lineWidth=(6-k)*.7;c.globalAlpha=(6-k)*.115;c.stroke()
   }
  }
  c.translate(x,y)
  const scale=(n>=7 ? .8 : .95)+depth*.13
  c.scale(scale,scale);c.rotate(depth*.52)
  c.globalAlpha=.88+.12*depth
  halo(c,21,'#efffff',violet?'#8c4bff96':'#04d5ffa6')
  glyph(c,flame,violet?'#8870fb':'#149fc9',tint,1.65)
  glyph(c,core,'#ffffff',violet?'#fedfff':'#eaffff',1)
  if(full&&!calm){
   c.globalAlpha*=.5+.45*Math.sin(ms*.005+i*2)
   c.translate(6,-9);c.scale(.36,.36);glyph(c,star,'#fff4bb')
  }
  c.restore()
 }
 c.restore()
}
export function vesselBack(c,calm,hero,s){
 hero.soulFrame=performance.now()
 orbit(c,calm,hero,s,false)
}
export function vesselFront(c,calm,t,hero,s){
 orbit(c,calm,hero,s,true)
 const lamp=hero.lampPoint??{x:hero.x-23,y:hero.y-24}
 const upgrade=s.vesselAt?clip(1-(t-s.vesselAt)/1250):0
 const boost=clip(Math.max(s.hunt?.boost?1-(t-s.hunt.at)/700:0,s.siphon?.boost?1-(t-s.siphon.at)/1250:0))
 if(!upgrade&&!boost)return
 c.save();c.translate(lamp.x,lamp.y)
 c.globalAlpha=Math.max(upgrade,boost)
 halo(c,34,'#e4ffff','#26c8fc8c')
 if(upgrade>0){
  c.globalAlpha=upgrade
  c.scale(1+1.7*upgrade,1+1.7*upgrade)
  glyph(c,star,'#fff','#71efff',1)
 }
 c.restore()
}
export function vesselLabel(c,t,hero,s){
 const age=t-(s.vesselAt??0)
 const spells=[s.hunt,s.siphon,s.storm].filter(e=>e?.boost>0).sort((a,b)=>b.at-a.at)
 const latest=spells[0],elapsed=latest?t-latest.at:Infinity
 const upgrade=age<1250,casting=elapsed<800
 if(!upgrade&&!casting)return
 c.save();c.translate(hero.x-70,hero.y-85)
 c.globalAlpha=upgrade?clip((1250-age)/400):clip((800-elapsed)/240)
 c.font='bold 15px Prompt,sans-serif';c.textAlign='center';c.lineWidth=4;c.lineJoin='round'
 c.strokeStyle='#182e57';c.fillStyle='#b9fffb'
 const label=upgrade?'ภาชนะ Lv. '+s.vessel+' · จุ '+vesselCapacity(s.vessel):'พลังวิญญาณ +'+latest.boost+'%'
 c.strokeText(label,0,0);c.fillText(label,0,0);c.restore()
}
