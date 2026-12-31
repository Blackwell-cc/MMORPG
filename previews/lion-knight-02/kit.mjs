// Real ranks in the isolated field save, including starting ranks used to unlock the whole tree.
export const ids=['skill1','bash','rally','guard','edge','riposte','heart','cleave'].map(s=>'warrior.'+s)
export const [fang,bash,roar,guard,edge,reflect,heart,king]=ids
export const names=['ดาบเขี้ยวสิงห์','โล่ทลายแนว','ราชสีห์กัมปนาท','ปราการราชสีห์','คมดาบพิพากษา','โล่สะท้อนศึก','หัวใจราชสีห์','ราชันผ่าปฐพี']
export const elements=['light','earth','lightning','earth','light','lightning','none','light']
export const limits=[10,5,10,5,5,5,5,5]
export const initial=[5,3,3,3,1,1,1,1]
export const costs=[18,20,30,30,0,0,0,50]
export const cds=[1600,3500,5000,22000,0,2000,40000,14000]
export const needs=[null,null,[1,3],null,[0,3],[3,3],[3,3],[0,5]]
export function values(id,r,n=0){
 if(!r)return [0,0]
 const k=Math.min(r,limits[ids.indexOf(id)])-1
 switch(id){
  case fang:return [205+15*k,265+15*k]
  case bash:return [140+25*k,7+2*k]
  case roar:return [210+20*k,8]
  case guard:return [13+3*k,7+2*k]
  case edge:return [60+10*k,90+15*k]
  case reflect:return [60+15*k,5]
  case heart:return [4+2*k,8+3*k]
  case king:return [360+60*k,180+30*k+40*Math.min(5,n)]
 }
}
const beat=(atMs,reach,damage=0,hitStopMs=0)=>({swingAtMs:atMs-125,atMs,reach,damage,push:0,lunge:0,hitStopMs})
const skill=(i,targeting,durationMs,beats,extra)=>({moveId:ids[i],name:names[i],actor:'player',targeting,telegraphed:false,durationMs,cooldownMs:cds[i],beats,...extra})
export const leap={start:150,land:540,radius:270}
export function leapHeight(t,calm){
 const phase=Math.max(0,Math.min(1,(t-leap.start)/(leap.land-leap.start)))
 return (calm?96:314)*4*phase*(1-phase)
}
export function labelRise(action,now,calm){
 const t=(now-action?.startAt)*1000
 if(action?.move.moveId===bash)return leapHeight(t,calm)*.28
 if(action?.move.moveId===king&&!calm)return 49*Math.sin(Math.PI*Math.max(0,Math.min(1,(t-179)/397)))**1.6
 return 0
}
export const moves={
 BASH:skill(1,'disk',1130,[beat(leap.land,leap.radius,70,74)],{radius:leap.radius,offset:0,travel:{fromMs:leap.start,toMs:leap.land}}),
 RALLY:skill(2,'ellipse',1150,[beat(293,380),beat(632,380,105,64)],{radius:380,yScale:.8}),
 GUARD:skill(3,'self',875,[beat(320,0)],{guard:{durationMs:10000}}),
 CLEAVE:skill(7,'ellipse',1530,[beat(586,322,180,78),beat(988,322,90,90)],{radius:322,yScale:.81})
}
export const isCast=id=>[bash,roar,guard,king].includes(id)
export function select(pack,p,eligible,limit){
 const d=m=>Math.hypot(m.state.x-p.x,m.state.y-p.y)
 return [...pack].filter(m=>m.alive&&!m.shieldedFrom(p)&&eligible(m)).sort((a,b)=>d(a)-d(b)||a.id.localeCompare(b.id)).slice(0,limit)
}
export function locked(cast,list,max){
 if(!cast.locked)cast.locked=new Map(list.slice(0,max).map(m=>[m,m.spawnSeq]))
 return list.filter(m=>cast.locked.get(m)===m.spawnSeq&&cast.locked.has(m))
}
const armor=new WeakMap(),cool=new WeakMap()
export function mark(m,rank,now){
 const pct=values(bash,rank)[1]/(m.def.boss?2:1)
 armor.set(m,{pct,until:now+5000,spawn:m.spawnSeq})
 return pct
}
export function broken(m,now){
 const a=armor.get(m)
 return a&&a.spawn===m.spawnSeq&&a.until>now?a.pct:0
}
export function trigger(rt,id,now,rank,eligible){
 if(!rank||!eligible)return false
 if(!cool.has(rt))cool.set(rt,new Map())
 const cd=cool.get(rt)
 if((cd.get(id)??-Infinity)>now)return false
 cd.set(id,now+cds[ids.indexOf(id)])
 return true
}
export function pull(m,p,angle,i,collision,now){
 if(m.def.boss)return
 const x=p.x+Math.cos(angle)*(102+38*(i%2))-Math.sin(angle)*(Math.floor(i/2)-1.5)*36
 const y=p.y+Math.sin(angle)*(102+38*(i%2))+Math.cos(angle)*(Math.floor(i/2)-1.5)*36
 const dx=m.state.x-x,dy=m.state.y-y,dist=Math.hypot(dx,dy)
 if(dist>1)m.knockBack(collision,{x:m.state.x+dx,y:m.state.y+dy},dist,244,now)
}
