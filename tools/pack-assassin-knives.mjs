// Export Image Gen sprite sheets. Each entry locates the grip and tip in sheet pixels.
// The same PNG is shared by the inventory, main hand and off hand.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const sheets=[
 {x:[0,427,837,1254],y:[0,416,821,1254],items:[
  ['young',129,326,398,30],['wasp',527,317,802,32],['crystal',939,324,1212,32],
  ['pollen',129,732,391,438],['maple',526,734,798,439],['slate',938,729,1207,444],
  ['warden',124,1144,385,846],['oak',529,1144,799,846],['ember',947,1139,1187,837]
 ]},
 {x:[0,512,1024,1536],y:[0,512,1024],items:[
  ['solar',154,392,461,38],['tower',667,390,955,39],['camp',1161,397,1459,40],
  ['mill',142,886,458,548],['amber',650,897,948,548],['ring',1167,893,1466,547]
 ]},
 {x:[0,512,1024,1536],y:[0,512,1024],items:[
  ['wind',167,390,470,39],['traveler',661,379,973,43],['tracker',1191,381,1475,40],
  ['training',161,893,463,553],['wolf',660,885,973,548],['moon',1158,896,1455,545]
 ]}
]
const files=process.argv.slice(2)
assert.equal(files.length,3,'Supply three source PNG sheets in order')
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 for(const [i,file] of files.entries()){
  const results=await page.evaluate(async({src,x,y,items})=>{
   const im=new Image()
   im.src=src
   await im.decode()
   if(im.width!==x.at(-1)||im.height!==y.at(-1))throw Error('Wrong source dimensions')
   return items.map(([key,gx,gy,tx,ty],k)=>{
    const col=k%3,row=Math.floor(k/3),sx=x[col],sy=y[row],w=x[col+1]-sx,h=y[row+1]-sy
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=256
    const c=canvas.getContext('2d')
    c.imageSmoothingQuality='high'
    const scale=219/Math.hypot(tx-gx,ty-gy)
    // Reserve a transparent gutter for texture filtering.
    c.rect(2,2,252,252);c.clip()
    c.translate(85,171)
    c.rotate(-Math.PI/4-Math.atan2(ty-gy,tx-gx))
    c.scale(scale,scale)
    c.drawImage(im,sx,sy,w,h,sx-gx,sy-gy,w,h)
    const pixels=c.getImageData(0,0,256,256).data
    let edge=0,inner=0,outer=0
    for(let j=0;j<65536;j++){
     const a=pixels[4*j+3]
     if(j<256||j>=65280||j%256===0||j%256===255)edge=Math.max(edge,a)
     if(a>220)inner++
     else if(a>0)outer++
    }
    return {key,edge,inner,outer,grip:pixels[4*(171*256+85)+3],data:canvas.toDataURL().split(',')[1]}
   })
  },{...sheets[i],src:'data:image/png;base64,'+fs.readFileSync(file,'base64')})
  for(const {key,data,...stats} of results){
   assert(stats.grip>220 && stats.edge===0 && stats.inner>9000,key)
   fs.writeFileSync('packages/client/src/art/ui/knives/'+key+'.png',Buffer.from(data,'base64'))
  }
 }
}finally{await browser.close()}
