// Local visual review simulation. No inventory, persistence, multiplayer or production authority.
export const ACTIONS = {
  slash: { duration: .60, startup: .16, contact: .205, activeEnd: .28, range: 155, damage: 20, lunge: 22, cooldown: .55 },
  skill: { duration: .84, startup: .24, contact: .31, activeEnd: .40, range: 205, damage: 34, lunge: 54, cooldown: 1.55 }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3;

export class ReviewWorld {
  constructor() { this.reset(); }
  reset() {
    this.time = 0; this.nextId = 1; this.events = []; this.hits = 0;
    this.hero = { x: 330, y: 492, hp: 100, moving: false, walk: 0, action: null, cooldown: 0, skillCooldown: 0, hurt: 0 };
    this.enemy = { x: 900, y: 492, hp: 74, maxHp: 74, phase: 'idle', timer: 0, hurt: 0, attackHit: false };
    this.buffer = null; this.demo = true; this.enemyActive = true; this.paused = false;
  }
  emit(type, data = {}) { this.events.push({ type, time: this.time, ...data }); }
  drain() { const events = this.events; this.events = []; return events; }
  start(kind) {
    const cfg = ACTIONS[kind];
    if (!cfg || this.hero.hp <= 0) return false;
    if (this.hero.action) { this.buffer = { kind, until: this.time + .15 }; return false; }
    if (this.hero.cooldown > 0 || (kind === 'skill' && this.hero.skillCooldown > 0)) return false;
    this.hero.action = { kind, id: this.nextId++, t: 0, contacted: false, previousLunge: 0 };
    this.hero.cooldown = kind === 'skill' ? cfg.duration : cfg.cooldown;
    if (kind === 'skill') this.hero.skillCooldown = cfg.cooldown;
    this.emit('action', { kind, id: this.hero.action.id }); return true;
  }
  step(dt, input = {}) {
    if (this.paused) return;
    dt = clamp(dt, 0, 1/30); this.time += dt;
    const h = this.hero, e = this.enemy;
    h.cooldown = Math.max(0, h.cooldown - dt); h.skillCooldown = Math.max(0, h.skillCooldown - dt);
    h.hurt = Math.max(0, h.hurt - dt); e.hurt = Math.max(0, e.hurt - dt);
    let mx = input.x || 0, my = input.y || 0;
    if (this.demo && h.hp > 0) {
      const gap = e.x - h.x;
      if (e.phase !== 'dead' && !h.action) {
        if (gap > 129) mx = 1;
        else if (gap < 58) mx = -1;
        else this.start(this.hits % 3 === 2 && h.skillCooldown <= 0 ? 'skill' : 'slash');
        my = Math.abs(e.y-h.y) > 8 ? Math.sign(e.y-h.y) : 0;
      }
      if (e.phase === 'dead' && h.x > 850) { h.x = 330; e.x = 900; }
    }
    h.moving = !h.action && h.hp > 0 && (mx !== 0 || my !== 0);
    if (h.moving) { const n = Math.hypot(mx,my); h.x += mx/n * 180*dt; h.y += my/n * 118*dt; h.walk += dt; }
    h.x = clamp(h.x, 140, 1090); h.y = clamp(h.y, 355, 600);
    const a = h.action;
    if (a) {
      const cfg = ACTIONS[a.kind]; a.t += dt;
      const lunge = cfg.lunge * ease((a.t-cfg.startup+.05)/.13);
      h.x = clamp(h.x + lunge - a.previousLunge, 140, 1090); a.previousLunge = lunge;
      if (a.t >= cfg.contact && !a.contacted) {
        a.contacted = true;
        this.emit('swing', { kind:a.kind, id:a.id, x:h.x+80, y:h.y-85 });
        const dx=e.x-h.x, dy=Math.abs(e.y-h.y);
        if(e.phase !== 'dead' && e.hp>0 && dx>14 && dx<=cfg.range && dy<=58) {
          e.hp=Math.max(0,e.hp-cfg.damage); e.hurt=.26; e.phase='hurt'; e.timer=.28;
          e.x=clamp(e.x+(a.kind==='skill'?48:26),120,1140); this.hits++;
          this.emit('hit',{kind:a.kind,id:a.id,damage:cfg.damage,x:e.x-24,y:e.y-48});
          if(e.hp===0){e.phase='dead';e.timer=1.8;this.emit('defeat',{x:e.x,y:e.y});}
        } else this.emit('miss',{id:a.id});
      }
      if(a.t>=cfg.duration){h.action=null;this.emit('recover',{id:a.id});}
    }
    if(this.buffer && !h.action){const b=this.buffer;this.buffer=null;if(b.until>=this.time)this.start(b.kind);}
    if(e.phase==='dead'){
      e.timer-=dt;if(e.timer<=0){e.hp=e.maxHp;e.phase='idle';e.x=clamp(Math.max(h.x+290,850),300,1080);e.y=h.y;}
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
  frame() {
    const a=this.hero.action;
    if(!a) return {sheet:'walk',index:this.hero.moving?Math.floor(this.hero.walk/.105)%4:0};
    const c=ACTIONS[a.kind], t=a.t;
    return {sheet:'attack',index:t<c.startup?0:t<c.activeEnd?1:t<c.duration*.73?2:3};
  }
  fixture(name) {
    this.demo=false;this.enemyActive=false;this.hero.x=535;this.hero.y=492;this.enemy.x=687;this.enemy.y=492;
    if(name==='impact'){this.start('skill');for(let i=0;i<20;i++)this.step(1/60);this.paused=true;}
    if(name==='walk'){this.hero.moving=true;this.hero.walk=.22;this.paused=true;}
  }
}
