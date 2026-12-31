import {wrathMove} from './wrath.mjs'
export function skills(s,sub){
 const original=s.match(/export const WARRIOR_CLEAVE: MoveDef = \{[\s\S]*?\n\};/)?.[0]
 if(!original)throw Error('Check Warrior cleave')
 s=sub(s,original,'export const WARRIOR_CLEAVE: MoveDef = '+JSON.stringify(wrathMove)+';')
 s=sub(s,'"warrior.cleave": { basePct: 266, stepPct: 25 }','"warrior.cleave": { basePct: 300, stepPct: 50 }')
 return sub(s,'return id === "warrior.guard" || id === "warrior.bash"','if(id==="warrior.cleave")return 0;return id === "warrior.guard" || id === "warrior.bash"')
}
export function growth(s,sub){
 s=sub(s,'name: "กงจักรคลั่ง", kind: "active", startRank: 3','name: "กงจักรคลั่ง", kind: "active", startRank: 5')
 return sub(s,'name: "ผ่าหนัก", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.skill1", rank: SKILL_STEP_RANK }, mpCost: 16',
 'name: "พิโรธหมาป่า", kind: "active", startRank: 1, maxRank: 5, needs: { skillId: "warrior.storm", rank: 5 }, mpCost: 48')
}
export function room(s,sub){
 const edit=(a,b)=>s=sub(s,a,b)
 edit('Math.ceil(st.maxHp * .35)','st.maxHp')
 edit('maxHp:i===7?1900:460,chaseSpeed:i===7?106:36','maxHp:i<10?425:640,chaseSpeed:42')
 edit('this.runtimes.set(rt.sessionId, rt);','Fang.primeFury(rt);this.runtimes.set(rt.sessionId, rt);')
 edit('||msg.skillId==="warrior.storm"','||msg.skillId==="warrior.storm"||msg.skillId===Wrath.wrathId')
 // Buffered input must be checked at execution, before MP or cooldown is touched.
 edit('if (msg.kind === "skill" && (experimental ? rt.growth.mp < experimental.mp : !this.spendMp',`const isWrath=msg.kind==="skill" && msg.skillId===Wrath.wrathId
    const powerAtStart=Fang.fury(rt,this.now)
    const wrath=isWrath && Wrath.planWrath(this.skillRank(rt,Wrath.wrathId),
      this.skillRank(rt,"warrior.storm"),this.skillRank(rt,"warrior.valor"),powerAtStart.n)
    if(isWrath && !wrath){
      const client=this.clients.getById(rt.sessionId)
      if(client)this.reject(client,msg.requestId,powerAtStart.n<50?"wrath-low":"not-learned")
      return
    }
    if (msg.kind === "skill" && (experimental ? rt.growth.mp < experimental.mp : !this.spendMp`)
 edit('const cast = new CastProgress(starter||fang','const cast = new CastProgress(isWrath||starter||fang')
 edit('const move = fang ? Fang.prepare',`if(wrath){
       event.wrath={full:wrath.full,meter:Fang.spendFury(rt,this.now,wrath.cost)}
       cast.wrathPower=powerAtStart.atk
      }
      const move = isWrath ? base : fang ? Fang.prepare`)
 edit('baseDamage: wave && hitIndex === 1 ?', 'baseDamage: wrath ? Math.round(wrath.percent[hitIndex]*WARRIOR_SKILL_DAMAGE_BASE.damage/WARRIOR_SKILL_DAMAGE_BASE.pct) : wave && hitIndex === 1 ?')
 edit('basePower * Fang.fury(rt,this.now).atk * Howl','basePower * (h.cast.wrathPower??Fang.fury(rt,this.now).atk) * Howl')
 edit('h.move.moveId===Fang.id?"fire":','(h.move.moveId===Fang.id||h.move.moveId===Wrath.wrathId)?"fire":')
 edit('Fang.credit(rt,h,hit,this.now,h.move.moveId===Wolf.leapId','Fang.credit(rt,h,hit,this.now,h.move.moveId===Wrath.wrathId||h.move.moveId===Wolf.leapId')
 edit('const inside = [...this.targets(rt).values()]\n      .filter((m) => m.alive && (h.move.moveId!=="warrior.storm"||!m.shieldedFrom(p))',`if(h.move.moveId===Wrath.wrathId){
      const candidates=[...this.targets(rt).values()].filter(m=>m.alive&&!m.shieldedFrom(p)&&
       isInArea(area,m.state.x,m.state.y,m.def.bodyRadius)&&lineOfSight(this.cfg.sight,p,m.state))
       .sort((a,b)=>distance(p,a.state)-distance(p,b.state)||a.id.localeCompare(b.id))
      for(const m of Wrath.wrathTargets(h.cast,candidates))if(m.alive)this.hitMonster(rt,m,h)
      return
    }
    const inside = [...this.targets(rt).values()]
      .filter((m) => m.alive && (h.move.moveId!=="warrior.storm"||!m.shieldedFrom(p))`)
 return 'import * as Wrath from "'+new URL('./wrath.mjs',import.meta.url).href+'";\nimport {WARRIOR_SKILL_DAMAGE_BASE} from "@upclass/shared/data/warrior.ts";\n'+s
}

export function client(s,id,sub,read){
 const edit=(a,b)=>s=sub(s,a,b)
 if(id.endsWith('/shared/src/data/warrior-bonuses.ts')){
  s=s.replace(/^  cleave: \[.*$/m,'  cleave: ["สับ 500% + ระเบิด 350% ATK"],')
 }else if(id.endsWith('/art/ui/v109-art.ts')){
  edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.cleave")return window.wrathIcon;const novice = NOVICE_ICONS[id];')
 }else if(id.endsWith('/logic/skill-tree.ts')){
  edit('"warrior.hunt": {line:"blade", x:605, y:65},','"warrior.hunt": {line:"blade", x:625, y:65}, "warrior.cleave": {line:"blade", x:625, y:219},')
  edit('return SKILLS.filter((s) => s.needs','const lines=SKILLS.filter((s) => s.needs')
  edit('met: rankOf(ranks, s.needs!.skillId) >= s.needs!.rank,\n  }));',`met: rankOf(ranks, s.needs!.skillId) >= s.needs!.rank,
  }));
  lines.push({from:"warrior.valor",to:"warrior.cleave",rank:3,met:rankOf(ranks,"warrior.valor")>=3})
  return lines`)
  edit('const out: Array<{ skillId: string; rank: number }> = [];','if(id==="warrior.cleave")return [{skillId:"warrior.storm",rank:5},{skillId:"warrior.valor",rank:3}];const out: Array<{ skillId: string; rank: number }> = [];')
 }else if(id.endsWith('/logic/skill-details.ts')){
  edit('const label = id===Fang.instinctId?', 'const label = id===Fang.wrathId?"สับ + ระเบิด (% ATK)":id===Fang.instinctId?')
  edit('if (trait) return','if(id===Fang.wrathId)return Fang.wrathPct(level).join("% + ")+"%"; if (trait) return')
  edit('else if (trait) delta =','else if(id===Fang.wrathId)delta="รวม +85% ATK"; else if (trait) delta =')
 }else if(id.endsWith('/ui/skill-window.ts')){
  s='import {addFuryInfo} from "virtual:fang";\n'+s
  edit('this.board = ui.board;', 'this.board = ui.board; addFuryInfo(this.board);')
  edit('private selected = "warrior.breather";','private selected = "warrior.cleave";')
  edit('TH.skills.lv(l.rank), l.met);','TH.skills.lv(l.rank), l.met, {join:l.from==="warrior.valor"&&l.to==="warrior.cleave"});')
  edit('dt.kind.textContent = TH.skills.kinds','dt.kind.textContent = id==="warrior.cleave"?"ท่าใหญ่":TH.skills.kinds')
  edit('dt.effect.textContent = noviceLore(id)', 'dt.effect.textContent = id==="warrior.cleave"?"สับคู่ 10 ตัว · ใช้โทสะ 50 หรือ 100 (+150% ATK)":noviceLore(id)')
  s=s.replace(/^      case "warrior.cleave": return .*$/m,'      case "warrior.cleave": return "สับคู่แล้วระเบิด 10 ตัว ใช้โทสะ 50 หรือ 100";')
  s=s.replace(/^  "warrior.cleave": cleaveText.*$/m,'  "warrior.cleave": "สับคู่แล้วระเบิด 10 ตัว ใช้โทสะ 50 หรือ 100",')
 }else if(id.endsWith('/art/hud/art-hud.ts')){
  s='import {installFury} from "virtual:fang";\n'+s
  edit("this.stepStatus=buffIcon('step',0);",`this.wolfStrip=installFury(this.hotbar.el,1118-bar.anchor.x,bar.buffs.y-bar.anchor.y,keepClickFromGame);
    this.stepStatus=buffIcon('step',0);`)
  edit('bar.buffs.append(this.guardStatus, this.wingStatus, this.burstStatus, this.rootsStatus);',
   'bar.buffs.append(this.guardStatus, this.wingStatus, this.burstStatus, this.rootsStatus, ...this.wolfStrip);')
 }else if(id.endsWith('/scenes/FieldScene.ts')){
  edit('const bloodSpeed = Fang.syncBlood(this.serverNow,pose.kind==="alive")',
   'const bloodSpeed = Fang.syncBlood(this.serverNow,pose.kind==="alive");Fang.syncFury(pose.kind==="alive")')
  edit('Fang.begin(e,l.sessionId);','Fang.begin(e,l.sessionId);Fang.wrathBegin(e,l.sessionId,this.serverNow);')
  edit('this.potions.slots.placeSkill("4",Fang.howlId,this.knownSkillRanks);','this.potions.slots.placeSkill("4",Fang.howlId,this.knownSkillRanks);this.potions.slots.placeSkill("5",Fang.wrathId,this.knownSkillRanks);')
  edit('if (e.reason.startsWith("dash-")) this.onDashRejected','if(e.reason==="wrath-low"){if(e.requestId && this.pendingAttacks.take(e.requestId))this.forgetAttack(e.requestId);this.hud.notice("พิโรธหมาป่าต้องใช้โทสะอย่างน้อย 50 หน่วย","warn");return}if (e.reason.startsWith("dash-")) this.onDashRejected')
 }else if(id.endsWith('/art/world/warrior-ii/live.mjs')){
  edit('if(attack?.move.moveId===Fang.howlId)return','if(ready&&attack?.move.moveId===Fang.wrathId)return paintWrath(ctx,rig,attack,actor,now,calm);if(attack?.move.moveId===Fang.howlId)return')
  s+='\n'+read('./wrath-rig.js')
 }else if(id.endsWith('/art/world/warrior-strikes.ts')){
  edit('||moveId==="warrior.valor")return undefined','||moveId==="warrior.valor"||moveId==="warrior.cleave")return undefined')
 }else if(id.endsWith('/art/world/warrior-rig.ts')){
  edit('&&a.move.moveId!=="warrior.valor"', '&&a.move.moveId!=="warrior.valor"&&a.move.moveId!=="warrior.cleave"')
  edit('||attack.move.moveId==="warrior.valor"','||attack.move.moveId==="warrior.valor"||attack.move.moveId==="warrior.cleave"')
 }else if(id.endsWith('/art/world/world.ts')){
  edit('p.isSelf ? Fang.instinctLift() : 0','p.isSelf ? Math.max(Fang.instinctLift(),Fang.wrathLift()) : 0')
  edit('const inCut=m=>Fang.instinctNear','const inCut=m=>Fang.wrathNear(m,local)||Fang.instinctNear')
  edit('Fang.instinctGround(ctx,this.selfView(),rigCalm);','Fang.wrathGround(ctx,this.selfView(),rigCalm);Fang.instinctGround(ctx,this.selfView(),rigCalm);')
  edit('Fang.readout(ctx,local,this.monsters,rigCalm);','Fang.wrathFront(ctx,local,rigCalm,soundSettings.audible?this.mixer?.combat:undefined);Fang.readout(ctx,local,this.monsters,rigCalm);')
  edit('spec.moveId===Fang.wheelId));','spec.moveId===Fang.wheelId||spec.moveId===Fang.wrathId));')
  edit('this.shakeStrength = spec.moveId===Fang.wheelId?', 'this.shakeStrength = spec.moveId===Fang.wrathId?(Fang.cast(attacker)?.totals[1]?15:8):spec.moveId===Fang.wheelId?')
  edit('if(a.move.moveId===Fang.howlId){','if(a.move.moveId===Fang.wrathId){a.swung=a.contacted=true;continue}if(a.move.moveId===Fang.howlId){')
 }
 return s
}
