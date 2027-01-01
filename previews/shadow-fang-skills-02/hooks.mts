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
 // Harden only the nine test slimes east of spawn so a three-mark rotation survives.
 hook('SLIME_LEAF, home, this, giveUp, stream','[0,1,2,3,7,8,12,13,14].includes(i)?{...SLIME_LEAF,maxHp:970,wanderRadius:42}:SLIME_LEAF, home, this, giveUp, stream')
 hook('const speed = PLAYER.walkSpeed *','const speed = PLAYER.walkSpeed * (p.assassinTrial && len < .65 ? .38 : 1) *')
 hook('[C2S.input]:','"fang.turn": (client: Client,msg:unknown)=>this.fangTurn(client,msg),\n    [C2S.input]:')
 hook('  private handleAttack(',readFileSync(new URL('./field.tsfrag',import.meta.url),'utf8')+'\n  private handleAttack(')
 hook('const dashed = held ||','const dashed = this.fangStep(rt,held) || held ||')
 hook('const outcome = rt.dash.request','if(rt.fangs?.cast)return; const outcome = rt.dash.request')
 hook('this.knifeContact(rt,m,h,hit,killed);','this.knifeContact(rt,m,h,hit,killed); if (rt.fangs && hit.damage>0) this.fangHit(rt,h,m,killed);')
 hook('const absorbed = rootsAbsorbed + rallyAbsorbed;',`const spentShield=F.absorb(rt.fangs,this.now,amount-rootsAbsorbed-rallyAbsorbed)
    if(spentShield)this.fangSend(rt,{spentShield})
    const absorbed = rootsAbsorbed + rallyAbsorbed + spentShield;`)
 hook('if(pathRoll)Path.contact(this,rt,m,h,hit,killed);',`if(pathRoll)Path.contact(this,rt,m,h,hit,killed);
   if(!killed&&hit.damage>0&&rt.fangs?.buff>this.now&&h.move.moveId===ASSASSIN_BASIC.moveId&&h.hitIndex===2){
     const move=KNIFE_MOVES.get(D.venom.id)
     this.hitMonster(rt,m,{sessionId:rt.sessionId,actionId:this.newActionId(),cast:new CastProgress(0),at:this.now,move,
       beat:{...move.beats[0],push:0},angle:h.angle,baseDamage:splitCut(F.val(rt.fangs.b[3],45,85),0,1),hitIndex:0,targetId:m.id},1,true)
   }`)
 // Hybrid hits split the roll once before shields, status and rewards.
 hook('if (elementSide !== "normal") {',`if((h.fang?.i===2||h.fang?.i===7)&&damage>0&&!immune){
     const poison=ELEMENT_EDGE_MULTIPLIER[elementSide]??1
     const dark=ELEMENT_EDGE_MULTIPLIER[elementEdge('dark',m.def.element)]??1
     damage=Math.max(1,Math.round(damage*(poison+dark)/2))
   }else if (elementSide !== "normal") {`)
 code='import * as F from '+JSON.stringify(new URL('./rules.mjs',import.meta.url).href)+';\n'+code
 return {format:'module',shortCircuit:true,source:transformSync(code,{loader:'ts',target:'node24',format:'esm',tsconfigRaw:{compilerOptions:{experimentalDecorators:true}}}).code}
}})
