export const MAP = { width: 1280, height: 720, depth: .66 };
export const ATTACK = {
  basic: {radius: 149, angle: 101, damage: 17, contact: .066, end: .187},
  sweep: {radius: 326, angle: 164, damage: 44, contact: .108, end: .288},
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

const SIMPLE_POSES = [
  [[0,0],[.036,10],[.064,1],[.124,2]],
  [[0,3],[.035,11],[.064,4],[.128,12]],
  [[0,6],[.037,13],[.064,7],[.128,14]],
];
const SWEEP_POSES = [[0,0],[.050,3],[.079,11],[.105,4],[.175,5],[.231,14]];
const START_TARGETS = [[599,413],[691,313],[769,384],[730,512],[951,408],[404,421]];

export class WideArena {
  constructor(){ this.reset(); }

  reset() {
    this.t=0;
    this.player={x:482,y:431,facing:1,axis:0,phase:0,idle:0,moving:false};
    this.targets=START_TARGETS.map(([x,y],id)=>({id,x,y,hp:118,fill:118,trail:118,hitAt:-10,deadAt:null,angle:0,power:0}));
    this.action=null;
    this.pending=null;
    this.combo=0;
    this.lastBasic=-10;
    this.lastSweep=-10;
    this.lastDash=-10;
    this.castCount={basic:0,sweep:0,dash:0};
    this.lastHits=null;
    this.events=[];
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
      this.pending={kind,angle,expires:this.t+.23};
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
      index=this.t-this.lastBasic<.48?this.combo:0;
      this.combo=(index+1)%3;
      this.lastBasic=this.t;
    }
    if(kind==='sweep')this.lastSweep=this.t;
    if(kind==='dash')this.lastDash=this.t;
    this.castCount[kind]++;
    this.action={kind,angle,facing,index,t:0,x:p.x,y:p.y,contacted:false};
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
      const dx=mx/length*315*dt,dy=my/length*315*dt*MAP.depth;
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
      a.t+=dt;
      const spec=ATTACK[a.kind];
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
      m.power=a.kind==='sweep'?1:.45;
      if(!m.hp)m.deadAt=this.t;
      this.lastHits.ids.push(m.id);
      this.lastHits.count=a.hits.size;
      this.events.push({type:'hit',kind:a.kind,time:this.t,damage,x:m.x,y:m.y,id:m.id,angle:m.angle});
    }
  }

  drawFrame() {
    const a=this.action;
    if(!a)return this.player.moving?{type:'run',index:Math.floor(this.player.phase*8)}:{type:'idle'};
    if(a.kind==='dash')return {type:'run',index:a.t<.09?2:7};
    const pose=a.kind==='sweep'?SWEEP_POSES:SIMPLE_POSES[a.index];
    return {type:'attack',index:pose.findLast(([t])=>a.t>=t)[1]};
  }
}
