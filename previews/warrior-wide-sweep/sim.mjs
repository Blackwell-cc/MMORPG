import { ITEMS } from './equipment.mjs';

export const MAP = { width: 1280, height: 720, depth: .66 };
const BOUNDS={left:103,right:1177,top:111,bottom:626};
export const STARTER_STATS = {attackSpeed:1,runSpeed:315,criticalChance:0,guardMax:0};
export const GUARD={basic:[18,18,26],sweep:34,thrust:30,duration:1.8,vulnerability:.35};
const BASICS = [
  {contact:.151,end:.424,activeFrom:.101,activeTo:.216,poses:[[0,0],[.106,10],[.151,1],[.208,2],[.330,8]]},
  {contact:.163,end:.452,activeFrom:.106,activeTo:.238,poses:[[0,3],[.111,11],[.163,4],[.226,12],[.347,8]]},
  {contact:.183,end:.487,activeFrom:.111,activeTo:.265,poses:[[0,6],[.116,13],[.183,7],[.247,14],[.382,8]]},
];
export const ATTACK = {
  basic: {radius:149, angle:101, damage:17},
  thrust: {length:360, halfWidth:50, damage:30, travelPose:1,
    contact:.088, travelEnd:.278, end:.369, activeFrom:.075, activeTo:.278,
    poses:[[0,9],[.026,0],[.060,10],[.088,1],[.278,10],[.323,8]]},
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

function reachToBoundary(value,direction,min,max){
  if(direction>1e-8)return (max-value)/direction;
  if(direction<-1e-8)return (min-value)/direction;
  return Infinity;
}

export function thrustLane(x,y,angle){
  const {length,halfWidth}=ATTACK.thrust;
  const horizontal=reachToBoundary(x,Math.cos(angle),BOUNDS.left,BOUNDS.right);
  const vertical=reachToBoundary(y,Math.sin(angle)*MAP.depth,BOUNDS.top,BOUNDS.bottom);
  return {x,y,angle,length:Math.max(0,Math.min(length,horizontal,vertical)),halfWidth};
}

const START_TARGETS = [[599,413],[691,313],[769,384],[730,512],[951,408],[404,421]];

export class WideArena {
  constructor(stats=STARTER_STATS,random=Math.random){
    this.stats={...STARTER_STATS,...stats};
    this.random=random;
    this.reset();
  }

  reset() {
    this.t=0;
    this.player={x:482,y:431,facing:1,axis:0,phase:0,idle:0,moving:false};
    const guard=this.stats.guardMax;
    this.targets=START_TARGETS.map(([x,y],id)=>({
      id,x,y,hp:118,maxHp:118,fill:118,trail:118,hitAt:-10,deadAt:null,burstAt:null,angle:0,power:0,kick:0,
      guard,guardMax:guard,guardFill:guard,brokenUntil:0,
    }));
    this.action=null;
    this.pending=null;
    this.selectedTargetId=null;
    this.chaseTargetId=null;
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

  liveTarget(id) {
    return this.targets.find(m=>m.id===id&&m.hp>0);
  }

  targetAt(point) {
    if(!point)return null;
    let best=null,bestScore=1;
    for(const m of this.targets){
      if(!m.hp)continue;
      const score=((point.x-m.x)/39)**2+((point.y-m.y+30)/34)**2;
      if(score<=bestScore){best=m;bestScore=score}
    }
    return best;
  }

  clearTarget() {
    this.chaseTargetId=null;
    this.selectedTargetId=null;
  }

  chase(id) {
    if(!this.liveTarget(id))return false;
    this.chaseTargetId=this.selectedTargetId=id;
    if(this.pending?.kind==='basic')this.pending=null;
    return true;
  }

  targetDistance(m) {
    return Math.hypot(m.x-this.player.x,(m.y-this.player.y)/MAP.depth);
  }

  inSkillRange(kind,m) {
    const p=this.player;
    const reach=kind==='thrust'?thrustLane(p.x,p.y,this.aim(m)).length:ATTACK[kind].radius;
    return this.targetDistance(m)<=reach;
  }

  requestAbility(kind,hoveredId) {
    const preferred=[hoveredId,this.selectedTargetId].map(id=>this.liveTarget(id));
    let target=preferred.find(m=>m&&this.inSkillRange(kind,m));
    if(!target){
      let distance=Infinity;
      for(const m of this.targets){
        if(!m.hp||!this.inSkillRange(kind,m))continue;
        const candidate=this.targetDistance(m);
        if(candidate<distance){target=m;distance=candidate}
      }
    }
    if(!target)return false;
    if(this.canStart(kind)){
      this.chaseTargetId=null;
      this.selectedTargetId=target.id;
      this.request(kind,target,target.id);
    }
    return true;
  }

  request(kind, point=null, targetId=null) {
    if(!this.canStart(kind))return false;
    const angle=this.aim(point);
    if(this.action) {
      this.pending={kind,angle,targetId,expires:this.t+.30};
      return false;
    }
    this.start(kind,angle,targetId);
    return true;
  }

  start(kind,angle,targetId=null) {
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
    const critical=kind==='basic'&&this.stats.criticalChance>0&&this.random()<this.stats.criticalChance;
    this.action={kind,angle,facing,index,targetId,critical,id:++this.id,t:0,x:p.x,y:p.y,contacted:false,spec,
      poseHoldUntil:-1,poseHoldAt:0};
    if(kind==='sweep')this.events.push({type:'charge',kind,index,angle,x:p.x,y:p.y,time:this.t});
    this.events.push({type:'start',kind,index,angle,x:p.x,y:p.y,time:this.t});
  }

  step(dt,mx=0,my=0,held=false,point=null) {
    this.t+=dt;
    const p=this.player;
    for(const m of this.targets){
      if(m.hp&&m.brokenUntil&&this.t>=m.brokenUntil){
        m.brokenUntil=0;
        m.guard=m.guardMax;
      }
    }
    if(this.chaseTargetId!==null&&(mx||my||held))this.clearTarget();
    if(!this.action&&held)this.request('basic',point);
    const chase=this.liveTarget(this.chaseTargetId);
    if(!this.action&&chase){
      const distance=this.targetDistance(chase);
      if(distance<=ATTACK.basic.radius*.79){
        this.request('basic',chase);
      }else{
        const angle=this.aim(chase);
        mx=Math.cos(angle);my=Math.sin(angle);
      }
    }
    const moveAction=this.action;
    if(moveAction?.kind==='dash'){
      const n=clamp(moveAction.t/.138,0,1);
      const [x,y]=offsetPoint(moveAction.x,moveAction.y,moveAction.angle,(1-(1-n)**2)*204);
      p.x=clamp(x,BOUNDS.left,BOUNDS.right);
      p.y=clamp(y,BOUNDS.top,BOUNDS.bottom);
      p.moving=true;
    }else if(moveAction?.kind==='thrust'&&moveAction.t<moveAction.spec.travelEnd&&moveAction.t+dt>=moveAction.spec.contact){
      this.advanceThrust(moveAction,dt);
    }else{
      const length=Math.max(1,Math.hypot(mx,my));
      const a=moveAction;
      let speedFactor=1;
      if(a?.kind==='basic')speedFactor=.58;
      if(a?.kind==='sweep')speedFactor=a.contacted?.62:.46;
      if(a?.kind==='thrust')speedFactor=a.contacted?.72:.61;
      const travelSpeed=this.stats.runSpeed*speedFactor;
      const dx=mx/length*travelSpeed*dt,dy=my/length*travelSpeed*dt*MAP.depth;
      const oldX=p.x,oldY=p.y;
      p.x=clamp(oldX+dx,BOUNDS.left,BOUNDS.right);
      p.y=clamp(oldY+dy,BOUNDS.top,BOUNDS.bottom);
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
      if(spec&&a.kind!=='thrust'&&a.t>=spec.contact){
        if(!a.contacted){
          a.zone={x:p.x,y:p.y,angle:a.angle,radius:spec.radius,degrees:spec.angle};
          this.beginContact(a);
        }
        const reach=a.kind==='sweep'?sweepReach(spec.radius,a.t-spec.contact):spec.radius;
        this.contact(a,spec,reach);
      }
      const end=spec?.end??.184;
      if(a.t>=end){
        this.action=null;
        const next=this.pending;
        this.pending=null;
        if(next&&next.expires>=this.t&&this.canStart(next.kind)){
          const target=this.liveTarget(next.targetId);
          if(next.targetId===null)this.start(next.kind,next.angle);
          else if(target&&this.inSkillRange(next.kind,target))this.start(next.kind,this.aim(target),target.id);
        }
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
      m.guardFill=m.guard+(m.guardFill-m.guard)*Math.exp(-23*dt);
      if(this.t-m.hitAt>.13)m.trail=m.fill+(m.trail-m.fill)*Math.exp(-8*dt);
    }
  }

  contact(a,spec,reach) {
    for(const m of this.targets){
      if(!m.hp||a.hits.has(m.id)||!inArc(a.zone,m,a.angle,reach,spec.angle))continue;
      this.applyHit(a,m,spec.damage);
    }
  }

  beginContact(a){
    a.contacted=true;
    a.hits=new Set();
    this.events.push({type:'slash',kind:a.kind,index:a.index,actionId:a.id,time:this.t,...a.zone});
    this.lastHits={kind:a.kind,count:0,ids:[],time:this.t};
  }

  advanceThrust(a,dt){
    const p=this.player,spec=a.spec;
    if(!a.contacted){
      if(a.targetId!==null){
        const target=this.liveTarget(a.targetId);
        if(!target||!this.inSkillRange('thrust',target)){
          this.action=null;
          this.pending=null;
          p.moving=false;
          this.events.push({type:'lock-lost',time:this.t});
          return;
        }
        a.angle=p.axis=this.aim(target);
        if(Math.abs(Math.cos(a.angle))>.1)a.facing=p.facing=Math.sign(Math.cos(a.angle));
      }
      a.zone=thrustLane(p.x,p.y,a.angle);
      a.distance=0;
      this.beginContact(a);
    }
    const {x,y,angle,length,halfWidth}=a.zone;
    const previous=a.distance;
    const progress=clamp((a.t+dt-spec.contact)/(spec.travelEnd-spec.contact),0,1);
    a.distance=length*(.60*progress+.40*smooth(progress));
    [p.x,p.y]=offsetPoint(x,y,angle,a.distance);
    p.moving=a.distance>previous;
    if(!p.moving)return;

    const cos=Math.cos(angle),sin=Math.sin(angle),contacts=[];
    for(const m of this.targets){
      if(!m.hp||a.hits.has(m.id))continue;
      const dx=m.x-x,dy=(m.y-y)/MAP.depth;
      const along=dx*cos+dy*sin;
      if(along<previous||along>a.distance||Math.abs(dy*cos-dx*sin)>halfWidth)continue;
      contacts.push({m,along});
    }
    contacts.sort((left,right)=>left.along-right.along||left.m.id-right.m.id);
    for(const {m} of contacts)this.applyHit(a,m,spec.damage);
  }

  applyHit(a,m,amount){
    a.hits.add(m.id);
    const exposed=m.brokenUntil>this.t;
    const criticalDamage=a.critical?Math.round(amount*1.6):amount;
    const damage=Math.min(m.hp,Math.round(criticalDamage*(exposed?1+GUARD.vulnerability:1)));
    m.hp-=damage;
    let broke=false;
    if(m.hp&&m.guard>0){
      const impact=a.kind==='basic'?GUARD.basic[a.index]:GUARD[a.kind];
      m.guard=Math.max(0,m.guard-impact);
      if(m.guard===0){
        m.brokenUntil=this.t+GUARD.duration;
        m.guardFill=0;
        broke=true;
      }
    }
    m.hitAt=this.t;
    m.angle=a.kind==='thrust'?a.angle:Math.atan2((m.y-a.zone.y)/MAP.depth,m.x-a.zone.x);
    if(a.kind==='thrust'){
      m.power=.69;
      m.kick=19;
    }else{
      m.power=a.kind==='sweep'?1:a.critical?.75:.53;
      m.kick=a.kind==='sweep'?35:18;
    }
    if(a.hits.size===1&&a.kind!=='thrust'){
      a.poseHoldAt=a.t;
      a.poseHoldUntil=this.t+(a.kind==='sweep'?.065:.037);
    }
    this.lastHits.ids.push(m.id);
    this.lastHits.count=a.hits.size;
    this.events.push({
      type:'hit',kind:a.kind,index:a.index,critical:a.critical,broke,exposed,
      time:this.t,damage,x:m.x,y:m.y,id:m.id,angle:m.angle,
    });
    if(!m.hp){
      if(m.id===this.selectedTargetId)this.selectedTargetId=null;
      if(m.id===this.chaseTargetId)this.chaseTargetId=null;
      m.brokenUntil=0;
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
