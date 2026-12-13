const assert=require('node:assert/strict')
;(async()=>{
 const browser=await require('playwright').chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1680,height:945}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.goto(require('url').pathToFileURL(__dirname+'/quest.html').href)
  await p.click('#action')
  const state=()=>p.evaluate(()=>{
   const canvas=document.querySelector('#miniOpen canvas')
   const data=canvas.getContext('2d').getImageData(0,0,560,356).data
   let red=0
   for(let i=0;i<data.length;i+=4)if(data[i]===255&&data[i+1]===115&&data[i+2]===93)red++
   return {red,title:canvas.parentNode.title,image:canvas.toDataURL().slice(0,3000)}
  })
  await p.waitForFunction(()=>document.querySelector('#miniOpen').title.includes('สไลม์'))
  const first=await state()
  assert(first.red>100)
  await p.click('#miniPlus')
  assert.match(await p.getAttribute('#miniPort','aria-label'),/110%/)
  await p.locator('#miniOpen').hover();await p.mouse.wheel(0,90)
  await p.waitForFunction(()=>document.querySelector('#miniPort').getAttribute('aria-label').includes('100%'))
  await p.click('#miniFold');assert(await p.locator('#track progress').isHidden())
  await p.click('#miniFold')
  await p.click('#miniOpen');await p.click('#list [data-mob="4"]');await p.click('#flag');await p.keyboard.press('Escape')
  await p.waitForFunction(()=>document.querySelector('#miniOpen').title.includes('หมาป่า'))
  await p.keyboard.press('m');await p.click('#flag');await p.click('#close')
  await p.click('[data-id="0"]');await p.waitForFunction(()=>count===1&&!attack)
  const second=await state();assert(second.red<first.red);assert.notEqual(second.image,first.image)
  await p.click('#auto')
  await p.waitForFunction(()=>count===4&&!attack,null,{timeout:12000})
  await p.click('#auto')
  await p.waitForTimeout(950)
  await p.screenshot({path:__dirname+'/classic.png'})
  await p.setViewportSize({width:1024,height:650})
  await p.click('#auto')
  await p.waitForFunction(()=>phase==='ready'&&document.querySelector('#miniOpen').title.includes('มีนา'),null,{timeout:14000})
  assert.equal((await state()).red,0)
  await p.click('#miniMinus');await p.click('#restart');await p.click('#action')
  assert.match(await p.getAttribute('#miniPort','aria-label'),/100%/)
  assert.deepEqual(errors,[])
  console.log('Classic minimap passed')
 }finally{await browser.close()}
})()
