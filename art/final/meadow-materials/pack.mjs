// Pack the approved transparent source files with the same fit and anchor as youngleaf-icons-v1.
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const file=p=>new URL(p,import.meta.url)
const hash=b=>createHash('sha256').update(b).digest('hex')
const items=[]
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
  const page=await browser.newPage()
  for(const [id,label] of [['shell-shard','เศษกระดองหิน'],['acorn-husk','เปลือกลูกโอ๊ก'],['old-cloth','เศษผ้าเก่า']]){
    const source='art/proposals/meadow-materials/'+id+'.png'
    const original=readFileSync(file('../../../'+source))
    const packed=await page.evaluate(async src=>{
      const im=new Image()
      im.src=src
      await im.decode()
      const scan=document.createElement('canvas')
      const w=scan.width=im.width,h=scan.height=im.height
      const c=scan.getContext('2d')
      c.drawImage(im,0,0)
      const px=c.getImageData(0,0,w,h).data
      let x0=w,y0=h,x1=-1,y1=-1
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px[4*(y*w+x)+3]>8){
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
      }
      if(x1<0)throw Error('Empty source')
      const scale=216/Math.max(x1-x0+1,y1-y0+1)
      const tile=document.createElement('canvas')
      tile.width=tile.height=256
      const dst=tile.getContext('2d')
      dst.imageSmoothingQuality='high'
      dst.drawImage(im,128-(x0+x1+1)*scale/2,128-(y0+y1+1)*scale/2,w*scale,h*scale)
      return tile.toDataURL('image/png').split(',')[1]
    },'data:image/png;base64,'+original.toString('base64'))
    const png=Buffer.from(packed,'base64'),path='png/'+id+'.png'
    writeFileSync(file(path),png)
    items.push({id,label,file:path,source,sourceSha256:hash(original),sha256:hash(png)})
  }
}finally{await browser.close()}
writeFileSync(file('manifest.json'),JSON.stringify({
  id:'meadow-materials',status:'approved',approvedOn:'2026-12-19',
  approval:'G7.70 เจ้าของรับไอคอนวัตถุดิบทั้งสามชิ้นเพื่อใช้แทนป้ายชั่วคราวในเกม',
  cell:[256,256],anchor:[128,128],items
},null,2)+'\n')
