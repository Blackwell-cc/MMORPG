// node build.cjs && node check.cjs (Chrome and Playwright)
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1366,height:760}})
  p.setDefaultTimeout(10000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('dialog',d=>d.accept())
  const shot=key=>p.screenshot({path:path.join(__dirname,'dist',key+'.png'),fullPage:true})
  await p.goto(pathToFileURL(path.resolve(__dirname,'dist/index.html')).href)
  await p.evaluate(()=>document.fonts.ready)
  for(const [i,key] of ['dawn','apostate'].entries()){
   await p.locator('.tab').nth(i).click()
   await p.waitForFunction(i=>side===i,i)
   await p.evaluate(async()=>{await Promise.all([atlas.decode(),baseSheet.decode()]);if(!overview)setMode();select(7)})
   assert.equal(await p.locator('.hero').count(),0)
   assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.gate canvas')].every(c=>c.getContext('2d').getImageData(48,48,1,1).data[3]>0)))
   await shot(key)
   const checks=await p.evaluate(()=>{
    const overflow=[]
    const inspect=()=>{
     for(const e of document.querySelectorAll('.skw-detail *,.gate,.skw-head *,.skw-node-name,.popup *')){
      if(e.clientWidth&&e.scrollWidth>e.clientWidth+3||e.clientHeight&&e.scrollHeight>e.clientHeight+3)
       overflow.push([pick,e.className,e.textContent.slice(0,20),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
     }
    }
    for(let j=0;j<8;j++){select(j);inspect()}
    return {overflow,edges:links.querySelectorAll('[data-link]').length,icons:new Set(nodes.map(n=>n.btn.querySelector('canvas').toDataURL())).size}
   })
   console.log(key,checks)
   assert.deepEqual(checks.overflow,[])
   assert.equal(checks.icons,8)
   assert.equal(checks.edges,8)
   await p.locator('.gate').last().click()
   assert.equal(await p.locator('.baseRow').count(),16)
   assert.equal(await p.locator('.chosen').count(),2)
   if(i)await shot('base')
   await p.locator('.minimal').click()
   await p.locator('.controls .skw-confirm').click()
   const minimum=await p.evaluate(()=>{
    const a=state[side].a
    const b=[3,3,5,3,0,0,0,1]
    if(!a.every((v,i)=>!v||validFirst(a,i))||!b.every((v,i)=>!v||eligible(job,a,b,i)))throw Error('invalid path')
    for(const [i,r] of a.entries())if(r){
     const c=a.slice();c[i]--
     if(c.every((v,k)=>!v||validFirst(c,k))&&b.every((v,k)=>!v||eligible(job,c,b,k)))throw Error('unnecessary level')
    }
    return [sum(a),sum(b)]
   })
   assert.deepEqual(minimum,[21,15])
   await p.locator('.base-toggle').click()
   await p.locator('.controls .skw-reset').last().click()
   await p.locator('.controls .skw-confirm').click()
   const result=await p.evaluate(()=>{
    const a=state[side].a
    function must(ok,why){if(!ok)throw Error(why)}
    must(sum(a)===(side?41:36)&&a[skills[7].base[1]]===1,'alternative')
    for(const n of [0,1]){
     const initial=template(skills,n)
     must(sum(initial)===(n===side?41:36)&&initial.every((v,i)=>!v||validFirst(initial,i)),'first class')
     must(skills.every(s=>baseOK(s,initial)),'first prerequisites')
     initial[skills[7].base[n]]=0
     must(!baseOK(skills[7],initial),'either ultimate required')
     for(const s of skills.filter(s=>!s.any))for(const k of s.base){
      const less=initial.slice();less[k]=s.rank-1
      must(!baseOK(s,less),'required '+s.name)
     }
    }
    function add(j,n){
     select(j)
     for(let k=0;k<n;k++){must(!dt.btn.disabled,skills[j].name);dt.btn.click()}
    }
    const plan=[[0,3],[1,3],[2,4],[3,3]]
    for(const [j,n] of plan)add(j,n)
    select(7);must(dt.btn.disabled,'missing lv 5')
    add(2,1);add(7,1)
    must(sum(state[side].b)===15,'ultimate')
    select(2);ui.minus.click()
    must(state[side].b[7]===0&&sum(state[side].b)===13,'cascade')
    add(2,1);add(4,5);add(7,5);add(0,6)
    must(sum(state[side].b)===30,'cap')
    select(1);must(dt.btn.disabled,'exhausted')
    ui.confirm.click();select(7)
    return {a:sum(a),b:sum(state[side].b)}
   })
   assert.deepEqual(result,{a:i?41:36,b:30})
   await shot('plan-'+key)
   await p.locator('.base-toggle').click()
   await p.locator('.controls .skw-reset').first().click()
   await p.locator('.controls .skw-confirm').click()
   assert.equal(await p.evaluate(()=>sum(state[side].b)),0)
   await p.locator('.mechanic').click();await shot(key+'-power')
   await p.keyboard.press('Escape')
  }
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>state.map(s=>sum(s.b))),[30,30])
  for(const [width,height] of [[1280,720],[2560,1080],[390,844],[360,800],[844,390]]){
   await p.setViewportSize({width,height})
   await p.waitForFunction(()=>document.body.classList.contains('stack')===mobile()&&Math.abs(stage.getBoundingClientRect().width-(mobile()?780:1264)*(mobile()?(innerWidth-8)/780:Math.min((innerWidth-16)/1264,(innerHeight-16)/680,1.65)))<1)
   assert.ok(await p.evaluate(()=>{const buttons=Array.from(document.querySelectorAll('.skw-head button,.d2-title')).map(n=>n.getBoundingClientRect())
    return buttons.every((a,i)=>a.left>=0&&a.right<=innerWidth+1&&buttons.slice(i+1).every(b=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom))}),String(width))
   if(width===390){
    await shot('mobile')
    await p.locator('.gate').last().click()
    await p.locator('.controls .skw-reset').nth(2).click()
    await p.locator('.controls .skw-confirm').click()
    assert.equal(await p.evaluate(()=>sum(state[side].a)),36)
   }
  }
  assert.deepEqual(errors,[])
  console.log('Cleric II OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
