import {createCanvas,loadImage,art,project,paths,requireTools} from '../warrior-rig-v99/io.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {build}=createRequire(import.meta.url)('esbuild')
export const dir=fileURLToPath(new URL('./',import.meta.url)),out=project+'coord/screens-archer-a/'
fs.mkdirSync(out,{recursive:true})
export {createCanvas,project,requireTools}
export const sources={...paths,archer:'previews/archer-stills-v1/a.png'}
export const fabrics=['hunter','mantles','scholar','atlas-jacket','atlas-sky','atlas-focus']
export const img={...await art(),archer:await loadImage(project+sources.archer)}
export const save=(cv,name)=>fs.writeFileSync(out+name+'.png',cv.toBuffer('image/png'))
// Read the same slot painters as Mage Folio. Only expose additional entry points in memory.
// Split at the existing joint call to let cuffs move between classes independently of sleeves.
function split(src,fn,end,args,marker,upper,lower){
 const start=src.indexOf('function '+fn+'('),finish=src.indexOf(end,start)
 const code=src.slice(start,finish),at=code.indexOf(marker),shoulder=code.search(/(?:pivot|joint)\(c,b\.shoulder/)
 assert(start>=0&&finish>start&&at>shoulder&&shoulder>0,'slot source changed: '+fn)
 const upperBody=code.slice(shoulder,at),lowerBody=code.slice(at,code.lastIndexOf('}'))
 return '\nexport function '+upper+'('+args+'){'+code.slice(code.indexOf('{')+1,shoulder)+upperBody+'}\nexport function '+lower+'('+args+'){'+code.slice(code.indexOf('{')+1,shoulder)+lowerBody+'}\n'
}
const bridge={name:'archer-wardrobe',setup(b){
 b.onLoad({filter:/[\\/]warrior-rig-v99b[\\/]wardrobe\.mjs$/},args=>{
  const s=fs.readFileSync(args.path,'utf8').replaceAll('\r\n','\n')
  // Break out the shared trouser and move the glove draw to the active wrist slot.
  const thigh=s.slice(s.indexOf('function leg('),s.indexOf('  boot(c,b,wolf,near);',s.indexOf('function leg('))).replace('function leg(','export function thigh(')+'}\n'
  assert(thigh.includes('pivot(c,b.hip') && !thigh.includes('boot('))
  const weapons=s.replaceAll('  glove(c);\n','')
  assert.equal(s.split('  glove(c);\n').length,3)
  return {contents:weapons+'\nexport {head,torso,boot,sword,shield,glove};\n'+thigh+split(s,'armParts','function glove','c,b,wolf','pivot(c,b.elbow','upperArm','lowerArm'),loader:'js'}
 })
}}
export async function bundle(file,format='esm'){
 return (await build({entryPoints:[dir+file+'.mjs'],bundle:true,write:false,format,plugins:[bridge],charset:'utf8',platform:'browser',target:'es2022',minify:format==='iife'})).outputFiles[0].text
}
export const mod=async file=>import('data:text/javascript;base64,'+Buffer.from(await bundle(file)).toString('base64'))
process.on('uncaughtException',e=>{console.error(String(e.stack).replace(/data:text\/javascript;base64,[a-zA-Z0-9+/=]+/g,'bundle'));process.exitCode=1})
