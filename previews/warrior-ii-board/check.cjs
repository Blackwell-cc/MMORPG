// Run after build.cjs with Playwright and Chrome installed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1366,height:760}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('dialog',d=>d.accept())
  p.setDefaultTimeout(3500)
  await p.goto(pathToFileURL(path.resolve(__dirname,'dist/index.html')).href)
  await p.evaluate(()=>document.fonts.ready)
  const node=i=>p.locator('.skw-node').nth(i)
  const button=p.locator('.skw-up')
  const tab=i=>p.locator('.tab').nth(i)
  const view=()=>p.evaluate(()=>({a:sum(state[side].a),b:sum(state[side].b),end:state[side].b[7],side}))
  async function add(i,n){await node(i).click();for(let k=0;k<n;k++)await button.click()}
  for(const i of [0,1]){
   await tab(i).click()
   await p.waitForFunction(i=>side===i,i)
   assert.equal(await p.locator('.skw-node').count(),8)
   assert.equal(await p.locator('.skw-link-lv').count(),i?6:7)
   assert.deepEqual(await view(),{a:40,b:0,end:0,side:i})
   for(let j=0;j<8;j++){
    await node(j).click()
    assert.equal(await p.locator('.skw-detail-name').textContent(),await p.locator('.skw-node-name').nth(j).textContent())
    const failures=await p.evaluate(()=>Array.from(document.querySelectorAll('.skw-detail *,.gate,.skw-head *,.skw-node-name')).filter(e=>e.offsetWidth&&e.clientWidth&&e.scrollWidth>e.clientWidth+3||e.offsetHeight&&e.clientHeight&&e.scrollHeight>e.clientHeight+3).map(e=>e.className))
    assert.deepEqual(failures,[])
   }
   await p.locator('.mechanic').click();await p.keyboard.press('Escape')
   await p.locator('.base-toggle').click()
   assert.equal(await p.locator('.baseRow').count(),16)
   await p.keyboard.press('Escape')
   if(i===0)await button.click()
   assert.ok(await button.isDisabled())
   for(const [j,r] of (i?[[0,5],[1,3],[2,3],[3,3]]:[[0,3],[1,3],[2,5],[3,3]]))await add(j,r)
   await node(7).click()
   assert.equal((await view()).b,14)
   assert.ok(await button.isDisabled())
   await add(4,1);await add(7,5)
   assert.equal((await view()).b,20)
   await node(4).click();await p.locator('.skw-minus').click()
   assert.deepEqual(await view(),{a:40,b:14,end:0,side:i})
   await add(4,5);await add(7,5);await add(0,i?5:6)
   if(i)await add(2,1)
   assert.equal((await view()).b,30)
   await node(1).click();assert.ok(await button.isDisabled())
   await p.locator('.skw-confirm').first().click()
   await p.locator('.gate').nth(7).click()
   await p.locator('.baseRow.chosen button').first().click()
   if(!i){
    // Cleave cannot drop below Lv.5 while Storm depends on it.
    assert.match(await p.locator('.popup p').textContent(),/พายุคมดาบ/)
    await p.locator('button[aria-label="ลดพายุคมดาบ"]').click()
   }
   await p.locator('.controls .skw-confirm').click()
   assert.deepEqual(await view(),{a:39,b:i?25:20,end:0,side:i})
   await p.locator('.base-toggle').click()
   await p.getByText('ล้างแต้ม',{exact:true}).click()
   await p.locator('.controls .skw-confirm').click()
   assert.deepEqual(await view(),{a:0,b:0,end:0,side:i})
  }
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>state.map(s=>sum(s.b))),[30,30])
  for(const [width,height] of [[1280,720],[2560,1080],[390,844],[360,800],[844,390]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(90)
   assert.ok(await p.evaluate(()=>{const buttons=Array.from(document.querySelectorAll('.skw-head button')).map(n=>n.getBoundingClientRect())
    return buttons.every((a,i)=>a.left>=0&&a.right<=innerWidth+1&&buttons.slice(i+1).every(b=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom))}))
  }
  assert.deepEqual(errors,[])
  console.log('OK · 16 nodes, 13 edges, two 40-point starter builds, 15-point gates, 30-point caps, refunds, reload, 5 viewports')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
