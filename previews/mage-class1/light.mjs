// A local spell study in seconds, never a collision or hit indicator.
import {TAU,halo,jewel,ease,brush} from '../warrior-play-v99f/ink.mjs'
import {times,durationS} from './motion.mjs'
export {durationS}
const release=times[2]
const mint='#66f8e8', sun='#ffdc83', core='#ffffde'
function arc(c,x,y,r,a,b,w,col){
  c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=col;c.stroke()
}
export function paintSeal(c,t,{},calm=false){
  if(t<=0||t>=.88)return
  c.save()
  c.globalAlpha*=ease(t/.28)*(1-ease((t-release)/.32))*(calm?.62:.9)
  const s=.76+.24*ease(t/.36)
  c.scale(s,s*.425);c.rotate(calm?0:1.8*t);c.lineCap='round'
  halo(c,0,0,326,'#228178',.50)
  for(const [r,w,color] of [[255,10,'#164947bb'],[255,4.3,sun],[218,3.2,mint],[206,2,core]]){
    arc(c,0,0,r,0,TAU,w,color)
  }
  for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    c.beginPath()
    c.moveTo(146,-145);c.quadraticCurveTo(77,0,146,145)
    c.strokeStyle=mint;c.lineWidth=2.7;c.stroke()
    arc(c,0,0,238,.135,.65,4,core)
    jewel(c,252,0,26,sun,Math.PI/2)
    jewel(c,252,0,15,core,Math.PI/2)
    arc(c,235,0,13,0,TAU,3.6,sun)
  }
  c.restore()
}
export function paintLight(c,t,{k,points,origin},calm=false){
  if(t<=0||t>=durationS)return
  const dt=t-release,active=dt<0,build=ease(t/.4)
  const {x,y}=active?points.light:origin
  const u=active?0:dt/.36
  const a=build*(1-ease((u-.54)/.46))
  if(!a)return
  c.save();c.translate(x,y);c.globalAlpha*=a
  c.lineCap='round'
  const spin=calm?0:t*5
  if(active){
    const r=22+20*build
    if(k==='B'){
      c.rotate(spin)
      arc(c,0,0,r,0,TAU,3.5,sun)
      for(let j=0;j<4;j++){
        c.rotate(Math.PI/2)
        c.beginPath();c.moveTo(0,-r);c.lineTo(r,0);c.strokeStyle=core;c.lineWidth=2.5;c.stroke()
        jewel(c,r,0,11,mint)
      }
    }else{
      c.rotate(k==='C'?.3:-.3);c.scale(1,k==='C'?.47:.8)
      for(let j=0;j<2;j++)arc(c,0,0,r+j*10,spin+j*Math.PI,spin+j*Math.PI+2.47,4,j?mint:sun)
      c.scale(1,k==='C'?1/.47:1/.8)
    }
    if(!calm)for(let i=0;i<7;i++){
      const d=spin+TAU*i/7,b=34+64*(1-((t*2+i*.4)%1))
      jewel(c,Math.cos(d)*b,Math.sin(d)*b,5+i%4,i%2?mint:core,d)
    }
  }else{
    const travel=184*u
    const trail=Array.from({length:14},(_,i)=>{
      const s=i/13
      return [travel-s*Math.min(103,travel),-12*u+Math.sin(s*3.4)*14]
    })
    for(const [w,col] of [[41,'#51fff660'],[20,mint],[6,core]])brush(c,trail,w,col,s=>(1-s)**.8)
    if(!calm){
      halo(c,0,0,85,sun,1-ease(dt/.14))
      jewel(c,0,0,52*(1-ease(dt/.14)),core,.13)
      for(let i=0;i<8;i++){
        const s=i/8
        jewel(c,travel*s,Math.sin(7*i)*(17+35*s),9*(1-s),i%2?mint:core,s)
      }
    }
    c.translate(travel,-12*u)
  }
  const r=(active?11+9*build:27-5*u)*(calm?.8:1)
  halo(c,0,0,r*3.5,mint,.75)
  arc(c,0,0,r*.7,0,TAU,r*.62,mint)
  arc(c,0,0,r*.4,0,TAU,r*.82,core)
  jewel(c,0,0,r*1.49,'#ffffff',spin/4)
  c.restore()
}
