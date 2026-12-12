// @ts-nocheck
// ไฟล์นี้สร้างอัตโนมัติด้วย tools/sync-codex-painters.mjs ห้ามแก้ด้วยมือ
// ที่มา: https://github.com/Blackwell-cc/MMORPG previews/warrior-wide-sweep/ ที่ commit 233379a1459d9405d5136c167f0e31f454a50f4c (ผลงาน Codex ที่ส่งต่อใน coord/visual-handoff-v62.md)
// ตัวเกมใช้เฉพาะฟังก์ชันวาดและเสียง ส่วนจำลองการต่อสู้ (WideArena) ติดมาด้วยแต่ไม่ถูกเรียก ผลจริงมาจากเซิร์ฟเวอร์
// ---------- previews/warrior-wide-sweep/equipment.mjs ----------
export const ITEMS={
  iron:{name:'ดาบเหล็ก',slot:'mainHand',tipScale:1,color:'#c8d3d7'},
  azure:{name:'ดาบผลึกคราม',slot:'mainHand',tipScale:1.23,drawBlade:drawCrystalBlade},
};

export function weaponTip(item,[rx,ry,tx,ty]){
  const scale=ITEMS[item].tipScale;
  return [rx+(tx-rx)*scale,ry+(ty-ry)*scale];
}

export function drawWeaponBlade(ctx,item,mount){
  const {drawBlade,tipScale}=ITEMS[item];
  if(drawBlade)drawBlade(ctx,tipScale,...mount);
}

// Blade space uses the guard as the origin and aims along the positive x axis.
function drawCrystalBlade(ctx,tipScale,rx,ry,tx,ty,halfWidth){
  const length=Math.hypot(tx-rx,ty-ry);
  ctx.save();
  ctx.translate(rx,ry);
  ctx.rotate(Math.atan2(ty-ry,tx-rx));
  ctx.scale(length,halfWidth);
  ctx.lineJoin='round';

  ctx.beginPath();
  ctx.moveTo(.012,-.97);
  ctx.lineTo(.22,-1.48);
  ctx.lineTo(.81,-1.25);
  ctx.lineTo(tipScale,0);
  ctx.lineTo(.81,1.25);
  ctx.lineTo(.22,1.48);
  ctx.lineTo(.012,.97);
  ctx.closePath();
  const steel=ctx.createLinearGradient(0,-1.48,0,1.48);
  steel.addColorStop(0,'#daffff');
  steel.addColorStop(.45,'#81dbe9');
  steel.addColorStop(.52,'#4298b5');
  steel.addColorStop(1,'#164e71');
  ctx.fillStyle=steel;
  ctx.fill();
  ctx.strokeStyle='#172c44';
  ctx.lineWidth=.061;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(.083,-.24);
  ctx.lineTo(.26,-.12);
  ctx.lineTo(1.15,-.065);
  ctx.lineTo(.77,.24);
  ctx.lineTo(.30,.56);
  ctx.lineTo(.11,.37);
  ctx.closePath();
  ctx.fillStyle='#24759b';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(.26,-1.18);
  ctx.lineTo(.79,-1.00);
  ctx.lineTo(1.15,-.12);
  ctx.strokeStyle='#ecffffb8';
  ctx.lineWidth=.085;
  ctx.stroke();
  ctx.restore();
}

export function drawItemIcon(ctx,item,x,y,size){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.75);
  ctx.scale(size,size);
  ctx.lineJoin='round';
  ctx.fillStyle='#4b3027';
  ctx.beginPath();ctx.roundRect(-.52,-.095,.55,.19,.08);ctx.fill();
  ctx.fillStyle='#ddb36c';
  ctx.beginPath();ctx.arc(-.49,0,.115,0,Math.PI*2);ctx.fill();
  if(ITEMS[item].drawBlade)drawWeaponBlade(ctx,item,[0,0,.61,0,.105]);
  else{
    ctx.beginPath();
    ctx.moveTo(0,-.105);ctx.lineTo(.48,-.08);ctx.lineTo(.64,0);
    ctx.lineTo(.48,.08);ctx.lineTo(0,.105);ctx.closePath();
    ctx.fillStyle=ITEMS[item].color;ctx.fill();
  }
  ctx.fillStyle='#f0c37a';
  ctx.beginPath();ctx.roundRect(-.044,-.21,.09,.42,.04);ctx.fill();
  ctx.restore();
}

// ---------- previews/warrior-wide-sweep/sim.mjs ----------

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

// ---------- previews/warrior-wide-sweep/effects.mjs ----------

export function ellipse(ctx,x,y,rx,ry,color,line=0){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);
  if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
  else{ctx.fillStyle=color;ctx.fill();}
}

function polygon(ctx,list,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...list[0]);
  for(const p of list.slice(1))ctx.lineTo(...p);
  ctx.closePath();ctx.fill();
}

function spark(ctx,x,y,size,color){
  polygon(ctx,[[x,y-size],[x+size*.19,y-size*.20],[x+size*.63,y],
    [x+size*.18,y+size*.19],[x,y+size],[x-size*.18,y+size*.19],
    [x-size*.63,y],[x-size*.19,y-size*.2]],color);
}

function rimPoint(e,r,start,end,u,curve=0,lift=0){
  return offsetPoint(e.x,e.y-curve*Math.sin(Math.PI*u)-lift*(1-u),start+(end-start)*u,r);
}

export function zonePath(ctx,e){
  const start=e.angle-e.degrees*Math.PI/360,end=e.angle+e.degrees*Math.PI/360;
  ctx.beginPath();ctx.moveTo(e.x,e.y);
  for(let i=0;i<=48;i++)ctx.lineTo(...rimPoint(e,e.radius,start,end,i/48));
  ctx.closePath();
}

export function thrustZonePath(ctx,zone){
  const {x,y,angle,length,halfWidth}=zone;
  const start=[x,y],end=offsetPoint(x,y,angle,length),side=angle+Math.PI/2;
  const corners=[
    offsetPoint(...start,side,-halfWidth),offsetPoint(...end,side,-halfWidth),
    offsetPoint(...end,side,halfWidth),offsetPoint(...start,side,halfWidth),
  ];
  ctx.beginPath();
  ctx.moveTo(...corners[0]);
  for(const corner of corners.slice(1))ctx.lineTo(...corner);
  ctx.closePath();
}

function glow(ctx,x,y,r,color,strength){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  ctx.save();ctx.globalAlpha*=strength;ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}

function arcLayer(ctx,e,geometry,color,width){
  const {r,start,end,u0,u1,curve,lift}=geometry;
  const steps=49;
  ctx.strokeStyle=color;
  ctx.lineCap='round';
  for(let i=0;i<steps;i++){
    const p=i/steps,q=(i+1)/steps;
    ctx.lineWidth=.30+width*(Math.sin(Math.PI*p)**.72);
    ctx.beginPath();
    ctx.moveTo(...rimPoint(e,r,start,end,u0+(u1-u0)*p,curve,lift));
    ctx.lineTo(...rimPoint(e,r,start,end,u0+(u1-u0)*q,curve,lift));
    ctx.stroke();
  }
}

function drawSlash(ctx,e,t,calm){
  if(e.kind!=='sweep')return;
  const age=t-e.time,life=.405;
  if(age<0||age>=life)return;
  const u=age/life,fade=1-smooth((u-.16)/.84);
  const h=e.degrees*Math.PI/360;
  const start=e.angle-h*e.facing,end=e.angle+h*e.facing;
  const firstLead=.65,curve=43,lift=33;
  // The high end is the wake of the cut. Let it fan out behind the descending head.
  const rear=.49*(1-smooth(age/.073))+Math.max(0,(u-.21)*1.04);
  const lead=firstLead+(1-firstLead)*smooth(age/.102);
  const r=sweepReach(e.radius,age);
  const join=1-smooth(age/.084);
  const [x,y]=rimPoint(e,sweepReach(e.radius,0),start,end,firstLead,curve,lift);
  const wave={x:e.x+(e.bladeTip[0]-x)*join,y:e.y+(e.bladeTip[1]-y)*join};

  ctx.save();ctx.globalAlpha=fade*(calm?.67:1);
  // The head starts at the sword tip and fans outward, with a warmer afterglow behind it.
  const crest={r,start,end,u0:rear,u1:lead,curve,lift};
  const head={...crest,u0:Math.max(rear,lead-.23)};
  const focus=rimPoint(wave,r,start,end,lead-.035,curve,lift);
  const gleam=1-smooth((age-.08)/.105);
  if(!calm)glow(ctx,...focus,62,'#ffbf62',.44*gleam);
  for(const [color,width]of [['#73402c',27],['#c87938',23],['#ffba54',16],['#fff0ac',6]])
    arcLayer(ctx,wave,crest,color,width*(.56+.44*fade));
  if(head.u1>head.u0&&gleam>0)
    arcLayer(ctx,wave,head,'#fffaf2',4.8*gleam);
  const upper={...crest,r:r*.92,curve:55,u0:Math.min(lead,rear+.055),u1:Math.max(rear,lead-.045)};
  const ground={...crest,r:r*.98,curve:7,lift:0,u0:rear,u1:lead*.94};
  if(upper.u1>upper.u0){
    arcLayer(ctx,wave,upper,'#e7a15c',6.4*fade);
    arcLayer(ctx,wave,upper,'#fff2c6',2.5*fade);
  }
  if(ground.u1>ground.u0){
    ctx.save();ctx.globalAlpha*=smooth((age-.022)/.07);
    arcLayer(ctx,wave,ground,'#ffcc8577',3*fade);
    arcLayer(ctx,wave,{...ground,r:r*.80,curve:4},'#9fe3d19e',2.1*fade);
    ctx.restore();
  }
  for(let i=0;i<(calm?6:16);i++){
    const f=rear+(lead-rear)*(i/17);
    const [x,y]=rimPoint(wave,r+9+u*32+i%4*4,start,end,f,curve,lift);
    spark(ctx,x+Math.sin(i*43)*14,y+Math.cos(i*29)*10,2.0+i%4*1.3,i%3?'#ffdc9d':'#eeffff');
  }
  ctx.restore();
}

export function drawFxFrame(ctx,sheet,frame,w,h,anchorX,anchorY,sx,sy=sx,columns=4){
  ctx.drawImage(sheet,frame%columns*w,Math.floor(frame/columns)*h,w,h,-anchorX*sx,-anchorY*sy,w*sx,h*sy);
}

function drawThrust(ctx,e,t,calm,sheet){
  const age=t-e.time;
  if(age<0||age>=.365||e.distance<=0)return;
  const [tipX,tipY]=e.bladeTip;
  const aimX=Math.cos(e.angle),aimY=Math.sin(e.angle)*MAP.depth;
  const angle=Math.atan2(aimY,aimX);
  const travel=e.distance*Math.hypot(aimX,aimY);
  const fade=1-smooth((age-.161)/.204);
  const head=travel,origin=Math.max(-14,head-317);
  const release=smooth((age-.181)/.135);
  const tail=origin+(head-origin)*.68*release,span=head-tail;
  const width=(calm?9:14)*(1-.52*release);
  ctx.save();
  ctx.translate(tipX,tipY);
  ctx.rotate(angle);
  ctx.globalAlpha=fade*(calm?.64:1);

  // The ribbon grows from the blade path. Its brightest tip always rides the actual sword.
  const wash=ctx.createLinearGradient(tail,0,head,0);
  wash.addColorStop(0,'#e4923b00');
  wash.addColorStop(.38,'#d8813b68');
  wash.addColorStop(.82,'#ffbe63af');
  wash.addColorStop(1,'#ffe9a3');
  polygon(ctx,[[tail,0],[head-span*.52,-width*.92],[head-span*.16,-width],[head+3,0],
    [head-span*.15,width*.92],[head-span*.55,width*.50]],wash);

  if(!calm)glow(ctx,head-8,0,38,'#ffa834',.48*(1-release));
  const core=ctx.createLinearGradient(tail,0,head,0);
  core.addColorStop(0,'#fff2b500');
  core.addColorStop(.27,'#ffbe61bc');
  core.addColorStop(.69,'#fff1b4');
  core.addColorStop(1,'#ffffff');
  polygon(ctx,[[tail,0],[head-span*.38,-width*.42],[head-span*.10,-width*.59],
    [head+4,0],[head-span*.13,width*.41],[head-span*.43,width*.23]],core);
  polygon(ctx,[[tail+span*.20,.6],[head-span*.19,-2.1],[head+3,0],[head-span*.15,2]],core);

  for(const [from,to,side] of [[.12,.84,-1],[.29,.94,1],[.44,.72,-1]]){
    const start=tail+span*from,end=tail+span*to,track=end-start;
    const gap=width*(1.34+(from===.44?.66:0)+age*.75)*side;
    const edge=ctx.createLinearGradient(start,0,end,0);
    edge.addColorStop(0,'#ffac5700');
    edge.addColorStop(.56,'#ffce7bd9');
    edge.addColorStop(1,'#fff5cbdd');
    polygon(ctx,[[start,gap*.41],[end-track*.28,gap],[end,gap*.69],[end-track*.25,gap*.72]],edge);
  }
  for(let i=0;i<(calm?4:11);i++){
    const x=tail+span*(.24+i*.056);
    const y=(i%2?1:-1)*(9+i%3*5+age*(24+i*4));
    polygon(ctx,[[x-8,y+.4],[x,y-1.4],[x+4,y],[x,y+1.1]],i%3?'#ffc976':'#fff9dc');
  }
  ctx.translate(head,0);
  ctx.globalAlpha*=calm?.51:.80;
  drawFxFrame(ctx,sheet,Math.min(14,1+Math.floor(age*38)),196,76,109,42,.89,.82);
  ctx.restore();
}

export function paintThrustReady(ctx,blade,progress,calm){
  const amount=smooth((progress-.64)/.36);
  if(amount===0)return;
  const [x,y]=blade.tip;
  ctx.save();
  ctx.globalAlpha=amount*(calm?.42:.76);
  if(!calm)glow(ctx,x,y,15,'#ffd997',.40);
  spark(ctx,x,y,3+3*amount,'#fff4d8');
  ctx.restore();
}

export function paintCharge(ctx,blade,progress,t,calm){
  const g=smooth(progress);
  const [x,y]=blade.tip;
  ctx.save();ctx.globalAlpha=.30+.70*g;
  if(!calm)glow(ctx,x,y,21+g*14,'#ffd481',.61*g);
  ctx.strokeStyle='#ffcd82';ctx.lineWidth=1.8;ctx.beginPath();
  ctx.moveTo(blade.root[0],blade.root[1]);ctx.lineTo(x,y);ctx.stroke();
  spark(ctx,x,y,3+8*g,'#fff5cf');
  for(let n=0;n<(calm?4:8);n++){
    const a=n*Math.PI*.25+t*11;
    const r=(1-g)*33+5+n%3*4;
    spark(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r*.68,2.2+n%3,'#ffdea0');
  }
  ctx.restore();
}

export function paintBlade(ctx,samples,t,wide,calm,combo=0){
  const finishing=combo===2&&!wide;
  const life=wide?.082:.069;
  for(let i=1;i<samples.length;i++){
    const before=samples[i-1],after=samples[i];
    const alpha=clamp(1-(t-before.time)/life,0,1);
    const distance=Math.hypot(after.tip[0]-before.tip[0],after.tip[1]-before.tip[1]);
    if(alpha<=0||distance<.8)continue;
    const inner=sample=>[
      sample.root[0]+(sample.tip[0]-sample.root[0])*.36,
      sample.root[1]+(sample.tip[1]-sample.root[1])*.36,
    ];
    ctx.save();ctx.globalAlpha=alpha*(calm?.42:.82);
    const grad=ctx.createLinearGradient(...after.root,...after.tip);
    grad.addColorStop(0,'#ae753500');
    grad.addColorStop(.54,wide?'#d98547bc':finishing?'#f6bc616d':'#c4edfb68');
    grad.addColorStop(.81,wide?'#ffcf7f':finishing?'#ffe4a9':'#edfaffdd');
    grad.addColorStop(1,wide?'#fffcef':'#ffffff');
    polygon(ctx,[inner(before),before.tip,after.tip,inner(after)],grad);
    ctx.strokeStyle=wide||finishing?'#fff9df':'#f4fcff';ctx.lineWidth=wide?2.45:finishing?3.2:2.75;
    ctx.beginPath();ctx.moveTo(...before.tip);
    if(wide){
      ctx.lineTo(...after.tip);
    }else{
      const [x,y]=after.tip,[px,py]=before.tip;
      const facing=Math.sign(x-after.root[0]);
      const bowX=Math.min(11,Math.abs(y-py)*.19)*facing;
      const bowY=Math.min(7,Math.abs(x-px)*.14);
      ctx.quadraticCurveTo((px+x)/2+bowX,(py+y)/2-bowY,x,y);
    }
    ctx.stroke();
    ctx.restore();
  }
  const last=samples.at(-1);
  if(last&&t-last.time<.023){
    ctx.save();ctx.globalAlpha=.76;
    spark(ctx,last.tip[0],last.tip[1],wide||finishing?6.5:4.2,wide||finishing?'#fff5d3':'#f1fbff');
    ctx.restore();
  }
}

export function paintBasicGlint(ctx,samples,t,finishing,calm){
  const last=samples.at(-1);
  if(!last||calm)return;
  const [x,y]=last.tip;
  const previous=samples.findLast(sample=>Math.hypot(x-sample.tip[0],y-sample.tip[1])>9);
  if(!previous)return;
  const [px,py]=previous.tip;
  const angle=Math.atan2(y-py,x-px);
  const alpha=1-smooth((t-previous.time)/.074);
  const span=finishing?22:16;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.globalAlpha=alpha*.86;
  polygon(ctx,[[-span,4],[-8,1],[4,2],[-7,4]],finishing?'#ffdf95':'#c8edff');
  polygon(ctx,[[-span-7,-5],[-10,-8],[-3,-7],[-11,-6]],'#fff9e8');
  ctx.restore();
}

export function paintBladeEdge(ctx,blade,wide,calm){
  const [rx,ry]=blade.root,[x,y]=blade.tip;
  const dx=x-rx,dy=y-ry;
  if(!calm)glow(ctx,x,y,wide?24:14,wide?'#ffce80':'#dffdff',wide?.41:.31);
  ctx.save();
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(rx+dx*.41,ry+dy*.41);
  ctx.lineTo(x,y);
  if(wide){
    ctx.strokeStyle='#ffe39f';ctx.lineWidth=3.2;ctx.stroke();
  }else{
    const sheen=ctx.createLinearGradient(rx,ry,x,y);
    sheen.addColorStop(.34,'#f3fcff00');
    sheen.addColorStop(.67,'#f3fcffe6');
    sheen.addColorStop(1,'#ffffff');
    ctx.strokeStyle=calm?'#c9f1ff54':'#c9f1ff86';ctx.lineWidth=5.5;ctx.stroke();
    ctx.strokeStyle=sheen;ctx.lineWidth=3.1;ctx.stroke();
  }
  ctx.restore();
}

function hitFacet(ctx,x,y,angle,length,width,body,edge){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  polygon(ctx,[[-length*.56,width*.26],[-length*.19,-width*.52],[length*.60,-width*.19],
    [length*.27,width*.47]],body);
  polygon(ctx,[[-length*.19,-width*.52],[length*.60,-width*.19],[length*.07,width*.09]],edge);
  ctx.restore();
}

function drawHitCrest(ctx,e,age,calm){
  const u=age/.23;
  if(u>=1)return;
  const y=e.y-27,spread=1-(1-u)**3;
  const screenAngle=Math.atan2(Math.sin(e.angle)*MAP.depth,Math.cos(e.angle));
  ctx.save();
  ctx.globalAlpha=(1-u)**1.3*(calm?.63:.93);
  ctx.translate(e.x,y);
  ctx.rotate(screenAngle);
  const x=7+spread*25;
  ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x-23,-25-spread*7);
  ctx.quadraticCurveTo(x+12,0,x-24,25+spread*7);
  ctx.strokeStyle=e.exposed?'#ffc26d':'#b5f3fa';
  ctx.lineWidth=calm?2.3:3.9;ctx.stroke();
  ctx.strokeStyle='#fff7de';ctx.lineWidth=1.3;ctx.stroke();
  ctx.restore();

  ctx.save();ctx.globalAlpha=(1-u)**1.45*(calm?.58:.88);
  for(let i=0;i<(calm?2:5);i++){
    const angle=screenAngle+[-1.23,-.65,.35,1.08,1.68][i];
    const d=13+spread*(30+i%3*10);
    hitFacet(ctx,e.x+Math.cos(angle)*d,y+Math.sin(angle)*d*.78,angle,
      (12+i%3*3)*(1-u*.5),5+i%2*3,i%3===0?'#ffd58a':'#8bdef1','#fffcea');
  }
  ctx.restore();
}

function drawGuardBreak(ctx,e,age,calm){
  const u=age/.63;
  if(u>=1)return;
  const x=e.x,y=e.y-24,spread=1-(1-u)**2.8;
  const fade=1-smooth((u-.19)/.81);
  ctx.save();
  ctx.globalAlpha=fade*(calm?.67:1);
  if(!calm)glow(ctx,x,y,83,'#ffd38e',.65*(1-u));
  ellipse(ctx,x,e.y,23+spread*79,10+spread*29,'#a3f1ee',2.6*fade+.3);
  if(u<.59){
    const crest=18+spread*48;
    ellipse(ctx,x,y+1,crest,crest*.73,'#fff0b3',2.4*(1-u));
  }
  const count=calm?6:13;
  for(let i=0;i<count;i++){
    const angle=i*Math.PI*2/count+e.angle*.23;
    const d=(22+spread*(40+i%4*15))*(calm?.83:1);
    const size=(13+i%4*4)*(1-u*.6);
    hitFacet(ctx,x+Math.cos(angle)*d,y+Math.sin(angle)*d*.69+u*u*25,
      angle+u*(i%2?1:-1)*2.1,size,size*.51,i%4===0?'#f9c875':'#83d9e8','#fff9db');
  }
  ctx.restore();
}

export function paintBrokenMark(ctx,x,y,time,id,calm){
  ctx.save();
  ctx.globalAlpha=.93;
  ellipse(ctx,x,y+3,31,10,'#edbc7d',1.55);
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3+(calm?-.65:time*3.7+id);
    const fx=x+Math.cos(angle)*27,fy=y-61+Math.sin(angle)*6;
    spark(ctx,fx,fy,8.1,'#4c3836');
    spark(ctx,fx,fy,6.1,'#ffe495');
  }
  ctx.restore();
}

function drawHit(ctx,e,t,calm,sheet) {
  const age=t-e.time,u=age/.34;
  if(age<0)return;
  if(e.broke)drawGuardBreak(ctx,e,age,calm);
  if(u>=1)return;
  drawHitCrest(ctx,e,age,calm);
  const y=e.y-29,wide=e.kind==='sweep',thrust=e.kind==='thrust';
  const power=e.critical?1.45:thrust?1.05:wide?1.28:1;
  ctx.save();ctx.globalAlpha=(1-u)**1.55;
  if(!calm)glow(ctx,e.x,y,thrust?32*power:wide?43:29,'#ffce87',.43);
  if(thrust||wide){
    ctx.save();
    ctx.globalAlpha=calm?.62:.95;
    ctx.translate(e.x,y);
    ctx.rotate(Math.atan2(Math.sin(e.angle)*MAP.depth,Math.cos(e.angle)));
    drawFxFrame(ctx,sheet,Math.floor(u*16),136,80,44,44,wide?1.35:1.14);
    ctx.restore();
  }
  if(u<.28&&!thrust){
    const r=(wide?22:e.critical?29:17)*(1-u);
    spark(ctx,e.x,y,r,e.critical?'#ffca71':'#fff7e0');
    spark(ctx,e.x,y,r*.66,'#ffffff');
    if(e.critical&&!calm){
      ellipse(ctx,e.x,y,12+u*58,9+u*38,'#ffd58e',2*(1-u/.28));
    }
  }
  const sparks=thrust?7:e.critical?16:wide?14:9;
  for(let i=0;i<(calm?Math.min(5,sparks):sparks);i++){
    const angle=e.angle+Math.sin(i*29)*(thrust?.69:1.43);
    const reach=(20+(i%6)*12)*power;
    const d=5+smooth(u)*reach;
    const x=e.x+Math.cos(angle)*d,py=y+Math.sin(angle)*d*.76+u*u*21;
    const long=(1-u)*(6+i%3*3),ax=Math.cos(angle)*long,ay=Math.sin(angle)*long*.70;
    polygon(ctx,[[x+ax,py+ay],[x-ay*.23,py+ax*.23],[x-ax,py-ay],
      [x+ay*.23,py-ax*.23]],i%5?'#ffe0a3':'#fff9de');
  }
  ctx.restore();
}

// Clip the real slime into four pieces in its 80 by 80 draw space, including the leaf and face.
const slimeCuts=[
  {center:[44,34],points:[[0,0],[80,0],[80,40],[57,44],[48,40],[40,49],[30,44],[0,49]]},
  {center:[20,57],points:[[0,49],[30,44],[40,49],[35,56],[40,65],[29,80],[0,80]]},
  {center:[57,56],points:[[40,49],[48,40],[57,44],[80,40],[80,70],[55,66],[40,65],[35,56]]},
  {center:[43,71],points:[[40,65],[55,66],[80,70],[80,80],[29,80]]},
];

function drawDeath(ctx,e,t,calm,slime){
  const age=t-e.time,u=age/.51;
  if(age<0||u>=1)return;
  const y=e.y-21,burst=1-(1-u)**4;
  const ring=12+59*burst;
  ctx.save();
  ctx.globalAlpha=(1-smooth(u/.60))*(calm?.58:1);
  if(!calm)glow(ctx,e.x,y,67,'#79e4ef',.55*(1-u));
  ellipse(ctx,e.x,e.y,ring,ring*.41,'#bdfff5',3.4*(1-u)+.5);
  ctx.restore();

  const throwDistance=(calm?1.55:2.40)*burst;
  const pieceOpacity=1-smooth((u-.32)/.68);
  for(const cut of slimeCuts){
    const [cx,cy]=cut.center;
    const lift=(cy<48?17:8)*Math.sin(Math.PI*u);
    const size=1-.40*smooth(u);
    ctx.save();
    ctx.globalAlpha=pieceOpacity;
    ctx.translate(e.x+e.facing*((cx-40)*1.20+(cx-40)*throwDistance),e.y+(cy-73)*.60+(cy-54)*throwDistance*.59-lift);
    ctx.scale(e.facing,1);
    ctx.rotate((cx-40)*.058*u);
    ctx.scale(size,size*(.60+.40*smooth(age/.10)));
    ctx.beginPath();
    ctx.moveTo(cut.points[0][0]-cx,cut.points[0][1]-cy);
    for(const [x,y] of cut.points.slice(1))ctx.lineTo(x-cx,y-cy);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(slime,-cx,-cy,80,80);
    ctx.restore();
  }

  ctx.save();ctx.globalAlpha=(1-u)**1.32;
  if(u<.23)spark(ctx,e.x,y,(calm?15:28)*(1-smooth(u/.23)),'#dcfff7');
  const colors=['#70dbe2','#cdfff0','#4fb1c2','#f5fab6'];
  for(let i=0;i<(calm?8:17);i++){
    const angle=i*2.3998;
    const travel=(20+i%6*10)*burst*(calm?.72:1);
    const x=e.x+Math.cos(angle)*travel,py=y+Math.sin(angle)*travel*.67-23*Math.sin(u*Math.PI);
    const size=(2+i%4)*(.35+.65*(1-u));
    polygon(ctx,[[x-size,py+size*.6],[x-size*.35,py-size],[x+size,py-size*.28],[x+size*.45,py+size*.81]],colors[i%4]);
  }
  ctx.restore();
}
function drawDash(ctx,e,t,calm){
  const age=t-e.time,u=clamp(age/.38,0,1);
  if(u>=1)return;
  ctx.save();ctx.globalAlpha=(1-u)**1.6*(calm?.55:.85);
  ctx.translate(e.x,e.y-34);ctx.rotate(Math.atan2(Math.sin(e.angle)*.66,Math.cos(e.angle)));
  for(let n=0;n<4;n++){
    const x=smooth(age/.15)*183,y=-19+n*12;
    polygon(ctx,[[Math.max(0,x-114+n*13),y],[x-17,y-4],[x+12,y-1],[x-18,y+3]],n%2?'#e9ffff':'#a7d9ed');
  }
  ctx.restore();
}

export function paintSparks(ctx,effects,t,calm,{slime,thrustFx,hitFx}){
  for(const e of effects){
    if(e.type==='slash'&&e.kind==='thrust')drawThrust(ctx,e,t,calm,thrustFx);
    if(e.type==='slash'&&e.kind==='sweep')drawSlash(ctx,e,t,calm);
    if(e.type==='hit')drawHit(ctx,e,t,calm,hitFx);
    if(e.type==='death')drawDeath(ctx,e,t,calm,slime);
    if(e.type==='start'&&e.kind==='dash')drawDash(ctx,e,t,calm);
  }
}

export function paintNumbers(ctx,effects,t,calm,mobs){
  const occupied=mobs.filter(([,view])=>view.visible).map(([,view])=>({
    x:view.x,top:view.y-91,bottom:view.y-64,width:79,
  }));
  for(const e of effects){
    if(e.type!=='hit')continue;
    const age=t-e.time,u=age/(e.broke?.91:.75);
    if(u<0||u>=1)continue;
    const highlighted=e.kind!=='basic'||e.exposed;
    const caption=e.broke?'BREAK!':e.critical?'CRITICAL!':e.exposed?'+'+Math.round(GUARD.vulnerability*100)+'%':'';
    const x=clamp(e.x+18,53,MAP.width-53);
    const width=e.broke?126:e.critical?96:e.exposed?65:48;
    const height=e.broke?68:caption?51:31;
    let y=e.y-96-39*smooth(u);
    occupied.sort((first,second)=>second.top-first.top);
    for(const other of occupied){
      if(Math.abs(x-other.x)<(width+other.width)*.47&&y>=other.top&&y-height<=other.bottom)
        y=other.top-5;
    }
    y=Math.max(height+3,y);
    occupied.push({x,width,top:y-height,bottom:y});
    const pop=calm?1:1-.26*(1-smooth(age/.044))+.24*Math.sin(Math.PI*smooth(age/.17));
    const size=e.broke?36:e.critical?45:highlighted?35:32;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(pop,pop);
    ctx.globalAlpha=1-smooth((u-.42)/.58);
    ctx.textAlign='center';ctx.lineJoin='round';
    if(!calm)ctx.transform(1,0,-.11,1,0,0);
    ctx.strokeStyle='#302438';
    if(caption){
      ctx.font='700 '+(e.broke?41:e.critical?23:20)+'px "Warrior Combat",sans-serif';
      ctx.lineWidth=e.broke?7:4.7;
      ctx.fillStyle=e.broke?'#ffe293':'#fff1bf';
      const captionY=e.broke?-33:-32;
      ctx.strokeText(caption,0,captionY);ctx.fillText(caption,0,captionY);
    }
    ctx.font='700 '+size+'px "Warrior Combat",sans-serif';
    const ink=ctx.createLinearGradient(0,-size*.70,0,1);
    ink.addColorStop(0,'#fff9e4');
    ink.addColorStop(.55,e.critical?'#ffde8c':highlighted?'#fff0bf':'#fff9ee');
    ink.addColorStop(1,e.critical?'#ffa758':highlighted?'#ffc67b':'#e4f8ff');
    ctx.fillStyle=ink;
    ctx.lineWidth=e.critical?6.3:5.0;
    ctx.strokeText(String(e.damage),0,0);
    ctx.fillText(String(e.damage),0,0);
    if(e.broke&&e.critical){
      ctx.font='700 16px "Warrior Combat",sans-serif';
      ctx.lineWidth=3.5;ctx.fillStyle='#fff0b7';
      ctx.strokeText('CRIT',43,-5);ctx.fillText('CRIT',43,-5);
    }
    ctx.restore();
  }
}

// ---------- previews/warrior-wide-sweep/ground-effects.mjs ----------

const SWEEP_CRACKS = [
  { width: 2.6, points: [[-.68,.15],[-.63,.26],[-.72,.36],[-.60,.49],[-.62,.59],[-.73,.67],[-.65,.78],[-.73,.90]] },
  { width: 1.1, points: [[-.72,.36],[-.86,.46],[-.88,.56],[-.98,.62]] },
  { width: 1.4, points: [[-.62,.59],[-.49,.65],[-.46,.75],[-.33,.84]] },
  { width: 3.9, points: [[-.08,.13],[.08,.23],[.01,.33],[.15,.44],[.04,.55],[.11,.67],[-.01,.78],[.05,.93],[-.05,.99]] },
  { width: 1.7, points: [[.01,.33],[-.19,.41],[-.23,.54],[-.37,.62]] },
  { width: 1.3, points: [[.11,.67],[.25,.73],[.22,.84],[.36,.90]] },
  { width: 3.0, points: [[.58,.18],[.54,.31],[.68,.38],[.56,.49],[.69,.56],[.63,.67],[.78,.76],[.75,.85],[.87,.94]] },
  { width: 1.4, points: [[.69,.56],[.84,.62],[.91,.71],[.98,.75]] },
];

const THRUST_CRACKS = [
  { width: 4.2, points: [[0,0],[-7,.10],[6,.19],[-9,.28],[-3,.38],[9,.48],[-5,.57],[1,.64],[-9,.74],[7,.83],[2,.91],[0,1]] },
  { width: 2.3, points: [[6,.19],[19,.24],[16,.32],[30,.37],[33,.43]] },
  { width: 2.0, points: [[-9,.28],[-24,.33],[-20,.39],[-32,.46],[-37,.54]] },
  { width: 2.3, points: [[9,.48],[26,.55],[17,.62],[34,.68],[36,.76]] },
  { width: 1.5, points: [[-9,.74],[-20,.79],[-18,.84],[-30,.91]] },
  { width: 1.2, points: [[7,.83],[19,.88],[17,.94],[26,.99]] },
];

function drawForgeSeal(ctx,x,y,angle,power,opacity,calm){
  if(opacity<=.01)return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,MAP.depth);
  ctx.rotate(angle);
  ctx.scale(.81+power*.19,.81+power*.19);
  ctx.globalAlpha=opacity*(calm?.66:1);
  const fill=ctx.createRadialGradient(0,0,14,0,0,82);
  fill.addColorStop(0,'#572c28a0');
  fill.addColorStop(.69,'#d8823c45');
  fill.addColorStop(1,'#d8823c00');
  ctx.fillStyle=fill;
  ctx.beginPath();ctx.arc(0,0,82,0,Math.PI*2);ctx.fill();

  // Broad, beveled notches and the shield at the front give Warrior its own emblem.
  ctx.beginPath();
  for(let i=0;i<8;i++){
    const edge=i*Math.PI/4;
    ctx.moveTo(Math.cos(edge-.29)*69,Math.sin(edge-.29)*69);
    ctx.arc(0,0,69,edge-.29,edge+.29);
    ctx.lineTo(Math.cos(edge+.34)*64,Math.sin(edge+.34)*64);
    ctx.moveTo(Math.cos(edge+.35)*59,Math.sin(edge+.35)*59);
    ctx.lineTo(Math.cos(edge+.435)*56,Math.sin(edge+.435)*56);
    ctx.lineTo(Math.cos(edge+.52)*59,Math.sin(edge+.52)*59);
  }
  ctx.lineJoin='bevel';
  ctx.lineWidth=5;ctx.strokeStyle='#4d2c26';ctx.stroke();
  ctx.lineWidth=2.5;ctx.strokeStyle='#f6ac65';ctx.stroke();
  ctx.lineWidth=.85;ctx.strokeStyle='#ffe7bd';ctx.stroke();

  ctx.setLineDash([9,6,3,6]);
  ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);
  ctx.lineWidth=1.6;ctx.strokeStyle='#efaa6c';ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(59,-10);ctx.lineTo(74,-10);ctx.lineTo(84,0);
  ctx.lineTo(74,10);ctx.lineTo(59,10);ctx.lineTo(55,0);ctx.closePath();
  ctx.fillStyle='#754631';ctx.fill();
  ctx.lineWidth=1.8;ctx.strokeStyle='#ffce87';ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(64,0);ctx.lineTo(77,0);
  ctx.moveTo(67,-4);ctx.lineTo(67,4);
  ctx.lineWidth=1.65;ctx.strokeStyle='#fff0c7';ctx.stroke();

  if(!calm&&power>.45){
    ctx.globalAlpha*=.25*power;
    ctx.beginPath();ctx.arc(0,0,75+power*18,-.95,.95);
    ctx.lineWidth=2.1;ctx.strokeStyle='#ffc282';ctx.stroke();
  }
  ctx.restore();
}

function crackPoints(points,progress,project){
  if(progress<=points[0][1])return [];
  const path=[project(...points[0])];
  for(let i=1;i<points.length;i++){
    const [across,along]=points[i];
    if(along>=progress){
      const [lastAcross,lastAlong]=points[i-1];
      const mix=(progress-lastAlong)/(along-lastAlong);
      path.push(project(lastAcross+(across-lastAcross)*mix,progress));
      break;
    }
    path.push(project(across,along));
  }
  return path;
}

function fillCrack(ctx,path,normals,width,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  for(let i=0;i<path.length;i++){
    const [x,y]=path[i],[nx,ny]=normals[i];
    if(i===0)ctx.moveTo(x+nx*width,y+ny*width);
    else ctx.lineTo(x+nx*width,y+ny*width);
  }
  for(let i=path.length-1;i>=0;i--){
    const [x,y]=path[i],[nx,ny]=normals[i];
    ctx.lineTo(x-nx*width,y-ny*width);
  }
  ctx.closePath();ctx.fill();
}

function drawCrackedGround(ctx,cracks,project,progress,u,calm){
  const heat=1-smooth((u-.26)/.52);
  ctx.save();
  ctx.globalAlpha=(1-smooth((u-.51)/.49))*(calm?.66:1);
  for(const {width,points} of cracks){
    const path=crackPoints(points,progress,project);
    if(path.length<2)continue;
    const normals=path.map((_,i)=>{
      const [x0,y0]=path[Math.max(i-1,0)],[x1,y1]=path[Math.min(i+1,path.length-1)];
      const dx=x1-x0,dy=y1-y0;
      const taper=i===0||i===path.length-1?.12:[.49,1,.59,.86,.37][i%5];
      const scale=taper/Math.max(.01,Math.hypot(dx,dy));
      return [-dy*scale,dx*scale];
    });
    fillCrack(ctx,path,normals,(width+6)*.5,'#281c22ea');
    fillCrack(ctx,path,normals,(width+2)*.5,'#814331');
    if(heat>0){
      if(!calm)fillCrack(ctx,path,normals,(width+12)*.5,'rgba(239,105,52,'+(.16*heat)+')');
      fillCrack(ctx,path,normals,width*.62,'rgba(240,101,42,'+(.96*heat)+')');
      fillCrack(ctx,path,normals,width*.19+.20,'rgba(255,209,134,'+(.98*heat)+')');
    }
  }
  ctx.restore();
}

function drawForgeCinders(ctx,e,project,progress,age,calm){
  const cos=Math.cos(e.angle),sin=Math.sin(e.angle);
  ctx.save();
  ctx.translate(e.x,e.y);
  const count=calm?4:13;
  for(let i=0;i<count;i++){
    const along=.20+i*.052;
    if(along>=progress)continue;
    const lift=(age-along*.14)/(.31+i%4*.031);
    if(lift<=0||lift>=1)continue;
    const across=[-.59,.12,.54,-.28,.32][i%5];
    const [localX,localY]=project(across,along);
    const x=localX*cos-localY*sin;
    const y=(localX*sin+localY*cos)*MAP.depth;
    const drift=(i%2?1:-1)*lift*(7+i%3*6);
    const top=y-lift*(27+i%5*9);
    ctx.globalAlpha=(1-lift)*(calm?.50:.83);
    if(i%4===1&&!calm){
      const radius=9+16*lift;
      const haze=ctx.createRadialGradient(x+drift,top,0,x+drift,top,radius);
      haze.addColorStop(0,'#e3a16f77');
      haze.addColorStop(.54,'#a16e5750');
      haze.addColorStop(1,'#85634f00');
      ctx.fillStyle=haze;
      ctx.fillRect(x+drift-radius,top-radius,radius*2,radius*2);
    }
    const size=1.4+(i%3)*.73;
    ctx.fillStyle=i%3?'#ffad68':'#ffdfaa';
    ctx.beginPath();
    ctx.moveTo(x+drift-size,top+size*.6);
    ctx.lineTo(x+drift-.5,top-size*1.7);
    ctx.lineTo(x+drift+size,top-.3);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function drawForgeScorch(ctx,e,age,calm){
  const u=age/.70;
  if(u<0||u>=1)return;
  const sweep=e.kind==='sweep';
  const span=sweep?e.radius:e.length;
  if(span<=0)return;
  const progress=(sweep?sweepReach(e.radius,age):e.distance)/span;
  const spread=sweep?e.degrees*Math.PI/360:0;
  const project=sweep?
    (across,along)=>[Math.cos(spread*across)*span*along,Math.sin(spread*across)*span*along]:
    (across,along)=>[span*along,across];
  const emberPoint=sweep?project:(across,along)=>project(across*41,along);

  ctx.save();
  ctx.translate(e.x,e.y);
  ctx.scale(1,MAP.depth);
  ctx.rotate(e.angle);
  drawCrackedGround(ctx,sweep?SWEEP_CRACKS:THRUST_CRACKS,project,progress,u,calm);
  ctx.restore();

  drawForgeCinders(ctx,e,emberPoint,progress,age,calm);
  const opacity=(1-smooth(age/.37))*.9;
  drawForgeSeal(ctx,e.x,e.y,e.angle,1,opacity,calm);
}

export function paintWarriorGround(ctx,effects,action,player,time,calm){
  for(const e of effects){
    if(e.type==='slash'&&(e.kind==='sweep'||e.kind==='thrust'))
      drawForgeScorch(ctx,e,time-e.time,calm);
  }
  if(action&&!action.contacted&&(action.kind==='sweep'||action.kind==='thrust')){
    const power=smooth(action.t/action.spec.contact);
    drawForgeSeal(ctx,player.x,player.y,action.angle,power,.39+.61*power,calm);
  }
}

// ---------- previews/warrior-wide-sweep/slime-slam.mjs ----------

// Local storyboard. The landing point and times are arranged to show the poses.
export const SLAM_STUDY={
  start:.36,launch:1.14,land:1.61,dodge:1.29,recover:2.30,
  spawn:{x:670,y:397},landing:{x:578,y:416},radius:116,
  hero:{x:528,y:432},
};

export function slimeSlamPose(time,scene=SLAM_STUDY){
  const {start,launch,land,recover,spawn,landing}=scene;
  if(time<start)return {...spawn,z:0,sx:1,sy:1,rock:0,phase:'idle'};
  if(time<launch){
    const progress=clamp((time-start)/(launch-start),0,1);
    const dip=smooth(progress/.82);
    const kick=smooth((progress-.86)/.14);
    return {...spawn,z:0,sx:1+.31*dip-.37*kick,sy:1-.41*dip+.62*kick,
      rock:-.14*dip,phase:'windup'};
  }
  if(time<land){
    const u=(time-launch)/(land-launch);
    const arc=4*u*(1-u);
    return {x:spawn.x+(landing.x-spawn.x)*u,y:spawn.y+(landing.y-spawn.y)*u,z:130*arc,
      sx:.94-.07*arc,sy:1.21-.16*arc,rock:.18*(1-2*u),phase:'air'};
  }
  const age=time-land;
  const squash=1-smooth(age/.21);
  const rebound=.09*Math.sin(smooth((age-.12)/.25)*Math.PI);
  return {...landing,z:0,sx:1+.42*squash-rebound,sy:1-.53*squash+rebound,rock:0,
    phase:time<recover?'recover':'idle'};
}

export function paintSlamWarning(ctx,time,scene,calm){
  if(time<scene.start||time>=scene.land)return;
  const {x,y}=scene.landing,r=scene.radius;
  const t=(time-scene.start)/(scene.land-scene.start);
  const appear=.68+.32*smooth(t/.12);
  const final=smooth((t-.65)/.35);
  ctx.save();
  ctx.translate(x,y);ctx.scale(1,MAP.depth);
  ctx.globalAlpha=appear;
  const base=ctx.createRadialGradient(0,0,r*.10,0,0,r);
  base.addColorStop(0,'#a33b3e42');
  base.addColorStop(.78,'#d6534957');
  base.addColorStop(1,'#fc795c9c');
  ellipse(ctx,0,0,r,r,base);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  ctx.lineWidth=9;ctx.strokeStyle='#572c35';ctx.stroke();
  ctx.lineWidth=4+final;ctx.strokeStyle='#ff876e';ctx.stroke();

  // Fixed rim indicates reach. The inner rim shows time until impact.
  ctx.beginPath();ctx.arc(0,0,r-10,0,Math.PI*2);
  ctx.lineWidth=3.2;ctx.strokeStyle='#b44946';ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r-10,-Math.PI/2,Math.PI*(2*t-.5));
  ctx.lineCap='round';ctx.lineWidth=4.2;
  ctx.strokeStyle=calm?'#ffc99c':'#ffdfac';ctx.stroke();

  ctx.strokeStyle='#ffb38a';ctx.lineWidth=2.2;
  for(let i=0;i<8;i++){
    ctx.save();ctx.rotate(i*Math.PI/4);
    ctx.beginPath();ctx.moveTo(r-22,-6);ctx.lineTo(r-30,0);ctx.lineTo(r-22,6);ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function paintSlamSlime(ctx,slime,pose){
  ctx.save();ctx.translate(pose.x,pose.y-pose.z);
  ctx.rotate(pose.rock);ctx.scale(pose.sx,pose.sy);
  ctx.drawImage(slime,-50,-91,100,100);
  ctx.restore();
}

export function paintSlamImpact(ctx,time,scene,calm){
  const age=time-scene.land;
  if(age<0||age>.62)return;
  const u=age/.62,spread=1-(1-u)**3;
  const {x,y}=scene.landing;
  ctx.save();ctx.globalAlpha=(1-u)**1.2*(calm?.64:1);
  if(age<.18){
    ctx.save();ctx.globalAlpha*=1-smooth(age/.18);
    ellipse(ctx,x,y,scene.radius,scene.radius*MAP.depth,'#ffc294',3.2);
    ctx.restore();
  }
  if(u<.44){
    const front=24+scene.radius*.84*smooth(u/.44);
    ellipse(ctx,x,y,front,front*MAP.depth,'#fff0c3',4.2*(1-u/.44)+.4);
  }
  const wake=28+scene.radius*.77*spread;
  ellipse(ctx,x,y,wake,wake*MAP.depth,'#ffb578',3*(1-u)+.8);
  for(let i=0;i<(calm?7:16);i++){
    const angle=i*2.3998,d=13+(39+i%5*14)*spread;
    const fx=x+Math.cos(angle)*d,fy=y+Math.sin(angle)*d*MAP.depth;
    const lift=(17+i%4*8)*Math.sin(Math.PI*u);
    const size=(2.5+i%4*1.3)*(1-.57*u);
    if(i%4===0&&!calm)
      ellipse(ctx,fx,fy-lift*.5,10+18*u,6+8*u,'#e2a97347');
    ctx.save();ctx.translate(fx,fy-lift);ctx.rotate(angle+u*2.6);
    ctx.fillStyle=i%4===0?'#fff1bf':'#eab275';
    ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(-size*.2,-size*.6);
    ctx.lineTo(size,-size*.3);ctx.lineTo(size*.4,size*.5);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function paintSlamDash(ctx,player,dash,time,calm){
  const age=time-dash.time;
  if(age<0||age>=.29)return;
  const dx=player.x-dash.x,dy=player.y-dash.y;
  const distance=Math.hypot(dx,dy);
  if(distance<.5)return;
  ctx.save();
  ctx.translate(dash.x,dash.y-20);ctx.rotate(Math.atan2(dy,dx));
  ctx.globalAlpha=(1-smooth(age/.29))*(calm?.54:.92);
  const trail=ctx.createLinearGradient(0,0,distance,0);
  trail.addColorStop(0,'#71b8d300');trail.addColorStop(.59,'#a9e8ef92');trail.addColorStop(1,'#e9ffff');
  for(const [height,lead] of [[-11,.80],[0,.97],[10,.71]]){
    ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(distance*.10,height+1);
    ctx.quadraticCurveTo(distance*.57,height-3,distance*lead,height);
    ctx.quadraticCurveTo(distance*.54,height+3,distance*.10,height+1);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- previews/warrior-wide-sweep/starter-slime.mjs ----------

export const STARTER_SLIME_STUDY={
  start:.33,approachEnd:1.45,launch:1.66,land:1.78,recover:2.22,
  spawn:{x:742,y:426},near:{x:592,y:428},landing:{x:558,y:429},
  radius:54,hero:{x:511,y:430},
};

export function starterSlimePose(t,scene=STARTER_SLIME_STUDY){
  const {start,approachEnd,launch,land,recover,spawn,near,landing}=scene;
  const pose={z:0,sx:1,sy:1,rock:0};
  if(t<start)return {...spawn,...pose,phase:'idle'};
  if(t<approachEnd){
    const u=clamp((t-start)/(approachEnd-start),0,1);
    const cycle=Math.sin(u*Math.PI*6);
    const envelope=Math.sin(Math.PI*u)**.50;
    // Grounded shuffle: all size variation pivots from the base.
    return {...pose,x:spawn.x+(near.x-spawn.x)*u,y:spawn.y+(near.y-spawn.y)*u,
      sx:1+.081*cycle*envelope,sy:1-.14*cycle*envelope,
      rock:-.055*cycle*envelope,phase:'approach'};
  }
  if(t<launch){
    const dip=smooth((t-approachEnd)/(launch-approachEnd));
    return {...near,...pose,sx:1+.16*dip,sy:1-.22*dip,rock:.10*dip,phase:'windup'};
  }
  if(t<land){
    const lunge=smooth((t-launch)/(land-launch));
    return {...pose,x:near.x+(landing.x-near.x)*lunge,y:near.y+(landing.y-near.y)*lunge,
      sx:1+.26*lunge,sy:1-.12*lunge,rock:-.13*lunge,phase:'bump'};
  }
  const stretch=1-smooth((t-land)/.15),back=smooth((t-land)/(recover-land));
  return {...pose,x:landing.x+(near.x-landing.x)*back,y:landing.y,
    sx:1+.24*stretch,sy:1-.23*stretch,rock:-.11*stretch,phase:t<recover?'recover':'idle'};
}

// ---------- previews/warrior-wide-sweep/warrior-hurt.mjs ----------

export const HURT_STUDY={maxHp:100,damage:18};

export function warriorHpDisplay(hit,time){
  if(!hit)return {hp:HURT_STUDY.maxHp,fill:1,trail:1};
  const age=time-hit.time;
  const lost=(hit.hpBefore-hit.hpAfter)/HURT_STUDY.maxHp;
  const before=hit.hpBefore/HURT_STUDY.maxHp;
  return {
    hp:hit.hpAfter,
    fill:before-lost*smooth(age/.19),
    trail:before-lost*smooth((age-.16)/.42),
  };
}

export function paintWarriorHurt(ctx,hit,time,sheet,calm){
  const age=time-hit.time;
  if(age<0)return;
  if(age<.43){
    // Pixelfx's soft blunt impact, compressed for the starter slime's light body bump.
    const frame=Math.min(27,Math.floor(age/.43*28));
    ctx.save();
    ctx.translate(hit.contactX,hit.contactY);
    ctx.globalAlpha=(calm?.51:.92)*(1-smooth((age-.23)/.20));
    drawFxFrame(ctx,sheet,frame,128,88,64,50,.85,.85,5);
    ctx.restore();
  }

  if(age<.24){
    const u=age/.24;
    // Sharp accents radiate away from contact, while the soft dust stays level.
    ctx.save();
    ctx.globalAlpha=(1-u)*(calm?.54:.96);
    ctx.translate(hit.contactX,hit.contactY);
    ctx.rotate(hit.angle);
    ctx.lineJoin='round';
    for(const [index,angle] of [-1.04,-.53,.27,.92].entries()){
      const reach=16+18*smooth(u)+index*2;
      ctx.save();ctx.rotate(angle);ctx.translate(reach,0);
      ctx.beginPath();ctx.moveTo(-6,1.5);ctx.lineTo(8,-1);
      ctx.lineTo(-1,-2.5);ctx.closePath();
      ctx.fillStyle=index%2?'#ffd1ad':'#fff6d8';ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  const n=clamp(age/.78,0,1);
  if(n>=1)return;
  const pop=calm?1:1+.20*Math.sin(Math.PI*smooth(age/.17));
  const x=hit.x+Math.cos(hit.angle)*22*smooth(n)+2;
  const y=hit.y-93-37*smooth(n);
  ctx.save();
  ctx.globalAlpha=1-smooth((n-.55)/.45);
  ctx.translate(x,y);ctx.scale(pop,pop);
  ctx.font='700 42px "Warrior Combat",sans-serif';
  ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=6;
  ctx.strokeStyle='#302133';
  const tone=ctx.createLinearGradient(0,-29,0,2);
  tone.addColorStop(0,'#fff5df');tone.addColorStop(.48,'#ffba98');tone.addColorStop(1,'#ff7884');
  ctx.fillStyle=tone;
  ctx.strokeText('-'+hit.amount,0,0);
  ctx.fillText('-'+hit.amount,0,0);
  ctx.restore();
}

// ---------- previews/warrior-wide-sweep/level-up.mjs ----------
// Visual fixture only. Production uses the server-confirmed before/after states.
const cut=x=>Math.min(1,Math.max(0,x));
const out=x=>1-(1-cut(x))**3;
const smoothSky=x=>cut(x)**2*(3-2*cut(x));
export const LEVEL_AT=.29, SKY_START=LEVEL_AT-.14;
export function levelDisplay(t){
  if(t<LEVEL_AT)return {level:1,xp:88+Math.round(12*out(t/.22)),max:100};
  return {level:2,xp:Math.round(12*out((t-LEVEL_AT)/.24)),max:120};
}

// Draw behind the sprite so the bright core never hides the face or equipment.
function skylight(c,u,calm,glow,star,poly){
  const fall=cut((u+LEVEL_AT-SKY_START)/(LEVEL_AT-SKY_START));
  const end=-315*(1-fall**1.45),spread=out(u/.105);
  const width=27+36*spread;
  c.save();
  c.globalAlpha*=smoothSky(fall*5)*(1-smoothSky((u-.065)/.41))*(calm?.27:1);
  const light=c.createLinearGradient(-width,0,width,0);
  for(const [at,color] of [[0,'#ffe69a00'],[.22,'#ffe69a45'],[.4,'#fff3aec4'],[.48,'#fffef0'],[.52,'#ffffff'],[.6,'#fff3aec4'],[.78,'#ffe69a45'],[1,'#ffe69a00']])light.addColorStop(at,color);
  c.fillStyle=light;c.fillRect(-width,-430,width*2,430+end);
  if(!calm){
    for(let j=0;j<12;j++){
      const x=(j%2?1:-1)*width*(.18+(j%7)*.104);
      const y=end-((j*67+fall*160+Math.max(0,u)*500)%245);
      poly([[x-1.3,y-113],[x+1.4,y-92],[x,y]],j%3?'#fff6bae0':'#ffffff');
    }
    glow(0,end,61,42,'#fff6a2');glow(0,end,90,5,'#fffde3');
    if(u<0)star(0,end,17,'#ffffff');
  }
  c.restore();
}

export function paintAscension(c,p,t,front,calm,{glow,star,poly,label}){
  const u=t-LEVEL_AT;
  if(t<SKY_START||u>=1.02)return;
  const rise=out(u/.15),fade=1-smoothSky((u-.52)/.5);
  c.save();c.translate(p.x,p.y);
  if(!front)skylight(c,u,calm,glow,star,poly);
  if(u<0){c.restore();return}
  c.globalAlpha*=fade;
  if(!front){
    c.globalAlpha*=calm?.48:1;
    const size=.66+.34*rise;
    glow(0,-42,96,112,'#fff1a0',.72*(1-smoothSky(u/.49)));
    glow(0,0,96*size,29*size,'#70ffe5',.91);
    glow(0,-7,62*size,22*size,'#fff6a1',.95);
    for(let j=0;j<3;j++){
      const r=[63,69,54][j]*size;
      c.beginPath();c.ellipse(0,0,r,r*.28,0,0,Math.PI*2);
      c.strokeStyle=['#ffec90','#bcfff1','#ffffed'][j];c.lineWidth=j===1?.9:2;c.stroke();
    }
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6+(calm?0:u*.7);
      star(66*size*Math.cos(a),18.5*size*Math.sin(a),j%3?2:5,'#ffffc5');
    }
    if(!calm){
      const wave=out(u/.36),r=41+67*wave;
      c.globalAlpha*=1-wave;c.strokeStyle='#fff9b8';c.lineWidth=3;
      c.beginPath();c.ellipse(0,0,r,r*.28,0,0,Math.PI*2);c.stroke();
    }
  }else{
    if(!calm){
      const flash=1-smoothSky(u/.17);
      glow(0,-5,129,6,'#fffde2',flash);glow(0,-10,57,30,'#fff9c7',flash*.82);
    }
    for(let j=0;j<(calm?5:24);j++){
      const f=cut(u/(.48+.075*(j%7))),d=out(f);
      const x=(j%2?1:-1)*(24+d*(18+j*37%52));
      const y=-5-d*(30+j*47%92)+51*f*f;
      const r=(2+j%4)*(1-f)*(.65+.35*Math.cos(j+u*17));
      glow(x,y,r*3,r*3,'#ffda68',.62);star(x,y,r,j%3?'#fffedf':'#ffdf67');
    }
    // Compact lettering pops on contact, then settles above the head.
    c.translate(0,-120+(calm?0:10*(1-rise)));
    const s=calm?1:1-.17*(1-rise)+.09*Math.sin(Math.PI*cut(u/.18));
    c.scale(s,s);
    const title=c.createLinearGradient(0,-20,0,2);
    title.addColorStop(0,'#fffef1');title.addColorStop(.53,'#fff2a3');title.addColorStop(1,'#ffbf48');
    label('LEVEL UP!',0,0,title,25);
    star(-78,-10,5,'#fff4ad');star(78,-10,5,'#fff4ad');
  }
  c.restore();
}

// ---------- previews/warrior-wide-sweep/audio.mjs ----------
const NOISE_SETS={
  sky:['bandpass',4600,850,.092,.145,.88],
  levelUp:['bandpass',2150,460,.13,.107,1.1],
  step:['bandpass',660,280,.055,.074,1.5],
  slamLand:['bandpass',1230,175,.135,.24,.88],
  warriorHurt:['bandpass',1620,370,.100,.12,1.15],
  basic:['highpass',970,420,.112,.093,.7],
  basicHit:['bandpass',2390,530,.145,.084,1.1],
  guardBreak:['bandpass',3740,680,.180,.169,1.05],
  sweep:['bandpass',510,2370,.158,.20,.78],
  sweepHit:['bandpass',1840,355,.128,.149,1.0],
  thrust:['highpass',1370,670,.163,.106,.65],
  thrustHit:['bandpass',2850,460,.133,.112,1.1],
  dash:['bandpass',850,2580,.102,.139,.76],
};
const TONE_SETS={
  sky:[['sine',1046,524,.033,.138]],
  levelUp:[
    ['sine',178,57,.19,.165],['triangle',523,523,.072,.34],
    ['sine',784,784,.107,.51,.009],['sine',1047,1047,.096,.78,.036],
    ['sine',1568,1568,.046,.68,.071],['sine',2093,2093,.019,.51,.099],
  ],
  xp:[['sine',659,880,.043,.12]],
  softDrop:[['sine',340,125,.102,.086],['sine',580,770,.04,.07,.018]],
  goldDrop:[['triangle',392,392,.058,.46],['sine',784,784,.094,.69],['sine',1175,1175,.073,.78,.065],['sine',1568,1568,.041,.95,.14],['sine',2350,2350,.023,.64,.23]],
  collect:[['sine',480,810,.072,.085],['sine',1175,1175,.066,.24,.044]],
  collectGold:[['sine',587,587,.09,.42],['triangle',880,880,.057,.52,.069],['sine',1175,1175,.073,.68,.136],['sine',1760,1760,.043,.86,.204]],
  step:[['sine',108,61,.075,.068]],
  slamWind:[['triangle',116,185,.048,.28],['sine',280,338,.032,.15,.38]],
  slamLand:[['sine',139,45,.191,.239],['triangle',252,99,.053,.094]],
  warriorHurt:[['sine',153,61,.14,.122],['triangle',494,284,.040,.057,.016]],
  basic:[['triangle',580,393,.024,.058]],
  basicHit:[['sine',227,83,.167,.087],['triangle',735,425,.041,.049]],
  guardBreak:[['triangle',194,62,.14,.135],['sine',1230,779,.08,.17,.012],['sine',1788,1532,.051,.19,.031]],
  charge:[['sine',154,335,.074,.230],['triangle',233,499,.024,.131,.089]],
  sweep:[['triangle',126,73,.097,.17]],
  sweepHit:[['sine',158,48,.169,.138]],
  thrust:[['triangle',316,158,.082,.099]],
  thrustHit:[['sine',197,65,.151,.123]],
  dash:[['sine',148,80,.047,.10]],
  death:[['sine',371,66,.155,.163],['triangle',540,350,.044,.059]],
  critical:[['sine',880,840,.074,.102,.010],['sine',1320,1230,.048,.125,.037]],
};
const noiseBuffers=new WeakMap();

function getWarriorNoise(audio){
  let buffer=noiseBuffers.get(audio);
  if(buffer)return buffer;
  buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
  const wave=buffer.getChannelData(0);
  let seed=412139;
  for(let i=0;i<wave.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    wave[i]=seed/2147483648-1;
  }
  noiseBuffers.set(audio,buffer);
  return buffer;
}

function warriorEnvelope(audio,start,peak,duration,attack){
  const gain=audio.createGain();
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.linearRampToValueAtTime(peak,start+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  gain.connect(audio.destination);
  return gain;
}

export function playWarriorSound(audio,kind,index=0,critical=false){
  const t=audio.currentTime;
  const pitch=1+index*(kind==='step'?.15:.075);
  const noise=NOISE_SETS[kind];
  if(noise){
    const [type,from,to,gain,duration,q]=noise;
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    source.buffer=getWarriorNoise(audio);
    filter.type=type;
    filter.Q.value=q;
    filter.frequency.setValueAtTime(from*pitch,t);
    filter.frequency.exponentialRampToValueAtTime(to*pitch,t+duration);
    source.connect(filter).connect(warriorEnvelope(audio,t,gain,duration,kind==='sweep'?.032:.009));
    source.start(t,.05+index*.19,duration);
  }
  const tones=critical?[...TONE_SETS[kind],...TONE_SETS.critical]:TONE_SETS[kind];
  for(const [type,from,to,gain,duration,delay=0] of tones){
    const start=t+delay;
    const source=audio.createOscillator();
    source.type=type;
    source.frequency.setValueAtTime(from*pitch,start);
    source.frequency.exponentialRampToValueAtTime(to*pitch,start+duration);
    source.connect(warriorEnvelope(audio,start,gain,duration,kind==='charge'?.078:.009));
    source.start(start);
    source.stop(start+duration);
  }
}

// ---------- previews/warrior-wide-sweep/app.mjs (เฉพาะตารางตัดภาพและจุดยึดดาบ) ----------
const poses=[
  [12,9,366,381,191,386], [440,10,399,379,588,379], [862,10,328,377,998,376],
  [73,449,284,366,184,804], [450,420,369,393,579,802], [900,391,282,420,1031,804],
  [22,837,354,406,214,1233], [420,860,402,381,559,1222], [915,817,253,424,1040,1233],
  [70,10,350,499,247,498,.208], [550,10,405,500,729,494,.208],
  [32,547,473,464,218,998,.208], [581,513,345,490,738,991,.208],
  [27,1030,480,491,204,1505,.208], [540,1040,393,475,736,1503,.208],
];
const swordMarks=[
  [104,232,36,309],[698,225,824,217],[1068,291,1171,372],
  [219,741,331,807],[698,574,806,483],[948,509,1077,399],
  [118,875,37,956],[684,1132,812,1226],[956,1095,1054,1167],
  [122,340,125,500],[724,332,927,339],
  [302,837,493,849],[788,700,844,519],[357,1183,494,1103],[661,1310,784,1447],
];
const combatMounts=[
  [97,240,38,309,13], [707,222,823,218,14], [1082,307,1171,372,14],
  [246,764,329,805,14], [722,550,807,483,14], [974,471,1077,399,14],
  [118,891,38,955,15], [708,1167,812,1226,17], [982,1113,1054,1167,13],
  [126,367,125,500,17], [746,330,927,340,23], [328,846,493,849,19],
  [800,659,844,521,18], [380,1167,494,1103,16], [687,1348,784,1447,21],
];
const idleMount=[88,324,165,379,13];
const runMount=[97,312,150,367,11];
export { poses as WARRIOR_POSES, swordMarks as SWORD_MARKS, combatMounts as COMBAT_MOUNTS, idleMount as IDLE_MOUNT, runMount as RUN_MOUNT, BASICS as BASIC_ATTACKS };

// ---------- previews/warrior-wide-sweep/loot.mjs ----------
// จาก loot.mjs (เฉพาะฟังก์ชันวาด) · calm รับ { checked } เหมือนกล่องลดแสงของเดโม
export function makeLootPainters(c, calm) {
  function glow(x,y,rx,ry,color,opacity=1){
    if(rx<=0||ry<=0)return;
    c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=opacity;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function poly(points,color,edge,width=2){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    c.fillStyle=color;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function star(x,y,r,color){
    poly([[x,y-r*1.5],[x+r*.21,y-r*.22],[x+r,y],[x+r*.21,y+r*.22],[x,y+r*1.5],[x-r*.21,y+r*.22],[x-r,y],[x-r*.21,y-r*.22]],color);
  }
  function icon(i,x,y,s,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.lineJoin='round';
    if(!i){
      const jelly=new Path2D('M-14 6 Q-15 -3 -5 -10 Q0 -14 4 -18 Q7 -12 12 -6 Q21 10 7 12 Q-12 16 -14 6Z');
      c.fillStyle='#41dcca';c.fill(jelly);c.strokeStyle='#1d3340';c.lineWidth=2.7;c.stroke(jelly);
      c.fillStyle='#258da0';c.fill(new Path2D('M-11 6 Q4 12 11 -4 Q19 13 0 11 Q-9 11 -11 6'));
      c.fillStyle='#e0ffff';c.beginPath();c.ellipse(-5,-4,4,2.4,-.9,0,7);c.fill();star(4,3,2.4,'#c3ffff');
    }else{
      c.strokeStyle='#512e27';c.lineWidth=6;c.beginPath();c.arc(0,-17,4,0,7);c.stroke();c.strokeStyle='#ffdb73';c.lineWidth=2.5;c.stroke();
      poly([[0,-15],[9,-8],[19,-11],[15,3],[7,11],[0,21],[-7,11],[-15,3],[-19,-11],[-9,-8]],'#f09b31','#4c2830',2.6);
      poly([[-16,-8],[0,1],[16,-8],[10,4],[0,15],[-10,4]],'#fff2a1');
      poly([[0,-12],[10,0],[0,13],[-10,0]],'#b43c39','#784126');
      poly([[0,-10],[7,0],[0,4],[-7,0]],'#ff7952');
      poly([[0,-10],[0,3],[-7,0]],'#ffce69');star(-4,-4,3.5,'#fffce2');
    }
    c.restore();
  }
  function beacon(x,y,t,alpha){
    if(alpha<=0)return;
    c.save();c.translate(x,y);c.globalAlpha*=alpha*(calm.checked?.58:1);
    glow(0,-38,67,124,'#ffab25',.44);glow(0,0,86,25,'#ffb329',.93);
    glow(0,-4,45,25,'#fff296');glow(0,-28,28,97,'#ffb63a',.88);
    glow(0,-86,33,148,'#ffc346',.34);glow(0,-109,14,141,'#ffdb78',.35);
    for(const [width,h,col] of [[24,201,'#ffa52ba0'],[13,190,'#ffdb70ce'],[5,150,'#fffab9'],[1.6,121,'#ffffee']]){
      const g=c.createLinearGradient(0,0,0,-h);g.addColorStop(0,col);g.addColorStop(.35,col);g.addColorStop(1,'#ffbf4400');
      c.save();c.filter='blur('+(width>15?7:width>5?3:1)+'px)';
      poly([[-width,0],[-width*.33,-h],[width*.4,-h],[width,0]],g);c.restore();
    }
    c.shadowColor='#ffb21b';c.shadowBlur=7;
    for(let k=0;k<3;k++){
      c.beginPath();c.ellipse(0,-3,32+k*5,9+k*1.2,-.1,t*1.7+k*2.1,t*1.7+k*2.1+1.48);
      c.strokeStyle=k?'#ffdf76':'#ffffcb';c.lineWidth=2-k*.4;c.stroke();
    }
    for(let k=0;k<2;k++)for(let j=0;j<96;j++){
      const point=u=>[Math.sin(u*11-t*2.7+k*.52)*(30-23*u),-u*113-4];
      c.beginPath();c.moveTo(...point(j/96));c.lineTo(...point((j+1)/96));
      c.strokeStyle=k?'#ffe09d':'#fffde0';c.lineWidth=(k?.65:1.65)*(1-j/100);c.stroke();
    }
    for(let j=0;j<(calm.checked?7:23);j++){
      const u=(j*.617+t*(.31+j%4*.04))%1,x=Math.sin(j*19+u*2)*(14+j%26)*(1-u*.55);
      star(x,-u*142, (1.5+3.8*(.5+.5*Math.sin(j+t*5)))*Math.sin(Math.PI*u),'#ffffda');
    }
    c.restore();
  }
  function label(text,x,y,color,size){
    c.save();c.font='700 '+size+'px "Warrior Combat", Tahoma, sans-serif';c.textAlign='center';c.lineJoin='round';
    c.strokeStyle='#242033';c.lineWidth=size*.19;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);c.restore();
  }
  return { glow, poly, star, icon, beacon, label };
}
