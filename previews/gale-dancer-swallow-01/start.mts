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
 hook('const outcome = rt.dash.request','if(rt.gale?.path)return; const outcome = rt.dash.request')
 hook('this.knifeContact(rt,m,h,hit,killed);','this.knifeContact(rt,m,h,hit,killed); if (rt.gale && hit.damage>0) this.galeHit(rt,h,m);')
 code='import * as Sw from '+JSON.stringify(new URL('./arc.mjs',import.meta.url).href)+';\n'+code
 return {format:'module',shortCircuit:true,source:transformSync(code,{loader:'ts',target:'node24',format:'esm',tsconfigRaw:{compilerOptions:{experimentalDecorators:true}}}).code}
}})
await import('./serve.mts')
