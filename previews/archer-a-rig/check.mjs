import assert from 'node:assert/strict'
import {requireTools,mod,out} from './io.mjs'
import {pathToFileURL} from 'node:url'
const {chromium}=requireTools('playwright')
const {ids,slots,sets,swap,rig}=await mod('rig')
const original=sets()
for(const id of ids){
 const k=original[id]
 assert.deepEqual(Object.keys(k).sort(),Object.keys(slots).sort())
 for(const [key,val] of Object.entries(k))assert(val in slots[key][1])
}
for(const x of ids)for(const y of ids.filter(id=>id!==x)){
 for(const slot of ['all',...Object.keys(slots)]){
  const kits=sets();swap(kits,x,y,slot)
  const expected=slot==='all'?original[y]:{...original[x],[slot]:original[y][slot]}
  assert.deepEqual(kits[x],expected)
  for(const joint of ['neck','root','chest','near','far'])assert.deepEqual(rig(kits[x])[joint],rig(original[x])[joint])
  swap(kits,x,y,slot);assert.deepEqual(kits,original)
 }
}
// Use one raster backend for bitwise comparisons. Chrome can change backends when
// it first draws a fitted shirt from an offscreen canvas into a visible canvas.
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-accelerated-2d-canvas']})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1360,height:864}})
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(pathToFileURL(process.argv[2]||out+'try-on.html').href)
 await page.waitForSelector('#slot-wrists',{timeout:8500}).catch(e=>{throw Error([...errors,e].join(' '))})
 const fingerprint=id=>page.locator('#'+id+' canvas').evaluate(el=>{
   const u=new Uint32Array(el.getContext('2d').getImageData(0,0,el.width,el.height).data.buffer)
   let a=0
   for(const v of u)a=(Math.imul(a,31)+v)|0
   return a
 })
 const checkFit=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
 const snap=async name=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+name+'.png',fullPage:true})}
 const selected=async key=>page.locator('#slot-'+key).inputValue()
 await page.evaluate(()=>document.fonts.ready)
 await checkFit();await snap('wardrobe')
 let total=0
 for(const id of ids){
  await page.click('#'+id)
  const first=await fingerprint(id);assert(first)
  for(const [key,[,opts]] of Object.entries(slots)){
   const ctrl=page.locator('#slot-'+key)
   const hashes=new Set()
   for(const opt of Object.keys(opts)){
    await ctrl.selectOption(opt)
    hashes.add(await fingerprint(id));total++
   }
   assert.equal(hashes.size,Object.keys(opts).length,id+' / '+key)
   await ctrl.selectOption(original[id][key])
  }
  assert.equal(await fingerprint(id),first,'restore '+id)
 }
 await page.click('#archer')
 for(const id of ['mage','warrior']){
  await page.click('#swap-'+id)
  assert.equal(await selected('legs'),original[id].legs)
  await page.click('#swap-'+id)
  assert.equal(await selected('legs'),'grove')
 }
 const before=await fingerprint('archer')
 for(const action of ['plain','field','turn']){
  await page.click('#'+action)
  assert.notEqual(await fingerprint('archer'),before)
  await page.click('#'+action)
  assert.equal(await fingerprint('archer'),before)
 }
 await page.selectOption('#slot-legs','dusk');await page.click('#restore')
 assert.equal(await selected('legs'),'grove')
 await page.click('#swap-mage');await page.click('#reset')
 assert.equal(await selected('legs'),'grove')
 // A glove swap must also work with gear that originally painted its own fist.
 for(const id of ids){
  await page.click('#'+id)
  for(const [right,left] of [['blade','shield'],['staff','book'],['none','bow']]){
   await page.selectOption('#slot-right-hand',right)
   await page.selectOption('#slot-left-hand',left)
   const colors=new Set()
   for(const glove of Object.keys(slots.wrists[1])){
    await page.selectOption('#slot-wrists',glove)
    colors.add(await fingerprint(id))
    assert.equal(await selected('right-hand'),right);assert.equal(await selected('left-hand'),left)
   }
   assert.equal(colors.size,4)
  }
  await page.click('#restore')
 }
 await page.setViewportSize({width:390,height:844})
 await page.click('#mage')
 await checkFit();await snap('phone')
 assert.deepEqual(errors,[])
 console.log('66 reversible transfers, '+total+' rendered slot choices, turn, field, clothing, reset and narrow viewport OK')
}finally{await browser.close()}
