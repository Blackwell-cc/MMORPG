// Browser regression for a fresh isolated context. Start serve.mjs first.
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:'+(process.env.V109_PORT||5219)+'/?verify=1'
const output=process.argv[2]&&resolve(process.argv[2])
if(output)fs.mkdirSync(output,{recursive:true})

async function run(browser,width,height){
  const p=await browser.newPage({viewport:{width,height}})
  const faults=[]
  p.setDefaultTimeout(55000)
  p.on('pageerror',e=>faults.push(e.message))
  p.on('requestfailed',r=>faults.push(r.url()+' '+r.failure().errorText))
  p.on('response',r=>{if(r.status()>=400)faults.push(r.url())})
  p.on('console',m=>{if(m.type()==='error')faults.push(m.text())})
  const loc=s=>p.locator(s),press=k=>p.keyboard.press(k)
  async function snap(name){
    if(!output)return
    await p.mouse.move(3,3)
    await p.waitForTimeout(140)
    await p.screenshot({path:resolve(output,width+'-'+name+'.jpg'),quality:92})
  }
  async function stage(name){
    await p.getByText(name,{exact:false}).first().waitFor()
    console.log(width,name)
  }
  const click=s=>loc(s).first().click()
  try{
    // Old review links must never create progress, reset saves or open the field.
    await p.goto(base+'&step=5')
    await loc('#name').waitFor()
    await press('Escape')
    assert.equal(await loc('#menu').isVisible(),false)
    const noShortcuts=async()=>assert.equal(await loc('#book,.chapters,[data-act=jump],[data-act=faint]').count(),0)
    await noShortcuts()
    await loc('#name').fill('   ')
    assert(await loc('.submit').isDisabled())
    await loc('#name').fill('ใบชา')
    const reg=await loc('.panel').boundingBox()
    assert(Math.abs(reg.width/width-928/1600)<.01)
    await snap('name')
    await press('Enter')
    const go=()=>click('.progress button')
    const op=name=>click('[data-op="'+name+'"]')
    const prompt=()=>loc('.progress button').textContent()
    const clear=async()=>{assert.equal(await loc('.notice').count(),0)}
    await stage('สมัครสมาชิกกิลด์')
    assert.equal(await loc('#player').textContent(),'ใบชา')
    const frame=async()=>JSON.parse(await loc('#field').getAttribute('data-frame'))
    const ratio=()=>loc('.obj b').textContent()
    await loc('#field[data-frame]').waitFor()
    assert.equal(await ratio(),'0 / 1')
    assert.equal(await loc('#questMark').textContent(),'!')
    assert.equal(await loc('#tip').count(),0)
    await snap('guild')
    const start=(await frame()).map[0]
    await press('Shift')
    await loc('#cd').waitFor()
    if(output)await p.screenshot({path:resolve(output,width+'-dash.jpg'),quality:92})
    await p.waitForTimeout(390)
    const moved=((await frame()).map[0]-start)*7680
    assert(Math.abs(moved-180)<1,'Town dash distance '+moved)
    await press('Shift')
    await p.waitForTimeout(200)
    assert(Math.abs(((await frame()).map[0]-start)*7680-moved)<1)
    await loc('#questMark').click({force:true})
    await stage('สมัครและรับของ')
    await snap('join')
    await op('close')
    await clear()
    await press('e')
    await op('join')
    await stage('สวมดาบนักเดินทาง')
    await go()
    await op('traveler-sword')
    await snap('equip')
    const starter=await loc('.avatar .hero').getAttribute('src')
    await op('equip')
    assert.notEqual(await loc('.avatar .hero').getAttribute('src'),starter)
    await snap('armed')
    assert(await loc('.right-hand .item').isVisible())
    await clear();await click('.gold[data-op=close]');await clear()
    await stage('ซื้อยาฟื้นพลัง');assert.equal(await ratio(),'0 / 1')
    await go();await stage('กำลังเดินไป')
    await p.waitForTimeout(1700)
    await snap('navigation')
    await press('s')
    await p.waitForTimeout(240)
    assert.equal(await prompt(),'นำทาง')
    await go();await stage('กำลังเดินไป')
    await go();await p.waitForTimeout(200);assert.equal(await prompt(),'นำทาง')
    await go()
    await stage('ยืนยันซื้อ')
    await snap('buy');await op('buy')
    await stage('ประตูทิศเหนือ')
    assert((await loc('#status').textContent()).includes('1 / 1'))
    await snap('bought')
    await go()
    await stage('กำจัดสไลม์ใบไม้')
    await p.waitForFunction(()=>JSON.parse(document.querySelector('#field').dataset.frame).targetMob)
    assert.equal(await ratio(),'0 / 9')
    await snap('hunt')
    await go()
    await loc('.progress button').filter({hasText:'โจมตี'}).waitFor()
    await clear()
    async function aim(){
      const {targetMob:m,view}=await frame()
      assert(m)
      const [x,y]=m.at
      await p.mouse.move(x*width/1920,(y-32*view)*height/1080)
      return m
    }
    const first=await aim()
    await p.mouse.down();await p.mouse.up()
    await p.waitForFunction(id=>{
      const m=JSON.parse(document.querySelector('#field').dataset.frame).targetMob
      return m?.id===id&&m.hp>0&&(m.hp<m.maxHp||m.shield<m.shieldMax)
    },first.id,{timeout:5500})
    assert.equal(await ratio(),'0 / 9')
    await p.waitForFunction(()=>!document.querySelector('#hp span').innerText.startsWith('100 /'),null,{timeout:6500})
    await snap('counter')
    console.log(width,'server counterattack',await loc('#hp').innerText())
    for(let i=1;i<=9;i++){
      await aim();await p.mouse.down()
      if(i===2){await p.waitForTimeout(930);await snap('combo')}
      await p.waitForFunction(n=>{
        const bar=document.querySelector('.rail')
        return document.body.dataset.stage!=='5'||Number(bar.ariaValueNow)===n
      },i,{timeout:9500})
      await p.mouse.up()
      console.log(width,'kills',i,await ratio())
      if(i<9)assert.equal(await ratio(),i+' / 9')
      await p.waitForTimeout(180)
      if(i===4)await snap('progress')
      if(width===1366&&i===4&&await loc('#collect').isVisible()){
        await press('f')
        await p.waitForTimeout(1200)
        await snap('early-loot')
      }
    }
    assert((await loc('#status').textContent()).includes('9 / 9'))
    await snap('finished-hunt')
    if(await loc('body').getAttribute('data-stage')==='6'){
      await snap('loot')
      for(let i=0;i<4&&await loc('body').getAttribute('data-stage')==='6';i++){
        if((await prompt())==='ล่าเพิ่ม'){
          await aim();await p.mouse.down();await p.waitForTimeout(3800);await p.mouse.up()
        }
        await go()
        await p.waitForTimeout(1800)
      }
    }
    await stage('ประตูเมืองนักผจญภัย')
    await go()
    await stage('ขายเยลลี่สไลม์')
    await snap('return')
    await go()
    await stage('ยืนยันขาย')
    await op('clear');await op('sell');await stage('เลือกเยลลี่สไลม์อย่างน้อย')
    await op('max');await snap('sell');await op('sell')
    await stage('ส่งเควสที่กิลด์');assert.equal(await loc('#questMark').textContent(),'?')
    await clear()
    await p.goto(base+'&step=0')
    await stage('ส่งเควสที่กิลด์')
    await p.waitForTimeout(250)
    await snap('question')
    await go();await loc('[data-op=report]').waitFor()
    await clear();await snap('report')
    await op('report')
    await loc('.notice').waitFor()
    await p.waitForTimeout(360);await snap('finish')
    await loc('.notice').waitFor({state:'detached'})
    await p.reload()
    await loc('#player').waitFor()
    assert.equal(await loc('#player').textContent(),'ใบชา')
    await clear()
    await press('i');await loc('.right-hand .item').waitFor()
    await press('Escape');await clear()
    await press('Escape');await snap('settings')
    await noShortcuts()
    assert(await loc('#menu').isVisible())
    await press('Escape')
    assert.deepEqual(faults,[])
    console.log('PASS',width,height)
  }catch(e){
    console.log(faults);await snap('error');throw e
  }finally{await p.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome'})
  try{
    for(const [w,h] of [[1920,1080],[1366,768]])if(!process.env.WIDTH||Number(process.env.WIDTH)===w)await run(browser,w,h)
  }finally{await browser.close()}
})()
