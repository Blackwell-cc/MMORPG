import {isBlocked} from '@upclass/shared/rules/collision.ts'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {styles,aimY,ground} from './motion.mjs'

export const wing={max:7,range:640,half:108,speed:960,cost:18,cooldown:1500,matk:36}
const key=m=>m.id+'@'+m.spawnSeq
// Relocate seven ordinary spawns into a clear lane for the opening volley.
export function formation(world,h,r){
 let best=[],score=-1
 for(const a of [0,Math.PI,-.24,.24,Math.PI-.24,Math.PI+.24,...Array.from({length:24},(_,j)=>j*Math.PI/12)]){
  const x=Math.cos(a),y=Math.sin(a),points=[]
  for(const [u,v] of [[150,0],[219,48],[272,-57],[347,4],[421,65],[478,-47],[542,8]]){
   const p={x:h.x+u*x-v*y,y:h.y+u*y+v*x}
   if(!isBlocked(world,p.x,p.y,r)&&lineOfSight(world,h,p))points.push(p)
  }
  if(points.length>score){score=points.length;best=points}
  if(score===7)break
 }
 return best
}

export class Phoenix{
 constructor(rank=10){
  this.rank=rank;this.mp=180;this.ready=0;this.burns=new Map();this.impacts=[]
  this.lastCount=0;this.notice='';this.serial=0;this.wave=null
 }
 level(by){
  if(by===1||by===-1)this.rank=Math.max(1,Math.min(10,this.rank+by))
 }
 get percent(){return Math.round(160+(this.rank-1)*120/9)}
 fail(note){this.notice=note;this.serial++}
 cast(g,input,ice=false){
  if(!g.hero.hp||g.paused||g.dash)return
  if(!g.armed)return this.fail('ต้องสวมคทาและตำรา')
  if((ice?this.iceReady:this.ready)>g.time)return
  if(g.cast?.wing){
   if(this.fang&&ice!==!!g.cast.ice)this.queued={ice,input}
   return
  }
  const skill=ice?this.fang:wing
  if(this.mp<skill.cost)return this.fail('MP ไม่พอ · รอฟื้นหรือกด R เพื่อเริ่มใหม่')
  const h=g.hero
  const locked=g.living(g.lock)
  const inRange=m=>m?.alive&&ground(m.state,h)<=wing.range&&lineOfSight(g.collision,h,m.state)
  let target=inRange(locked)?locked:null
  if(!target&&Number.isFinite(input.x)&&Number.isFinite(input.y)){
   const hovered=g.living(input.target)
   if(inRange(hovered))target=hovered
   else if(ground(input,h)>20)target={state:input}
  }
  if(!target)target=[...g.mobs.values()].filter(inRange).sort((a,b)=>ground(h,a.state)-ground(h,b.state))[0]
  const p=target?.state??{x:h.x+h.side*(ice?300:wing.range),y:h.y}
  if(ice&&!this.validSpot(g,p))return
  const side=Math.abs(p.x-h.x)>1?Math.sign(p.x-h.x):h.side
  const power=Math.round((ice?this.icePercent:this.percent)*wing.matk*(1+(this.stacks||0)*.02)/100)
  g.cast={id:g.newActionId(),start:g.time,sent:false,wing:true,ice,side,
    point:{x:p.x,y:p.y},target:target?.id?key(target):null,power}
  h.side=side
  g.readyAt=g.time+styles.fire.period
  this.mp-=skill.cost
  if(ice)this.iceReady=g.time+skill.cooldown
  else{this.ready=g.time+wing.cooldown;this.lastCount=0}
 }
 release(g){
  const {hero:h,cast:a}=g
  const p=g.living(a.target)?.state??a.point
  const angle=ground(h,p)<1?(a.side>0?0:Math.PI):Math.atan2(p.y-h.y,p.x-h.x)
  const dx=Math.cos(angle),dy=Math.sin(angle)
  let length=wing.range
  for(let d=4;d<=wing.range;d+=4)if(isBlocked(g.collision,h.x+dx*d,h.y+dy*d,1)){length=d-4;break}
  a.sent=true;g.fired++
  this.wave={x:h.x,y:h.y,dx,dy,side:a.side,id:a.id,at:g.time,length,travel:length*1000/wing.speed,power:a.power,hit:new Set()}
 }
 damage(g,m,id,power,from,fire){
  const b={target:key(m),id,from,x:m.state.x,y:m.state.y-aimY[m.def.codexKey],power,fire}
  g.resolve(b)
  if(b.hit)this.impacts.push({x:b.x,y:b.y,at:g.time,fire})
  return b.hit
 }
 advance(g,dt){
  const {time}=g,w=this.wave
  if(g.hero.hp)this.mp=Math.min(180,this.mp+dt*.005)
  this.impacts=this.impacts.filter(t=>time-t.at<450)
  if(w&&time-w.at>w.travel+330)this.wave=null
  if(w&&w.hit.size<wing.max&&w.length>0&&time-dt-w.at<=w.travel){
   const hi=Math.min(w.length,(time-w.at)*wing.speed/1000),lo=Math.max(0,(time-dt-w.at)*wing.speed/1000)
   const candidates=[]
   for(const m of g.mobs.values()){
    if(!m.alive||w.hit.has(m.id))continue
    const x=m.state.x-w.x,y=m.state.y-w.y
    const u=w.dx*x+w.dy*y,v=Math.abs(w.dx*y-w.dy*x)
    const r=m.def.bodyRadius
    if(u<0||u>w.length||u+r<lo||u-r>hi||v>wing.half+r)continue
    if(lineOfSight(g.collision,w,m.state))candidates.push({m,u})
   }
   for(const {m} of candidates.sort((a,b)=>a.u-b.u)){
    if(!this.damage(g,m,w.id,w.power,w,'wing'))continue
    w.hit.add(m.id);this.lastCount=w.hit.size
    if(m.alive)this.burns.set(key(m),{from:{x:w.x,y:w.y},id:w.id,next:time+500,left:3,power:Math.max(1,Math.round(w.power*.22))})
    this.mark?.(g,m,'fire',w.id)
    if(w.hit.size===wing.max)break
   }
  }
  for(const [token,b] of this.burns){
   const m=g.living(token)
   if(!m){this.burns.delete(token);continue}
   if(time+1e-6<b.next)continue
   this.damage(g,m,b.id+'-burn-'+b.left,b.power,b.from,'burn')
   b.next+=500
   if(!--b.left||!m.alive)this.burns.delete(token)
  }
 }
 snapshot(){
  const {rank,percent,mp,ready,impacts,notice,serial,lastCount,wave}=this
  return {rank,percent,mp:Math.floor(mp),ready,impacts,notice,serial,lastCount,
    burns:[...this.burns.keys()],wave:wave?{...wave,hit:undefined}:null}
 }
}
