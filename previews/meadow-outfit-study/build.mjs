import {fileURLToPath} from 'node:url'
import {bridge} from '../mage-b-fit/bridge.mjs'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
const {build}=createRequire(new URL('../mage-b-fit/package.json',import.meta.url))('esbuild')
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const rig={name:'still',setup(b){
 for(const [filter,keys] of [[/shared-shirt[\\/]actor\.mjs$/,'tank'],[/traveler-motion[\\/]timeline\.mjs$/,'settle'],[/[\\/]mage[\\/]mage\.mjs$/,'portrait,staff2,duration,release']])
   b.onLoad({filter},args=>({contents:readFileSync(args.path,'utf8')+'\nexport {'+keys+'};',loader:'js'}))
 b.onLoad({filter:/traveler-layers[\\/]wardrobe\.mjs$/},args=>({
   contents:readFileSync(args.path,'utf8').replace('node(r.neck,','if(!kit.bodyOnly)node(r.neck,'),loader:'js'
 }))
}}
const code=(await build({stdin:{contents:"import {wardrobe} from './wardrobe.mjs';import {fit} from '../shared-shirt/fit.mjs';import {sample} from './motion.mjs';import {portrait} from '../../packages/client/src/art/world/codex/mage/mage.mjs';import {head} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs';window.still={wardrobe,fit,sample,portrait,head}",resolveDir:fileURLToPath(new URL('../traveler-layers/',import.meta.url))},plugins:[bridge,rig],format:'iife',bundle:true,write:false,target:'es2022'})).outputFiles[0].text
const root=new URL('../../',import.meta.url)
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text()))
 await page.route('https://fit.test/**',route=>{
   const url=new URL(new URL(route.request().url()).pathname.slice(1),root)
   if(!url.href.startsWith(root.href))return route.abort()
   if(url.href===root.href)return route.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><style>@font-face{font-family:Prompt;src:url(/previews/field-hud/prompt/Prompt-Medium.ttf)}</style>'})
   return route.fulfill({path:fileURLToPath(url)})
 })
 await page.goto('https://fit.test/')
 await page.addScriptTag({content:code})
 const source=process.argv.includes('--base')
 const trail=!source&&process.argv.includes('--trail')
 const folder=trail?'meadow-trailwear':'meadow-outfit-study'
 const dest=new URL('../'+folder+'/',import.meta.url)
 const study=trail?JSON.parse(readFileSync(new URL('study.json',dest),'utf8')):null
 const result=await page.evaluate(async ({source,folder,study})=>{
  const {wardrobe,fit,sample,portrait,head}=window.still
  const r=sample(0).r
  const load=async file=>{const img=new Image();img.src=file;await img.decode();return img}
  const img={}
  for(const [key,file] of Object.entries({face:'art/final/warrior-v8/idle.png',shade:'art/final/warrior-v8/shadow.png',shirt:'previews/traveler-body-slot/traveler-a.png',leather:'previews/traveler-layers/leather.png',arms:'previews/traveler-layers/arms.png',cap:'previews/traveler-layers/cap.png',B:'art/proposals/leaf-slime-hats/b-dew-wrap.png'}))img[key]=await load(file)
  const canvas=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv.getContext('2d',{willReadFrequently:true})}
  const png=c=>c.canvas.toDataURL('image/png').split(',')[1]
  const out={}
  const b=img.B
  if(source){
    const c=canvas(960,1104)
    c.translate(480,1014);c.scale(3.3,3.3)
    wardrobe(img)(c,r,0,fit(img.shirt,{key:'top.traveler-outfit'}),{shirt:true,bodyOnly:true})
    return {base:png(c)}
  }
  function wrap(c){
    c.save()
    c.translate(-1,-111);c.rotate(.035);c.scale(.219,.187);c.translate(-626,-600)
    const seam='M265 913 Q270 863 340 826 C452 756 513 681 694 689 C893 694 1033 717 1054 837'
    c.save()
    c.clip(new Path2D(seam+'L1254 800 V0 H0 V1254 H233 Z'))
    c.drawImage(b,0,0)
    c.restore()
    c.lineCap='round'
    const k=c.getTransform().a
    c.shadowColor='#44191488';c.shadowBlur=k*13;c.shadowOffsetY=k*10
    c.strokeStyle='#3a1d16';c.lineWidth=13;c.stroke(new Path2D(seam))
    c.restore()
  }
  const anchors=study?.anchors??[[0.494,6,1],[0.496,6,1],[0.496,6,1]]
  const kits=await Promise.all(['01','02','03'].map(key=>load('previews/'+folder+'/'+key+'.png')))
  const meadow=await load('art/final/meadow-v64/ground/1-1.webp')
  await document.fonts.load('26px Prompt')
  // Fit to the rest pose using the center of the neck plug and the lowest boot edge.
  const fitBody=kits.map((im,j)=>{
    const w=im.width,h=im.height,c=canvas(w,h)
    c.drawImage(im,0,0)
    const rgba=c.getImageData(0,0,w,h).data
    let x0=w,x1=0,y0=h,y1=0
    for(let i=3;i<rgba.length;i+=4)if(rgba[i]>145){
      const k=(i-3)/4,x=k%w,y=Math.floor(k/w)
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    }
    if(!x0||!y0||x1>=w-1||y1>=h-1||x1<x0)throw Error('Check image edges: '+j)
    const [u,adjust,width]=anchors[j]
    const s=(270+adjust)/(y1-y0)
    console.log(j,w,h,x0,x1,y0,y1,Math.round((x1-x0)*s*width))
    return {im,x:-u*w*s*width,y:-s*y1,w:w*s*width,h:h*s}
  })
  function drawOne(c,id,j,x,y,z){
    c.save()
    c.imageSmoothingQuality='high'
    c.translate(x,y);c.scale(z,z)
    c.drawImage(img.shade,-168,-31,336,62)
    const k=fitBody[j]
    c.drawImage(k.im,k.x,k.y,k.w,k.h)
    c.translate(r.neck.x,r.neck.y);c.rotate(r.neck.a*Math.PI/180)
    if(id)portrait(c,r.blink,r.focus)
    else head(c,img)
    wrap(c)
    c.restore()
  }
  const titles=study?.titles??['นักเก็บดอกไม้','ผู้เดินเลียบธาร','เด็กสวนใบอ่อน']
  const names=['Warrior','Mage']
  function poster(field,ids){
    const w=1440,h=field?680:ids.length===2?1208:676
    const c=canvas(w,h)
    const text=(s,x,y,size,col,align='center')=>{c.font=size+'px Prompt';c.textAlign=align;c.fillStyle=col;c.fillText(s,x,y)}
    function box(x,y,W,H,R,fill){c.beginPath();c.roundRect(x,y,W,H,R);c.fillStyle=fill;c.fill()}
    box(0,0,w,h,0,'#112e2c')
    text('UPCLASS  /  ทุ่งใบอ่อน',32,46,22,'#b7e3c8','left')
    text(field?'ลองสีชุดในทุ่งใบอ่อน':study?'ชุดนักผจญภัยทุ่งใบอ่อน':'เสื้อและกางเกงทุ่งใบอ่อน',720,48,30,'#ffeed3')
    text('Lv. 1　 /　ผ้าคาดหัว B',1406,46,21,'#b7e3c8','right')
    if(field){
      c.drawImage(meadow,0,355,1920,755,0,75,w,566)
    }
    for(const [j,title] of titles.entries()){
      const cx=256+j*464
      if(field){
        const labelWidth=study?310:258
        box(cx-labelWidth/2,104,labelWidth,50,25,'#10312cec')
        for(const id of ids){
          const px=cx+(id?107:-107)
          drawOne(c,id,j,px,533,.735)
          box(px-62,563,124,38,19,'#102b28d9')
          text(names[id],px,590,20,'#fff6df')
        }
      }else{
        box(cx-222,77,444,h-101,19,'#225047')
        for(const [i,id] of ids.entries()){
          const y=143+532*i
          const bg=c.createRadialGradient(cx,y+244,30,cx,y+240,360)
          bg.addColorStop(0,'#fffbec');bg.addColorStop(1,'#eadac0')
          box(cx-222,y,444,509,i===ids.length-1?[0,0,18,18]:0,bg)
          drawOne(c,id,j,cx,y+462,.968)
          box(cx-209,y+14,102,34,17,'#235047')
          text(names[id],cx-158,y+38,17,'#fff1d7')
        }
      }
      text('0'+(j+1)+'    '+title,cx,field?139:120,26,'#ffe2a5')
    }
    return png(c)
  }
  out.compare=poster(false,[0,1])
  out.field=poster(true,[0,1])
  return out
 },{source,folder,study})
 for(const [file,data] of Object.entries(result))writeFileSync(new URL(file+'.png',dest),Buffer.from(data,'base64'))
 console.log(Object.keys(result))
}finally{await browser.close()}
