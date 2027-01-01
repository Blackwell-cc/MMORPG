const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright')
const dir=process.argv[2],assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']})
try{
 const p=await b.newPage({viewport:{width:1440,height:852}})
 const errors=[];p.on('pageerror',e=>{console.error(e.message,e.stack?.slice(-320));errors.push(e.message)})
 await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
 await p.waitForFunction(()=>window.review!=null,null,{timeout:5000})
 await p.evaluate(()=>document.fonts.ready)
 const state=()=>p.evaluate(()=>window.review.state)
 await p.keyboard.down('d');assert.equal((await state()).mode,'walk')
 await p.keyboard.down('Shift');assert.equal((await state()).mode,'run')
 await p.keyboard.up('Shift');await p.keyboard.up('d');assert.equal((await state()).mode,'idle')
 await p.click('#turn');assert.equal((await state()).dir,-1)
 await p.click('#swap');assert.equal((await state()).gear[0].right,'venom')
 await p.click('#reset')
 await p.click('#custom')
 const parts=await p.locator('[data-item]').all()
 assert.equal(parts.length,8)
 for(const check of [false,true]){
  await p.locator('#unequip').setChecked(check)
  for(const part of parts){
    const key=await part.getAttribute('data-item')
    const gear=(await state()).gear
    await part.click()
    const alt=(await state()).gear
    for(let i=0;i<2;i++)assert.deepEqual(alt[i],{...gear[i],[key]:check?'none':gear[1-i][key]})
    await part.click()
  }
 }
 await p.evaluate(()=>document.querySelectorAll('[data-item]').forEach(b=>b.click()))
 await p.waitForTimeout(150);await p.screenshot({path:path.join(dir,'off.png'),fullPage:true})
 await p.click('#reset');await p.click('#custom')
 await p.click('#pause');const time=(await state()).ms;await p.waitForTimeout(125);assert.equal(time,(await state()).ms)
 await p.click('#pause')
 await p.locator('#bones').check();await p.waitForTimeout(80);await p.locator('#bones').uncheck()
 await p.locator('#match').check();await p.waitForTimeout(80);await p.locator('#match').uncheck()
 const checks=await p.evaluate(()=>{
  const counts={}
  for(const mode of ['walk','run']){
   const feet=[false,false];let air=0
   for(let j=0;j<96;j++){
    const r=review.motionAt(0,j/96,mode)
    if(r.near.ankle.x>r.far.ankle.x)feet[0]=true
    if(r.near.ankle.x<r.far.ankle.x)feet[1]=true
    if(r.near.ankle.y<-33&&r.far.ankle.y<-33)air++
    if(!Number.isFinite(r.right.hand.x+r.left.hand.y))throw Error('invalid joints')
   }
   counts[mode]=[...feet,air]
  }
  return counts
 })
 assert.ok(checks.walk[0]&&checks.walk[1]&&checks.run[0]&&checks.run[1])
 console.log('Feet alternate, frames with both ankles high:',checks)
 for(const [name,...args] of [['idle','idle',0],['run','run',.04,-1],['swap','walk',.17,1,true],['left','walk',.35,-1],['sprint','run',.28,1],['swaprun','run',.71,-1,true],['mixed','idle',0,1,['body','head','boots']]]){
  await p.evaluate(a=>window.review.shot(...a),args)
  await p.screenshot({path:path.join(dir,name+'.png'),fullPage:true})
 }
 const counts=await p.evaluate(()=>{
   const el=document.querySelector('#field'),ctx=el.getContext('2d')
   return [0,1].map(i=>ctx.getImageData(i*el.width/2,0,el.width/2,el.height).data.filter((x,j)=>j%4===3&&x>150).length)
 })
 assert.ok(counts.every(n=>n>1500))
 assert.deepEqual(errors,[])
 console.log('PASS keyboard, stop, turn, swap, 8 mixed slots, remove, overlay, map',counts)
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
