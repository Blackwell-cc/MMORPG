import {bundle} from '../mage-b-fit/bridge.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const local=p=>new URL(p,import.meta.url)
const req=createRequire(local('../npc-motion-v71/package.json'))
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const src=p=>'data:image/png;base64,'+readFileSync(local(p)).toString('base64')
const urls=[src('../../art/final/warrior-v8/idle.png'),src('traveler-a.png'),src('../warrior-base-review/warrior.png')]
const app=await bundle('../traveler-body-slot/app.mjs','iife')
const checks=await bundle('../traveler-body-slot/binds.mjs','iife')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:app})
 await page.addScriptTag({content:checks})
 const result=await page.evaluate(async urls=>{
   async function image(src){
     const img=new Image()
     img.src=src;await img.decode()
     return img
   }
   const [face,texture,portrait]=await Promise.all(urls.map(image))
   const before=window.renderBase(face)
   const dressed=window.dressWarrior(face,texture,portrait)
   const after=window.renderBase(face)
   if(JSON.stringify(before.r)!==JSON.stringify(dressed.r))throw Error('Pose changed')
   if(before.png!==after.png)throw Error('Removal changed the original')
   const v=document.createElement('canvas')
   v.width=640;v.height=840
   const c=v.getContext('2d',{willReadFrequently:true})
   async function pixels(src){
     c.drawImage(await image(src),0,0)
     return c.getImageData(0,0,v.width,v.height).data
   }
   const a=await pixels(before.png),b=await pixels(dressed.png)
   let minX=640,minY=840,maxX=0,maxY=0,count=0
   for(let k=0;k<a.length;k+=4){
     if(![0,1,2,3].some(i=>a[k+i]!==b[k+i]))continue
     const x=(k/4)%640,y=Math.floor(k/2560)
     minX=Math.min(x,minX);minY=Math.min(y,minY)
     maxX=Math.max(x,maxX);maxY=Math.max(y,maxY)
     count++
   }
   const zoom=await image(window.dressWarrior(face,texture,portrait,4).png)
   v.width=880;v.height=600
   c.drawImage(zoom,370,852,880,600,0,0,880,600)
   return {portrait:window.checkPortrait(face,before.r,a,b),samples:window.checkBinds(texture),detail:v.toDataURL(),base:before.png,full:dressed.png,bounds:[minX,minY,maxX,maxY,count],size:[texture.naturalWidth,texture.naturalHeight]}
 },urls)
 const decode=url=>Buffer.from(url.split(',')[1],'base64')
 console.log('Texture',result.size,'Difference bounds + pixel count',result.bounds)
 assert.ok(readFileSync(local('../warrior-base-review/warrior.png')).equals(decode(result.base)),'G7.34 mismatch')
 console.log('Sampled bindings',result.samples,'Identical portrait pixels',result.portrait)
 assert.deepEqual(result.samples,{frames:288,failed:0})
 const [x0,y0,x1,y1,count]=result.bounds
 assert.ok(x0>=170&&y0>=345&&x1<=460&&y1<=565&&count>30000)
 assert.deepEqual(result.size,[1435,1096])
 const detail=local('detail.png')
 if(process.argv.includes('--write'))writeFileSync(detail,decode(result.detail))
 else assert.ok(readFileSync(detail).equals(decode(result.detail)))
 const file=local('equipped.png')
 if(process.argv.includes('--write'))writeFileSync(file,decode(result.full))
 else assert.ok(readFileSync(file).equals(decode(result.full)))
 await page.setViewportSize({width:1040,height:900})
 await page.goto(local('index.html').href)
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 if(process.argv.includes('--write'))writeFileSync(local('compare.png'),await page.locator('#review').screenshot())
 for(const width of [390,1040]){
   await page.setViewportSize({width,height:900})
   for(const index of [2,1,0]){
     await page.locator('button').nth(index).click()
     assert.equal(await page.locator('figure:visible').count(),index?1:2)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
 }
}finally{await browser.close()}
