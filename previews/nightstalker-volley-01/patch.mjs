export function sub(s,a,b){
 if(s.split(a).length!==2)throw Error('Night trial anchor changed '+a)
 return s.replace(a,()=>b)
}
export const elementProfile=s=>sub(s,'"archer.volley": "wind"','"archer.volley": "wind", "archer.nightVolley": "wind"')
export function monster(s){
 // Durable practice packs survive several volleys. Keep movement and aggro.
 return s.replaceAll('this.state.hp = this.def.maxHp;', 'this.state.hp = this.def.maxHp * (this.def.typeId==="slime.leaf"?4:1);')
   .replaceAll('this.state.maxHp = this.def.maxHp;', 'this.state.maxHp = this.def.maxHp * (this.def.typeId==="slime.leaf"?4:1);')
}
export function profile(s){
 for(const [from,to] of [
 ['id: "archer.volley"','id: "archer.nightVolley"'],['name: "สามศรไล่เงา"','name: "ศรจันทร์ไล่วิญญาณ"'],
 ['startRank: 0, maxRank: 10, needs: null, mpCost: 6','startRank: 1, maxRank: 10, needs: null, mpCost: 13'],
 ['name: VOLLEY.name, durationMs: 600, cooldownMs: 2000','name: VOLLEY.name, durationMs: 700, cooldownMs: 1500'],
 ['[240, 316, 392]','[240, 375, 510]'],['reach: 320, targets: 2','reach: 320, targets: 4'],
 ['25 + 4 * Math.max(1, Math.min(rank, VOLLEY.maxRank))','45 + Math.round((rank-1)*30/9)'],
 ['30 + 2 * Math.max(1, Math.min(rank, VOLLEY.maxRank))','75 + (rank-1)*5'],
 ['each * 3 * volleyEchoPct(rank) / 100','ARCHER_BASIC.beats[0].damage * volleyEchoPct(rank) / 100']
 ])s=sub(s,from,to)
 return s
}
export function room(text){
 let s=text.replaceAll('\r\n','\n')
 const edit=(a,b)=>s=sub(s,a,b)
 edit('if (!existing) this.exits.arm(rt.playerId, rt.state);','if (!existing) this.exits.arm(rt.playerId, rt.state); if(rt.state.archerTrial)rt.growth.record.skillsLearned["archer.volley"]=5;')
 edit('override messages = guardArrivalMessages({',`override messages = guardArrivalMessages({
   nightRank:(client:Client,rank:unknown)=>{
    const rt=this.runtimes.get(client.sessionId)
    if(!rt?.state.archerTrial||this.duels.get(rt)||!Number.isInteger(rank)||rank<1||rank>10)return
    if((rt.growth.record.skillsLearned["archer.volley"]??0)<5)return
    rt.growth.record.skillsLearned[VOLLEY.id]=rank-1
    sendGrowth(client,rt.growth,rt.state.level)
   },`)
 edit('return novice ? novice.mpCost : skillMpCost(moveId);','if(rt.state.archerTrial&&moveId===VOLLEY.id)return Moon.cost(this.skillRank(rt,moveId)); return novice ? novice.mpCost : skillMpCost(moveId);')
 edit('if (rt.state.archerTrial) {\n      const def = ARCHER_SKILL_BOOK.get(skillId);',`if (rt.state.archerTrial) {
      if(skillId===VOLLEY.id && (rt.growth.record.skillsLearned["archer.volley"]??0)<5)return 0
      const def = ARCHER_SKILL_BOOK.get(skillId);`)
 edit('if (h.windRank && h.hitIndex === 0) this.splitVolley(rt, m, h, h.windRank);','// Shadow bolts are emitted only after a confirmed primary hit.')
 edit('pack.slice(0, VOLLEY_ECHO.targets).forEach((m, index) => {\n      const hitIndex = ARCHER_VOLLEY.beats.length + index;', 'Moon.split(h.cast,pack,h.hitIndex).forEach(({m,index:hitIndex})=>{')
 edit('const origin = h.mage!.shot!;', 'const origin = {x:primary.state.x,y:primary.state.y-30};')
 edit('criticalChance: (rt.growth.noviceProfile || effects ? stats.critPct / 100 : WARRIOR_COMBAT.criticalChance)', 'criticalChance: (rt.state.archerTrial ? Moon.crit(Moon.stacks(rt,m,this.now)) : 0) + (rt.growth.noviceProfile || effects ? stats.critPct / 100 : WARRIOR_COMBAT.criticalChance)')
 edit('if (killed) rt.seeds.delete(m.id);',`if (killed) rt.seeds.delete(m.id);
    if(rt.state.archerTrial && hit.damage>0 && !(m instanceof DuelTarget)){
      const main=h.move.moveId===VOLLEY.id && h.hitIndex<3
      if(main)this.splitVolley(rt,m,h,h.volleyRank)
      const close=()=>[...this.targets(rt).values()].filter(n=>n!==m && n.alive && distance(s,n.state)<=260 &&
        canCast(rt.state,n,this.cfg.sight,this.now)&&lineOfSight(this.cfg.sight,s,n.state))
        .sort((a,b)=>distance(s,a.state)-distance(s,b.state)||a.id.localeCompare(b.id))
      const change=Moon.mark(rt,m,h.cast,this.now,!group&&(main||h.move.moveId===ARCHER_BASIC.moveId),killed,close)
      if(change)hit.moon={...change,owner:rt.sessionId,x:s.x,y:s.y}
      if(change?.burst)h.moonVictims=close().slice(0,4)
    }`)
 edit('else this.sendMonsterHit(rt, m, hit);',`else this.sendMonsterHit(rt, m, hit);
    if(h.moonVictims){
      const bonus=(n,i,pct)=>this.hitMonster(rt,n,{...h,moonVictims:undefined,hitIndex:i,targetId:n.id,
        baseDamage:ARCHER_BASIC.beats[0].damage*pct,beat:{...h.beat,push:0}},1,true)
      if(!killed)bonus(m,20,1.2)
      h.moonVictims.forEach((n,i)=>{if(n.alive)bonus(n,21+i,.6)})
    }`)
 return 'import * as Moon from "../../../../previews/nightstalker-volley-01/rules.mjs";\n'+s
}
