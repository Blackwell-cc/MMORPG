import { ITEMS } from './equipment.mjs';

export const MAP = { width: 1280, height: 720, depth: .66 };
export const STARTER_STATS = {attackSpeed: 1, runSpeed: 315};
const BASICS = [
  {contact:.151,end:.424,activeFrom:.101,activeTo:.216,poses:[[0,0],[.106,10],[.151,1],[.208,2],[.330,8]]},
  {contact:.163,end:.452,activeFrom:.106,activeTo:.238,poses:[[0,3],[.111,11],[.163,4],[.226,12],[.347,8]]},
  {contact:.183,end:.487,activeFrom:.111,activeTo:.265,poses:[[0,6],[.116,13],[.183,7],[.247,14],[.382,8]]},
];
export const ATTACK = {
  basic: {radius:149, angle:101, damage:17},
  sweep: {radius:326, angle:164, damage:44, contact:.258, end:.583, activeFrom:.197, activeTo:.359,
    // Lift behind the shoulder, then travel from the highest point through level to the low finish.
    poses:[[0,9],[.055,12],[.110,6],[.171,5],[.215,13],[.235,11],[.258,7],[.393,14],[.505,8]]},
};
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export function smooth(value) {
  const u = clamp(value, 0, 1);
  return u*u*(3-2*u);
}
export function sweepReach(radius,age) { return radius*(.34+.66*smooth(age/.084)); }
export function offsetPoint(x, y, angle, radius) {
  return [x+Math.cos(angle)*radius, y+Math.sin(angle)*radius*MAP.depth];
}
export function inArc(origin, target, angle, radius, degrees) {
  const dx=target.x-origin.x,dy=(target.y-origin.y)/MAP.depth;
  const distance=Math.hypot(dx,dy);
  return distance<=radius && (distance<.001 ||
    dx*Math.cos(angle)+dy*Math.sin(angle)>=distance*Math.cos(degrees*Math.PI/360));
}

const START_TARGETS = [[599,413],[691,313],[769,384],[730,512],[951,408],[404,421]];

export class WideArena {
  constructor(stats=STARTER_STATS){ this.stats={...stats};this.reset(); }

  reset() {
    this.t=0;
    this.player={x:482,y:431,facing:1,axis:0,phase:0,idle:0,moving:false};
    this.targets=START_TARGETS.map(([x,y],id)=>({id,x,y,hp:118,maxHp:118,fill:118,trail:118,hitAt:-10,deadAt:null,burstAt:null,angle:0,power:0,kick:0}));
    this.action=null;
    this.pending=null;
    this.inventory=new Set(['iron']);
    this.equipment={mainHand:'iron'};
    this.drop=null;
    this.combo=0;
    this.lastBasic=-10;
    this.lastSweep=-10;
    this.lastDash=-10;
    this.castCount={basic:0,sweep:0,dash:0};
    this.lastHits=null;
    this.id=0;
    this.events=[];
  }

  canPickUp() {
    const item=this.drop;
    return Boolean(item&&Math.hypot(item.x-this.player.x,(item.y-this.player.y)/MAP.depth)<=105);
  }

  pickUp() {
    if(!this.canPickUp())return false;
    this.inventory.add(this.drop.id);
    this.drop=null;
    return true;
  }

  equip(id) {
    if(!this.inventory.has(id))return false;
    this.equipment[ITEMS[id].slot]=id;
    return true;
  }

  aim(point=null) {
    const p=this.player;
    if(point){
      return Math.atan2((point.y-p.y)/MAP.depth,point.x-p.x);
    }
    return p.axis;
  }

  request(kind, point=null) {
    if(kind==='sweep'&&this.t-this.lastSweep<.69)return false;
    if(kind==='dash'&&this.t-this.lastDash<.37)return false;
    const angle=this.aim(point);
    if(this.action) {
      this.pending={kind,angle,expires:this.t+.30};
      return false;
    }
    this.start(kind,angle);
    return true;
  }

  start(kind,angle) {
    const p=this.player;
    const facing=Math.abs(Math.cos(angle))>.1?Math.sign(Math.cos(angle)):p.facing;
    p.facing=facing;
    p.axis=angle;
    let index=0;
    if(kind==='basic'){
      index=this.t-this.lastBasic<.82/this.stats.attackSpeed?this.combo:0;
      this.combo=(index+1)%3;
      this.lastBasic=this.t;
    }
    if(kind==='sweep')this.lastSweep=this.t;
    if(kind==='dash')this.lastDash=this.t;
    this.castCount[kind]++;
    const spec=kind==='basic'?{...ATTACK.basic,...BASICS[index]}:ATTACK[kind];
    this.action={kind,angle,facing,index,id:++this.id,t:0,x:p.x,y:p.y,contacted:false,spec,
      poseHoldUntil:-1,poseHoldAt:0};
    if(kind==='sweep')this.events.push({type:'charge',kind,index,angle,x:p.x,y:p.y,time:this.t});
    this.events.push({type:'start',kind,index,angle,x:p.x,y:p.y,time:this.t});
  }

  step(dt,mx=0,my=0,held=false,point=null) {
    this.t+=dt;
    const p=this.player;
    if(!this.action&&held){
      this.request('basic',point);
    }
    if(this.action?.kind==='dash'){
      const a=this.action;
      const n=clamp(a.t/.138,0,1);
      const [x,y]=offsetPoint(a.x,a.y,a.angle,(1-(1-n)**2)*204);
      p.x=clamp(x,103,1177);p.y=clamp(y,111,626);
      p.moving=true;
    }else{
      const length=Math.max(1,Math.hypot(mx,my));
      const a=this.action;
      const speedFactor=a?.kind==='basic'?.58:a?.kind==='sweep'?(a.contacted?.62:.46):1;
      const travelSpeed=this.stats.runSpeed*speedFactor;
      const dx=mx/length*travelSpeed*dt,dy=my/length*travelSpeed*dt*MAP.depth;
      const oldX=p.x,oldY=p.y;
      p.x=clamp(oldX+dx,103,1177);p.y=clamp(oldY+dy,111,626);
      const travel=Math.hypot(p.x-oldX,(p.y-oldY)/MAP.depth);
      p.moving=travel>.001;
      if(p.moving&&!this.action){
        p.axis=Math.atan2(my,mx);
        if(mx)p.facing=Math.sign(mx);
      }
      p.phase=p.moving?(p.phase+travel/214)%1:0;
    }
    p.idle=(p.moving||this.action)?0:p.idle+dt;

    if(this.action) {
      const a=this.action;
      a.t+=dt*(a.kind==='basic'?this.stats.attackSpeed:1);
      const spec=a.spec;
      if(spec&&a.t>=spec.contact){
        if(!a.contacted){
          a.contacted=true;
          a.zone={x:p.x,y:p.y,angle:a.angle,radius:spec.radius,degrees:spec.angle};
          a.hits=new Set();
          this.events.push({type:'slash',kind:a.kind,index:a.index,time:this.t,...a.zone});
          this.lastHits={kind:a.kind,count:0,ids:[],time:this.t};
        }
        const reach=a.kind==='sweep'?sweepReach(spec.radius,a.t-spec.contact):spec.radius;
        this.contact(a,spec,reach);
      }
      const end=spec?.end??.184;
      if(a.t>=end){
        this.action=null;
        const next=this.pending;
        this.pending=null;
        if(next&&next.expires>=this.t
          && (next.kind!=='sweep'||this.t-this.lastSweep>=.69)
          && (next.kind!=='dash'||this.t-this.lastDash>=.37)) this.start(next.kind,next.angle);
      }
    }
    for(const m of this.targets){
      if(m.kick>0 && this.t-m.hitAt>.035) {
        const travel=m.kick*(1-Math.exp(-18*dt));
        const [x,y]=offsetPoint(m.x,m.y,m.angle,travel);
        m.x=clamp(x,78,1202);m.y=clamp(y,105,632);
        m.kick-=travel;
      }
      if(m.deadAt!==null&&m.burstAt===null&&this.t-m.deadAt>=.115){
        m.burstAt=this.t;
        m.kick=0;
        this.events.push({type:'death',kind:m.deathKind,time:this.t,x:m.x,y:m.y,id:m.id,angle:m.angle});
        if(!this.drop&&!this.inventory.has('azure'))this.drop={id:'azure',x:m.x,y:m.y};
      }
      m.fill=m.hp+(m.fill-m.hp)*Math.exp(-15*dt);
      if(this.t-m.hitAt>.13)m.trail=m.fill+(m.trail-m.fill)*Math.exp(-8*dt);
    }
  }

  contact(a,spec,reach) {
    for(const m of this.targets){
      if(!m.hp||a.hits.has(m.id)||!inArc(a.zone,m,a.angle,reach,spec.angle))continue;
      a.hits.add(m.id);
      const damage=Math.min(m.hp,spec.damage);
      m.hp-=damage;
      m.hitAt=this.t;
      m.angle=Math.atan2((m.y-a.zone.y)/MAP.depth,m.x-a.zone.x);
      m.power=a.kind==='sweep'?1:.53;
      m.kick=a.kind==='sweep'?35:18;
      if(a.hits.size===1){
        a.poseHoldAt=a.t;
        a.poseHoldUntil=this.t+(a.kind==='sweep'?.065:.037);
      }
      this.lastHits.ids.push(m.id);
      this.lastHits.count=a.hits.size;
      this.events.push({type:'hit',kind:a.kind,time:this.t,damage,x:m.x,y:m.y,id:m.id,angle:m.angle});
      if(!m.hp){
        m.deadAt=this.t;
        m.deathKind=a.kind;
      }
    }
  }

  poseTime() {
    const a=this.action;
    return a&&this.t<a.poseHoldUntil?a.poseHoldAt:a?.t??0;
  }

  drawFrame() {
    const a=this.action;
    if(!a)return this.player.moving?{type:'run',index:Math.floor(this.player.phase*8)}:{type:'idle'};
    if(a.kind==='dash')return {type:'run',index:a.t<.09?2:7};
    const time=this.poseTime();
    if(this.player.moving&&time>a.spec.end-.066)return {type:'run',index:Math.floor(this.player.phase*8)};
    return {type:'attack',index:a.spec.poses.findLast(([t])=>time>=t)[1]};
  }
}
