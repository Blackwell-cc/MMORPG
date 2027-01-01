import {moveBody} from '@upclass/shared/rules/collision.ts'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'

export const storm={radius:238,capacity:8,interval:380,windup:280,cost:32,cooldown:5000}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function gather(g,a){
 const {x,y}=a.point
 return {x,y,id:a.id,at:g.time,power:a.power,beat:0,hits:0,targets:new Map()}
}
export function vortexStep(g,z,dt,hit){
 const age=g.time-z.at
 if(z.beat===4)return age<storm.windup+3*storm.interval+510
 const eligible=m=>m?.alive&&!m.shieldedFrom(g.hero)&&dist(z,m.state)<=storm.radius+m.def.bodyRadius&&lineOfSight(g.collision,z,m.state)
 for(const [id,seq] of z.targets){
  const m=g.mobs.get(id)
  if(!eligible(m)||m.spawnSeq!==seq)z.targets.delete(id)
 }
 // Keep captured enemies in order, fill only empty seats with new arrivals.
 if(z.targets.size<storm.capacity){
  const candidates=[...g.mobs.values()].filter(m=>!z.targets.has(m.id)&&eligible(m))
  candidates.sort((a,b)=>dist(a.state,z)-dist(b.state,z))
  for(const m of candidates.slice(0,storm.capacity-z.targets.size))z.targets.set(m.id,m.spawnSeq)
 }
 const pulse=age>=storm.windup+storm.interval*z.beat
 if(pulse)z.beat++
 for(const id of z.targets.keys()){
  const m=g.mobs.get(id),p=m.state,d=dist(z,p)
  if(!m.def.boss&&d>32){
   const step=Math.min(d-32,Math.min(dt,85)*.32)
   const next=moveBody(g.collision,p.x,p.y,(z.x-p.x)*step/d,(z.y-p.y)*step/d,m.def.bodyRadius)
   p.x=next.x;p.y=next.y
  }
  if(pulse&&hit(m,z.id+'-pulse-'+z.beat,z.power))z.hits++
 }
 return true
}
