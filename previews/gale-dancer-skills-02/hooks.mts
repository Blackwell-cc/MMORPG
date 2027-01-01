import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
if(process.env.UPCLASS_ENV==='production')throw Error('Local test only')
// Keep the trial out of beta builds. Fail closed if the host game changes.
registerHooks({load(url,context,next){
 if(!url.endsWith('/packages/server/src/rooms/FieldRoom.ts'))return next(url,context)
 let code=readFileSync(new URL(url),'utf8')
 function hook(anchor:string,replacement:string){
   if(code.split(anchor).length!==2)throw Error('Review field hook '+anchor)
   code=code.replace(anchor,()=>replacement)
 }
 hook('const speed = PLAYER.walkSpeed *','const speed = PLAYER.walkSpeed * (p.assassinTrial && len < .65 ? .38 : 1) *')
 hook('[C2S.input]:','"gale.turn": (client: Client,msg:unknown)=>this.galeTurn(client,msg),\n    [C2S.input]:')
 hook('  private handleAttack(',readFileSync(new URL('./field.tsfrag',import.meta.url),'utf8')+'\n  private handleAttack(')
 hook('const dashed = held ||','const dashed = this.galeStep(rt,held) || held ||')
 hook('const outcome = rt.dash.request','if(rt.gale?.path||rt.gale?.casting)return; const outcome = rt.dash.request')
 hook('this.knifeContact(rt,m,h,hit,killed);','this.knifeContact(rt,m,h,hit,killed); if (rt.gale && hit.damage>0) this.galeHit(rt,h,m);')
 hook('const speed = attackRate(speedStats) * stepFactor(p,this.now)',
  'const speed = attackRate(speedStats) * this.galeSpeed(rt)')
 hook(' * stepFactor(p,this.now) * wingFactor(p,this.now) * (attacking ?', ' * this.galeSpeed(rt,true) * wingFactor(p,this.now) * (attacking && !(rt.gale?.buff>this.now&&rt.currentMove===ASSASSIN_BASIC.moveId) ?')
 hook('const roll = rollPlayerDamage({',`const guaranteed=rt.gale?.crit>this.now&&!h.toxin&&!m.shieldedFrom(rt.state)
    const roll = rollPlayerDamage({`)
 hook('criticalChance: (pathRoll','criticalChance: guaranteed?1:(pathRoll')
 hook('criticalMultiplier: (pathRoll','criticalMultiplier: (guaranteed?Sw.value(rt.gale.b[5],10,30)/100:0)+(pathRoll')
 hook('if (rt.gale && hit.damage>0) this.galeHit(rt,h,m);',`if(rt.gale && hit.damage>0){
   if(guaranteed){rt.gale.crit=0;this.galeSend(rt,{critical:Sw.point(m.state)})}
   this.galeHit(rt,h,m)
 }`)
 hook('const area = attack.area;',`const area = attack.area;
   for(const rt of this.runtimes.values())if(rt.gale)this.galeMask(rt,q=>isInArea(area,q.x,q.y,PLAYER.bodyRadius));`)
 hook('if (rt && this.isHittablePlayer(rt) && distance(m.state, rt.state) <= beat.reach)',
   'if(rt?.gale)this.galeMask(rt,q=>distance(m.state,q)<=beat.reach); if (rt && this.isHittablePlayer(rt) && distance(m.state, rt.state) <= beat.reach)')
 hook('const assassinSpawn = this.targets(rt).get(target.id)!.spawnSeq;',`const assassinSpawn = this.targets(rt).get(target.id)!.spawnSeq;
   const lead=rt.gale?.fast>this.now ? move.beats[0].atMs*Sw.value(rt.gale.b[4],20,50)/100:0
   if(lead){rt.gale.fast=0;this.galeSend(rt,{quick:true});event.resolvesAt-=lead/speed}`)
 hook('startAt + cut.atMs / speed','startAt + (cut.atMs-(hitIndex?0:lead)) / speed')
 hook('if (h.assassinSpawn !== undefined) {',`if (h.assassinSpawn !== undefined) {
    if(rt.gale?.buff>this.now){
      const targets=[...this.targets(rt).values()].filter(n=>n.alive&&!n.shieldedFrom(p)&&distance(p,n.state)<=h.beat.reach+n.def.bodyRadius&&lineOfSight(this.cfg.collision,p,n.state))
      const next=targets.find(n=>n.id===rt.gale.focus)??targets.find(n=>n.id===h.targetId&&n.spawnSeq===h.assassinSpawn)??targets.sort((a,b)=>distance(p,a.state)-distance(p,b.state))[0]
      if(next){p.facing=angleTo(p,next.state);this.hitMonster(rt,next,{...h,targetId:next.id,angle:p.facing})}
      return
    }`)
 code='import * as Sw from '+JSON.stringify(new URL('./rules.mjs',import.meta.url).href)+';\n'+code
 return {format:'module',shortCircuit:true,source:transformSync(code,{loader:'ts',target:'node24',format:'esm',tsconfigRaw:{compilerOptions:{experimentalDecorators:true}}}).code}
}})
