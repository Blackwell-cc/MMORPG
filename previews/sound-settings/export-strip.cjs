// G15.8. Build just the terrain layer of G15.5; no audio, server, game save or client edits.
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../..')
const client=path.join(root,'packages/client')
const publicDir=path.join(client,'public')
const out=path.join(root,'art/final/sound-strip')
const proof=path.join(root,'coord/screens-g158')
const source='previews/youngleaf-field/ground-B.png'
const original=fs.readFileSync(path.join(root,source))
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')
const origin='http://strip.local'
const originalURL='/art/sound-ui/ground-B.png'
const url=origin+originalURL
const headers={'Cache-Control':'no-store'}
const master='ground-B-panel.webp'
const thin='ground-B-900x120.webp'
const sizes=[[1280,720],[1366,768],[1600,900],[1920,1080],[2560,1080]]
const verify=process.argv.includes('--check')

function panelBundle(){
 return buildSync({
  stdin:{contents:`import {SettingsWindow} from './src/ui/hud-windows.ts'
   new SettingsWindow(document.body,()=>85,()=>{}).open()`, resolveDir:client},
  bundle:true,platform:'browser',format:'iife',write:false,
  define:{'import.meta.env':JSON.stringify({BASE_URL:'/',DEV:false})},
  alias:{'@upclass/shared':path.join(root,'packages/shared/src')},
 }).outputFiles[0].contents
}

// CSS cover at center 27%, without the live gradient, controls or text.
// The extra height keeps the full horizontal field when the client uses cover.
async function exportLayer(page,height){
 const {data,width,sourceHeight}=await page.evaluate(async({url,height})=>{
  const img=new Image();img.src=url;await img.decode()
  const c=document.createElement('canvas');c.width=900;c.height=height
  const ctx=c.getContext('2d',{alpha:false})
  const scaledHeight=c.width*img.naturalHeight/img.naturalWidth
  if(scaledHeight<height)throw Error('source too short')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,0,(height-scaledHeight)*.27,c.width,scaledHeight)
  return {data:c.toDataURL('image/webp',.96),width:img.naturalWidth,sourceHeight:img.naturalHeight}
 },{url,height})
 assert(data.startsWith('data:image/webp;base64,'))
 return {bytes:Buffer.from(data.split(',')[1],'base64'),sourceSize:[width,sourceHeight]}
}

async function compare(page,previous,next){
 return page.evaluate(async pair=>{
  const frames=await Promise.all(pair.map(async b=>{
   const image=new Image();image.src='data:image/png;base64,'+b;await image.decode()
   const c=document.createElement('canvas');c.width=image.width;c.height=image.height
   const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
   return ctx.getImageData(0,0,c.width,c.height).data
  }))
  const [a,b]=frames
  if(a.length!==b.length)throw Error('panel dimensions differ')
  let error=0
  for(let i=0;i<a.length;i++)if(i%4!==3)error+=Math.abs(a[i]-b[i])
  return Math.round(error/(a.length*.75)*100)/100
 },[previous.toString('base64'),next.toString('base64')])
}

async function main(){
 const js=panelBundle()
 const inputHash=hash(original)
 assert.equal(inputHash,'f7023997fb467f2d9a52cd33bffad96f9588e4ad65426fdb35deb08745f81aec')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url()))
  let substitute=null
  await page.route('**/*',async r=>{
   const loc=new URL(r.request().url())
   if(loc.origin!==origin)return r.abort()
   if(loc.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html lang="th"><meta charset="utf-8"><body style="margin:0;background:#243b36"></body></html>',headers})
   if(loc.pathname===originalURL)return r.fulfill({body:substitute||original,contentType:substitute?'image/webp':'image/png',headers})
   const file=path.resolve(publicDir,'.'+loc.pathname)
   if(!file.startsWith(publicDir+path.sep)||!fs.existsSync(file))return r.abort()
   return r.fulfill({path:file,headers})
  })
  await page.goto(origin)
  const images={},tiles=[]
  let sourceSize
  for(const [file,h] of [[master,225],[thin,120]]){
   const layer=verify?null:await exportLayer(page,h)
   sourceSize=layer?.sourceSize??[original.readUInt32BE(16),original.readUInt32BE(20)]
   const bytes=layer?.bytes??fs.readFileSync(path.join(out,file))
   assert(bytes.length<=200000)
   const cell=await page.evaluate(async b=>{
    const im=new Image();im.src='data:image/webp;base64,'+b;await im.decode()
    return [im.naturalWidth,im.naturalHeight]
   },bytes.toString('base64'))
   assert.deepEqual(cell,[900,h])
   images[file]=bytes
   tiles.push({file,cell,bytes:bytes.length,sha256:hash(bytes),minAspect:900/h})
  }
  const manifest={source,sourceSize,sourceBytes:original.length,sourceSha256:inputHash,
   recommended:master,backgroundPosition:'center 27%',backgroundSize:'cover',gradientBaked:false,tiles}
  const oldFrames=new Map(),screens={}
  for(const kind of ['before','after']){
   substitute=kind==='after'?images[master]:null
   await page.goto(origin)
   await page.addScriptTag({content:Buffer.from(js).toString('utf8')})
   if(errors.length)throw Error(errors.join(' '))
   const panel=page.locator('.snd-hero')
   await panel.waitFor({timeout:4500})
   await page.evaluate(async u=>{const im=new Image();im.src=u;await im.decode();await document.fonts.ready},url)
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height})
    const geometry=await panel.evaluate(el=>{
     const css=getComputedStyle(el)
     return {width:el.clientWidth,height:el.clientHeight,pos:css.backgroundPosition,size:css.backgroundSize,image:css.backgroundImage}
    })
    assert(geometry.image.includes(url),'review G15.5 URL before rebuilding')
    assert.equal(geometry.pos,'50% 27%')
    assert.equal(geometry.size,'cover')
    assert(geometry.width/geometry.height>=tiles[0].minAspect,'panel needs a taller texture')
    for(const state of ['on','off']){
     const toggle=page.locator('.snd-switch')
     if(await toggle.getAttribute('aria-checked')!==String(state==='on'))await toggle.click()
     assert.equal(await toggle.getAttribute('aria-checked'),String(state==='on'))
     const frame=await panel.screenshot({animations:'disabled'})
     const key=width+'-'+state
     if(kind==='before')oldFrames.set(key,frame)
     else {
      const mae=await compare(page,oldFrames.get(key),frame)
      console.log(key,geometry.width+'x'+geometry.height,'mean absolute RGB error',mae)
      assert(mae<5,'check alignment and colour')
     }
     if(width===1366)screens[kind+'-'+state+'.png']=frame
    }
   }
  }
  assert.deepEqual(errors,[])
  if(verify)assert.deepEqual(manifest,JSON.parse(fs.readFileSync(path.join(out,'manifest.json'),'utf8')))
  else{
   for(const dir of [out,proof])fs.mkdirSync(dir,{recursive:true})
   for(const [file,bytes] of Object.entries(images))fs.writeFileSync(path.join(out,file),bytes)
   for(const [file,bytes] of Object.entries(screens))fs.writeFileSync(path.join(proof,file),bytes)
   fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
  }
  console.log('PASS',tiles.map(t=>[t.file,t.bytes]))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
