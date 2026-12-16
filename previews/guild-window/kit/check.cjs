const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path'),assert=require('node:assert/strict')
async function verify(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 page.setDefaultTimeout(4500)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('requestfailed',r=>errors.push(r.url()))
 page.on('console',e=>{if(e.type()==='error')console.log(e.text().slice(0,160))})
 await page.context().setOffline(true)
 await page.goto(pathToFileURL(path.resolve(process.argv[2],'demo.html')).href)
 await page.evaluate(async()=>{await window.panel.ready; await document.fonts.ready})
 const by=a=>page.locator('[data-do="'+a+'"]')
 const click=a=>by(a).first().click()
 const field=page.locator('#roleName')
 const toggle=k=>page.locator('[data-key="'+k+'"]').locator('..').click()
 const bounds=async()=>{
  const issue=await page.locator('.stage').evaluate(el=>{
   const box=el.getBoundingClientRect()
   const bad=[]
   if(box.left<0||box.top<0||box.right>innerWidth||box.bottom>innerHeight)bad.push('outside')
   for(const n of el.querySelectorAll('main,footer,header,.window,.checks,.perm,.editor,.rankItem,.button,.dialog,.delta,.hero,.tr,.ally,.table,.drop')){
    if(n.scrollWidth>n.clientWidth+1||n.scrollHeight>n.clientHeight+1)bad.push([n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight])
   }
   return bad
  })
  if(issue.length)errors.push(issue)
 }
 const shot=async name=>{
   await page.locator('.stage img').evaluateAll(async imgs=>Promise.all(imgs.map(i=>i.decode())))
   await page.mouse.move(3,3)
   await page.screenshot({path:path.resolve(__dirname,'..',name+'.jpg'),quality:96})
   await bounds()
 }
 assert.equal(await page.locator('.perm').count(),8)
 await page.evaluate(()=>{if(![...document.fonts].filter(f=>f.family==="GuildPrompt").every(f=>f.status==="loaded"))throw Error('font')})
 await field.fill('ผู้พิทักษ์กิลด์')
 await toggle('rank');await toggle('remove')
 await page.locator('[data-key="remove"]').blur()
 await shot('roles')
 await click('save')
 await shot('review')
 await click('cancel')
 assert.equal(await field.inputValue(),'ผู้พิทักษ์กิลด์')
 await click('save');await click('confirm')
 assert.equal(await page.locator('.status').innerText(),'บันทึกแล้ว')
 await click('pick:owner')
 assert.ok(await field.isDisabled())
 await click('create')
 await field.fill('สมาชิก')
 assert.ok(await by('save').isDisabled())
 await field.fill('หน่วยสำรวจ')
 await toggle('event')
 await click('overview')
 await click('cancel')
 assert.equal(await field.inputValue(),'หน่วยสำรวจ')
 await click('save');await click('confirm')
 assert.equal(await page.locator('.rankItem').count(),6)
 await click('overview')
 await page.locator('.stage img').evaluateAll(async list=>Promise.all(list.map(im=>im.decode())))
 await page.screenshot({path:path.join(process.argv[2],'check-overview.jpg')})
 await bounds()
 await click('members')
 await bounds()
 await click('member:m1')
 await page.screenshot({path:path.join(process.argv[2],'check-roster.jpg')})
 await bounds()
 await click('action:rank')
 assert.ok(await by('confirm').isDisabled())
 await click('assign:guide')
 await click('confirm')
 assert.equal(await page.locator('.tr').nth(1).locator('.role').innerText(),'หัวหน้าหน่วย')
 await click('member:m1');await click('action:transfer');await click('cancel')
 await click('member:m1');await click('action:remove');await click('cancel')
 await page.locator('.search input').fill('Rin')
 assert.equal(await page.locator('.tr').count(),1)
 await page.locator('.search input').fill('')
 await click('next')
 assert.equal(await page.locator('.pages .current').innerText(),'2')
 await click('page:0')
 for(const action of ['action:transfer','action:remove','action:rank']){
   await click('member:m1')
   await click(action)
   await bounds()
   await click('cancel')
 }
 await click('settings')
 for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1080]]){
   await page.setViewportSize({width,height})
   for(const percent of [50,85,110]){
    await page.evaluate(v=>panel.setPercent(v),percent)
    await bounds()
   }
 }
 for(const view of ['overview','members']){
  await click(view)
  for(const [w,h,p] of [[1280,720,110],[1920,1080,85],[1366,768,50]]){
   await page.setViewportSize({width:w,height:h})
   await page.evaluate(v=>panel.setPercent(v),p)
   await bounds()
  }
 }
 await click('settings')
 await page.evaluate(()=>panel.update({...snapshot,canGrant:[],canCreate:false,roles:snapshot.roles.map(r=>({...r,editable:false}))}))
 assert.ok(await by('create').isDisabled())
 assert.ok(await field.isDisabled())
 assert.deepEqual(errors,[])
 console.log('PASS · A / B / role editor / review / create / duplicate / cancel / rank / read-only · 18 size checks')
 }finally{await browser.close()}
}
verify().catch(e=>{console.error(e);process.exitCode=1})
