import {elementKey,elementLabel} from './elements.mjs';
import {plan,homes} from './bands.mjs';
// Node-only solo room. Reuse the game's field simulator, collision geometry,
// prediction constants and skill timing without changing the live packages.
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Guard,records} from '../youngleaf-break/rules.mjs';
import {catalog,rollLoot,tables,summary,recipes} from './loot.mjs';
import {ITEM} from '@upclass/shared/data/items.ts';
import {LOOT_PRIORITY_MS,DROP_LIFETIME_MS} from '@upclass/shared/constants.ts';
import {playerMaxHp,expToNextLevel} from '@upclass/shared/data/progression.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {moveBody,nearestFree} from '@upclass/shared/rules/collision.ts';
import {simulate,interrupt,busy} from '../warrior-play-v99e/simulation.mjs';

const path=new URL('../../packages/client/src/fake/',import.meta.url);
let source=(await readFile(new URL('fake-link.ts',path),'utf8')).replaceAll('\r','');
function edit(pattern,replacement){
  const next=source.replace(pattern,replacement);
  if(next===source)throw Error('Field adapter needs updating: '+pattern);
  source=next;
}
edit(/this.players.set\(BUDDY,.*\n/,'');
// Only this room owns the spawn list. Skip the simulator's second species loop.
edit(/    for \(const t of YOUNGLEAF_TYPES\) for [^\n]*this.spawnMonster[^\n]+\n/,'');
edit('i <= MONSTER_COUNT','i <= '+homes.size);
edit(/const SPAWN = [^\n]+/, 'const SPAWN = '+JSON.stringify(plan.arrival)+';');
edit('SPAWN.y + 60','SPAWN.y');
edit('me.exp += gained;', 'if (!me.expToNext) gained=0; me.exp += gained;');
edit('const reward: RewardEvent', 'if (!me.expToNext) me.exp=0; const reward: RewardEvent');
edit('expToNext: 30','expToNext: 60');
// Keep the simulator's range, ownership, duplicate request and inventory checks.
edit(/      const stackId = [^\n]+\n      const stack = this.bag.get\(stackId\).*?;\n/,
  '      const stack = this.lootStack(d); const stackId=stack.stackId;\n');
edit('else if (dist(d, me) > PICKUP_RANGE)', 'else if (me.hp<=0 || dist(d, me) > PICKUP_RANGE)');
edit('let walkDt = dt;', 'let walkDt = dt * this.speedFactor(now);');
edit('this.dashing = { dir:', 'this.cut(now); this.dashing = { dir:');
edit(/    if \(kind === "basic" \? now - this.lastBasicAt[\s\S]*?(?=\n  \}\n\n  pickup\()/,
  '    this.strike(me,msg,kind,now);');
edit('this.tickBuddy(now, dt);\n    for (const [id, m] of this.monsters) this.tickMonster(id, m, now, dt);','this.recover(dt,now);');
edit('for (let i = this.respawns.length', 'for (const m of this.monsters.values()) this.think(m,now,dt);\n    for (let i = this.respawns.length');
edit('while (me.exp >= me.expToNext)', 'while (me.expToNext > 0 && me.exp >= me.expToNext)');
edit('me.expToNext = 30 * me.level;', 'me.expToNext = this.nextLevel(me.level);');
edit('me.maxHp += 10;', 'me.maxHp = this.maxHealth(me.level);');
edit(/class VisibleState[\s\S]*/, 'export {FakeServer,WORLD,SELF,SELF_ID,SPAWN};');
const {outputFiles}=await build({stdin:{contents:source,loader:'ts',resolveDir:fileURLToPath(path)},
  bundle:true,platform:'node',format:'esm',write:false});
const {FakeServer,WORLD,SELF,SELF_ID,SPAWN}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reach=[73,86,98,88,115,103];
const close=(p,q,v)=>Math.min(1,v/Math.max(1,dist(p,q)));
function walk(m,to,speed,dt){
  const fraction=close(m,to,speed*dt);
  const dx=(to.x-m.x)*fraction,dy=(to.y-m.y)*fraction;
  if(dx||dy)m.facing=Math.atan2(dy,dx);
  const next=moveBody(WORLD,m.x,m.y,dx,dy,22);
  m.moving=dist(m,next)>.01;
  m.x=next.x;m.y=next.y;
}

export class Meadow extends FakeServer{
  constructor(emit){
    super('Aster',fn=>fn(),{emit});
    this.lastHit=0;this.regen=0;
    this.sales=new Set();this.brews=new Set();this.kills=new Array(records.length).fill(0);
    this.player.expToNext=expToNextLevel(1);
  }
  get player(){return this.players.get(SELF)}
  drop(m,now,rng=Math.random){
    const drops=rollLoot(m.i,rng);
    for(const [j,d] of drops.entries()){
      const id='loot-'+(++this.seq);
      // Keep even seven simultaneous items near the kill, within a short pickup walk.
      const columns=Math.min(3,drops.length),count=Math.min(columns,drops.length-Math.floor(j/columns)*columns);
      const dx=(j%columns-(count-1)/2)*60;
      const dy=14+(Math.floor(j/columns)-Math.floor((drops.length-1)/columns)/2)*52;
      const at=nearestFree(WORLD,m.x+dx,m.y+dy,5);
      this.drops.set(id,{...d,id,...at,priorityOwnerId:SELF_ID,priorityUntil:now+LOOT_PRIORITY_MS});
      this.dropExpiry.set(id,now+DROP_LIFETIME_MS);
    }
  }
  lootStack(d){
    const limit=catalog.get(d.itemTypeId).limit;
    const existing=this.inventory().find(x=>x.stackId.startsWith('hunt-')&&
      x.itemTypeId===d.itemTypeId&&x.qty+d.qty<=limit);
    return existing??{stackId:'hunt-'+(++this.seq),itemTypeId:d.itemTypeId,qty:0};
  }
  sendLedger(message=''){
    const goods=this.inventory().filter(x=>x.stackId.startsWith('hunt-')).map(s=>({...s,...catalog.get(s.itemTypeId)}));
    this.emit.emit('ledger',{goods,kills:this.kills.slice(),coins:this.bag.get('earned')?.qty??0,message});
  }
  sendCatalog(){this.emit.emit('catalog',{tables,summary,recipes});this.sendLedger()}
  brew({requestId,output}){
    if(typeof requestId!=='string'||!requestId||requestId.length>80||this.brews.has(requestId))return;
    this.brews.add(requestId);
    const recipe=recipes.find(r=>r.output===output);
    if(!recipe||!this.player.hp)return this.sendLedger('ยังปรุงไม่ได้');
    // Plan against server-owned quantities. No mutations until all inputs are present.
    const take=[];
    for(const {key,qty} of recipe.ingredients){
      let need=qty;
      for(const s of this.bag.values()){
        if(s.itemTypeId!==key||!s.stackId.startsWith('hunt-'))continue;
        const n=Math.min(s.qty,need);take.push([s,n]);need-=n;
        if(!need)break;
      }
      if(need)return this.sendLedger('วัตถุดิบยังไม่ครบ');
    }
    const made=this.lootStack({itemTypeId:output,qty:recipe.quantity});
    for(const [s,n] of take){
      s.qty-=n;if(!s.qty)this.bag.delete(s.stackId);
    }
    made.qty+=recipe.quantity;this.bag.set(made.stackId,made);
    this.emit.emit('inventory',{stacks:this.inventory()});
    this.sendLedger('ปรุงสำเร็จ · '+recipe.name+' × 1');
  }
  sell({requestId,stackId,qty}){
    if(typeof requestId!=='string'||!requestId||requestId.length>80||this.sales.has(requestId))return;
    this.sales.add(requestId);
    const s=this.bag.get(stackId);
    if(!s||!stackId.startsWith('hunt-')||!Number.isSafeInteger(qty)||qty<1||qty>s.qty||!this.player.hp)return;
    const coins=this.bag.get('earned')??{stackId:'earned',itemTypeId:ITEM.coin,qty:0};
    const gain=qty*catalog.get(s.itemTypeId).price;
    if(coins.qty+gain>999999)return;
    s.qty-=qty;
    if(!s.qty)this.bag.delete(stackId);
    coins.qty+=gain;this.bag.set('earned',coins);
    this.emit.emit('inventory',{stacks:this.inventory()});
    this.sendLedger();
  }
  maxHealth(level){return playerMaxHp(level)}
  nextLevel(level){return expToNextLevel(level)}
  speedFactor(now){return busy(this,now)?PLAYER.attackMoveFactor:1}
  cut(now){interrupt(this,now)}
  strike(me,msg,kind,now){
    simulate(this,me,msg,kind,now,SELF,SELF_ID,{
      start:(e,a)=>this.emit.emit('cast',[e,a]),
      contact:(e,a,hits)=>this.emit.emit('sweep',[e,a,hits])
    });
  }
  recover(dt,now){
    const p=this.player;
    if(!p.hp||p.hp===p.maxHp||now-this.lastHit<PLAYER.regenDelayMs)return;
    this.regen+=dt*p.maxHp*PLAYER.regenPerSecond;
    const whole=Math.floor(this.regen);this.regen-=whole;
    p.hp=Math.min(p.maxHp,p.hp+whole);
  }
  spawnMonster(id,now){
    const {slot,i,r,home}=homes.get(id),c=r.design.combat;
    this.monsters.set(id,{id,i,typeId:r.key,...home,mode:'idle',facing:home.x<SPAWN.x?0:Math.PI,
      maxHp:c.maxHp,hp:c.maxHp,shield:c.shield.max,maxShield:c.shield.max,
      element:elementKey(r.design.element),elementLabel:elementLabel(r.design.element),
      level:r.design.level,name:r.name,scale:r.design.visual.heightVsWarrior,bonus:c.shield.bonusPct,
      until:0,breakAt:0,hitAt:0,attackAt:0,deadAt:0,moving:false});
    this.brains.set(id,{home,c,guard:new Guard(c),next:0,roamAt:now+1600+slot*170,active:false});
  }
  damageMonster(m,damage,critical,owner,id,hitIndex){
    const b=this.brains.get(m.id),now=this.now();
    if(!b||this.monsters.get(m.id)!==m)return;
    b.returning=false;
    const h=b.guard.impact(owner+':'+id+':'+hitIndex,damage,now);
    if(!h)return;
    b.active=true;b.last=now;
    m.hp=h.hp;m.shield=h.shield;m.until=h.until;m.hitAt=now;
    if(h.broke){
      m.breakAt=now;m.attackAt=0;b.next=h.until;m.moving=false;m.mode='idle';
    }
    if(!h.hp){
      m.mode='dead';m.deadAt=now;m.moving=false;m.attackAt=0;
      this.giveExp(m.id,b.c.exp);
      this.kills[m.i]++;this.drop(m,now);this.sendLedger();
    }
    this.emit.emit('hit',{actionId:id,hitIndex,targetId:m.id,targetKind:'monster',
      damage:h.dealt+h.absorbed,critical,hpAfter:m.hp,killed:!m.hp,absorbed:h.absorbed,
      dealt:h.dealt,bonus:h.bonus,broke:h.broke});
  }
  think(m,now,dt){
    const b=this.brains.get(m.id),p=this.player,{home,c,guard}=b;
    m.moving=false;
    if(!m.hp){
      if(now-m.deadAt>=800){
        this.monsters.delete(m.id);this.brains.delete(m.id);
        this.respawns.push({id:m.id,at:m.deadAt+(c.respawnMs??8000)});
      }
      return;
    }
    if(guard.stunned(now))return;
    if(b.active&&(!p.hp||dist(m,p)>540||dist(home,m)>590||now-b.last>14000)){
      b.active=false;b.returning=true;m.attackAt=0;m.mode='wander';b.returnAt=now;
    }
    if(b.returning){
      walk(m,home,165,dt);
      if(dist(m,home)<5||now-b.returnAt>5000)this.spawnMonster(m.id,now);
      return;
    }
    if(!b.active){
      if(now>b.roamAt){
        const angle=Math.random()*Math.PI*2;
        b.to={x:home.x+Math.cos(angle)*35,y:home.y+Math.sin(angle)*28};
        b.roamAt=now+3200+Math.random()*1800;
      }
      if(b.to&&dist(m,b.to)>2)walk(m,b.to,c.chaseSpeed*.4,dt);
      m.mode=m.moving?'wander':'idle';return;
    }
    const range=reach[m.i],d=dist(m,p);
    if(m.attackAt){
      if(now<m.attackAt)return;
      m.attackAt=0;m.recoverAt=now;
      if(d<=range+20&&dist(p,b.aim)<72&&this.canAct(p,now)&&now>=p.dashUntil){
        const damage=Math.min(p.hp,c.basicDamage);
        p.hp-=damage;this.lastHit=now;this.regen=0;
        this.emit.emit('hit',{actionId:'counter-'+(++this.seq),hitIndex:0,targetId:SELF,
          targetKind:'player',damage,critical:false,hpAfter:p.hp,killed:p.hp===0});
        if(!p.hp){this.cut(now);this.knockDown(SELF,now)}
      }
      return;
    }
    m.mode='chase';
    if(now-(m.recoverAt||0)<230)return;
    if(d>range){walk(m,p,c.chaseSpeed,dt);return}
    m.facing=Math.atan2(p.y-m.y,p.x-m.x);
    if(now>=b.next){
      m.windupAt=now;m.attackAt=now+c.windupMs;b.next=now+c.attackPeriodMs;
      b.aim={x:p.x,y:p.y};
    }
  }
}
