// Real, isolated Colyseus FieldRoom. No client hit checks, HP edits, simulated rewards or loot rolls.
import {jellyId} from './journey.mjs'
export const rules=await fetch('/field.json',{cache:'no-store'}).then(r=>r.json())
const {C2S,S2C,ITEM,ITEM_TYPES,combo,DASH}=rules
export function dropIcon(id){
  if(id===jellyId)return 'jelly'
  if(id===ITEM.leatherCap)return 'cap'
  if(id===ITEM.hibiscus)return 'leaf'
  return id===ITEM.dew?'violet':'amber'
}
export function lootName(id){return ITEM_TYPES[id]?.name||'ของดรอป'}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const smooth=(a,b,t)=>a+(b-a)*t
export async function enterHunt(s,act){
  const client=new Colyseus.Client(rules.endpoint)
  // The key is private to this local tutorial save and this memory server.
  const room=await client.create(rules.ROOM_FIELD,{name:s.name,playerKey:s.fieldKey})
  const me=()=>room.state?.players?.get(room.sessionId)
  const seen=new Set(),effects=[],attacks=new Map(),views=new Map()
  let seq=0,lastDir='',closing=false,requestAfter=0,pickAfter=0,cut=null,growth={},lost=false
  room.onLeave(()=>{if(!closing){lost=true;act('disconnected')}})
  room.onMessage('*',(kind,e)=>{
    if(closing)return
    if(kind===S2C.transfer&&e.linkId==='town-gate')act('townGate')
    if(kind===S2C.growth)growth=e
    if(kind===S2C.action){
      if(e.actorKind==='monster')attacks.set(e.actorId,e)
      if(e.actorId===room.sessionId&&e.moveId==='warrior.basic'){
        const style=e.comboIndex??0,move=combo[style]
        cut={style,move,start:e.startedAt,target:e.targetId}
        requestAfter=e.startedAt+move.durationMs-45
        act('swing')
      }
    }
    if(kind===S2C.hit){
      const key=[e.actionId,e.hitIndex,e.targetId].join('/')
      if(seen.has(key))return
      seen.add(key)
      const target=e.targetKind==='monster'?room.state.monsters.get(e.targetId):me()
      if(target)effects.push({...e,x:target.x,y:target.y,born:Date.now()})
      if(e.broke||e.killed)attacks.delete(e.targetId)
      act('impact',e)
    }
    if(kind===S2C.reward&&e.playerId===me()?.id)act('reward',e)
    if(kind===S2C.pickupResult){
      if(seen.has(e.requestId))return
      seen.add(e.requestId)
      if(!e.ok||!e.stack){act('missedDrop');return}
      const {itemTypeId:id,qty}=e.stack
      act('pickup',{id,qty,name:lootName(id),icon:dropIcon(id)})
    }
  })
  if(!me())await new Promise((resolve,reject)=>{
    const t=setTimeout(()=>{room.leave();reject(Error('FieldRoom timeout'))},9000)
    room.onStateChange.once(()=>{clearTimeout(t);resolve()})
  })
  function send(type,value){if(!closing&&!lost)room.send(type,value)}
  function move(dx,dy){
    // Only transmit a new direction. FieldRoom normalizes and clips motion.
    const a=Math.round(dx*100)/100,b=Math.round(dy*100)/100,key=a+','+b
    if(key!==lastDir){send(C2S.input,{seq:++seq,moveX:a,moveY:b});lastDir=key}
  }
  function attack(m){
    const time=Date.now(),p=me()
    if(!m||m.hp<=0||!p?.hp||time<requestAfter||p.dashUntil>time)return
    requestAfter=time+135
    send(C2S.attack,{kind:'basic',targetId:m.id,requestId:'strike-'+ ++seq,aimX:m.x,aimY:m.y})
  }
  function pickup(d){
    if(!d||Date.now()<pickAfter)return
    pickAfter=Date.now()+185
    send(C2S.pickup,{requestId:'loot-'+ ++seq,dropId:d.id})
  }
  function dash(dx,dy){
    if(Date.now()<me().dashReadyAt||!me().hp)return
    send(C2S.dash,{seq:++seq,dirX:dx,dirY:dy})
  }
  function sample(dt){
    const now=Date.now(),p=me()
    const ease=1-Math.exp(-dt/35)
    function view(id,actor){
      const v=views.get(id)
      const k=!v||dist(v,actor)>180?1:ease
      const pt={x:smooth(v?.x??actor.x,actor.x,k),y:smooth(v?.y??actor.y,actor.y,k)}
      views.set(id,pt)
      return pt
    }
    const mobs=[]
    for(const m of room.state.monsters.values()){
      if(m.hp<=0||m.mode==='dead'){views.delete(m.id);attacks.delete(m.id);continue}
      const {x,y}=view(m.id,m)
      const action=attacks.get(m.id)
      if(action&&now>action.resolvesAt+350)attacks.delete(m.id)
      mobs.push({x,y,id:m.id,hp:m.hp,maxHp:m.maxHp,shield:m.shield,shieldMax:m.shieldMax,
        facing:m.facing,mode:m.mode,stunUntil:m.stunUntil,action})
    }
    const drops=[...room.state.drops.values()]
    if(cut&&(now>=cut.start+cut.move.durationMs||p.dashUntil>now||!p.hp))cut=null
    while(effects.length&&effects[0].born<now-730)effects.shift()
    const vitals={level:p.level,hp:p.hp,maxHp:p.maxHp,mp:growth.mp,maxMp:growth.maxMp,
      exp:p.exp,expToNext:p.expToNext,jobLevel:p.jobLevel,jobExp:growth.jobExp,jobExpToNext:growth.jobExpToNext}
    return {now,p,...view('self',p),mobs,drops,effects,cut,vitals,
      dash:p.dashUntil>now?Math.max(0,1-(p.dashUntil-now)/DASH.durationMs):-1,
      ready:Math.max(0,p.dashReadyAt-now)}
  }
  return {sample,move,dash,attack,pickup,leave(){closing=true;room.leave()}}
}
