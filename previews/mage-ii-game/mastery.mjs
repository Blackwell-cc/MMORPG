import {effectAt} from './rank-effect.mjs'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {wing} from '../mage-ii-field/phoenix.mjs'

// Only full-rank review rooms use the maximum fallback.
export const twins={cost:35,cooldown:25000,duration:12000}
export const calamity={cost:65,cooldown:30000,radius:246,capacity:12}
const key=m=>m.id+'@'+m.spawnSeq
const point=m=>({x:m.state.x,y:m.state.y})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function nearby(g,center,r){
 return [...g.mobs.values()].filter(m=>m.alive&&!m.shieldedFrom(g.hero)&&
   distance(center,m.state)<=r+m.def.bodyRadius&&lineOfSight(g.collision,center,m.state))
   .sort((a,b)=>distance(center,a.state)-distance(center,b.state))
}
export class Mastery{
 constructor(){
  this.until=0;this.shieldReady=0;this.manaReady=0;this.alt=0
  this.ultimate=null;this.shots=[];this.deaths=[];this.fx=[]
 }
 active(now){return now<this.until}
 reset(){
  this.until=0;this.ultimate=null;this.shots=[];this.deaths=[];this.fx=[]
 }
 release(g,a){
  a.sent=true
  if(a.buff){
   this.until=g.time+twins.duration;this.alt=0
   this.fx.push({type:'twins',at:g.time})
   return
  }
  if(!g.wing.validSpot(g,a.point))return
  const group=nearby(g,a.point,calamity.radius).slice(0,calamity.capacity)
  this.ultimate={...a.point,at:g.time,id:a.id,beat:0,victims:group.map(key),power:a.power}
  for(const m of group)m.skillStun(g.time,1210)
  this.strike(g)
 }
 strike(g){
  const z=this.ultimate
  // Total 900% split between a flash freeze, the meteor and the final fracture.
  const share=[1.5,3,4.5][z.beat]
  z.beat++
  for(const token of z.victims){
   const m=g.living(token)
   if(!m||distance(z,m.state)>calamity.radius+m.def.bodyRadius)continue
   g.wing.damage(g,m,z.id+'-cat-'+z.beat,z.power*share,z,'cat')
  }
 }
 contact(g,m,h,hit){
  if(effectAt(g,4,1)&&hit.killed&&g.wing.burns.has(key(m))){
   // Resolve outside hitMonster so exploding neighbours never recurse on its call stack.
   this.deaths.push({...point(m),id:g.room.newActionId(),at:g.time})
   g.wing.burns.delete(key(m))
  }
  if(h.move.moveId!=='mage.basic'||!this.active(g.time)||g.hero.hp<=0)return
  const ice=(this.alt++%2)===1
  this.shots.push({id:g.room.newActionId(),victim:key(m),...point(m),ice,
   from:{x:g.hero.x,y:g.hero.y-84},at:g.time,duration:240,
   power:wing.matk*effectAt(g,3,.6,1)*(1+.02*g.wing.stacks)})
 }
 reaction(g){
  const {time:t,hero:p,rt}=g
  if(!p.hp)return
  if(effectAt(g,5,.08)&&t>=this.shieldReady){
   this.shieldReady=t+8000
   p.rootShield=Math.ceil(p.maxHp*effectAt(g,5,.08));p.rootShieldUntil=t+5000
   this.fx.push({type:'shield',at:t,amount:p.rootShield})
  }
  if(effectAt(g,6,1.4)&&t>=this.manaReady){
   const before=rt.growth.mp
   g.room.restoreMp(rt,Math.max(1,Math.round(rt.growth.maxMp*effectAt(g,6,.2,1)/10)))
   this.manaReady=t+3000
   this.fx.push({type:'mana',at:t,amount:rt.growth.mp-before})
  }
 }
 tick(g){
  const t=g.time,z=this.ultimate
  if(z&&z.beat<3&&t-z.at>=[0,650,1120][z.beat])this.strike(g)
  if(z&&t-z.at>=1750)this.ultimate=null
  for(const shot of this.shots){
   const m=g.living(shot.victim)
   if(m)Object.assign(shot,point(m))
   if(t<shot.at+shot.duration)continue
   if(m&&g.wing.damage(g,m,shot.id,shot.power,shot.from,shot.ice?'shard':'spark')){
    if(m.alive){
     if(shot.ice)g.wing.slow(g,m)
     else g.wing.burns.set(key(m),{from:shot.from,id:shot.id,next:t+500,left:3,power:shot.power*.22})
    }
    g.wing.mark(g,m,shot.ice?'ice':'fire',shot.id)
    this.fx.push({...point(m),type:shot.ice?'shard':'spark',at:t})
   }
  }
  this.shots=this.shots.filter(b=>t<b.at+b.duration)
  for(const death of this.deaths.splice(0)){
   this.fx.push({...death,type:'nova',at:t})
   for(const m of nearby(g,death,136)){
    g.wing.damage(g,m,death.id,wing.matk*effectAt(g,4,1)*(1+g.wing.stacks*.02),death,'nova')
   }
  }
  this.fx=this.fx.filter(e=>t-e.at<1050)
 }
 snapshot(p,t){
  const {until,ultimate,shots,fx,shieldReady,manaReady}=this
  return {until,ultimate,shots,fx,shieldReady,manaReady,shield:p.rootShieldUntil>t?p.rootShield:0,shieldUntil:p.rootShieldUntil}
 }
}
