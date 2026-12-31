// Isolated loader. Keep the Warrior edge slot and original trial launchers intact.
export function skills(s,sub){
 s=sub(s,'"warrior.edge": { basePct: 30, stepPct: 5 }','"warrior.edge": { basePct: 30, stepPct: 10 }')
 return sub(s,'edge: ["พลังสายฟ้าจากคมดาบ", 30, 5, "%"]','edge: ["สายฟ้าต่อเป้าหมาย", 30, 10, "% ATK"]')
}
export function growth(s,sub){
 return sub(s,'name: "คมสายฟ้า", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.skill1", rank: SKILL_STEP_RANK }',
 'name: "คมอัสนี", kind: "passive", startRank: 1, maxRank: 5, needs: { skillId: "warrior.skill1", rank: 3 }')
}
export function room(s,sub){
 const edit=(a,b)=>s=sub(s,a,b)
 edit('push: beat.push / speed, targetId: target.id','push: beat.push / speed, comboStep:index, targetId: target.id')
 edit('const attackElement = h.move.moveId===Fang.id?', 'const attackElement = h.bolt?"lightning":h.move.moveId===Fang.id?')
 // Commit when damage and immunity are final, before publishing the hit.
 edit('hit.killed = killed; if(!immune)',`const boltRank=basic&&!immune?this.skillRank(rt,Bolt.boltId):0
    const ignite=Bolt.procs(boltRank,h,hit)
    if(ignite)hit.bolt=Bolt.marker(rt.sessionId,m,m,0)
    if(h.bolt&&!immune&&hit.damage>0)hit.bolt=h.bolt
    hit.killed = killed; if(!immune)`)
 const old=s.match(/const edge = basic && hit.damage \? this.skillRank\(rt, "warrior.edge"\) : 0;[\s\S]*?\n    \}/)?.[0]
 if(!old)throw Error('Check field edge trigger')
 edit(old,`if(ignite){
     const links=Bolt.chain(m,this.targets(rt).values(),(a,b)=>
       !b.shieldedFrom(rt.state)&&lineOfSight(this.cfg.sight,a.state,b.state))
     for(const {from,to,hop} of links){
      const bolt=Bolt.marker(rt.sessionId,from,to,hop)
      this.hitMonster(rt,to,{...h,bolt,hitIndex:hop,targetId:to.id,push:0,
        beat:{...h.beat,push:0},baseDamage:warriorSkillDamage(Bolt.boltId,boltRank)})
     }
    }`)
 return 'import * as Bolt from "'+new URL('./bolt.mjs',import.meta.url).href+'";\n'+s
}
export function client(s,id,sub){
 const edit=(a,b)=>s=sub(s,a,b)
 if(id.endsWith('/shared/src/data/warrior-bonuses.ts')){
  s=s.replace(/^  edge: \[.*$/m,'  edge: ["สายฟ้าชิ่ง 70% ATK ต่อตัว"],')
 }else if(id.endsWith('/art/ui/v109-art.ts')){
  edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.edge")return window.boltIcon;const novice = NOVICE_ICONS[id];')
 }else if(id.endsWith('/ui/skill-window.ts')){
  edit('private selected = "warrior.valor";','private selected = "warrior.edge";')
  const desc='"สับคู่ครั้งที่ 3 โดนเป้า สายฟ้าชิ่งใส่มอนใกล้กันสูงสุด 3 ตัว"'
  s=s.replace(/^      case "warrior.edge": return .*$/m,'      case "warrior.edge": return '+desc+';')
  s=s.replace(/^  "warrior.edge": .*$/m,'  "warrior.edge": '+desc+',')
 }else if(id.endsWith('/scenes/FieldScene.ts')){
  edit('import { ClickAttack, fingerGrow,','import { CLICK_ATTACK, ClickAttack, fingerGrow,')
  edit('range === undefined ? CLICK_STOP.monster : 60','range === undefined ? Math.min(CLICK_STOP.monster,CLICK_ATTACK.meleeNear-6) : 60')
  edit('targetId: e.targetId,\n      killed: e.killed,','targetId: e.targetId,boltSide:!!e.bolt?.hop,\n      killed: e.killed,')
  edit('Fang.begin(e,l.sessionId);','Fang.begin(e,l.sessionId);Fang.countBolt(e,l.sessionId);')
  edit('Fang.contact(e,l.sessionId,this.serverNow);','Fang.contact(e,l.sessionId,this.serverNow);Fang.confirmBolt(e,l.sessionId);')
 }else if(id.endsWith('/art/world/world.ts')){
  edit('const groupFang=attacker?.isSelf &&','const groupFang=attacker?.isSelf && (spec.boltSide||')
  edit('spec.moveId===Fang.wheelId); m?.serverHit','spec.moveId===Fang.wheelId)); m?.serverHit')
  edit('const inCut=m=>','const inCut=m=>Fang.boltNear(m)||(')
  edit('Math.hypot(m.x-local.x,m.y-local.y)<320','Math.hypot(m.x-local.x,m.y-local.y)<320)')
  edit('const lowered = new Set<SlimeView>();',`if(Fang.drawBolts(ctx,this.monsters,rigCalm,displaySettings.on("damageNumbers"))){
       if(!rigCalm){this.shakeAt=now;this.shakeStrength=11}
       if(soundSettings.audible)Fang.thunder(this.mixer?.combat)
     }
     const lowered = new Set<SlimeView>();`)
 }
 return s
}
