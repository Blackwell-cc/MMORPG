const {buildSync}=require('esbuild')
const {resolve,join,delimiter}=require('node:path')
const {mkdirSync,cpSync}=require('node:fs')
process.chdir(__dirname)
const dest=resolve(process.argv.slice(2).find(arg=>!arg.startsWith('--'))||'dist'),publicDir=join(dest,'play')
const assets=resolve('../../packages/client/public/art')
const opts={bundle:true,nodePaths:(process.env.NODE_PATH||'').split(delimiter),
 absWorkingDir:__dirname,alias:{ws:require.resolve("ws"),'@upclass/shared':resolve('../../packages/shared/src'),colyseus:'@colyseus/shared-types'},
 define:{'import.meta.env':JSON.stringify({BASE_URL:'/'}),'process.env.WS_NO_BUFFER_UTIL':'"1"','process.env.WS_NO_UTF_8_VALIDATE':'"1"'}}
mkdirSync(publicDir,{recursive:true})
for(const [name,file] of Object.entries({'hunt':'server.mjs','check':'check.mjs'})){
 buildSync({...opts,entryPoints:[file],outfile:join(dest,name+'.cjs'),platform:'node',target:'node24',format:'cjs',
 banner:{js:"const moduleURL=require('node:url').pathToFileURL(__filename).href;"},
 define:{...opts.define,'import.meta.url':'moduleURL'}})
}
buildSync({...opts,alias:{...opts.alias,phaser:require.resolve('phaser',{paths:[resolve('../../packages/client'),...opts.nodePaths]})},
 define:{...opts.define,'process.env':'{}'},format:'esm',entryPoints:['scene.mjs','field.css'],outdir:publicDir,platform:'browser',target:'es2022',minify:true,external:['/prompt.ttf','/skills.png']})
buildSync({absWorkingDir:__dirname,entryPoints:['../../packages/client/src/art/world/bitmap-worker.ts'],bundle:true,platform:'browser',format:'esm',outfile:join(publicDir,'bitmap-worker.ts')})
if(!process.argv.includes('--code-only'))for(const file of ['v64','v71/map/meadow-01.webp','youngleaf/concepts.png'])
 cpSync(join(assets,file),join(publicDir,'art',file),{recursive:true})
for(const [name,file] of Object.entries({'index.html':'index.html',
 'skills.png':'../mage-ii-board/icons.png',
 'fire.webp':'../../packages/client/public/art/mage-career/frostfire.webp',
 'stone.webp':'../../packages/client/public/art/mage-career/thunderstone.webp',
 'grip.webp':'../../packages/client/src/art/world/codex/mage/mage-a.webp',
 'prompt.ttf':'../field-hud/prompt/Prompt-SemiBold.ttf','OFL.txt':'../field-hud/prompt/OFL.txt'}))
 cpSync(file,join(publicDir,name))
cpSync('Start-Mage-II.cmd',join(dest,'Start-Mage-II.cmd'))
console.log('Built',dest)
