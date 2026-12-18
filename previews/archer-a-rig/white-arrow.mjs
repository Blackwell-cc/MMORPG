// Review clock only. The game server will own outcome and damage.
import {free,launch,flight,impact,ranges,shaft,shot} from './shot.mjs'
import {at,RAD} from '../warrior-rig-v99/skeleton.mjs'
import {screen} from './rig.mjs'
import {arrow,dummy,backdrop,player,phase,W,zoom} from './archery.mjs'
import {letter} from './stage.mjs'
export const finish=1100
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const travel=t=>1-(1-clamp(t))**3
const cancelAt=350
export function sample({time,mode='hit',view='far',light='fx',reduced=false}){
 const range=ranges[view],arrival=impact(range),cancel=mode==='cancel',miss=mode==='miss'
 const t=cancel&&time>cancelAt?cancelAt*(1-smooth((time-cancelAt)/405)):time
 const pose=shot(t,range)
 const target=at(flight(arrival,range),shaft,0)
 // The practice board retracts below the trajectory on a miss.
 const drop=miss?146*smooth((time-324)/(arrival-354)):0
 const fired=t>=free,elapsed=time-free,hit=fired&&!miss&&time>=arrival
 const age=hit?time-arrival:-1,fx=fired&&light==='fx'
 const kick=hit&&fx&&!reduced&&age<180?9*Math.sin(age*.044)*Math.exp(-age/58)*(1-smooth(age/180)):0
 const bolt=fired?flight(time,miss?1e6:range):null
 if(fired){bolt.x+=kick;pose.arrow=null}
 return {pose,bolt,target,drop,arrival,elapsed,hit,age,kick,
  white:fired&&light!=='off',spark:fx&&elapsed<135,
  trail:fx&&!reduced&&elapsed>0&&(!hit||age<85),
  burst:fx&&hit&&age<(reduced?112:310),
  label:cancel&&time>=cancelAt?(t>0?'ยกเลิก':'ท่าพัก'):
   miss&&time>=arrival?'พลาด':hit&&age<145?'กระทบเป้า':
   fired&&!hit?(elapsed<24?'หลุดสาย':'ลูกศรพุ่ง'):phase(t,range)}
}
// Hard white cores keep their silhouette on pale backdrops. All widths use art units.
function bloom(c,x,y,w,h,alpha){
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=alpha
 const g=c.createRadialGradient(0,0,0,0,0,1)
 g.addColorStop(0,'#ffffff');g.addColorStop(.24,'#ecfbffd9')
 g.addColorStop(.59,'#cbeeff59');g.addColorStop(1,'#99e3ff00')
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function fill(c,color='#fff',edge=1.2){
 if(edge){c.lineWidth=edge;c.strokeStyle='#43717b72';c.stroke()}
 c.fillStyle=color;c.fill()
}
function gleam(c,x,y,r,angle=0,aspect=1){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(aspect,1)
 c.beginPath();c.moveTo(0,-r)
 for(let j=0;j<4;j++){
  c.quadraticCurveTo(r*.07,-r*.07,r,0);c.rotate(Math.PI/2)
 }
 c.closePath();fill(c);c.restore()
}
function ray(c,angle,start,length,width,color){
 c.save();c.rotate(angle);c.translate(start,0)
 c.beginPath();c.moveTo(0,0);c.lineTo(length*.68,-width)
 c.lineTo(length,0);c.lineTo(length*.68,width);c.closePath()
 fill(c,color,.9);c.restore()
}
// Tapered fragments of an ellipse, open at the arrow path.
function arc(c,r,width,a,b,aspect){
 c.save();c.scale(aspect,1)
 c.beginPath();c.arc(0,0,r,a,b)
 const m=(a+b)/2,h=(b-a)/2,dist=2*(r-width)-r*Math.cos(h)
 c.quadraticCurveTo(Math.cos(m)*dist,Math.sin(m)*dist,r*Math.cos(a),r*Math.sin(a))
 c.closePath();fill(c,'#f7ffff',1);c.restore()
}
export function release(c,ms,reduced,anchor=launch){
 const u=ms/135,p=travel(u)
 c.save();c.translate(anchor.x,anchor.y);c.rotate(anchor.a*RAD)
 c.globalAlpha=1-smooth(u)
 bloom(c,7,0,55,37,.88)
 if(!reduced){
  c.translate(9+33*p,0)
  for(const sign of [1,-1]){
   c.save();c.scale(1,sign)
   arc(c,19+51*p,8-5*u,.18,1.61,.49)
   arc(c,21+34*p,5-3*u,1.7,2.73,.47)
   ray(c,-.33,9+72*p,74-43*p,2.5,'#e6fbff')
   ray(c,-.74,14+44*p,41-25*p,2,'white')
   gleam(c,27+33*p,20+30*p,(1-u)*8,.25)
   c.restore()
  }
 }
 gleam(c,0,0,(reduced?14:24)*(1-u),0,1.48)
 c.restore()
}
export function wake(c,f,pointAt=t=>flight(t,1e6),origin=launch){
 // Evaluate earlier points along the shot, never relative to the current bow.
 const age=Math.max(f.age,0),now=free+f.elapsed-age
 c.save();c.globalAlpha=1-smooth(age/85)
 const tail=pointAt(now)
 c.translate(tail.x,tail.y);c.rotate(tail.a*RAD)
 const length=Math.min(tail.x-origin.x,264)*(1-smooth(age/85))
 const g=c.createLinearGradient(-length,0,32,0)
 g.addColorStop(0,'#e9faff00');g.addColorStop(.72,'#ddf8ffb0');g.addColorStop(1,'#ffffff')
 bloom(c,0,0,125,19,.6)
 for(const [w,y,l] of [[4,0,1],[1.4,-11,.57],[1.1,13,.79]]){
  c.beginPath();c.moveTo(-length*l,y*.42)
  c.quadraticCurveTo(-length*.23,y-w,33,y-w)
  c.lineTo(34,y+w);c.closePath();fill(c,g,0)
 }
 c.restore()
 for(const [gap,y,r] of [[12,17,4],[22,-14,6],[30,7,3],[45,22,5],[51,-8,4],[66,-20,3]]){
  if(now-gap<=free)continue
  const q=pointAt(now-gap)
  c.save();c.globalAlpha=(1-smooth(age/85))*(1-gap/95)
  gleam(c,q.x,q.y+y,r,.12);c.restore()
 }
}
const splinters=[
 [-163,177,4,203],[-148,121,3,171],[-125,216,5,245],[-99,110,3,139],
 [-66,163,4,179],[-31,97,3,230],[24,134,4,188],[55,87,3,224],
 [81,164,4,152],[115,115,4,243],[136,185,5,187],[159,123,3,215]
]
export function strike(c,f,reduced,tip=at(f.bolt,shaft,0)){
 const ms=f.age
 c.save();c.translate(tip.x,tip.y);c.rotate(tip.a*RAD)
 if(reduced){
  c.globalAlpha=.87*(1-smooth(ms/112))
  bloom(c,0,0,36,36,.8);gleam(c,0,0,23,.25);c.restore();return
 }
 if(ms<178){
  const u=ms/178,p=travel(u)
  c.save();c.globalAlpha=1-smooth(u)
  bloom(c,0,0,124,114,1-p*.65)
  for(const a of [-1.46,.16,1.65,3.27])arc(c,13+94*p,10-8*u,a,a+1.26,.84)
  c.restore()
 }
 for(const [deg,reach,w,life] of splinters){
  const u=ms/life
  if(u>=1)continue
  const outer=reach*(.29+.71*travel(u*1.45)),size=reach*(.24+.22*Math.sin(5*Math.min(u,.63)))*(1-u)
  c.save();c.globalAlpha=1-smooth(u);c.translate(0,26*u*u)
  ray(c,deg*RAD,outer-size,size,w*(1-u*.67),deg%2?'white':'#fff4d5')
  c.restore()
 }
 if(ms<115){
  const strength=1-smooth(ms/115)
  c.save();c.globalAlpha=strength
  bloom(c,0,0,166,24,.88)
  gleam(c,0,0,67*strength,-.37,.87)
  gleam(c,0,0,44*strength,.08,2.6)
  bloom(c,0,0,34,34,1);c.restore()
 }
 for(const [i,deg] of [-158,-109,-41,47,110,151].entries()){
  const u=clamp((ms-42-i*5)/240),d=(95+i%3*20)*(1+.2*travel(u))
  if(!u||u===1)continue
  c.save();c.globalAlpha=Math.sin(Math.PI*u)
  gleam(c,d*Math.cos(deg*RAD),d*Math.sin(deg*RAD)+37*u*u,10-i%3*2,u*.6)
  c.restore()
 }
 c.restore()
}
export function render(c,img,s){
 const f=sample(s),{view='far',side=1,dark=true,reduced=false,gear,turnAfter=false}=s
 const field=view==='field',k=field?screen:zoom,y=field?350:504
 const ax=(W-ranges[view]*k)/2+25*k,x=side===1?ax:W-ax
 c.save();backdrop(c,img,field,dark,y)
 const world=()=>{c.save();c.translate(x,y);c.scale(k*side,k)}
 world();dummy(c,f.target.x+1,f.target.y+f.drop,f.kick);c.restore()
 player(c,img,{pose:f.pose,gear,k,x,y,side:turnAfter&&f.bolt?-side:side})
 if(f.bolt){
  world()
  if(f.trail)wake(c,f)
  if(f.spark)release(c,f.elapsed,reduced)
  arrow(c,{arrow:f.bolt,shot:s.time},f.white)
  if(f.burst)strike(c,f,reduced)
  c.restore()
 }
 if(field){
  c.shadowBlur=6;c.shadowColor='#102520'
  letter(c,'Archer',x,y-125,17,'#fff1c8')
 }
 c.restore()
 return f
}
