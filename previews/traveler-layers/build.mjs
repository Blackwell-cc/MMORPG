import {fileURLToPath} from 'node:url'
import {bridge} from '../mage-b-fit/bridge.mjs'
import {createRequire} from 'node:module'
const {build}=createRequire(new URL('../mage-b-fit/package.json',import.meta.url))('esbuild')
const mage={name:'mage-preview',setup(b){
 b.onLoad({filter:/shared-shirt[\\/]actor\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {tank};',loader:'js'
 }))
 b.onLoad({filter:/traveler-motion[\\/]timeline\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {settle};',loader:'js'
 }))
 b.onLoad({filter:/[\\/]mage[\\/]mage\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8')+'\nexport {portrait,staff2,duration,release};',loader:'js'
 }))
}}
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const here=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(here(f),'utf8')
const code=(await build({entryPoints:[fileURLToPath(here('view.mjs'))],plugins:[bridge,mage],
  format:'iife',bundle:true,minify:true,write:false,target:'es2022',charset:'utf8'})).outputFiles[0].text
const html=read('template.html').replace('/*APP*/',()=>code)
if(process.argv.includes('--write'))writeFileSync(here('index.html'),html)
else assert.equal(read('index.html').replaceAll('\r',''),html.replaceAll('\r',''))
console.log('Fitting room bundle checked')
