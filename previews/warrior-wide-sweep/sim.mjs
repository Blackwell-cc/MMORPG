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
  thrust: {length:151, halfWidth:32, splash:64, damage:30, secondaryDamage:13,
    contact:.142, end:.352, activeFrom:.097, activeTo:.203,
    poses:[[0,9],[.042,0],[.096,10],[.142,1],[.221,10],[.274,8]]},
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

const COOLDOWNS={sweep:.69,dash:.37,thrust:.56};

function thrustAdvance(t){
  return 30*smooth((t-.080)/.062);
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
    this.lastCast={};
    this.castCount={basic:0,sweep:0,dash:0,thrust:0};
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

  canStart(kind){
    return this.t-(this.lastCast[kind]??-Infinity)>=(COOLDOWNS[kind]??0);
  }

  request(kind, point=null) {
    if(!this.canStart(kind))return false;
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
    this.lastCast[kind]=this.t;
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
      let speedFactor=1;
      if(a?.kind==='basic')speedFactor=.58;
      if(a?.kind==='sweep')speedFactor=a.contacted?.62:.46;
      let stepX=0,stepY=0;
      if(a?.kind==='thrust'){
        speedFactor=a.contacted?.72:.61;
        const before=thrustAdvance(a.t);
        const advance=thrustAdvance(a.t+dt)-before;
        if(before===0&&advance>0)a.thrustStart={x:p.x,y:p.y};
        [stepX,stepY]=offsetPoint(0,0,a.angle,advance);
      }
      const travelSpeed=this.stats.runSpeed*speedFactor;
      const dx=mx/length*travelSpeed*dt+stepX,dy=my/length*travelSpeed*dt*MAP.depth+stepY;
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
          a.zone={x:p.x,y:p.y,angle:a.angle};
          if(a.kind==='thrust'){
            const start=a.thrustStart??p;
            const lead=(p.x-start.x)*Math.cos(a.angle)+(p.y-start.y)/MAP.depth*Math.sin(a.angle);
            Object.assign(a.zone,{length:spec.length,halfWidth:spec.halfWidth,backReach:clamp(lead,0,thrustAdvance(a.t))});
          }else Object.assign(a.zone,{radius:spec.radius,degrees:spec.angle});
          a.hits=new Set();
          const swish={type:'slash',kind:a.kind,index:a.index,time:this.t,...a.zone};
          this.events.push(swish);
          this.lastHits={kind:a.kind,count:0,ids:[],time:this.t};
          if(a.kind==='thrust')swish.primaryDistance=this.contactThrust(a,spec);
        }
        if(a.kind!=='thrust'){
          const reach=a.kind==='sweep'?sweepReach(spec.radius,a.t-spec.contact):spec.radius;
          this.contact(a,spec,reach);
        }
      }
      const end=spec?.end??.184;
      if(a.t>=end){
        this.action=null;
        const next=this.pending;
        this.pending=null;
        if(next&&next.expires>=this.t&&this.canStart(next.kind))this.start(next.kind,next.angle);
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
      this.applyHit(a,m,spec.damage);
    }
  }

  contactThrust(a,spec){
    const {x,y,angle}=a.zone,cos=Math.cos(angle),sin=Math.sin(angle);
    const inReach=[];
    for(const m of this.targets){
      if(!m.hp)continue;
      const dx=m.x-x,dy=(m.y-y)/MAP.depth;
      const ahead=dx*cos+dy*sin;
      if(ahead<=-a.zone.backReach||ahead>spec.length)continue;
      inReach.push({m,ahead,inLane:Math.abs(dy*cos-dx*sin)<=spec.halfWidth});
    }
    inReach.sort((left,right)=>left.ahead-right.ahead||left.m.id-right.m.id);
    const first=inReach.find(candidate=>candidate.inLane);
    if(!first)return null;
    this.applyHit(a,first.m,spec.damage,true);
    for(const candidate of inReach){
      const m=candidate.m;
      if(m===first.m)continue;
      const distance=Math.hypot(m.x-first.m.x,(m.y-first.m.y)/MAP.depth);
      if(candidate.inLane||distance<=spec.splash)this.applyHit(a,m,spec.secondaryDamage,false);
    }
    return first.ahead;
  }

  applyHit(a,m,amount,primary=true){
    a.hits.add(m.id);
    const damage=Math.min(m.hp,amount);
    m.hp-=damage;
    m.hitAt=this.t;
    m.grazed=a.kind==='thrust'&&!primary;
    m.angle=a.kind==='thrust'?a.angle:Math.atan2((m.y-a.zone.y)/MAP.depth,m.x-a.zone.x);
    if(a.kind==='thrust'){
      m.power=primary?.77:.40;
      m.kick=primary?24:10;
    }else{
      m.power=a.kind==='sweep'?1:.53;
      m.kick=a.kind==='sweep'?35:18;
    }
    if(a.hits.size===1){
      a.poseHoldAt=a.t;
      a.poseHoldUntil=this.t+(a.kind==='sweep'?.065:.037);
    }
    this.lastHits.ids.push(m.id);
    this.lastHits.count=a.hits.size;
    this.events.push({type:'hit',kind:a.kind,time:this.t,damage,x:m.x,y:m.y,id:m.id,angle:m.angle,primary});
    if(!m.hp){
      m.deadAt=this.t;
      m.deathKind=a.kind;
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
