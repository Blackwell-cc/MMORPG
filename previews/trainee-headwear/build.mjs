import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {bridge} from '../mage-b-fit/bridge.mjs'
const {build}=createRequire(new URL('../mage-b-fit/package.json',import.meta.url))('esbuild')
const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8').replaceAll('\r','')
const base=name=>read('../trainee-motion/'+name)
function patch(src,a,b){
 assert.ok(src.includes(a),'Missing G7.53 marker: '+a)
 return src.replace(a,()=>b)
}
const slots={name:'headwear-preview',setup(b){
 b.onLoad({filter:/trainee-motion[\\/]cloth\.mjs$/},()=>({
   contents:"import {oak} from '../trainee-headwear/oak.mjs'\n"+patch(base('cloth.mjs'),'if(k.band)wrap(c,img.band)',"if(k.band==='oak')oak(c,img.oak);else if(k.band)wrap(c,img.band)"),loader:'js'
 }))
 b.onLoad({filter:/trainee-motion[\\/]view\.mjs$/},()=>{
   let src=patch(base('view.mjs'),'const files={',"const files={oak:'oak.png',")
   src=patch(src,'band:true',"band:'oak'")
   src=patch(src,'for(const b of document.querySelectorAll',`el('#band').onclick=()=>{kit.band='oak';paint()}
   el('#old').onclick=()=>{kit.band='old';paint()}
   el('#none').onclick=()=>{kit.band=null;paint()}
   for(const b of document.querySelectorAll`)
   src=patch(src,"el('#play').textContent",`on(el('#band'),kit.band==='oak');on(el('#old'),kit.band==='old');on(el('#none'),!kit.band)
   el('#play').textContent`)
   src=patch(src,"'ทหารฝึกหัด 03     ·     '+names[i]","(k.band==='oak'?'คาดหัวใบโอ๊ก':k.band?'คาดหัว B เดิม':'ถอดคาดหัว')+'     ·     '+names[i]")
   src=patch(src,'close?707:675,close?1.55:.83','close?997:675,close?1.58:.83')
   return {contents:src,loader:'js'}
 })

 b.onLoad({filter:/shared-shirt[\\/]actor\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {tank};',loader:'js'
 }))
 b.onLoad({filter:/trainee-slots[\\/]wardrobe\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {wrap};',loader:'js'
 }))
 b.onLoad({filter:/archer-a-rig[\\/]archery\.mjs$/},args=>{
   const s=readFileSync(args.path,'utf8')
   return {contents:s.slice(0,s.indexOf('import {actor'))+s.slice(s.indexOf('function fingers'),s.indexOf('export function player'))+'\nexport {fingers};',loader:'js'}
 })
 b.onLoad({filter:/traveler-motion[\\/]timeline\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {settle};',loader:'js'
 }))
 b.onLoad({filter:/[\\/]mage[\\/]mage\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {portrait,staff2,duration,release};',loader:'js'
 }))
}}
import {fileURLToPath} from 'node:url'
const field=base('index.html').match(/window\.field=(\{.*?\});/)[1]
assert.equal(JSON.parse(field).zone.y,2304)
const out=await build({entryPoints:['../trainee-motion/view.mjs'],absWorkingDir:fileURLToPath(file('./')),plugins:[bridge,slots],bundle:true,minify:true,write:false,target:'es2022',charset:'utf8',format:'iife'})
let html=patch(base('template.html'),'/*DATA*/',field)
html=patch(html,'<button id="band">ผ้าคาดหัว B</button>','<button id="band">ใบโอ๊ก</button><button id="old">B เดิม</button><button id="none">ถอดคาดหัว</button>')
html=patch(html,'ขยายรอยต่อ','ขยายศีรษะ')
html=patch(html,'/*APP*/',out.outputFiles[0].text)
if(process.argv.includes('--write'))writeFileSync(file('index.html'),html)
else assert.ok(html===read('index.html'),'Rebuild with --write')
