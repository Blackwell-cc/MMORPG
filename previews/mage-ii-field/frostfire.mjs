import {Phoenix,wing} from './phoenix.mjs'
import {ground} from './motion.mjs'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {isBlocked} from '@upclass/shared/rules/collision.ts'

export const fang={radius:152,interval:390,slow:3000,cost:20,cooldown:2000,blast:118}
const key=m=>m.id+'@'+m.spawnSeq
export class Frostfire extends Phoenix{
 constructor(rank,iceRank=10){
  super(rank)
  this.fang=fang;this.iceRank=iceRank;this.iceReady=0;this.queued=null
  this.zone=null;this.chill=new Map();this.marks=new Map()
  this.stacks=0;this.flashes=[];this.comboAt=-10000
  this.reacted=new Map();this.pending=[]
 }
 get icePercent(){return 60+5*(this.iceRank-1)}
 level(by,skill){
  if(skill!=='ice')return super.level(by)
  if(by===1||by===-1)this.iceRank=Math.min(10,Math.max(1,this.iceRank+by))
 }
 onDeath(){
  this.queued=null;this.zone=null;this.wave=null;this.stacks=0;this.marks.clear()
 }
 castIce(g,o){this.cast(g,o,true)}
 nextCast(g){
  const {ice,input}=this.queued;this.queued=null
  this.cast(g,input,ice)
 }
 validSpot(g,p){
  if(ground(g.hero,p)>wing.range)return this.fail('ไกลเกินไป · เลือกจุดในระยะ 640')
  if(isBlocked(g.collision,p.x,p.y,1)||!lineOfSight(g.collision,g.hero,p))
   return this.fail('จุดนี้มีสิ่งกีดขวาง')
  return true
 }
 release(g){
  const a=g.cast
  if(!a.ice)return super.release(g)
  const p=g.living(a.target)?.state??a.point
  if(!this.validSpot(g,p)){g.cast=null;return}
  g.fired++;a.sent=true
  this.zone={id:a.id,x:p.x,y:p.y,from:{x:g.hero.x,y:g.hero.y},at:g.time,
   beat:0,hits:0,power:a.power,spikes:[]}
  this.pulse(g)
 }
 slow(g,m){
  const token=key(m)
  let status=this.chill.get(token)
  if(!status){
   const {chaseSpeed,wanderSpeed}=m.def
   status={m,chaseSpeed,wanderSpeed}
   this.chill.set(token,status)
   m.def.chaseSpeed=chaseSpeed*.6;m.def.wanderSpeed=wanderSpeed*.6
  }
  status.until=g.time+fang.slow
 }
 mark(g,m,kind,id){
  const token=key(m),old=this.marks.get(token)
  if(old&&old.until>g.time&&old.kind!==kind){
   this.marks.delete(token)
   // One blast per marked enemy. Overlapping explosions from one pair
   // of casts share a hit set so a pack cannot multiply the bonus.
   const pair=[id,old.id].sort().join('/')
   this.pending.push({pair,x:m.state.x,y:m.state.y,at:g.time})
  }else if(m.alive)this.marks.set(token,{kind,id,until:g.time+(kind==='fire'?1500:fang.slow)})
 }
 pulse(g){
  const z=this.zone
  z.beat++
  const id=z.id+'-ice-'+z.beat
  for(const m of g.mobs.values()){
   if(!m.alive||ground(m.state,z)>fang.radius+m.def.bodyRadius||!lineOfSight(g.collision,z,m.state))continue
   if(!this.damage(g,m,id,z.power,z.from,'ice'))continue
   z.hits++
   z.spikes.push({x:m.state.x,y:m.state.y,at:g.time,beat:z.beat})
   if(m.alive)this.slow(g,m)
   this.mark(g,m,'ice',z.id)
  }
 }
 detonate(g){
  for(const p of this.pending){
   let batch=this.reacted.get(p.pair)
   if(!batch){
    batch={hits:new Set(),until:g.time+3000,power:Math.round(wing.matk*.80*(1+.02*this.stacks))}
    this.reacted.set(p.pair,batch)
    this.stacks=Math.min(5,this.stacks+1)
   }
   this.comboAt=g.time
   this.flashes.push(p)
   for(const m of g.mobs.values()){
    if(!m.alive||batch.hits.has(key(m))||ground(p,m.state)>fang.blast+m.def.bodyRadius)continue
    if(this.damage(g,m,p.pair+'-combo',batch.power,p,'combo'))batch.hits.add(key(m))
   }
  }
  this.pending.length=0
 }
 advance(g,dt){
  super.advance(g,dt)
  const z=this.zone
  if(z&&z.beat<3&&g.time>=z.at+z.beat*fang.interval-1e-6)this.pulse(g)
  if(z&&g.time-z.at>2*fang.interval+600)this.zone=null
  this.detonate(g)
  for(const [k,s] of this.chill)if(s.until<=g.time||!g.living(k)){
   s.m.def.chaseSpeed=s.chaseSpeed;s.m.def.wanderSpeed=s.wanderSpeed
   this.chill.delete(k)
  }
  for(const [k,s] of this.marks)if(s.until<=g.time||!g.living(k))this.marks.delete(k)
  for(const [k,s] of this.reacted)if(s.until<=g.time)this.reacted.delete(k)
  this.flashes=this.flashes.filter(p=>g.time-p.at<600)
 }
 snapshot(){
  const {iceRank,icePercent,iceReady,zone,stacks,flashes,comboAt}=this
  return {...super.snapshot(),ice:{iceRank,icePercent,iceReady,zone,stacks,flashes,comboAt,
   chilled:[...this.chill.keys()],queue:this.queued?(this.queued.ice?'ice':'fire'):''}}
 }
}
