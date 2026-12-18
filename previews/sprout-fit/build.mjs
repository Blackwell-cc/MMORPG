import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome'})
const root=new URL('../../',import.meta.url)
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 await page.route('https://fit.test/**',route=>{
   const url=new URL(new URL(route.request().url()).pathname.slice(1),root)
   if(!url.href.startsWith(root.href))return route.abort()
   return route.fulfill({path:fileURLToPath(url)})
 })
 await page.goto('https://fit.test/previews/traveler-layers/index.html?test')
 await page.waitForFunction(()=>window.testLayers||window.failed)
 assert.equal(await page.evaluate(()=>window.failed),undefined)
 const result=await page.evaluate(async()=>{
  const {sample,draw,top}=window.testLayers
  const r=sample(0).r
  const load=async file=>{const img=new Image();img.src=file;await img.decode();return img}
  const [a,b,shade]=await Promise.all(['leaf-slime-hats/a-sprout-beret.png','leaf-slime-hats/b-dew-wrap.png'].map(file=>load('../../art/proposals/'+file)).concat(load('../../art/final/warrior-v8/shadow.png')))
  const canvas=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv.getContext('2d',{willReadFrequently:true})}
  const png=c=>c.canvas.toDataURL('image/png').split(',')[1]
  const out={}
  // In neck coordinates, use one anchor per design for both classes.
  function wear(c,key){
    const beret=key==='A'
    c.save()
    if(beret){
      c.translate(-1,-101);c.rotate(.082);c.scale(.232,.232);c.translate(-625,-730)
    }else{
      c.translate(-1,-111);c.rotate(.035);c.scale(.219,.187);c.translate(-626,-600)
    }
    // The far inner rim is occluded by hair. Preserve the whole outer contour and sprout.
    const seam=beret?
      'M262 867 C324 776 461 736 594 709 Q737 679 831 691 Q873 705 894 692 Q960 694 976 714':
      'M265 913 Q270 863 340 826 C452 756 513 681 694 689 C893 694 1033 717 1054 837'
    const edge=seam+'L1254 800 V0 H0 '+(beret?'V873 L249 862 Z':'V1254 H233 Z')
    c.save()
    c.clip(new Path2D(edge))
    c.drawImage(beret?a:b,0,0)
    c.restore()
    c.lineCap='round'
    const k=c.getTransform().a
    c.shadowColor='#44191488';c.shadowBlur=k*13;c.shadowOffsetY=k*10
    c.strokeStyle='#3a1d16';c.lineWidth=13;c.stroke(new Path2D(seam))
    c.restore()
  }
  const actor=(c,id,hat,x,y,k)=>{
    c.save()
    c.imageSmoothingQuality='high'
    c.translate(x,y);c.scale(k,k)
    c.drawImage(shade,-168,-31,336,62)
    draw(c,r,id,top,{shirt:true})
    c.translate(r.neck.x,r.neck.y);c.rotate(r.neck.a*Math.PI/180)
    if(hat)wear(c,hat)
    c.restore()
  }
  await document.fonts.load('26px Prompt')
  // Compare the face below the brow and the outfit against the no-hat base.
  for(const id of [0,1]){
    const body=key=>{
      const c=canvas(400,555)
      actor(c,id,key,200,530,1)
      return new Uint8Array([...c.getImageData(181,205,93,51).data,...c.getImageData(0,256,400,299).data])
    }
    const base=body(null)
    for(const key of ['A','B']){
      const equipped=body(key)
      if(!base.every((v,i)=>equipped[i]===v))throw Error('Face or clothing changed '+id+key)
    }
  }
  function board(detail){
    const factor=1.5
    const w=1440,h=detail?1044:768
    const c=canvas(w*factor,h*factor)
    c.scale(factor,factor)
    function box(x,y,w,h,r,fill){
      c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
    }
    function label(text,x,y,size,color='#f6ebd1',align='center'){
      c.fillStyle=color;c.textAlign=align;c.font=size+'px Prompt';c.fillText(text,x,y)
    }
    box(0,0,w,h,0,'#102e2c')
    label('UPCLASS   /   ทุ่งใบอ่อน',32,49,23,'#a8d7c6','left')
    label(detail?'เทียบทรงผมและแนวหมวก':'หมวกจากสไลม์ใบไม้',w/2,52,32)
    label('Lv. 1    /    '+(detail?'ระยะใกล้':'เต็มตัว'),w-32,49,22,'#a8d7c6','right')
    const names=['ฐานเดิม','A    เบเรต์ยอดอ่อน','B    ผ้าคาดหยดน้ำค้าง']
    const kit=detail?[null,'A','B']:['A','B']
    const cw=(w-48)/kit.length
    for(const [j,key] of kit.entries()){
      const x=24+j*cw,center=x+cw/2
      box(x+8,82,cw-16,h-106,18,'#21504a')
      label(names[key==='A'?1:key==='B'?2:0],center,125,27,key?'#ffda93':'#d8e9dd')
      for(const [id,job] of ['Warrior','Mage'].entries()){
        const px=detail?x+8:x+8+id*(cw-16)/2,py=detail?144+id*438:144
        const pw=detail?cw-16:(cw-16)/2,ph=detail?438:600
        const cx=px+pw/2
        const bg=c.createRadialGradient(cx,py+ph*.4,26,cx,py+ph*.5,ph*.76)
        bg.addColorStop(0,'#fff9ec');bg.addColorStop(1,'#e8dabe')
        c.save()
        c.beginPath();c.roundRect(x+8,144,cw-16,h-168,[0,0,16,16]);c.clip()
        c.beginPath();c.rect(px,py,pw,ph);c.clip()
        c.fillStyle=bg;c.fillRect(px,py,pw,ph)
        if(detail){
          actor(c,id,key,cx+3,py+371-r.neck.y*1.51,1.51)
          box(px+12,py+12,106,35,17,'#25463d')
          label(job,px+65,py+37,19)
        }else{
          actor(c,id,key,cx+2,py+517,1.03)
          label(job,cx,py+573,23,'#293f39')
        }
        if(id)box(px,py,detail?pw:1,detail?2:ph,0,'#c9b897')
        c.restore()
      }
    }
    return png(c)
  }
  out.compare=board(false)
  out.detail=board(true)
  return {out,neck:r.neck}
 })
 console.log(result.neck)
 for(const [file,data] of Object.entries(result.out)){
   writeFileSync(new URL(file+'.png',import.meta.url),Buffer.from(data,'base64'))
 }
}finally{await browser.close()}
