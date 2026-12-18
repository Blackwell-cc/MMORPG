// Standalone export. Only the meadow, shared rig parts and the preview enter play/.
import {build} from 'vite'
import {adaptWardrobe} from '../archer-a-rig/wardrobe-bridge.mjs'
import {build as bundle} from 'esbuild'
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
   if(id.endsWith('/warrior-rig-v99b/wardrobe.mjs'))return adaptWardrobe(code)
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
 'archer.png':'previews/archer-stills-v1/a.png',
 ...Object.fromEntries(['hunter','mantles','scholar','atlas-jacket','atlas-sky','atlas-focus'].map(k=>[k+'.png','previews/archer-a-rig/'+k+'.png'])),
 'prompt.ttf':'previews/field-hud/prompt/Prompt-SemiBold.ttf','OFL.txt':'previews/field-hud/prompt/OFL.txt'
}))cpSync(join(project,file),join(outDir,destFile))
await bundle({entryPoints:[join(root,'server.mjs')],platform:'node',target:'node24',bundle:true,format:'cjs',
 banner:{js:"const moduleURL=require('node:url').pathToFileURL(__filename).href;"},
 outfile:join(dest,'hunt.cjs'),define:{'import.meta.url':'moduleURL','process.env.WS_NO_BUFFER_UTIL':'"1"','process.env.WS_NO_UTF_8_VALIDATE':'"1"'}})
cpSync(join(root,'Start-Archer.cmd'),join(dest,'Start-Archer.cmd'))
console.log('Built',dest)
