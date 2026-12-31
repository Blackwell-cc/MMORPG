// Reuse the validated lock, payment, bar and attack envelope on this isolated server.
export function sub(s,a,b){
  if(s.split(a).length!==2)throw Error('Review trial adapter: '+a)
  return s.replace(a,()=>b)
}
export const archer=process.argv.includes('--archer')
export const elementProfile=s=>sub(s,'"archer.pierce": "wind"','"archer.pierce": "wind", "archer.drakeFang": "wind", "archer.drakeSky": "wind", "archer.drakeFlare": "fire", "archer.drakeCataclysm": "fire", "archer.drakeVine": "plant", "archer.drakeRoots": "plant"')
// Local server only. Movement uses the strongest live slow, reset on respawn.
export function vineMonster(s){
  s=sub(s,'private frostSpeed(now:number) {',`private vineUntil=0;
  private vinePct=0;
  vineSlow(until:number,pct:number){this.vineUntil=until;this.vinePct=pct}
  private frostSpeed(now:number) {`)
  s=sub(s,'return now<this.mageChillUntil ? .65 : now<this.lanceChillUntil ? .7 : 1;',
    'return Math.min(now<this.vineUntil ? 1-this.vinePct/100 : 1,now<this.mageChillUntil ? .65 : now<this.lanceChillUntil ? .7 : 1);')
  return sub(s,'this.mageChillUntil = this.lanceChillUntil = 0;', 'this.vineUntil = this.mageChillUntil = this.lanceChillUntil = 0;')
}
export function profile(s){
  s=s.replaceAll('\r\n','\n')
  s=sub(s,'id: "archer.pierce"','id: "archer.drakeFang"')
  for(const passive of ['sight','mark','quiver']){
    const head=s.split('id:"archer.'+passive+'"')[1].split('startRank:0')[0]
    if(head.length>125)throw Error('Review Archer prerequisite '+passive)
    s=sub(s,head+'startRank:0',head+'startRank:5')
  }
  s=sub(s,'id:"archer.burst", codexId:"burst", name:"เพลิงส่งท้าย"','id:"archer.drakeSeal", codexId:"burst", name:"ปลดผนึกมังกร"')
  s=sub(s,'startRank:0, maxRank:burstSeconds.length','startRank:5, maxRank:burstSeconds.length')
  s=sub(s,'mpCost:8, inGame:true,\n} as const satisfies SkillDef;\nexport const burstDurationMs','mpCost:35, inGame:true,\n} as const satisfies SkillDef;\nexport const burstDurationMs')
  s=sub(s,'cooldownMs:16_000, basicBonusPct','cooldownMs:30_000, basicBonusPct')
  // Disposable trial build: pre-learn the prerequisites from G5.135.
  s=sub(s,'startRank:0, maxRank:5, needs:{skillId:VOLLEY.id,rank:SKILL_STEP_RANK}', 'startRank:5, maxRank:5, needs:{skillId:VOLLEY.id,rank:SKILL_STEP_RANK}')
  for(const [a,b] of [
    ['startRank: 0, maxRank: 10, needs: null, mpCost: 6','startRank: 5, maxRank: 10, needs: null, mpCost: 6'],
    ['startRank:0, maxRank:5, needs:{skillId:SEED.id,rank:SKILL_STEP_RANK}, mpCost:0','startRank:5, maxRank:5, needs:{skillId:SEED.id,rank:SKILL_STEP_RANK}, mpCost:0'],
    ['id:"archer.roots", codexId:"roots", name:"รากโอบกาย"','id:"archer.drakeRoots", codexId:"roots", name:"พันธนาการมังกรบรรพกาล"'],
    ['startRank:0, maxRank:5, needs:{skillId:THORNS.id','startRank:5, maxRank:5, needs:{skillId:THORNS.id'],
    ['mpCost:8, inGame:true,\n} as const satisfies SkillDef;\nexport const ROOT_GUARD','mpCost:40, inGame:true,\n} as const satisfies SkillDef;\nexport const ROOT_GUARD'],
    ['radius:220, targets:4, holdMs:1500, shieldMs:4000, cooldownMs:10000','radius:370, targets:10, holdMs:2500, shieldMs:5000, cooldownMs:15000'],
    ['rank>0 ? 2+2*Math.min(rank,ROOTS.maxRank)','rank>0 ? 6+2*Math.min(rank,ROOTS.maxRank)'],
    ['id:"archer.thorns", codexId:"thorns", name:"หนามบานสะพรั่ง"','id:"archer.drakeVine", codexId:"thorns", name:"ศรเถาวัลย์ล่าเหยื่อ"'],
    ['startRank:0, maxRank:10, needs:{skillId:SEED.id,rank:SKILL_STEP_RANK}, mpCost:10','startRank:10, maxRank:10, needs:null, mpCost:20'],
    ['name:THORNS.name, cooldownMs:1200','name:THORNS.name, cooldownMs:3000, durationMs:845, beats:[{...ARCHER_BASIC.beats[0],atMs:540}]'],
    ['THORN_BLOOM = {radius:190, targets:4}', 'THORN_BLOOM = {radius:310, targets:6}'],
    ['id:"archer.rain", codexId:"rain", name:"ฝนศรสีชาด"','id:"archer.drakeCataclysm", codexId:"rain", name:"มังกรถล่มพิภพ"'],
    ['startRank:0, maxRank:10, needs:{skillId:BRAND.id,rank:SKILL_STEP_RANK}, mpCost:10','startRank:5, maxRank:5, needs:{skillId:BRAND.id,rank:5}, mpCost:43'],
    ['name:RAIN.name, cooldownMs:1200','name:RAIN.name, durationMs:1100, cooldownMs:14000, beats:[{...ARCHER_BASIC.beats[0],atMs:780}]'],
    ['radius:180, targets:4, flightMs:440, intervalMs:380, waves:3','radius:285, targets:10, flightMs:640, intervalMs:460, waves:4'],
    ['id:"archer.brand", codexId:"brand", name:"ศรตีตรา"','id:"archer.drakeFlare", codexId:"brand", name:"ศรเพลิงปะทุ"'],
    ['startRank:0, maxRank:10, needs:null, mpCost:10, inGame:true','startRank:10, maxRank:10, needs:null, mpCost:21, inGame:true'],
    ['startRank:0, maxRank:5, needs:{skillId:BRAND.id,rank:SKILL_STEP_RANK}, mpCost:0','startRank:5, maxRank:5, needs:{skillId:BRAND.id,rank:SKILL_STEP_RANK}, mpCost:0'],
    ['name:BRAND.name, durationMs:600, cooldownMs:2000,\n  beats:[{...ARCHER_BASIC.beats[0],atMs:305}]','name:BRAND.name, durationMs:815, cooldownMs:2000,\n  beats:[{...ARCHER_BASIC.beats[0],atMs:510}]'],
    ['name: "ศรผ่าแนว"', 'name: "ศรเขี้ยวมังกร"'],
    ['startRank: 0, maxRank: 10, needs: {skillId: VOLLEY.id, rank: SKILL_STEP_RANK}, mpCost: 10','startRank: 5, maxRank: 10, needs: {skillId: VOLLEY.id, rank: SKILL_STEP_RANK}, mpCost: 13'],
    ['id:"archer.tempest", codexId:"tempest", name:"ศรพายุเวหา"', 'id:"archer.drakeSky", codexId:"tempest", name:"ศรมังกรผ่าเวหา"'],
    ['startRank:0, maxRank:5, needs:{skillId:PIERCE.id','startRank:5, maxRank:5, needs:{skillId:PIERCE.id'],
    ['mpCost:18, inGame:true,\n} as const satisfies SkillDef;\nexport const ARCHER_TEMPEST', 'mpCost:38, inGame:true,\n} as const satisfies SkillDef;\nexport const ARCHER_TEMPEST'],
    ['name:TEMPEST.name, cooldownMs:8000','name:TEMPEST.name, durationMs:1080, cooldownMs:10000, beats:[{...BASE_WIND_SHOT.beats[0],atMs:765,reach:940}]'],
    ['export const ARCHER_PIERCE = {','const BASE_WIND_SHOT = {'],
    ['...ARCHER_PIERCE, moveId:TEMPEST.id','...BASE_WIND_SHOT, moveId:TEMPEST.id'],
    ['export const PIERCE_PATH =',`export const ARCHER_PIERCE = {
      ...BASE_WIND_SHOT, durationMs:845, cooldownMs:1500,
      beats:[{...BASE_WIND_SHOT.beats[0],atMs:550}]
    } as const satisfies MoveDef;
    export const PIERCE_PATH =`],
    ['speed: 1770, halfWidth: 72, nose: 32, targets: 4','speed: 1310, halfWidth: 48, nose: 32, targets: 7'],
    ['130 + 14 * Math.max','165 + 15 * Math.max']
  ])s=sub(s,a,b)
  return s
}
export function room(s){
  s=rootRoom(s)
  // Archer I Dew is the trial prerequisite only. Do not count its separate proc.
  s=sub(s,'if (seed || thorns) cast.dewEvery = dewInterval(this.skillRank(rt,DEW.id));',
    'if (thorns) cast.scaleRank=Fang.scaleRank(this.skillRank(rt,THORNS.id),this.skillRank(rt,DEW.id),rt.drakeScales);')

  s=sub(s,'h.thornRank ? THORN_BLOOM :','h.thornRank ? {...THORN_BLOOM,targets:Fang.vineStats(h.thornRank).targets} :')
  s=sub(s,'thornPercent(h.thornRank,h.thornOrigin.combo)','Fang.vineStats(h.thornRank).damage')
  s=sub(s,'const pod = h.thornRank ? rt.seeds.get(lock.id) : undefined;', '')
  s=sub(s,'const combo = !!pod && pod.spawn === lock.spawnSeq && pod.until > this.now;', 'const combo = false;')
  s=sub(s,'if (h.hitIndex===0 && h.thornOrigin.combo) rt.seeds.delete(m.id);','')
  s=sub(s,'if (h.thornOrigin && hit.damage>0) {',`if (h.thornOrigin && hit.damage>0 && !group && !immune && !hit.dodged && hit.targetKind!=="player") {
      const bind=killed ? {tx:s.x,ty:s.y,toX:s.x,toY:s.y,pulled:0,slow:0} :
        Fang.bindVine(m,h.thornOrigin,this.cfg.collision,this.now,h.thornRank)
      if(!this.duels.get(rt)){
        const gain=Fang.collectScales(rt,h.cast,m.id,h.thornOrigin,this.now,h.cast.scaleRank,
          (player,amount)=>this.restoreMp(player,amount))
        if(gain)hit.drakeScales=gain
      }
      if(!killed)hit.drakeFang=Fang.mark(rt,m,this.now)
      hit.drakeVine={...h.thornOrigin,...bind,owner:rt.sessionId,at:this.now}
      if(bind.pulled)hit.knockback={toX:bind.toX,toY:bind.toY,endsAt:this.now+335}`)
  s=sub(s,'hit.thorns={...h.thornOrigin,tx:s.x,ty:s.y,casterId:rt.sessionId};','hit.thorns={...h.thornOrigin,tx:s.x,ty:s.y,casterId:rt.sessionId,vine:true};')

  s=sub(s,'ARCHER_BASIC, ARCHER_PIERCE, PIERCE, PIERCE_PATH','ARCHER_BASIC, ARCHER_PIERCE, PIERCE, PIERCE_PATH, SHAFT')
  s=sub(s,'override messages = guardArrivalMessages({',`override messages = guardArrivalMessages({
    drakeScales:(client:Client,value:unknown)=>{
      const rt=this.runtimes.get(client.sessionId)
      if(!rt?.state.archerTrial || !Fang.trialRank(value))return
      rt.drakeScales=Fang.scaleRank(this.skillRank(rt,THORNS.id),this.skillRank(rt,DEW.id),value)
      client.send("drakeScales",rt.drakeScales)
    },
    drakePracticeHp:(client:Client)=>{
      const rt=this.runtimes.get(client.sessionId)
      if(!rt?.state.archerTrial || !rt.state.hp || this.duels.get(rt))return
      // Explicit local test control, never heals, revives or writes another player.
      rt.state.hp=Math.min(rt.state.hp,Math.ceil(.7*rt.state.maxHp))
    },
    drakeBlood:(client:Client,value:unknown)=>{
      const rt=this.runtimes.get(client.sessionId)
      if(!rt?.state.archerTrial || !Fang.trialRank(value))return
      rt.drakeBlood=Fang.bloodRank(this.skillRank(rt,BRAND.id),this.skillRank(rt,EMBER.id),value)
      client.send("drakeBlood",rt.drakeBlood)
    },
    drakeRank:(client:Client,value:unknown)=>{
      const rt=this.runtimes.get(client.sessionId)
      if(!rt?.state.archerTrial || !Fang.trialRank(value))return
      if(this.skillRank(rt,WING.id)<5 || this.skillRank(rt,PIERCE.id)<5)return
      rt.drakeRank=value
      client.send("drakeRank",value)
    },`)
  s=sub(s,'private spreadArrow(rt:PlayerRuntime, lock:MonsterBrain, h:PendingHit) {',`
  private erupt(rt,h,flare,phase){
    const {origin,stats}=flare
    Fang.eruption(flare,phase,this.targets(rt).values(),
      m=>!m.shieldedFrom(rt.state)&&lineOfSight(this.cfg.sight,origin,m.state),
      (m,hitIndex,pct)=>this.hitMonster(rt,m,{
        ...h,hitIndex,targetId:m.id,flare,phase,fireOrigin:origin,
        // Ember can only spend a brand that predates this shot.
        emberPct:phase===1?h.emberPct:0,baseDamage:ARCHER_BASIC.beats[0].damage*pct/100
      }))
    if(phase===1)this.pendingHits.push({...h,flare,at:flare.at+stats.delay})
    else this.finishArrowBeat(rt,h)
  }
  private spreadArrow(rt:PlayerRuntime, lock:MonsterBrain, h:PendingHit) {
    if(h.move.moveId===BRAND.id)return this.erupt(rt,h,Fang.ignite(lock,h.fireRank,this.now),1)
  `)
  s=sub(s,'if (h.mage541) return this.resolveMage541(rt,h,h.mage541);',`if(h.flare){
      if(!p.archerTrial || p.disconnected || this.exits.isFrozen(rt.playerId,this.now))return
      return this.erupt(rt,{...h,at:this.now},h.flare,2)
    }
    if (h.mage541) return this.resolveMage541(rt,h,h.mage541);`)
  s=sub(s,'if (h.fireOrigin && hit.damage>0) {',`if(h.flare){
      hit.drakeFlare={owner:rt.sessionId,phase:h.phase,...h.flare.origin,radius:h.flare.stats.radius,delay:h.flare.stats.delay,at:this.now}
      if(hit.damage>0 && !group && !immune && !killed && !hit.dodged){
        const stamp=Fang.flareFracture(h.flare,rt,m,this.now)
        if(stamp)hit.drakeFang=stamp
      }
    }
    if (h.fireOrigin && hit.damage>0) {`)
  s=sub(s,'// Instant buffs have independent clocks',`if(rt.state.archerTrial && msg.kind==="skill" && msg.skillId===RAIN.id &&
      Fang.bloodRank(this.skillRank(rt,BRAND.id),this.skillRank(rt,EMBER.id),rt.drakeBlood)<5)
      return this.reject(client,msg.requestId,"not-learned");
    if(rt.state.archerTrial && msg.kind==="skill" && msg.skillId===TEMPEST.id &&
      ((rt.drakeRank??5)<5 || this.skillRank(rt,PIERCE.id)<5 || this.skillRank(rt,WING.id)<5))
      return this.reject(client,msg.requestId,"not-learned");
    // Instant buffs have independent clocks`)
  s=sub(s,'...(pierce ? { baseDamage: pierceDamage(rank) }', '...(tempest ? {skyRank:rank,drakeRank:rt.drakeRank??5} : pierce ? { baseDamage: pierceDamage(rank) }')
  s=sub(s,'if (h.move.moveId === TEMPEST.id || h.move.moveId === RAIN.id)', 'if (h.move.moveId === RAIN.id)')
  // Reuse the server's locked landing point, visibility checks and spawn list.
  // Read fractures separately for each victim at impact, including changes during flight.
  s=sub(s,'const area = rain ? FIRE_RAIN : STORM;',
    'const area = rain ? {...FIRE_RAIN,targets:Fang.cataclysmStats(h.fireRank).targets} : STORM;')
  s=sub(s,'if (m && m.spawnSeq === spawn && inside(m)) this.hitMonster(rt,m,{...h,targetId:id});',`
      if (!m || m.spawnSeq!==spawn || !inside(m)) continue;
      if(rain){
        const beat=Fang.cataclysmBeat(h.fireRank,h.hitIndex,Fang.stacks(rt,m,this.now))
        this.hitMonster(rt,m,{...h,targetId:id,cataclysm:beat,baseDamage:ARCHER_BASIC.beats[0].damage*beat.percent/100})
      }else this.hitMonster(rt,m,{...h,targetId:id});
    `)
  s=sub(s,'let damage = h.move.moveId === RAIN.id && h.fireRank',
    'let damage = !h.cataclysm && h.move.moveId === RAIN.id && h.fireRank')
  s=sub(s,'if (emberPct && hit.damage>0)',`if(h.cataclysm){
      const broken=h.cataclysm.burst && hit.damage>0 && !immune && !hit.dodged && Fang.shatter(rt,m,this.now)
      hit.drakeCataclysm={owner:rt.sessionId,wave:h.hitIndex+1,at:this.now,
        burst:broken?h.cataclysm.burst:0,x:s.x,y:s.y}
    }
    if (emberPct && hit.damage>0)`)
  s=sub(s,'h.targetId && h.move.moveId === PIERCE.id) {',`h.targetId && (h.move.moveId === PIERCE.id || h.skyRank)) {
      const skyPath=h.skyRank?{...PIERCE_PATH,shaft:SHAFT,reach:h.beat.reach,halfWidth:110,nose:45,targets:Fang.skyStats(h.skyRank).targets}:undefined`)
  s=sub(s,'h.pierce = firePierce(p,lock.state,this.cfg.sight,h.at,archerRangeFactor(p,this.now));',`h.pierce = firePierce(p,lock.state,this.cfg.sight,h.at,archerRangeFactor(p,this.now),skyPath);
        if(skyPath)h.pierce.ray.sky=skyPath.targets;`)
  s=sub(s,'{ baseDamage: pierceDamage(rank) }',
    '{ fangLevel:rank, drakeRank:this.skillRank(rt,WING.id)>=5 && rank>=5 ? rt.drakeRank??5 : 0, baseDamage:pierceDamage(rank) }')
  // The trial equips Archer directly without a job change on the saved character.
  s=sub(s,'attackElementOf({ jobId: rt.growth.jobId, moveId: h.move.moveId',
    'attackElementOf({ jobId: rt.state.archerTrial && (h.fireRank || h.thornRank || h.roots) ? "archer" : rt.growth.jobId, moveId: h.move.moveId')
  s=sub(s,'const shieldDef = immune ? undefined :',`
    const through=h.through && !immune && !(m instanceof DuelTarget) ? h.through : undefined
    const bloodEligible=rt.state.archerTrial && attackElement==="fire" && !group && !immune &&
      !hit.dodged && damage>0 && !(m instanceof DuelTarget)
    const bloodRank=bloodEligible
      ? Fang.bloodRank(this.skillRank(rt,BRAND.id),this.skillRank(rt,EMBER.id),rt.drakeBlood)
      : 0
    const bloodPct=bloodRank ? Fang.bloodPercent(bloodRank,attackElement,rt.brands.get(m.id),m.spawnSeq,this.now) : 0
    // Both figures use this hit's exact roll, armour, element and fractures.
    const ordinary=damage
    let without=Math.min(ordinary,s.hp)
    if(through || bloodPct)damage=Fang.adjusted(ordinary,through?.pct ?? bloodPct)
    const shieldDef = immune ? undefined :`)
  s=sub(s,'const shieldDamage = m.absorbShell(',`
      if(through || bloodPct){
        const baseline=applyShieldHit({hp:s.hp,shield:s.shield,stunUntil:s.stunUntil},shieldDef,
          Object.create(m).absorbShell(guard<1?Math.round(ordinary*guard):ordinary),h.at,Math.max(0,guard-1)+extra/Math.max(1,ordinary),
          m instanceof OakBrain ? 65 : this.cfg.shieldSplitPct)
        without=baseline.absorbed+baseline.dealt
      }
      const shieldDamage = m.absorbShell(`)
  s=sub(s,'if (emberPct && hit.damage>0)',`if(through && hit.damage>0)hit.drakePierce={...through,owner:rt.sessionId,without}
    if(bloodPct && hit.damage>0){
      hit.drakeBlood={owner:rt.sessionId,pct:bloodPct,without,x:s.x,y:s.y}
    }
    if(h.skyRank && through && !group && hit.damage>0 && !hit.dodged){
      const burst=h.skyBonus && Fang.shatter(rt,m,this.now) ? h.skyBonus : 0
      hit.drakeSky={owner:rt.sessionId,burst,x:s.x,y:s.y}
    }
    if (emberPct && hit.damage>0)`)
  const a=s.indexOf('for (const {m} of pierceContacts(flight')
  const b=s.indexOf('this.finishArrowBeat(rt,h);',a)
  if(a<0||b<0||b-a>500)throw Error('Review pierce sweep')
  s=s.slice(0,a)+`const targets=this.targets(rt), level=h.fangLevel
      const direct=pierceContacts(flight,this.now,targets.values(),this.cfg.sight,skyPath)
      if(skyPath)Fang.sweep(rt,flight,direct,h.skyRank,h.drakeRank,this.now,
        (m,hitIndex,pct,skyBonus,through)=>this.hitMonster(rt,m,{...h,hitIndex,targetId:m.id,skyBonus,through,baseDamage:ARCHER_BASIC.beats[0].damage*pct/100}))
      else Fang.fan(flight,direct,[...targets.values()],level,(a,b)=>lineOfSight(this.cfg.sight,a,b),
        (m,hitIndex,pct,wing)=>this.hitMonster(rt,m,{...h,hitIndex,targetId:m.id,wing,through:wing?undefined:Fang.penetration(flight,h.drakeRank),baseDamage:ARCHER_BASIC.beats[0].damage*pct/100}))
      `+s.slice(b)
  for(const [from,to] of [
    ['this.runtimes.set(rt.sessionId, rt);',`if(!this.runtimes.size && rt.state.archerTrial){
      for(let i=1;i<=7;i++){
        const dummy=this.monsterBrains.get("slime-"+i)
        if(dummy?.def.maxHp===1250){dummy.spawnSeq++;dummy.reset(this)}
      }
    }
    this.runtimes.set(rt.sessionId, rt);`],
    ['SLIME_LEAF, home, this, giveUp, stream','i<7 ? {...SLIME_LEAF,maxHp:1250,chaseSpeed:25,idleMaxMs:3600000,idleMinMs:3600000} : SLIME_LEAF, home, this, giveUp, stream'],
    ['flight.pierced.size < PIERCE_PATH.targets','flight.pierced.size < (skyPath?.targets??Fang.stats(level).limit)'],
    ['return novice ? novice.mpCost : skillMpCost(moveId);','if(rt.state.archerTrial && moveId===ROOTS.id)return Fang.rootStats(this.skillRank(rt,moveId)).mp; if(rt.state.archerTrial && moveId===THORNS.id)return Fang.vineStats(this.skillRank(rt,moveId)).mp; if(rt.state.archerTrial && moveId===PIERCE.id)return Fang.stats(this.skillRank(rt,moveId)).mp; return novice ? novice.mpCost : skillMpCost(moveId);'],
    ['Math.round(basePower * factor *','Math.round(basePower * (1+.04*Fang.stacks(rt,m,this.now)) * factor *'],
    ['if (emberPct && hit.damage>0)',`if (h.fangLevel && hit.damage>0 && !group && !killed && !immune && !hit.dodged) {
      hit.drakeFang={...Fang.mark(rt,m,this.now),wing:h.wing,level:h.fangLevel}
    }
    if (emberPct && hit.damage>0)`]
  ])s=sub(s,from,to)
  s=sharedRoom(s)
  return 'import * as Fang from '+JSON.stringify(new URL('./rules.mjs',import.meta.url).href)+';\n'+s
}

// The isolated room reuses the existing shield and cooldown replication.
export function rootRoom(s){
  s=sub(s,'const roots = msg.skillId === ROOTS.id;',`const roots = msg.skillId === ROOTS.id;
      let grove
      if(roots){
        if(Fang.scaleRank(this.skillRank(rt,THORNS.id),this.skillRank(rt,DEW.id),rt.drakeScales)<5)
          return this.reject(client,msg.requestId,"not-learned")
        if(this.duels.get(rt))return this.reject(client,msg.requestId,"busy")
        grove=Fang.rootGroup(this.targets(rt).values(),p,msg.targetId,
          ARCHER_BASIC.beats[0].reach*archerRangeFactor(p,this.now),ROOT_GUARD.radius,
          Fang.rootStats(rank).targets,(a,b)=>lineOfSight(this.cfg.sight,a,b))
        if(!grove)return this.reject(client,msg.requestId,"mage-no-target")
      }`)
  s=sub(s,'this.castRoots(rt,rank);','this.castRoots(rt,rank,grove);')
  const begin=s.indexOf('  private castRoots('),end=s.indexOf('  private applyDew(',begin)
  if(begin<0||end-begin>1500||end<begin)throw Error('Review castRoots')
  s=sub(s,s.slice(begin,end),`  private castRoots(rt,rank,grove){
    const p=rt.state,stats=Fang.rootStats(rank)
    p.rootShield=Math.ceil(p.maxHp*stats.shield/100)
    p.rootShieldUntil=this.now+ROOT_GUARD.shieldMs
    p.rootsReadyAt=this.now+ROOT_GUARD.cooldownMs
    const actionId=this.newActionId(),cast=new CastProgress(0)
    const move={...ARCHER_BASIC,moveId:ROOTS.id,name:ROOTS.name}
    const roots={...grove,stats,started:this.now,shield:p.rootShield}
    for(let hitIndex=0;hitIndex<4;hitIndex++){
      this.pendingHits.push({sessionId:rt.sessionId,actionId,cast,move,beat:move.beats[0],
        angle:p.facing,roots,hitIndex,at:this.now+hitIndex*650})
    }
  }

  private resolveRoots(rt,h){
    const {origin,stats,targets}=h.roots
    const pool=this.targets(rt)
    for(const {id,spawn} of targets){
      const m=pool.get(id)
      const pulse=Fang.rootBeat(rt,m,spawn,this.now,h.hitIndex,stats)
      if(!pulse||distance(origin,m.state)>ROOT_GUARD.radius||!lineOfSight(this.cfg.sight,origin,m.state))continue
      this.hitMonster(rt,m,{...h,targetId:id,pulse,baseDamage:h.beat.damage*pulse.pct/100})
    }
  }

`)
  s=sub(s,'if (h.mage541) return this.resolveMage541(rt,h,h.mage541);',`if(h.roots){
      if(duel||!p.archerTrial||p.disconnected||this.exits.isFrozen(rt.playerId,this.now))return
      return this.resolveRoots(rt,h)
    }
    if (h.mage541) return this.resolveMage541(rt,h,h.mage541);`)
  s=sub(s,'if (hit.damage > 0 && !group && h.cast.dewEvery',`if(h.roots){
      const {origin,stats,shield,started}=h.roots
      const landed=hit.damage>0&&!immune&&!hit.dodged
      if(landed&&!killed&&!m.def.boss&&h.hitIndex===0)m.root(this.now+stats.hold)
      const broken=landed&&h.pulse.burst&&Fang.shatter(rt,m,this.now)
      hit.drakeRoots={owner:rt.sessionId,...origin,started,at:this.now,wave:h.hitIndex+1,shield,
        tx:s.x,ty:s.y,hold:landed&&!m.def.boss&&!killed?stats.hold:0,burst:broken?h.pulse.burst:0}
      if(landed){
        const gain=Fang.collectScales(rt,h.cast,m.id,origin,this.now,5,
          (player,amount)=>this.restoreMp(player,amount))
        if(gain)hit.drakeScales=gain
      }
    }
    if (hit.damage > 0 && !group && h.cast.dewEvery`)
  return s
}

function sharedRoom(s){
  s=sub(s,'override messages = guardArrivalMessages({',`override messages = guardArrivalMessages({
    drakeLegacy:(client:Client,msg)=>{
      const rt=this.runtimes.get(client.sessionId)
      if(!rt?.state.archerTrial || !["eye","pierce"].includes(msg?.key) || !Fang.trialRank(msg.rank))return
      if(msg.key==="pierce" && this.sharedRanks(rt).eye<5)return
      rt.drakeLegacy={...rt.drakeLegacy,[msg.key]:msg.rank}
      const ranks=this.sharedRanks(rt)
      if(!ranks.pierce)rt.scaleBreak=0
      client.send("drakeLegacy",ranks)
    },`)
  s=sub(s,'  private castRoots(',`  private sharedRanks(rt){
    const rank=skill=>this.skillRank(rt,skill.id)
    return Fang.sharedRanks(rt.drakeLegacy,[this.skillRank(rt,"archer.sight"),rank(MARK),rank(PULSE)],
      [rank(PIERCE),rank(BRAND),rank(THORNS)],
      [rt.drakeRank??5,Fang.bloodRank(rank(BRAND),rank(EMBER),rt.drakeBlood),
       Fang.scaleRank(rank(THORNS),rank(DEW),rt.drakeScales)])
  }
  private castRoots(`)
  s=sub(s,'const fire = msg.skillId === BURST.id;',`const fire = msg.skillId === BURST.id;
      if(fire&&(!this.sharedRanks(rt).seal||this.duels.get(rt)))return this.reject(client,msg.requestId,"not-learned");`)
  s=sub(s,'p.burstRank = rank;', 'rt.drakeSeal=Fang.unseal(rank,this.now);')
  s=sub(s,'p.burstUntil = this.now + burstDurationMs(rank);','client.send("drakeSeal",rt.drakeSeal);')
  s=sub(s,'rt.state.burstReadyAt = rt.state.burstUntil', 'rt.drakeSeal=undefined;rt.scaleBreak=0;rt.state.burstReadyAt = rt.state.burstUntil')
  s=sub(s,'const speed = attackRate(speedStats) * stepFactor(p,this.now);',
    'const speed = attackRate(speedStats) * stepFactor(p,this.now) * (msg.kind==="basic"?1+(Fang.unsealed(rt,this.now)?.speed??0)/100:1);')
  // Locked arrows cannot miss in this field. Accuracy increases cross-track tolerance
  // for both swept arrows, without changing flight distance or wall checks.
  s=sub(s,'const direct=pierceContacts(flight,this.now,targets.values(),this.cfg.sight,skyPath)',`
      const path=skyPath??{...PIERCE_PATH,shaft:SHAFT,reach:h.beat.reach}
      const direct=pierceContacts(flight,this.now,targets.values(),this.cfg.sight,
        {...path,halfWidth:path.halfWidth*(1+this.sharedRanks(rt).eye*.02)})`)
  s=sub(s,'const basePower = (h.baseDamage',`const shared=rt.state.archerTrial && !(m instanceof DuelTarget) ? this.sharedRanks(rt) : {eye:0,pierce:0}
    const legacy=Fang.legacyStats(rt,m,this.now,shared)
    const basePower = (h.baseDamage`)
  s=sub(s,'attackFactor: power,','attackFactor: power*legacy.atk,')
  s=sub(s,'criticalChance: (rt.growth.noviceProfile','criticalChance: legacy.crit+(rt.growth.noviceProfile')
  s=sub(s,'criticalMultiplier: rt.growth.noviceProfile','criticalMultiplier: legacy.critPower+(rt.growth.noviceProfile')
  s=sub(s,'/ 100 : WARRIOR_COMBAT.criticalMultiplier,','/ 100 : WARRIOR_COMBAT.criticalMultiplier),')
  s=sub(s,'m.spawnSeq,power * arrowScale','m.spawnSeq,power * legacy.atk * arrowScale')
  s=sub(s,'(rt.growth.noviceProfile || m instanceof OakBrain) && damage > 0','(rt.growth.noviceProfile || m instanceof OakBrain || legacy.pen) && damage > 0')
  s=sub(s,'monsterArmorFactor(m.def.level ?? 1, pen,','monsterArmorFactor(m.def.level ?? 1, pen+legacy.pen,')
  s=sub(s,'if (emberPct && hit.damage>0)',`if(rt.state.archerTrial&&!immune&&!group&&!(m instanceof DuelTarget))
      Fang.legacyHit(rt,m,this.now,hit,h.cast,h.move.moveId===ARCHER_BASIC.moveId,shared.pierce,legacy.critPower)
    if (emberPct && hit.damage>0)`)
  return s
}
