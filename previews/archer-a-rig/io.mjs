import {createCanvas,loadImage,art,project,paths,requireTools} from '../warrior-rig-v99/io.mjs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {adaptWardrobe} from './wardrobe-bridge.mjs'
const {build}=createRequire(import.meta.url)('esbuild')
export const dir=fileURLToPath(new URL('./',import.meta.url)),out=project+'coord/screens-archer-a/'
fs.mkdirSync(out,{recursive:true})
export {createCanvas,project,requireTools}
export const sources={...paths,archer:'previews/archer-stills-v1/a.png'}
export const fabrics=['hunter','mantles','scholar','atlas-jacket','atlas-sky','atlas-focus']
export const img={...await art(),archer:await loadImage(project+sources.archer)}
export const save=(cv,name)=>fs.writeFileSync(out+name+'.png',cv.toBuffer('image/png'))
const bridge={name:'archer-wardrobe',setup(b){
 b.onLoad({filter:/[\\/]warrior-rig-v99b[\\/]wardrobe\.mjs$/},args=>{
  return {contents:adaptWardrobe(fs.readFileSync(args.path,'utf8')),loader:'js'}
 })
}}
export async function bundle(file,format='esm'){
 return (await build({entryPoints:[dir+file+'.mjs'],bundle:true,write:false,format,plugins:[bridge],charset:'utf8',platform:'browser',target:'es2022',minify:format==='iife'})).outputFiles[0].text
}
export const mod=async file=>import('data:text/javascript;base64,'+Buffer.from(await bundle(file)).toString('base64'))
process.on('uncaughtException',e=>{console.error(String(e.stack).replace(/data:text\/javascript;base64,[a-zA-Z0-9+/=]+/g,'bundle'));process.exitCode=1})
