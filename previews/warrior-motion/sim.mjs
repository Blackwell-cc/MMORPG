// Local visual review simulation. No inventory, persistence, multiplayer or production authority.
export const ACTIONS = {
  slash:{duration:.34,cooldown:.34,beats:[.10],damage:[20]},
  skill:{duration:.94,cooldown:1.28,beats:[.10,.34,.64],damage:[17,21,36]}
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3;

export class ReviewWorld {
  constructor() { this.reset(); }
  reset() {
    this.fade=0;this.freeze=0; this.rest=1.35; this.time = 0; this.nextId = 1; this.events = []; this.hits = 0;
    this.hero = { x: 330, y: 492, hp: 100, moving: false, blend:0, walk:0, action: null, cooldown: 0, skillCooldown: 0, hurt: 0 };
    this.enemy = { x: 900, y: 492, hp: 74, maxHp: 74, phase: 'idle', timer: 0, hurt: 0, push:0,beat:0,attackHit:false };
    this.buffer = null; this.demo = true; this.enemyActive = false; this.paused = false;
  }
  emit(type, data = {}) { this.events.push({ type, time: this.time, ...data }); }
  drain() { const events = this.events; this.events = []; return events; }
  start(kind) {
    const cfg = ACTIONS[kind];
    if (!cfg || this.hero.hp <= 0) return false;
    if (this.hero.action) { this.buffer = { kind, until: this.time + .15 }; return false; }
    if (this.hero.cooldown > 0 || (kind === 'skill' && this.hero.skillCooldown > 0)) return false;
    this.hero.moving=false;this.hero.blend=0;this.hero.action = { kind, id: this.nextId++, t: 0, next:0, previousLunge: 0 };
    this.hero.cooldown = kind === 'skill' ? cfg.duration : cfg.cooldown;
    if (kind === 'skill') this.hero.skillCooldown = cfg.cooldown;
    this.emit('action', { kind, id: this.hero.action.id }); return true;
  }
  step(dt, input = {}) {
    if (this.paused) return;
    dt = clamp(dt, 0, 1/30); if(this.freeze>0){this.freeze=Math.max(0,this.freeze-dt);return;}
    this.time+=dt; this.rest=Math.max(0,this.rest-dt);
    const h = this.hero, e = this.enemy;
    this.fade=this.demo&&e.phase==='dead'&&e.timer<.23?1-e.timer/.23:Math.max(0,this.fade-dt*4);
    h.cooldown = Math.max(0, h.cooldown - dt); h.skillCooldown = Math.max(0, h.skillCooldown - dt);
    h.hurt = Math.max(0, h.hurt - dt); e.hurt = Math.max(0, e.hurt - dt);
    let mx = input.x || 0, my = input.y || 0;
    if(e.push>0){const shift=e.push*(1-Math.exp(-17*dt));e.push-=shift;e.x=Math.min(1140,e.x+shift);}
    if(this.demo && h.hp>0 && !h.action && this.rest<=0 && e.phase!=='dead'){
      const gap=e.x-h.x;
      my=Math.abs(e.y-h.y)>6?Math.sign(e.y-h.y):0;
      if(gap>119)mx=1;
      else if(gap<82)mx=-1;
      else if(!my)this.start('skill');
    }
    const x0=h.x,y0=h.y,n=Math.hypot(mx,my);
    if(!h.action && h.hp>0 && n){
      h.x=clamp(h.x+mx/n*158*dt,140,1090);
      h.y=clamp(h.y+my/n*112*dt,355,600);
      if(e.phase!=='dead' && Math.abs(h.y-e.y)<60 && x0<e.x)h.x=Math.min(h.x,e.x-73);
    }
    const travel=Math.hypot(h.x-x0,h.y-y0);
    h.moving=travel>.001;
    h.walk=(h.walk+1+(mx<0?-1:1)*travel/144)%1;
    h.blend=clamp(h.blend+(h.moving?1:-1)*dt*8,0,1);
    const a=h.action;
    if(a){
      const cfg=ACTIONS[a.kind];a.t+=dt;
      const lunge=cfg.beats.reduce((v,b,i)=>v+[14,13,23][i]*ease((a.t-b+.055)/.075),0);
      const room=Math.abs(e.y-h.y)<60 && e.x>h.x?Math.max(0,e.x-h.x-76):100;
      h.x=Math.min(1090,h.x+Math.min(room,lunge-a.previousLunge));a.previousLunge=lunge;
      const i=a.next,b=cfg.beats[i];
      if(a.t>=b-1e-8){
        a.next++;
        const dx=e.x-h.x,valid=e.phase!=='dead'&&dx>14&&dx<=[148,144,158][i]&&Math.abs(e.y-h.y)<=56;
        const data={kind:a.kind,id:a.id,beat:i};
        this.emit('swing',{...data,x:h.x,y:h.y,reach:valid?dx-18:118});
        if(valid){
          const damage=cfg.damage[i];
          e.hp=Math.max(0,e.hp-damage);e.hurt=.26;e.phase='hurt';e.timer=.32;e.beat=i;
          e.push=[14,20,76][i];this.hits++;this.freeze=[.033,.033,.066][i];
          this.emit('hit',{...data,damage,x:e.x-18,y:e.y-[78,60,42][i]});
          if(!e.hp){e.phase='dead';e.timer=1.8;this.emit('defeat',{x:e.x,y:e.y});}
        }else this.emit('miss',data);
      }
      if(a.t>=cfg.duration){h.action=null;this.rest=1.1;this.emit('recover',{id:a.id});}
    }
    if(this.buffer && !h.action){const b=this.buffer;this.buffer=null;if(b.until>=this.time)this.start(b.kind);}
    if(e.phase==='dead'){
      e.timer-=dt;if(e.timer<=0){if(this.demo||h.x>1030){h.x=330;this.rest=.85;}e.push=0;e.hp=e.maxHp;e.phase='idle';e.x=Math.min(1140,h.x+440);e.y=h.y;}
    } else if(e.phase==='hurt') { e.timer-=dt;if(e.timer<=0)e.phase='idle'; }
    else if(this.enemyActive && h.hp>0){
      const dx=h.x-e.x, dy=h.y-e.y, d=Math.hypot(dx,dy);
      if(e.phase==='idle' && d<410){
        if(d>111){e.x+=dx/d*67*dt;e.y+=dy/d*45*dt;}
        else {e.phase='tell';e.timer=.60;e.attackHit=false;this.emit('tell',{x:e.x,y:e.y});}
      } else if(e.phase==='tell'){
        e.timer-=dt;if(e.timer<=0){e.phase='bump';e.timer=.32;}
      } else if(e.phase==='bump'){
        e.timer-=dt;
        if(!e.attackHit){e.attackHit=true;if(d<145){h.hp=Math.max(0,h.hp-8);h.hurt=.22;this.emit('hero-hit',{damage:8,x:h.x,y:h.y-105});}}
        if(e.timer<=0){e.phase='rest';e.timer=.90;}
      } else if(e.phase==='rest'){e.timer-=dt;if(e.timer<=0)e.phase='idle';}
    }
    if(h.hp===0){h.action=null;h.moving=false;h.hurt+=dt*2;if(h.hurt>1.3){h.hp=100;h.hurt=0;h.x=330;e.x=900;e.phase='idle';}}
  }
  frame(){
    const h=this.hero,a=h.action;
    if(!a)return {sheet:h.blend>0?'walk':'idle'};
    // Short transition drawings surround longer contact poses. Hit stop is separate.
    const sequence=a.kind==='skill'
      ? [[0,9],[.032,0],[.078,10],[.099,1],[.18,2],[.235,3],[.302,11],[.339,4],[.403,12],[.46,5],[.514,6],[.601,13],[.639,7],[.765,14],[.86,8]]
      : [[0,9],[.032,0],[.078,10],[.099,1],[.18,2],[.235,14],[.29,8]];
    const index=sequence.findLast(([time])=>a.t>=time)[1];
    return {sheet:'attack',index};
  }
  fixture(name){
    this.demo=false;this.enemyActive=false;this.hero.x=535;this.enemy.x=651;
    if(name.startsWith('impact')){
      this.start('skill');const count=Number(name.at(-1))||1;
      for(let i=0;i<90&&this.hits<count;i++){this.drain();this.step(1/60);}
    }
    if(name==='walk'){this.hero.blend=1;this.hero.walk=.16;}
    this.paused=true;
  }
}
