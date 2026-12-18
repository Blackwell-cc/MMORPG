import {fileURLToPath} from 'node:url'
import {bridge} from '../mage-b-fit/bridge.mjs'
import {createRequire} from 'node:module'
const {build}=createRequire(new URL('../mage-b-fit/package.json',import.meta.url))('esbuild')
const mage={name:'mage-preview',setup(b){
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
import {readFileSync,writeFileSync} from 'node:fs'
import {MEADOW_01} from '../../packages/shared/src/data/maps.ts'
import {PLAYER} from '../../packages/shared/src/data/player.ts'
import {compileCollision,isBlocked} from '../../packages/shared/src/rules/collision.ts'
import assert from 'node:assert/strict'
const here=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(here(f),'utf8')
const zone={x:4320,y:2304,width:800,left:3660,top:1640,w:2060,h:1140}
const field=compileCollision(MEADOW_01)
for(let x=zone.x;x<=zone.x+zone.width;x++)assert.ok(!isBlocked(field,x,zone.y,PLAYER.bodyRadius),'Blocked at '+x)
const m=JSON.parse(read('../../art/final/meadow-v64/manifest.json'))
const order={water:0,deck:1,depth:2}
const layers=[]
function add(file,x,y,w,h,flip=false,front=false){
 if(x+w>zone.left&&x<zone.left+zone.w&&y+h>zone.top&&y<zone.top+zone.h)
   layers.push([file,x-zone.left,y-zone.top,w,h,!!flip,front])
}
for(const t of m.tiles)add(t.file,t.x,t.y,t.worldWidth,t.worldHeight)
const S=o=>m.sprites[o.id]
const layer=o=>order[S(o).layer]
for(const o of MEADOW_01.props.filter(S).sort((a,b)=>layer(a)-layer(b)||a.y-b.y)){
 const d=S(o),k=d.worldHeight/d.cell[1],front=d.layer==='depth'&&o.y>zone.y
 if(d.shadow){
   const [x,y]=d.shadow
   add(m.shadow.file,o.x-x,o.y-y,x*2,y*2,false,front)
 }
 add(d.file,o.x-(o.flip?d.worldWidth-d.anchor[0]*k:d.anchor[0]*k),o.y-d.anchor[1]*k,d.worldWidth,d.worldHeight,o.flip,front)
}
const code=(await build({entryPoints:[fileURLToPath(here('view.mjs'))],plugins:[bridge,mage],
  format:'iife',bundle:true,minify:true,write:false,target:'es2022',charset:'utf8'})).outputFiles[0].text
const html=read('template.html').replace('/*DATA*/',()=>JSON.stringify({zone,layers})).replace('/*APP*/',()=>code)
if(process.argv.includes('--write'))writeFileSync(here('index.html'),html)
else assert.equal(read('index.html').replaceAll('\r',''),html.replaceAll('\r',''))
console.log('meadow-01',layers.length,'layers, 801 walkable points')
