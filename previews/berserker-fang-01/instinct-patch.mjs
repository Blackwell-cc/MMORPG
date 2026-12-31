export function growth(s,sub) {
 s=sub(s,'name: "หอนปลุกคลั่ง", kind: "buff", startRank: 1','name: "หอนปลุกคลั่ง", kind: "buff", startRank: 3')
 return sub(s,'name: "พักหายใจ", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.steadfast", rank: SKILL_STEP_RANK }',
 'name: "สัญชาตญาณอสูร", kind: "passive", startRank: 1, maxRank: 5, needs: { skillId: "warrior.valor", rank: 3 }')
}
export function room(s,sub) {
 const edit=(a,b)=>s=sub(s,a,b)
 // One durable sparring partner straight ahead. No automatic damage at login.
 edit('Math.ceil(st.maxHp * .7)','Math.ceil(st.maxHp * .35)')
 edit('maxHp:[180,105,240,100,120,190,280,46][i] ?? 455,chaseSpeed:32',
      'maxHp:i===7?1900:460,chaseSpeed:i===7?106:36')
 edit('const breath = rt.growth.record.skillsLearned["warrior.breather"] ?? 0;', 'const breath = 0;')
 edit('criticalChance: (rt.growth.noviceProfile || effects ?', 'criticalChance: Beast.instinctChance(rt.instinct,this.now,(rt.growth.noviceProfile || effects ?')
 edit('critPoints(this.skillRank(rt,D.critical.id))/100 : 0),','critPoints(this.skillRank(rt,D.critical.id))/100 : 0)),')
 edit('const rootsAbsorbed = p.rootShieldUntil', 'amount=Beast.instinctGuard(rt.instinct,this.now,amount);\n    const rootsAbsorbed = p.rootShieldUntil')
 edit('this.sendPlayerHit(sid, rt, from, by, hit);',`const awakened=Beast.awaken(rt,this.skillRank(rt,Beast.instinctId),hit,this.now)
    if(awakened)hit.instinct=awakened
    this.sendPlayerHit(sid, rt, from, by, hit);`)
 edit('rt.blood=undefined;', 'rt.blood=undefined;if(rt.instinct)rt.instinct.until=this.now;')
 return 'import * as Beast from "'+new URL('./instinct.mjs',import.meta.url).href+'";\n'+s
}
export function client(s,id,sub) {
 const edit=(a,b)=>s=sub(s,a,b)
 if(id.endsWith('/shared/src/data/warrior-bonuses.ts')){
  s=s.replace(/^  breather: \[.*$/m,'  breather: ["คริติคอล +12% · ลดดาเมจ 15%"],')
 }else if(id.endsWith('/art/ui/v109-art.ts')){
  edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.breather")return window.instinctIcon;const novice = NOVICE_ICONS[id];')
 }else if(id.endsWith('/logic/skill-tree.ts')){
  // Show the seven implemented skills in this sandbox. The two chains
  // have their own rows, so the passive cannot appear to require Edge.
  const nodes=s.match(/export const SKILL_NODES:[^\n]*\n[\s\S]+?\n\};/)?.[0]
  if(!nodes)throw Error('Check Berserker trial skill layout')
  edit(nodes,`export const SKILL_NODES = {
    "warrior.skill1": {line:"blade", x:89, y:122},
    "warrior.storm": {line:"blade", x:347, y:65},
    "warrior.hunt": {line:"blade", x:605, y:65},
    "warrior.edge": {line:"blade", x:347, y:184},
    "warrior.thrust": {line:"heart", x:89, y:386},
    "warrior.valor": {line:"heart", x:347, y:386},
    "warrior.breather": {line:"heart", x:605, y:386},
  };`)
  edit('{ id: "shield", y: 209 },','')
  edit('{ id: "heart", y: 390 }','{ id: "heart", y: 290 }')
 }else if(id.endsWith('/logic/skill-details.ts')){
  edit('const label = id===Fang.bloodId?', 'const label = id===Fang.instinctId?"คริติคอล / ลดดาเมจ":id===Fang.bloodId?')
  edit('if (trait) return',`if(id===Fang.instinctId){
      const stats=Fang.instinctStats(level)
      return stats ? "+"+stats.crit+"% / "+stats.reduction+"%" : "—"
    }
    if (trait) return`)
  edit('else if (trait) delta =','else if(id===Fang.instinctId)delta="ทั้งสองค่า +2%"; else if (trait) delta =')
 }else if(id.endsWith('/ui/skill-window.ts')){
  edit('TH.skills.lines[line.id] ?? line.id','line.id==="blade"?"ขวานคู่":TH.skills.lines[line.id] ?? line.id')
  edit('TH.skills.lines[node.line] ?? ""','node.line==="blade"?"ขวานคู่":TH.skills.lines[node.line] ?? ""')
  edit('private selected = "warrior.hunt";','private selected = "warrior.breather";')
  edit('seconds(novice ? novice.cooldownMs : move?.cooldownMs)','seconds(id==="warrior.breather"?30000:novice ? novice.cooldownMs : move?.cooldownMs)')
  edit('พัก 3 วิ เริ่มฟื้น HP แล้วฟื้นซ้ำทุก 5 วิ','โดนตีจน HP ต่ำกว่า 35% บัฟนาน 6 วิ')
  edit('ฟื้น HP เพิ่มทุก 5 วิที่ไม่โจมตีและไม่ถูกโจมตี','โดนตีจน HP ต่ำกว่า 35% บัฟนาน 6 วิ')
 }else if(id.endsWith('/scenes/FieldScene.ts')){
  edit('Fang.confirmBlood(e,l.sessionId,this.serverNow);','Fang.confirmBlood(e,l.sessionId,this.serverNow);Fang.confirmInstinct(e,l.sessionId,this.serverNow);')
  edit('const bloodSpeed = Fang.syncBlood','Fang.syncInstinct(this.serverNow,pose.kind==="alive",this.link.sessionId);const bloodSpeed = Fang.syncBlood')
 }else if(id.endsWith('/art/world/world.ts')){
  edit('this.drawNameplate(ctx, p, lift, alpha)','this.drawNameplate(ctx, p, lift + (p.isSelf ? Fang.instinctLift() : 0), alpha)')
  edit('paintNumbers(ctx, numbers, now, CALM, NO_MOBS);','paintNumbers(ctx, Fang.clearInstinctFace(numbers,local), now, CALM, NO_MOBS);')
  edit('const inCut=m=>Fang.bloodNear','const inCut=m=>Fang.instinctNear(m,local)||Fang.bloodNear')
  edit('Fang.bloodGround(ctx,this.selfView(),rigCalm);','Fang.instinctGround(ctx,this.selfView(),rigCalm);Fang.bloodGround(ctx,this.selfView(),rigCalm);')
  edit('Fang.bloodFlare(ctx,local,rigCalm,','Fang.instinctFront(ctx,local,rigCalm,soundSettings.audible?this.mixer?.combat:undefined);Fang.bloodFlare(ctx,local,rigCalm,')
 }
 return s
}
