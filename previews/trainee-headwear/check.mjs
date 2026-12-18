import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const file=f=>fileURLToPath(new URL(f,import.meta.url))
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1280,height:980}})
 page.on('pageerror',e=>console.error(e))
 const root=new URL('../../',import.meta.url)
 await page.route('https://slots.test/**',route=>{
   const url=new URL(new URL(route.request().url()).pathname.slice(1),root)
   if(!url.href.startsWith(root.href))return route.abort()
   return route.fulfill({path:fileURLToPath(url)})
 })
 await page.goto('https://slots.test/previews/trainee-headwear/index.html?test')
 await page.waitForFunction(()=>window.review||window.failed,null,{timeout:8000})
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 const render=async(t,n,zoom=false,side=1)=>{
   const data=await page.evaluate(([t,zoom,side])=>{
     window.review.frame(t,undefined,side,zoom)
     return document.querySelector('canvas').toDataURL().split(',')[1]
   },[t,zoom,side])
   writeFileSync(file(n+'.png'),Buffer.from(data,'base64'))
 }
 const compare=await page.evaluate(()=>{
   const {poses,draw,full}=window.review
   const cv=document.createElement('canvas');cv.width=1240;cv.height=970
   const c=cv.getContext('2d',{willReadFrequently:true})
   const text=(str,x,y,size,col='#fcf0d8')=>{c.fillStyle=col;c.font=size+'px Prompt';c.textAlign='center';c.fillText(str,x,y)}
   const rect=(x,y,w,h,r,fill)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()}
   rect(0,0,1240,970,0,'#102b27')
   text('UPCLASS   /   ทุ่งใบอ่อน',164,44,20,'#b4cdbb')
   text('ผ้าคาดหัวใบโอ๊ก',620,48,32,'#ffda90')
   text('ทหารฝึกหัด 03',1103,44,21,'#b4cdbb')
   const {rigs}=poses(560)
   const shadow=new Image();shadow.src='../../art/final/warrior-v8/shadow.png'
   return shadow.decode().then(()=>{
     for(const [id,r] of rigs.entries()){
       const mid=220+id*400
       for(const old of [false,true]){
         const y=old?659:73,h=old?286:570
         const g=c.createRadialGradient(mid,y+h*.45,5,mid,y+h*.45,h*.8)
         g.addColorStop(0,'#fff9e7');g.addColorStop(1,old?'#d5c7ad':'#e6d3ae')
         c.save();rect(mid-192,y,384,h,18,g);c.clip()
         c.save()
         c.translate(mid,old?1157:598)
         c.scale(1.035,1.035)
         if(!old)c.drawImage(shadow,-165,-31,330,62)
         draw(c,r,id,{...full,band:old?'old':'oak',weapon:false});c.restore()
         if(!old){
           rect(mid-192,y,384,50,0,'#235049')
           text(['Warrior','Mage','Archer'][id],mid,y+34,23)
         }else{
           rect(mid-179,y+13,82,34,17,'#56483e')
           text('B เดิม',mid-138,y+37,17)
         }
         c.restore()
       }
     }
     return cv.toDataURL().split(',')[1]
   })
 })
 writeFileSync(file('compare.png'),Buffer.from(compare,'base64'))
 await render(560,'close',true); await render(3200,'field')
 const count=await page.evaluate(()=>{
   const {poses,draw,full}=window.review
   const canvas=document.createElement('canvas');canvas.width=520;canvas.height=580
   const c=canvas.getContext('2d',{willReadFrequently:true})
   let n=0
   for(const ms of [560,3050,5620,7780,7800,8060,8100,8380])for(const side of [1,-1]){
     const rigs=poses(ms).rigs
     for(const [id,r] of rigs.entries()){
       const render=band=>{
         c.reset();c.translate(260,520);c.scale(side,1)
         draw(c,r,id,{...full,band})
         return c.getImageData(0,0,520,580).data
       }
       const base=render(null),oak=render('oak')
       let changes=0
       for(let i=0;i<base.length;i+=4){
         if(base[i]===oak[i]&&base[i+1]===oak[i+1]&&base[i+2]===oak[i+2]&&base[i+3]===oak[i+3])continue
         const dx=side*((i/4)%520-260)-r.neck.x,dy=Math.floor(i/2080)-520-r.neck.y
         const a=r.neck.a*Math.PI/180
         const y=-dx*Math.sin(a)+dy*Math.cos(a)
         if(y> -56||y< -151)throw Error('Outside hair zone '+[ms,id,side,y])
         changes++
       }
       if(changes<2400)throw Error('Band not visible '+[ms,id,side])
       n++
     }
   }
   return n
 })
 console.log('Hair-zone checks',count)
 await page.goto(new URL('index.html?test',import.meta.url).href)
 await page.waitForFunction(()=>window.review||window.failed,null,{timeout:12000})
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 for(const key of ['old','none','band','zoom','flip']){
   await page.click('#'+key)
   if(key!=='flip')assert.equal(await page.locator('#'+key).getAttribute('aria-pressed'),'true')
 }
 await page.click('[data-i="3"]')
 await page.waitForFunction(()=>Number(document.querySelector('input').value)>7520)
 await page.click('#play')
 assert.equal(await page.locator('#play').innerText(),'เล่น')
 console.log('PASS local file, old, none, oak, zoom, flip, attack, pause')
}finally{await browser.close()}
