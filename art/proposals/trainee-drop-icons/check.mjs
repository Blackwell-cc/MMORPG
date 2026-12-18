import {createRequire} from 'node:module'
import path from 'node:path'
import url from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='art/proposals/trainee-drop-icons/'
const {chromium}=createRequire(new URL('../../../previews/npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const gear=JSON.parse(fs.readFileSync(dir+'items.json'))
const original=JSON.parse(fs.readFileSync('previews/drop-sources/registry.json'))
assert.equal(gear.length,2)
for(const g of gear){
 const item=original.items.find(t=>t.id===g.itemTypeId)
 assert.equal(item.name,g.name)
 assert.equal(item.slot,g.slot)
 assert.equal(item.level,g.minLevel)
 assert.equal(item.sources[0].monster,g.monster)
 assert.equal(original.monsters[g.monster].name,g.from)
 assert.deepEqual(original.monsters[g.monster].range,g.range)
}

const browser=await chromium.launch({channel:'chrome'})
try{
const page=await browser.newPage({viewport:{width:1248,height:790}})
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
 return [im.alt,cv.width,cv.height,x0,x1,y0,y1]
 })
})
assert.equal(a.length,2)
assert.equal(await page.locator('.q-icon').count(),6)
assert.deepEqual(await page.evaluate(()=>gear),gear)
console.log(a)
await page.locator('main').screenshot({path:dir+'review.png'})
await page.click('button:last-child')
await page.locator('main').screenshot({path:dir+'mage.png'})
await page.goto(url.pathToFileURL(path.resolve(dir,'index.html')).href)
await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())))
await page.setViewportSize({width:375,height:740})
if(!await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.images.length===9))throw Error('mobile')
await page.click('button:last-child')
assert.equal(await page.locator('figure.mage').count(),1)
await page.click('button:first-child')
assert.equal(await page.locator('figure.mage').count(),0)
}finally{await browser.close()}
