const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
const dir=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
try{
const p=await b.newPage({viewport:{width:1370,height:760}})
const errors=[];p.on('pageerror',e=>{console.log(e.message.slice(0,120));errors.push(e.message)})
p.setDefaultTimeout(4000);await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
await p.evaluate(()=>document.fonts.ready)
const snap=name=>p.screenshot({path:path.join(dir,name+'.png')})
// Every dependency must change state right at Lv.5, including each alternative.
assert.ok(await p.evaluate(()=>{
 const a=first.map(()=>5),b=skills.map(()=>5)
 const baseIds=[0,2,3,4,6,7,8,10,11,12,13,14]
 if(sum(skills.map(s=>s.max))!==75||sum(firstPreset)!==58)return false
 for(const [i,s] of skills.entries()){
  if(s.base!==baseIds[i]||!valid(a,b,i))return false
  const below=a.slice();below[s.base]=4
  if(valid(below,b,i))return false
  for(const need of s.needs){
   const ids=[need].flat(),plan=b.slice()
   for(const j of ids)plan[j]=4
   if(valid(a,plan,i))return false
   for(const j of ids){plan[j]=5;if(!valid(a,plan,i))return false;plan[j]=4}
  }
 }
 return true
}))
assert.equal(await p.locator('.skw-node .as-element').count(),12)
assert.equal(await p.locator('.skw-node .gale').evaluateAll(ns=>new Set(ns.map(n=>n.style.backgroundPosition)).size),12)
await snap('board');await p.locator('[data-skill=gale-2]').click();await snap('tempest')
const node=i=>p.locator('[data-skill="gale-'+i+'"]')
const click=css=>p.locator(css).click()
const shoot=async(i,n)=>{await node(i).click();for(let k=0;k<n;k++)await click('.skw-up')}
assert.equal(await p.locator('.skw-node').count(),12)
assert.equal(await p.locator('.skw-link-lv').count(),9)
assert.equal(await p.locator('.gate').count(),0)
for(const [path,btn] of ['ชุดวายุ','ชุดพิษ','ชุดมืด'].entries()){
 await click('[data-control=base]')
 await p.getByRole('button',{name:btn,exact:true}).click()
 await click('.controls .skw-confirm')
 assert.equal(await p.evaluate(path=>{
  if(sum(baseRanks)!==58 || baseRanks.some((v,i)=>v&&!validFirst(baseRanks,i)))return false
  const b=empty()
  for(const i of [path*3,path*3+1,path*3+2,9,10,11]){
   if(!valid(baseRanks,b,i))return false
   b[i]=skills[i].max
  }
  return sum(b)===35
 },path),true)
}
await click('[data-control=base]')
await p.getByRole('button',{name:'ชุดวายุ',exact:true}).click()
await click('.controls .skw-confirm')
await click('[data-control=plan]')
for(const i of [0,1,2,3,4,5,6,7,8,9,10,11]){
 await node(i).click()
 assert.ok(await p.locator(".skw-chain-item").first().innerText().then(t=>t.includes("Assassin Lv.5")))
 const bad=await p.evaluate(()=>[...document.querySelectorAll('.skw-detail-name,.skw-bonus,.skw-chain-item,.skw-value,.skw-status,.skw-node-name,.skw-legend,.gate,.skw-detail-lv')].filter(n=>n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2).map(n=>[n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]))
 assert.deepEqual(bad,[],'skill '+i+': '+JSON.stringify(bad))
 if(i===8)await snap('eclipse');if(i===0)await snap('dive')
 if(i===11)await snap('buff')
}
await click('.skw-reset');assert.equal(await p.locator('.phase').count(),3);await snap('wings');assert.equal(await p.locator('.options button').count(),6);await p.keyboard.press('Escape')
await click('.skw-up')
await node(2).click()
await snap('start')
assert.ok(await p.locator('.skw-up').isDisabled())
await shoot(0,5);await shoot(1,5);await shoot(2,4)
await shoot(3,5);await shoot(4,3);await shoot(9,5)
await node(5).click();await snap('plan')
await click('.skw-chain-item >> nth=0');await snap('assassin')
assert.equal(await p.locator('.baseRow').count(),15)
assert.ok(await p.locator('.baseRow .as-art').evaluateAll(nodes=>nodes.every(n=>getComputedStyle(n).backgroundImage!=='none')))
await p.getByRole('button',{name:'ลดวายุสะบั้น'}).click()
await p.getByRole('button',{name:'เพิ่มคมพิษคราม'}).click()
await click('.controls .skw-confirm')
await click('.skw-confirm')
await p.reload();await p.waitForSelector('.skw-node')
await click('.skw-up')
assert.equal(await p.evaluate(()=>sum(plan)),27)
assert.equal(await p.evaluate(()=>baseRanks[4]),6)
await shoot(4,2);await node(5).click();assert.ok(await p.locator('.skw-up').isDisabled())
await shoot(11,5)
await shoot(0,5);await shoot(3,5);await shoot(2,1)
assert.equal(await p.evaluate(()=>sum(plan)),45)
await node(6).click();assert.ok(await p.locator('.skw-up').isDisabled())
p.once('dialog',d=>d.accept())
await node(1).click();await click('.skw-minus')
assert.equal(await p.evaluate(()=>plan[2]),0)
await click('.skw-reset');assert.equal(await p.evaluate(()=>sum(plan)),0)
await p.setViewportSize({width:960,height:540})
await p.keyboard.press('ArrowRight')
await p.keyboard.press('Escape');await click('.reopen')
await p.getByText('ดูทุกสกิล',{exact:true}).click()
const boundary=await p.locator('.skw-frame').boundingBox()
assert.ok(boundary.x>=0&&boundary.y>=0&&boundary.x+boundary.width<=960&&boundary.y+boundary.height<=540)
for(const [width,height] of [[1280,720],[2560,1080],[390,844]]){
 await p.setViewportSize({width,height})
 const bad=await p.evaluate(()=>[...document.querySelectorAll('.skw-head button,.skw-board,.skw-detail')].some(n=>{
  const b=n.getBoundingClientRect();return b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight||n.scrollHeight>n.clientHeight+2
 }))
 if(height>width)await snap('mobile')
 assert.equal(bad,false,'layout '+width+' × '+height)
}
console.log('OK')
assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
