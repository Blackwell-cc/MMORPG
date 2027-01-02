import {combo} from './combo.mjs'
import {provoke} from './guard.mjs'
import {SPELL_BASE} from '@upclass/shared/data/soul-plan.mjs'
const routes=new WeakMap(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const commandRange=800,acquireRange=355,escort=[[-105,60]]
export function focus(o,mode,target){
 o.mode=mode
 o.lock=target?.id
 o.generation=target?.spawnSeq
 o.next=0
 for(const u of o.units){
  if(u.strike&&(u.strike.m!==target||u.strike.seq!==target?.spawnSeq))u.strike=null
  routes.delete(u)
  u.chasing=undefined
  u.focus=target?.id
  u.focusSeq=target?.spawnSeq
  u.returning=false
 }
}


export function companion(RouteGrid,findRoute,isBlocked,lineOfSight,nearestFree){
 const grids=new WeakMap()
 function move(grid,u,dest,travel){
  const d=dist(u,dest)
  if(d<2)return
  const step=Math.min(d,travel),dx=(dest.x-u.x)/d*step,dy=(dest.y-u.y)/d*step
  for(const [x,y] of [[dx,dy],[dx,0],[0,dy]]){
   if(Math.abs(x)+Math.abs(y)<.01)continue
   const to={x:u.x+x,y:u.y+y}
   if(isBlocked(grid,to.x,to.y,12)||!lineOfSight(grid,u,to))continue
   Object.assign(u,to,{walk:true})
   return
  }
 }
 // Each soldier follows its own route to the shared target. Only run A*
 // for a blocked approach, never send the path or grid to the client.
 function follow(grid,u,dest,travel,t){
  let route=routes.get(u)
  if(route&&(t>=route.refresh||dist(route.end,dest)>55)){routes.delete(u);route=null}
  if(!route){
   if(lineOfSight(grid,u,dest)){
    move(grid,u,dest,travel)
    if(u.walk||dist(u,dest)<2||travel===0)return
   }
   if(!grids.has(grid))grids.set(grid,new RouteGrid(grid,{radius:12,cell:16,margin:3}))
   const points=findRoute(grids.get(grid),u,dest)??[]
   route={points,end:{x:dest.x,y:dest.y},refresh:t+(points.length?1200:450)}
   routes.set(u,route)
  }
  while(route.points.length&&dist(u,route.points[0])<3)route.points.shift()
  const next=route.points[0]
  if(next){
   move(grid,u,next,travel)
   if(next.x!==u.x)u.face=next.x>u.x?1:-1
   if(dist(u,next)<3&&route.points.length===1)routes.delete(u)
  }
 }
 function act(room,rt,o,u,dt,candidates){
  const p=rt.state,t=room.now,grid=room.cfg.collision
  u.walk=false
  if(t<u.born+360)return
  const visible=m=>lineOfSight(grid,u,m.state)
  const sign=Math.cos(p.facing)<0?-1:1
  const home={x:p.x+sign*escort[u.slot][0],y:p.y+escort[u.slot][1]}
  if(dist(u,p)>commandRange+100){
   Object.assign(u,nearestFree(grid,p.x,p.y,12))
   u.strike=null
   routes.delete(u)
   u.focus=undefined
   return
  }
  // Maintain a single target through windup. Walk with it rather than freezing
  // for 235 ms and trying to hit the previous position at the end.
  const manual=o.mode==='attack'
  let target=manual?candidates[0]:undefined,score=Infinity
  if(u.returning&&t>=u.pauseUntil&&dist(home,u)<85)u.returning=false
  for(const m of manual||u.returning?[]:candidates){
   if(!m.alive||!visible(m))continue
   if(u.strike&&(m!==u.strike.m||m.spawnSeq!==u.strike.seq))continue
   // Acquisition and pursuit have different radii. Finish the current fight
   // even when the caster walks away, without pulling another distant mob.
   const engaged=m.id===u.focus&&m.spawnSeq===u.focusSeq
   const ordered=m.id===o.lock&&m.spawnSeq===o.generation
   if(!ordered&&!engaged&&dist(p,m.state)>acquireRange)continue
   const cost=dist(u,m.state)-(ordered?2200:0)-(engaged?1050:0)
   if(cost<score){score=cost;target=m}
  }
  if(!target){
   u.strike=null;u.focus=undefined;u.chasing=undefined
   if(dist(u,home)>10){
    u.face=home.x<u.x?-1:1
    if(o.mode==='hold')follow(grid,u,nearestFree(grid,home.x,home.y,12),dt*.4,t)
    else move(grid,u,home,dt*.4)
   }else u.face=sign
   return
  }
  const m=target.state
  if(u.focus!==target.id)u.chasing=t
  u.focus=target.id
  u.focusSeq=target.spawnSeq
  const gap=dist(u,m)
  const clear=visible(target)
  if(gap>70||!clear){
   u.chasing??=t
   if(!manual&&t-u.chasing>=6000){
    u.strike=null;u.focus=undefined;u.chasing=undefined
    u.returning=true;u.pauseUntil=t+1500
    return
   }
  }else u.chasing=undefined
  // Keep the skeleton just to the side of the owner's target.
  const a=Math.atan2(p.y-m.y,p.x-m.x)+[.56,-.56,1.85,-1.85][u.slot]
  const flank={x:m.x+Math.cos(a)*48,y:m.y+Math.sin(a)*48}
  if(manual&&(!clear||gap>56)){
   u.face=m.x>u.x?1:-1
   follow(grid,u,m,Math.min(dt*.41,clear?gap-46:gap),t)
   if(!clear){u.strike=null;return}
  }else if(gap>56){
   move(grid,u,m,Math.min(gap-46,dt*.41))
  }else if(!u.strike&&dist(u,flank)>8&&lineOfSight(grid,u,flank)){
   move(grid,u,flank,dt*.16)
  }
  if(Math.abs(m.x-u.x)>2)u.face=m.x>u.x?1:-1
  if(u.strike){
   if(t<u.strike.at)return
   const {seq}=u.strike
   u.strike=null
   if(target.alive&&seq===target.spawnSeq&&dist(u,m)<=72&&visible(target)){
    const beat={...combo[0].beats[0],push:0,damage:SPELL_BASE}
    provoke(u,target.id,t)
    room.hitMonster(rt,target,{actionId:room.newActionId(),at:t,move:{moveId:'warrior.basic'},hitIndex:0,beat,cast:{},necroSource:'summon'},u.power/100,true)
   }
   return
  }
  if(t>=u.ready&&dist(u,m)<=65){
   u.swing=t
   u.ready=t+1300
   u.strike={at:t+235,m:target,seq:target.spawnSeq}
  }
 }

 return function step(rt,o,dt){
   const t=this.now
   o.units=o.units.filter(u=>u.hp>0&&t<u.until)
   if(o.units.length){
    let candidates=[]
    if(o.mode==='attack'){
     const m=this.targets(rt).get(o.lock)
     if(m?.alive&&m.spawnSeq===o.generation&&dist(rt.state,m.state)<=commandRange&&!m.shieldedFrom(rt.state)&&lineOfSight(this.cfg.sight,rt.state,m.state)){
      // A straggler cannot cancel a teammate's attack.
      if(o.units.every(u=>u.chasing!=null&&t-u.chasing>=6000))focus(o,'hold')
      else candidates=[m]
     }else focus(o,'auto')
    }
    if(o.mode==='auto')candidates=[...this.targets(rt).values()].filter(m=>m.alive&&dist(m.state,rt.state)<=commandRange&&(dist(m.state,rt.state)<=acquireRange||o.lock===m.id||o.units.some(u=>u.focus===m.id))&&!m.shieldedFrom(rt.state)&&lineOfSight(this.cfg.sight,rt.state,m.state))
    for(const u of o.units)act(this,rt,o,u,dt,candidates)
   }

 }
}
