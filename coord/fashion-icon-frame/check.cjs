const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url');
(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href)
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir:path.resolve('packages/client/public'),cacheDir:'../../node_modules/.vite-opal',root:'packages/client',configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.resolve('packages/shared/src')}},logLevel:'error',server:{hmr:false,watch:null,host:'127.0.0.1',port:5732,fs:{allow:[process.cwd()]}}})
 let b
 try{
  await v.listen();b=await require('playwright-core').chromium.launch({channel:'chrome'})
  const p=await b.newPage({viewport:{width:1440,height:880}})
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
  await p.route('**/frame-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'frame-test')
  const assert=require('node:assert/strict')
  const snap=async(selector,f)=>p.locator(selector).first().screenshot({path:path.join(__dirname,f+'.png'),timeout:5000})
  await p.evaluate(async(fashionModule)=>{
    const {V88Windows}=await import('/src/ui/bag-v88.ts')
    const {bagNews}=await import('/src/logic/bag-new.ts')
    const {FASHION_ITEMS,SOUL_CROWN,NEW_YEAR_ANTLERS}=await import(fashionModule)
    const host=document.body
    host.style.cssText="margin:0;width:100vw;height:100vh;background:#203c3b;font-family:Prompt,Tahoma;"
    window.Bag=V88Windows
    const bag=window.bag=new V88Windows(host,{notice(){}})
    const lines=window.lines=[SOUL_CROWN,'oakheart-sword',NEW_YEAR_ANTLERS,'oakheart-cuirass','hat.training-cap',...FASHION_ITEMS.slice(2).map(f=>f.id),'oakheart-staff'].map((id,i)=>({
       itemTypeId:id,qty:1,cell:i,stackId:'stack-'+i,name:FASHION_ITEMS.find(f=>f.id===id)?.name||id,
       ...(id.startsWith('oakheart')?{quality:{grade:i===1?'rare':i===3?'epic':'legendary',options:[]}}:{}),locked:i===2
    }))
    bagNews.update('demo',lines.slice(1),[]);bagNews.update('demo',lines,[])
    bag.setBag(lines,5450,30)
    bag.setEquipped([0,6,7,8].map((n,i)=>({...lines[n],slot:['fashion-head','fashion-body','fashion-cape','fashion-accessory'][i]})))
    bag.open('character');bag.open('bag')
    document.querySelector('.v88-equipment-tabs button:last-child').click()
  },'/@fs/'+path.resolve('packages/shared/src/fashion.ts').replaceAll('\\','/'))
  await p.waitForSelector('.v88-slot .ui-opal>img',{timeout:5000})
  await p.waitForFunction(()=>[...document.querySelectorAll('.ui-opal>img')].every(i=>i.naturalWidth),null,{timeout:5000})
  await p.waitForFunction(()=>document.querySelector('.vf-hero')?.naturalWidth>0,null,{timeout:15000})
  await p.waitForTimeout(500)
  const report=await p.evaluate(()=>[...document.querySelectorAll('.ui-opal')].map(i=>[i.dataset.fashion,i.offsetWidth,getComputedStyle(i,'::after').backgroundImage.split('/').at(-1).slice(0,-2)]))
  console.log(report)
  await snap('.v88-bag','bag')
  await snap('.v88-character','wardrobe')
  assert.equal(await p.locator('.v88-slot .ui-opal').count(),6)
  assert.equal(await p.locator('.vf-icon .ui-opal').count(),4)
  assert.equal(await p.locator('.v88-slot:has(.ui-opal) .gear-frame').count(),0)
  assert.equal(await p.locator('.v88-slot[data-item="hat.training-cap"] .gear-frame').count(),1)
  assert.ok(report.every(([,w,pic])=>pic===(w<=48?'opal-compact.png':'opal-frame.png')))
  await p.locator('.v88-slot[data-item="fashion.soul-crown"]').click({timeout:3000})
  await snap('.v88-pop','detail')
  await p.evaluate(async()=>{
    window.bag.close()
    const {MailboxWindow}=await import('/src/ui/mailbox-window.ts')
    const mail=new MailboxWindow(document.body,()=>true,()=>{})
    mail.open()
    mail.update({unread:0,pending:1,latest:1,page:{filter:'all',messages:[{id:1,kind:'admin',title:'ของขวัญฉลองเปิดตัว Soul Binder',read:true,body:'ขอบคุณที่เข้ามาร่วมทดสอบ UPCLASS Online กับพวกเรานะครับ!',createdAt:Date.parse('2027-01-02T21:30:00+07:00'),claimed:true,coins:0,items:[{itemTypeId:'fashion.soul-crown',qty:1}]}]}})
    document.querySelector('.mb-row').click()
  })
  await snap('.mb-reward','mail')
  assert.equal(await p.locator('.mb-item .ui-opal').count(),1)
  await p.evaluate(()=>{
    document.querySelector('dialog').close()
    window.bag.setBag([window.lines[4]],0,30)
    window.bag.open('bag')
  })
  assert.equal(await p.locator('.v88-slot .ui-opal').count(),0)
  await p.setViewportSize({width:844,height:390})
  await p.evaluate(()=>{
    window.bag.destroy()
    document.body.classList.add('touch-ui')
    const b=new window.Bag(document.body,{notice(){}})
    b.setBag(window.lines,150,30)
    b.open('bag')
  })
  await p.waitForTimeout(500)
  assert.equal(await p.locator('.v88-slot .ui-opal').count(),6)
  await snap('.v88-bag','small-bag')
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
