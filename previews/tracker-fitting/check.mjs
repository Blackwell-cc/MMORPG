import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {render} from './fit.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const file=f=>new URL(f,import.meta.url)
const writing=process.argv.includes('--write')
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
 const page=await browser.newPage({viewport:{width:1320,height:850}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 for(const name of ['tracker-sword','tracker-shield','traveler-shield']){
   const publicArt=readFileSync(file('../../packages/client/public/art/v93-extra/'+name+'.png'))
   assert.ok(publicArt.equals(readFileSync(file('../../art/final/items-v93/png/'+name+'.png'))))
 }
 await page.route('https://pose.test/**',route=>{
   const path=new URL(route.request().url()).pathname.slice(1)
   if(!path)return route.fulfill({body:'<!DOCTYPE html><title>G7.71</title>',contentType:'text/html'})
   if(!/^packages\/client\/(src\/art\/world\/|public\/art\/)/.test(path))return route.abort()
   // G7.71 was approved at master resolution. G7.59's runtime copies are covered in live.mts.
   const asset=path.replace(/^packages\/client\/public\/art\/outfit03\//,'art/final/outfit03/')
   return route.fulfill({body:readFileSync(file('../../'+asset)),contentType:path.endsWith('.png')?'image/png':'text/javascript'})
 })
 await page.goto('https://pose.test/')
 const frames=await page.evaluate(render)
 const differences=await page.evaluate(async frames=>{
   const cv=document.createElement('canvas')
   cv.width=800;cv.height=960
   const ctx=cv.getContext('2d',{willReadFrequently:true})
   const layers=[]
   for(const key of ['original','sword','shield','both']){
     const im=new Image()
     im.src='data:image/png;base64,'+frames[key]
     await im.decode()
     ctx.clearRect(0,0,800,960)
     ctx.drawImage(im,0,0)
     layers.push(new Uint32Array(ctx.getImageData(0,0,800,960).data.buffer))
   }
   const [base,right,left,both]=layers
   let a=0,b=0,overlap=0,unexpected=0,coords=[]
   for(let i=0;i<base.length;i++){
     const r=base[i]!==right[i],l=base[i]!==left[i]
     if(r)a++
     if(l)b++
     if(r&&l){overlap++;if(coords.length<20)coords.push([i%800,Math.floor(i/800)])}
     if(both[i] !== (r?right[i]:left[i]) || ((r||l)&&i<440*800))unexpected++
   }
   return {a,b,overlap,unexpected,coords}
 },frames)
 console.log(differences)
 assert.ok(differences.a>0&&differences.b>0)
 assert.equal(differences.unexpected,0)
 assert.equal(differences.overlap,0)
 for(const [key,base64] of Object.entries(frames)){
   const png=Buffer.from(base64,'base64')
   if(writing)writeFileSync(file(key+'.png'),png)
   else assert.ok(png.equals(readFileSync(file(key+'.png'))),key)
 }
 await page.goto(file('index.html').href)
 async function ready(){
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
 }
 await ready()
 if(writing)await page.screenshot({path:fileURLToPath(file('review.png')),fullPage:true})
 await page.evaluate(()=>{
   const labels={original:'อุปกรณ์เดิม',sword:'เปลี่ยนเฉพาะดาบ',shield:'เปลี่ยนเฉพาะโล่',both:'ดาบและโล่พรานป่า'}
   document.querySelector('h1').textContent='เปรียบเทียบการสวมทีละชิ้น'
   const grid=document.querySelector('.grid')
   grid.className=''
   grid.id='compare'
   grid.innerHTML=Object.entries(labels).map(([k,text])=>'<div class="panel"><h2>'+text+'</h2><div class="stage"><img src="'+k+'.png"></div><div class="mini"><img src="'+k+'.png"></div></div>').join('')
   document.querySelector('footer').textContent='แถวล่างแสดงขนาดตามสเกลโลกของเกมที่ซูม 100% บนภาพต้นฉบับ'
 })
 await ready()
 if(writing)await page.locator('main').screenshot({path:fileURLToPath(file('compare.png'))})
 for(const width of [1280,960,390]){
   await page.setViewportSize({width,height:850})
   await page.reload()
   await ready()
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 console.log('Idle frames and approved source icons OK')
}finally{await browser.close()}
