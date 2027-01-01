// Node 24. Slow walk is a trial-only input magnitude, capped at ordinary run speed.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
registerHooks({load(url,context,next){
 if(!url.endsWith('/packages/server/src/rooms/FieldRoom.ts'))return next(url,context)
 const source=readFileSync(new URL(url),'utf8'),anchor='const speed = PLAYER.walkSpeed *'
 if(source.split(anchor).length!==2)throw Error('Review the field movement hook')
 const code=source.replace(anchor,anchor+' (p.assassinTrial && len < .65 ? .38 : 1) *')
 console.log('Gale walk enabled')
 return {format:'module',shortCircuit:true,source:transformSync(code,{loader:'ts',target:'node24',format:'esm',tsconfigRaw:{compilerOptions:{experimentalDecorators:true}}}).code}
}})
