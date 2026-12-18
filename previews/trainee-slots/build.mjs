import {fileURLToPath} from 'node:url'
import {bridge} from '../mage-b-fit/bridge.mjs'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {build}=createRequire(new URL('../mage-b-fit/package.json',import.meta.url))('esbuild')
const exportsForPreview={name:'still',setup(b){
 for(const [filter,keys] of [[/shared-shirt[\\/]actor\.mjs$/,'tank'],[/[\\/]mage[\\/]mage\.mjs$/,'portrait,staff2,duration,release']])
   b.onLoad({filter},args=>({contents:readFileSync(args.path,'utf8')+'\nexport {'+keys+'};',loader:'js'}))
}}
const here=f=>new URL(f,import.meta.url)
const code=(await build({entryPoints:[fileURLToPath(here('view.mjs'))],plugins:[bridge,exportsForPreview],format:'iife',bundle:true,write:false,minify:true,target:'es2022',charset:'utf8'})).outputFiles[0].text
const read=f=>readFileSync(here(f),'utf8').replaceAll('\r','')
const html=read('template.html').replace('/*APP*/',()=>code)
if(process.argv.includes('--write'))writeFileSync(here('index.html'),html)
else assert.ok(html===read('index.html'),'Regenerate with --write')
