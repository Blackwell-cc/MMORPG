import {bundle} from '../mage-b-fit/bridge.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {sizes,solve} from '../warrior-rig-v99/skeleton.mjs'
const local=p=>new URL(p,import.meta.url)
const req=createRequire(local('../npc-motion-v71/package.json'))
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const src=readFileSync(local('../../art/final/warrior-v8/idle.png')).toString('base64')
const app=await bundle('../warrior-base-review/still.mjs','iife')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:app})
 const {png,r}=await page.evaluate(async data=>{
   const face=new Image()
   face.src='data:image/png;base64,'+data
   await face.decode()
   return window.renderBase(face)
 },src)
 const rest=solve()
 function same(a,b){
   if(typeof b==='number')return assert.ok(Math.abs(a-b)<1e-8)
   for(const key of Object.keys(b))same(a[key],b[key])
 }
 for(const name of ['root','chest','neck','head','near','far'])same(r[name],rest[name])
 for(const side of ['right','left']){
   const {shoulder,elbow,hand}=r[side]
   const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
   assert.equal(length(shoulder,rest[side].shoulder),0)
   assert.ok(Math.abs(length(shoulder,elbow)-sizes.upper)<1e-6)
   assert.ok(Math.abs(length(elbow,hand)-sizes.fore)<1e-6)
 }
 const buf=Buffer.from(png.split(',')[1],'base64')
 if(process.argv.includes('--write'))writeFileSync(local('warrior.png'),buf)
 else assert.ok(readFileSync(local('warrior.png')).equals(buf),'Check renderer or preview changes')
 console.log('V99g rest anchors and limb lengths passed. PNG bytes',buf.length)
}finally{await browser.close()}
