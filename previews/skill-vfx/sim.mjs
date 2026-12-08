export const SKILLS = [
  { id: 'dash', name: 'พุ่งลม', role: 'Warrior', warm: .10, end: .49, tone: '#bfeaff' },
  { id: 'blade', name: 'คมคลื่น', role: 'Warrior', warm: .18, end: .76, tone: '#a4ffe2' },
  { id: 'ice', name: 'แนวผลึกน้ำแข็ง', role: 'Mage', warm: .56, end: 1.35, tone: '#b2eaff' },
  { id: 'bow', name: 'ศรดาวตก', role: 'Archer', warm: .34, end: .98, tone: '#d8bdff' },
];

export const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
export function smooth(t) {
  const u = clamp(t, 0, 1);
  return u*u*(3-2*u);
}
export function lineDistance(x,y,ox,oy,dx,dy,reach) {
  const along = clamp((x-ox)*dx+(y-oy)*dy,0,reach);
  return Math.hypot(x-ox-dx*along,y-oy-dy*along);
}

export class Practice {
  constructor() { this.reset(); }

  reset() {
    this.t = 0;
    this.player = {x: 548, y: 429, facing: 1, phase: 0, moving: false, idle: 0};
    this.enemies = [{x: 756,y: 390}, {x: 867,y: 499}, {x: 723,y: 554}]
      .map(({x,y},id)=>({id,x,y,hp:126,maxHp:126,dealt:0,display:126,after:126,hitAt:-10,deadAt:null,recoilX:0,recoilY:0}));
    this.mode = 0;
    this.pin = null;
    this.action = null;
    this.effects = [];
    this.arrows = [];
    this.events = [];
  }

  choose(index) {
    if (this.action || !SKILLS[index]) return false;
    this.mode = index;
    return true;
  }

  aim(vx=0,vy=0) {
    const p = this.player;
    const target = this.pin || this.enemies.filter(e=>e.hp>0)
      .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
    if (vx || vy) return Math.atan2(vy,vx);
    if (target && Math.hypot(target.x-p.x,target.y-p.y)>2) return Math.atan2(target.y-p.y,target.x-p.x);
    return p.facing>0 ? 0 : Math.PI;
  }

  cast(index=this.mode, vx=0, vy=0) {
    if (!this.choose(index)) return false;
    const p = this.player;
    const skill = SKILLS[index];
    const angle = this.aim(skill.id==='dash'?vx:0,skill.id==='dash'?vy:0);
    const dx=Math.cos(angle),dy=Math.sin(angle);
    if(Math.abs(dx)>.10)p.facing=Math.sign(dx);
    p.moving=false;
    this.action={...skill,time:0,x:p.x,y:p.y,dx,dy,angle,released:false,hit:new Set()};
    if (skill.id==='dash') {
      this.action.tx=clamp(p.x+dx*244,142,1138);
      this.action.ty=clamp(p.y+dy*244,146,621);
    }
    this.events.push({type:'charge',id:skill.id});
    return true;
  }

  hit(target, damage, kind, dx, dy) {
    if (!target.hp) return;
    const dealt=Math.min(damage,target.hp);
    target.hp -= dealt;
    target.dealt=dealt;
    target.hitAt=this.t;
    target.recoilX=dx*(kind==='ice'?10:21);
    target.recoilY=dy*(kind==='ice'?10:21);
    if(!target.hp)target.deadAt=this.t;
    const group=kind==='bow'&&this.effects.findLast(e=>
      e.kind==='impact'&&e.style==='bow'&&e.target===target.id&&this.t-e.started<.11);
    if(group)group.dealt+=dealt;
    else this.effects.push({kind:'impact', style:kind,target:target.id,x:target.x,y:target.y,started:this.t,dealt});
    this.events.push({type:'hit',id:kind});
  }

  release(a) {
    a.released=true;
    this.events.push({type:'release',id:a.id});
    this.effects.push({kind:a.id,x:a.x,y:a.y,dx:a.dx,dy:a.dy,angle:a.angle,started:this.t,tx:a.tx,ty:a.ty});
    if(a.id==='blade'){
      for(const e of this.enemies){
        const vx=e.x-a.x,vy=e.y-a.y,distance=Math.hypot(vx,vy);
        if(distance<=218 && vx*a.dx+vy*a.dy>=distance*.26)this.hit(e,44,'blade',a.dx,a.dy);
      }
    }
    if(a.id==='bow'){
      for(const [index,offset] of [-.10,0,.10].entries()){
        const angle=a.angle+offset,dx=Math.cos(angle),dy=Math.sin(angle);
        this.arrows.push({x:a.x+dx*27,y:a.y+dy*27,angle,dx,dy,index,life:.40,trail:0});
      }
    }
  }

  updateAction(dt) {
    const a=this.action,p=this.player;
    const before=a.time;
    a.time+=dt;
    if(!a.released&&a.time>=a.warm)this.release(a);
    const after=a.time-a.warm;
    if(a.id==='dash'&&a.released){
      const u=1-(1-clamp(after/.185,0,1))**2.2;
      p.x = a.x + (a.tx-a.x)*u;
      p.y = a.y + (a.ty-a.y)*u;
      if(before<a.warm+.185&&after>=.185){
        this.effects.push({kind:'dust',x:a.tx,y:a.ty,angle:a.angle,started:this.t});
        this.events.push({type:'land',id:'dash'});
      }
    }
    if(a.id==='ice'&&a.released){
      // Advance contact with the leading crystal rather than all at cast time.
      const reach = 56+Math.min(6,Math.floor((after+.00001)/.050))*58;
      for(const e of this.enemies){
        const dist=(e.x-a.x)*a.dx+(e.y-a.y)*a.dy;
        if(!a.hit.has(e.id)&&dist>16&&dist<=reach&&lineDistance(e.x,e.y,a.x,a.y,a.dx,a.dy,reach)<54){
          a.hit.add(e.id);
          this.hit(e,58,'ice',a.dx,a.dy);
        }
      }
    }
    if(a.time>=a.end)this.action=null;
  }

  step(dt,vx=0,vy=0) {
    this.t+=dt;
    const p=this.player;
    if(this.action)this.updateAction(dt);
    else {
      const magnitude=Math.max(1,Math.hypot(vx,vy));
      const x=clamp(p.x+vx/magnitude*315*dt,142,1138);
      const y=clamp(p.y+vy/magnitude*315*dt,146,621);
      const length=Math.hypot(x-p.x,y-p.y);
      p.x=x;p.y=y;
      if(vx)p.facing=Math.sign(vx);
      p.moving=length>.001;
      p.phase=p.moving?(p.phase+length/214)%1:0;
      p.idle=p.moving?0:p.idle+dt;
    }
    for(const a of this.arrows){
      if(a.life<=0)continue;
      const len=1000*dt;
      const victims=this.enemies.filter(e=>e.hp>0&&lineDistance(e.x,e.y,a.x,a.y,a.dx,a.dy,len)<27)
        .sort((u,v)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(v.x-a.x,v.y-a.y));
      a.x+=a.dx*len;a.y+=a.dy*len;
      a.trail=Math.min(119,a.trail+len);
      a.life-=dt;
      if(victims.length){
        this.hit(victims[0],16,'bow',a.dx,a.dy);
        a.life=0;
      }
    }
    this.arrows=this.arrows.filter(a=>a.life>0);
    for(const e of this.enemies){
      e.display=e.hp+(e.display-e.hp)*Math.exp(-15*dt);
      if(this.t-e.hitAt>.15)e.after=e.display+(e.after-e.display)*Math.exp(-7*dt);
    }
    this.effects=this.effects.filter(e=>this.t-e.started<1.28);
  }
}
