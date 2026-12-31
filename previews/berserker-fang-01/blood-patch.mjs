// Reuse the existing hunt slot solely in the isolated Berserker map.
export function growth(s, sub) {
 s = sub(s, 'name: "กงจักรคลั่ง", kind: "active", startRank: 1', 'name: "กงจักรคลั่ง", kind: "active", startRank: 3')
 s = sub(s, 'name: "แรงใจนักล่า", kind: "passive", startRank: 0, maxRank: 10, needs: { skillId: "warrior.breather", rank: SKILL_STEP_RANK }',
            'name: "กลิ่นคาวเลือด", kind: "passive", startRank: 1, maxRank: 5, needs: { skillId: "warrior.storm", rank: 3 }')
 return sub(s, 'huntRefund: { enabled: true as boolean', 'huntRefund: { enabled: false as boolean')
}

export function room(s, sub) {
 const edit = (before, after) => s = sub(s, before, after)
 edit('st.hp = st.maxHp;', 'st.hp = Math.ceil(st.maxHp * .7);')
 // A new test character can spend longer loading than the normal regen delay.
 edit('lastDamagedAt: 0,', 'lastDamagedAt: 0, bloodWaiting: !progress.vitals,')
 edit('const perSecond = seatHpRegen', `if (rt.bloodWaiting) {
      if (!rt.lastDamagedAt && !rt.blood) return
      rt.bloodWaiting = false
    }
    const perSecond = seatHpRegen`)
 // Vary the pack so one spin can demonstrate both simultaneous and staggered kills.
 edit('maxHp:1250,chaseSpeed:32', 'maxHp:[180,105,240,100,120,190,280,46][i] ?? 455,chaseSpeed:32')
 edit('m&&(m.def.maxHp===1250||m.def.maxHp===70)', 'm?.def.idleMinMs===3600000')
 edit('hit.killed = killed; if(!immune)', `hit.killed = killed
    if (killed && !immune && !(m instanceof DuelTarget)) {
      const blood = Blood.bloodKill(rt,this.skillRank(rt,Blood.bloodId),hit,this.now,s)
      if (blood) hit.blood = blood
    }
    if(!immune)`)
 edit('Howl.howlWalk(rt.howl,this.now)', 'Howl.howlWalk(rt.howl,this.now) * Blood.bloodWalk(rt.blood,this.now)')
 edit('rt.howl=undefined;', 'rt.howl=undefined;rt.blood=undefined;')
 return 'import * as Blood from "' + new URL('./blood.mjs',import.meta.url).href + '";\n' + s
}

export function client(s,id,sub) {
 const edit = (before, after) => s = sub(s, before, after)
 if (id.endsWith('/shared/src/data/warrior-bonuses.ts')) {
  s = s.replace(/^  hunt: \[.*$/m,'  hunt: ["ฟื้น 2% HP สูงสุด และเดินเร็วขึ้น 15%"],')
 } else if (id.endsWith('/art/ui/v109-art.ts')) {
  edit('const novice = NOVICE_ICONS[id];','if(id==="warrior.hunt")return window.bloodIcon;const novice = NOVICE_ICONS[id];')
 } else if (id.endsWith('/logic/skill-tree.ts')) {
  edit('"warrior.hunt": { line: "heart", x: 473, y: 393 }','"warrior.hunt": { line: "blade", x: 665, y: 35 }')
 } else if (id.endsWith('/logic/skill-details.ts')) {
  edit('const label = id===Fang.id?', 'const label = id===Fang.bloodId?"ฟื้น HP สูงสุด / ความเร็วเดิน":id===Fang.id?')
  edit('if (trait) return', `if (id === Fang.bloodId) {
      const stats = Fang.bloodStats(level)
      return stats ? stats.healPct + "% / +" + stats.speedPct + "%" : "—"
    }
    if (trait) return`)
  edit('else if (trait) delta =', 'else if (id === Fang.bloodId) delta = "เดินเร็วขึ้นอีก 2%"; else if (trait) delta =')
 } else if (id.endsWith('/ui/skill-window.ts')) {
  edit('private selected = "warrior.edge";','private selected = "warrior.hunt";')
  edit('คืน MP เมื่อมีส่วนทำดาเมจและได้รับ EXP','สังหารมอน ฟื้น HP ได้วิละครั้ง และเดินเร็วขึ้น 3 วิ')
 } else if (id.endsWith('/scenes/FieldScene.ts')) {
  edit('Fang.confirmBolt(e,l.sessionId);','Fang.confirmBolt(e,l.sessionId);Fang.confirmBlood(e,l.sessionId,this.serverNow);')
  edit('const speedScale = pose.kind !== "alive" ? 0 : howlWalk *',`const bloodSpeed = Fang.syncBlood(this.serverNow,pose.kind==="alive")
    const speedScale = pose.kind !== "alive" ? 0 : bloodSpeed * howlWalk *`)
 } else if (id.endsWith('/art/world/world.ts')) {
  edit('const inCut=m=>Fang.boltNear(m)', 'const inCut=m=>Fang.bloodNear(m,local)||Fang.boltNear(m)')
  edit('if (RIG_ON) this.drawRigGround', 'Fang.bloodGround(ctx,this.selfView(),rigCalm);if (RIG_ON) this.drawRigGround')
  edit('Fang.readout(ctx,local,this.monsters,rigCalm);',`Fang.readout(ctx,local,this.monsters,rigCalm);
    Fang.bloodFlare(ctx,local,rigCalm,displaySettings.on("damageNumbers"),soundSettings.audible?this.mixer?.combat:undefined);`)
 }
 return s
}
