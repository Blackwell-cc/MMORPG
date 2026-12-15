// Only the local training room owns these visual states. Never imported by a game package.
import {createClass as academy,guards} from '../warrior-play-v104/room.mjs';
import {span,melee} from './moves.mjs';
export {guards};
const exercise={oath:'safeguard',muster:'command',tempo:'honed',royalcut:'verdict',sunseal:'gale',maelstrom:'gale'};
export function createClass(server,map,radius,id,owner,job,notify){
  // Keep V104's collision, mock ward, combo, block and timing primitives. Translate the
  // exercise name only inside that call. The controller, sound & trace keep the V105 id.
  let alias;
  const s=academy(server,map,radius,id,owner,job,e=>{
    if(e.key==='guardlight'||alias&&e.key===exercise[alias]){
      // Discard the internal V104 event, including its cooldown and telemetry,
      // before presenting a single high class event to the UI.
      if(--s.counts[e.key]===0)delete s.counts[e.key];
      delete s.flashes[e.key];
      if(s.events.at(-1)===e)s.events.pop();
      if(e.key!=='guardlight')pulse(alias);
      else{
        s.reflect=false;
        if(!s.mirror){s.mirror=true;pulse('return')}
      }
      return;
    }
    notify(e);
  });
  const base={...s},me=s.me,now=s.now;
  function pulse(key,at=me){
    const e={key,x:at.x,y:at.y,t:s.time};
    s.flashes[key]=s.time;s.counts[key]=(s.counts[key]||0)+1;s.events.push(e);notify(e);
  }
  function clear(){
    s.stored=s.steady=s.mirror=s.low=false;
    s.wardKey=null;s.stand=s.rest=s.tempo=0;s.recovery=.19;
  }
  clear();
  function danger(){
    if(me.hp<=0||s.job!=='royal'||s.rest>now())return;
    s.stand=now()+span.stand;s.rest=now()+span.rest;pulse('laststand');
  }
  function step(ms,dir,live,free){
    base.step(ms,dir,live,free);
    if(!live||me.hp<=0){clear();return}
    if(s.tempo<=now())s.steady=false;
    // Local low-health signal only. J exercises the same cue without touching the HP bar.
    const low=me.hp*4<=me.maxHp;
    if(low&&!s.low)danger();
    s.low=low;
  }
  function incoming(m,p,raw){
    const blocked=guards(s.guard,me,p,m),value=base.incoming(m,p,raw);
    if(blocked&&s.job==='royal'&&s.wallCast!==s.guard){
      s.wallCast=s.guard;
      for(const ally of server.players.values()){
        if(ally===me||ally.hp<=0||!guards(s.guard,me,ally,m))continue;
        const behind=(ally.x-me.x)*s.guard.dir.x+(ally.y-me.y)*s.guard.dir.y;
        if(behind>=0)continue;
        s.wards.set(ally,Math.max(now(),s.wards.get(ally)||0)+span.stand);
        pulse('wall',ally);
      }
    }
    if(p!==me)return value;
    s.brace=s.time;s.recovery=.19;
    if(value&&s.steady&&s.tempo>now()){
      s.steady=false;s.recovery=.075;pulse('poise');
    }
    if(value&&s.stand>now()){pulse('absorb');return 0}
    return value;
  }
  function begin(key,c){
    base.begin(exercise[key]??key,c);
    if(key==='sunseal'&&s.mirror){s.mirror=false;c.charged=true;pulse('release')}
    if(key==='maelstrom'&&s.stored){s.stored=false;c.charged=true;pulse('release')}
  }
  function apply(key,c,mobs,log){
    if(key==='oath'||key==='safeguard')s.wardKey=key;
    if(key==='honed'){s.tempo=0;s.steady=false}
    alias=key;
    try{base.apply(exercise[key]??key,c,mobs,log)}finally{alias=undefined}
    if(key==='muster'&&c.contact){
      c.contact.points=c.contact.points.filter((_,i)=>log.pulled.includes(mobs[i].id));
    }
    if(key==='tempo'){s.tempo=s.honed;s.steady=true}
    if(key==='royalcut'&&mobs[0]?.hp<=0){s.stored=true;pulse('chain')}
    if(key==='gale'){
      if(!c.first)c.first=new Set(mobs);
      else{
        const main=mobs.find(m=>c.first.has(m));
        if(!main)return;
        const near=mobs.filter(m=>m!==main&&Math.hypot(m.x-main.x,m.y-main.y)<=melee*.72);
        log.shards=near.map(m=>m.id);
        pulse('doubleedge',main);
        for(const m of near)pulse('spark',m);
      }
    }
  }
  return Object.assign(s,{danger,step,incoming,begin,apply,choose(next){s.job=next},
    reset(){base.reset();clear();s.wallCast=null},
    chain:(c,t)=>s.job==='master'&&s.tempo>now()&&t>=c.skill.durationS-span.flow*1.6});
}
