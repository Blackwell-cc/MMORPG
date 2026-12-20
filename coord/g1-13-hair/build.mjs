// Run from the repository root. No network or client changes.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const here=fileURLToPath(new URL('./',import.meta.url))
const require=createRequire(new URL('../../.tools/package.json',import.meta.url))
const {build}=require('esbuild')
const {chromium}=require('playwright')
const read=p=>fs.readFileSync(p,'utf8')
const url=(p,mime='image/png')=>'data:'+mime+';base64,'+fs.readFileSync(p).toString('base64')
const art='packages/client/public/art/'
const images={atlas:url(here+'source/portraits.png'),parts:url(art+'v99g/rig.png'),band:url(art+'outfit03/oakBand.png')}
for(const id of fs.readdirSync(here+'source').sort()) if(/^[MF]0[1-9]\.png$/.test(id))images[id.slice(0,3)]=url(here+'source/'+id)
assert.equal(Object.keys(images).length,21)
// Inject two head slots only in this disposable preview bundle. Keep the shipped rig untouched.
const adapter={name:'try-on',setup(b){
 b.onLoad({filter:/wardrobe\.mjs$/},({path})=>{
  const src=read(path)
  assert.ok(src.includes('pivot(c,rig.neck,()=>head(c,img));'))
  return {contents:src.replace('leg(c,rig.far,bits','pivot(c,rig.neck,()=>img.back(c));leg(c,rig.far,bits')
   .replace('armParts(c,rig.right,wolf);','armParts(c,rig.right,wolf);pivot(c,rig.neck,()=>img.braid(c));')
   .replace('pivot(c,rig.neck,()=>head(c,img));','pivot(c,rig.neck,()=>img.front(c));'),loader:'js'}
 })
 b.onLoad({filter:/mage\.mjs$/},({path})=>({contents:read(path)+'\nexport {hood};',loader:'js'}))
}}
const result=await build({entryPoints:[here+'fit.mjs'],bundle:true,write:false,format:'iife',minify:true,plugins:[adapter]})
const scale=Number(read('packages/client/src/art/world/warrior-rig.ts').match(/export const RIG_SCALE = ([\d.]+);/)[1])
assert.ok(scale>0)
const body=read(here+'review.html').replace('PROMPT_FONT',url(art+'v62/fonts/Prompt-SemiBold.ttf','font/ttf'))
 .replace('/*CODE*/',()=> 'const RIG_SCALE='+scale+';const images='+JSON.stringify(images)+';'+result.outputFiles[0].text)
fs.writeFileSync(here+'index.html',body)
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1500,height:960}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 await page.goto(new URL('./index.html',import.meta.url).href)
 await page.waitForFunction(()=>window.fitReady,{},{timeout:10000})
 for(const name of ['M','F','hats','allHats','layers','actual']){
  const png=await page.evaluate(n=>window.sheet(n),name)
  fs.writeFileSync(here+name+'.png',Buffer.from(png.split(',')[1],'base64'))
 }
 if(process.argv.includes('--export')){
  fs.mkdirSync(here+'layers',{recursive:true})
  const meta=await page.evaluate(()=>window.hairInfo)
  fs.writeFileSync(here+'layers/anchors.json',JSON.stringify(meta,null,2)+'\n')
  for(const id of Object.keys(images).filter(k=>k.length===3)){
   const layers=await page.evaluate(k=>window.exportHair(k),id)
   for(const [part,png] of Object.entries(layers))fs.writeFileSync(here+'layers/'+id+'-'+part+'.png',Buffer.from(png.split(',')[1],'base64'))
  }
 }
 console.log(await page.evaluate(()=>window.validate()))
 for(const [group,n] of [['sets',1],['grid',4],['gear',3],['motion',1],['turn',0],['motion',0],['turn',1],['gear',0],['detail',1],['detail',2],['detail',3],['detail',4],['detail',0]]){
  await page.locator('#'+group+' button').nth(n).click()
  assert.equal(await page.locator('#'+group+' button').nth(n).getAttribute('aria-pressed'),'true')
 }
 for(const width of [390,1280,1920]){
  await page.setViewportSize({width,height:width===390?844:width*9/16})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true)
  await page.locator('#detail button').nth(1).click()
  await page.waitForFunction(()=>{
   const el=document.getElementById('view'),r=el.getBoundingClientRect()
   return el.width===Math.round(Math.min(r.width,r.height*960/1090)*devicePixelRatio)
  },null,{timeout:2500})
  await page.locator('#detail button').nth(4).click()
  await page.waitForFunction(()=>document.getElementById('view').width===960)
  if(width===1280)await page.screenshot({path:here+'try-on.png',fullPage:true})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
