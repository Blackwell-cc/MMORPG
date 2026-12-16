// Standalone export. Only the meadow, shared rig parts and the preview enter play/.
import {build} from 'vite'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {cpSync,mkdirSync} from 'node:fs'

const root=fileURLToPath(new URL('./',import.meta.url)), project=resolve(root,'../..')
const client=createRequire(new URL('../../packages/client/package.json',import.meta.url))
const dest=resolve(process.argv[2] || join(root,'dist')),outDir=join(dest,'play')
mkdirSync(outDir,{recursive:true})
const bridge={
 name:'field-poses',enforce:'pre',
 transform(code,id){
   // Same equipment bridge as mage-b-fit. Expose individual light passes so
   // flight can be steered in world coordinates after the crystal releases.
   if(id.endsWith('/art/world/bitmap-decode.ts')){
     // A file: page has an opaque origin. Use the client's supported
     // main-thread decoder there instead of starting an external worker.
     return code.replace('if (typeof Worker === "undefined")','if (globalThis.mageURL || typeof Worker === "undefined")')
   }
   if(id.endsWith('/art/world/map-art.ts')){
     // The portable file supplies local blob URLs. HTTP mode keeps client URLs.
     const manifest='this.base + "manifest.json"',bitmap='absoluteUrl(this.urlOf(file))'
     if(!code.includes(manifest)||!code.includes(bitmap))throw Error('Check map sources')
     return code.replace(manifest,'(globalThis.mageURL?.('+manifest+') ?? '+manifest+')')
       .replace(bitmap,'(globalThis.mageURL?.(this.urlOf(file)) ?? '+bitmap+')')
   }
   if(id.endsWith('/warrior-rig-v99b/wardrobe.mjs'))
     return code+'\nexport {head,torso,leg,boot,armParts,sword,shield,glove};'
   if(id.endsWith('/mage-prism/fx.mjs'))return code+'\nexport {charge,comet,impact};'
   if(id.endsWith('/mage-folio/motion.mjs')){
     // Folio uses the walk profile at 82.656. Select the existing V99c jog
     // for 220 as well, keeping the hand IK and robe on that same phase.
     if(!code.includes("locomotion('walk',distance)")||!code.includes('step=distance/stride*tau'))throw Error('Check Folio gait bridge')
     return code.replace('count=1}={}',"count=1,gait='walk'}={}")
       .replace("locomotion('walk',distance)",'locomotion(gait,distance)')
       .replace('step=distance/stride*tau',"step=distance/(gait==='jog'?profiles.jog.stride*scale:stride)*tau")
       +"\nimport {profiles,scale} from '../warrior-gait-v99c/gait.mjs';"
   }
 }
}
await build({root,configFile:false,publicDir:false,logLevel:'error',plugins:[bridge],
 resolve:{alias:{phaser:client.resolve('phaser')}},
 build:{outDir,emptyOutDir:false,reportCompressedSize:false,assetsInlineLimit:0}})
for(const item of ['v64','v71/map/meadow-01.webp','youngleaf/concepts.png']){
 cpSync(join(project,'packages/client/public/art',item),join(outDir,'art',item),{recursive:true})
}
for(const [destFile,file] of Object.entries({
 'face.png':'art/final/warrior-v8/idle.png','parts.png':'art/raw/warrior-v2/rig.png',
 'shield.png':'art/final/items-v93/png/azure-wolf-shield.png','shadow.png':'art/final/warrior-v8/shadow.png',
 'prompt.ttf':'previews/field-hud/prompt/Prompt-SemiBold.ttf','OFL.txt':'previews/field-hud/prompt/OFL.txt'
}))cpSync(join(project,file),join(outDir,destFile))
for(const file of ['serve.mjs','Start-Mage.cmd'])cpSync(join(root,file),join(dest,file))
const {portable}=await import('./portable.mjs')
portable(dest)
console.log('Built',dest)
