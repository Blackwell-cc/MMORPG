import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {profile,room,elementProfile,monster} from './patch.mjs'
const hooks=new Map([['/packages/server/src/rooms/monsters.ts',monster],['/packages/shared/src/rules/elements.ts',elementProfile],['/packages/shared/src/data/archer.ts',profile],['/packages/server/src/rooms/FieldRoom.ts',room]])
registerHooks({load(url,ctx,next){
  for(const [path,patch] of hooks)if(url.split('?')[0].endsWith(path)){
    const source=patch(readFileSync(new URL(url),'utf8'))
    console.log('Trial module',path)
    return {format:'module',shortCircuit:true,source:transformSync(source,{loader:'ts',target:'node24',format:'esm'}).code}
  }
  return next(url,ctx)
}})
await import('./start.mts')
