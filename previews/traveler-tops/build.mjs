import {bundle} from '../mage-b-fit/bridge.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const local=p=>new URL(p,import.meta.url)
const req=createRequire(local('../npc-motion-v71/package.json'))
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const src=readFileSync(local('../../art/final/warrior-v8/idle.png')).toString('base64')
const app=await bundle('../traveler-tops/selected-a.mjs','iife')
const browser=await chromium.launch({channel:'chrome'})
try {
 const page=await browser.newPage()
 await page.addScriptTag({content:app})
 const {base,images}=await page.evaluate(async data=>{
   const face=new Image()
   face.src='data:image/png;base64,'+data
   await face.decode()
   const result=await window.compareTops(face)
   Object.assign(result.images,await window.reviewA(face,result.images.A))
   return result
 },src)
 const decode=png=>Buffer.from(png.split(',')[1],'base64')
 assert.ok(readFileSync(local('../warrior-base-review/warrior.png')).equals(decode(base)),'Base must match G7.34')
 for(const [name,data] of Object.entries(images)){
   const file=local(name+'.png')
   if(process.argv.includes('--write') && name.startsWith('classic-'))writeFileSync(file,decode(data))
   else assert.ok(readFileSync(file).equals(decode(data)),name)
 }
 console.log('G7.34 reference identical. Full pose, framing and pixels outside top checked for A/B/C and detailed A.')
}finally{await browser.close()}
