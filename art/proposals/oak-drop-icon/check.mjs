import {createRequire} from 'node:module'
import path from 'node:path'
import url from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='art/proposals/oak-drop-icon/'
const {chromium}=createRequire(new URL('../../../previews/npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const gear=JSON.parse(fs.readFileSync(dir+'items.json'))
const original=JSON.parse(fs.readFileSync('previews/drop-sources/registry.json'))
assert.equal(gear.length,3)
for(const g of gear){
 const item=original.items.find(t=>t.id===g.itemTypeId)
 if(g.slot!=='head')assert.equal(item.name,g.name)
 else assert.equal(item.id,'hat.leather-cap')
 assert.equal(item.slot,g.slot)
 assert.equal(item.level,g.minLevel)
 assert.equal(item.sources[0].monster,g.monster)
 assert.equal(original.monsters[g.monster].name,g.from)
 assert.deepEqual(original.monsters[g.monster].range,g.range)
}

const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage({viewport:{width:1376,height:790}})
await page.route('https://icons.test/**',route=>{
 const f=path.resolve(new URL(route.request().url()).pathname.slice(1))
 return f.startsWith(path.resolve('.')+path.sep)?route.fulfill({path:f}):route.abort()
})
await page.goto('https://icons.test/'+dir+'index.html')
const a=await page.evaluate(async()=>{
 await document.fonts.ready
 await Promise.all([...document.images].map(i=>i.decode()))
 return [...document.querySelectorAll('.hero img')].map(im=>{
 const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight
 const c=cv.getContext('2d');c.drawImage(im,0,0)
 const rgba=c.getImageData(0,0,cv.width,cv.height).data
 let x0=cv.width,x1=0,y0=cv.height,y1=0
 for(let i=3;i<rgba.length;i+=4)if(rgba[i]>95){
 const k=(i-3)/4,x=k%cv.width,y=Math.floor(k/cv.width)
 x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
 }
 if(x0<=0||x1>=cv.width-1||y0<=0||y1>=cv.height-1||x0>=x1)throw Error(im.alt)
 if(cv.width!==1254||cv.height!==1254)throw Error('dimensions')
 if(im.alt==='ผ้าคาดหัวใบโอ๊ก'&&rgba[4*(cv.width*627+627)+3]>0)throw Error('filled opening')
 return [im.alt,cv.width,cv.height,x0,x1,y0,y1]
 })
})
assert.equal(a.length,3)
assert.equal(await page.locator('.q-icon').count(),9)
assert.deepEqual(await page.evaluate(()=>gear),gear)
console.log(a)
await page.locator('main').screenshot({path:dir+'review.png'})
const approved=JSON.parse(fs.readFileSync('art/proposals/trainee-drop-icons/items.json'))
assert.deepEqual(gear.slice(1),approved.map(t=>({...t,icon:'../trainee-drop-icons/'+t.icon})))
for(const im of await page.locator('.q-icon').all()){
 const r=await im.boundingBox()
 assert.equal(r.width,56);assert.equal(r.height,56)
 assert.equal(await im.locator('.q-lv').innerText(),'Lv.1')
}
await page.goto(url.pathToFileURL(path.resolve(dir,'index.html')).href)
await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())))
for(const width of [375,850,1376]){
 await page.setViewportSize({width,height:790})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.images.length===13))
 for(const [i,hero] of ['Warrior','Mage','Archer'].entries()){
   await page.getByRole('button',{name:hero}).click()
   assert.ok((await page.locator('figcaption').innerText()).includes(hero))
   const x=await page.locator('.crop').evaluate(n=>(n.getBoundingClientRect().x-n.firstChild.getBoundingClientRect().x)/n.getBoundingClientRect().width)
   assert.ok(Math.abs(x-(28+400*i)/384)<.001)
 }
}
console.log('PASS · 3 transparent icons · 9 badges · 3 classes · 375/850/1376 px')
}finally{await browser.close()}
