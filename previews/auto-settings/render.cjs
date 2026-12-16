// Review stills for G12.4. Reads project assets locally, without starting a game server.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'../..')
const art='../../art/final/quest-ui-v71/'
const mobs=['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'].map(k=>require('../../data/Monster/'+k+'.json'))
const icon=n=>`<i style="background-position:${n%5*25}% ${Math.floor(n/5)*25}%"></i>`
const target=(n,mode='')=>{
 const {name,concept:{row,column}}=mobs[n]
 return `<div class="mob ${n<2?'picked':''}"><div class="portrait" style="background-position:${(column-1)*50}% ${(row-1)*100}%"></div>${mode==='tile'?`<label>${name}</label>`:''}${n<2?'<span class="tick">✓</span>':''}</div>`
}
const targets=mode=>`<div class="targets ${mode}">${mobs.map((_,i)=>target(i,mode)).join('')}</div>`
const tabNames=['เป้าหมาย','ลำดับสกิล','ยาและของแก้สถานะ','การเก็บของ','เมื่อหยุดล่า']
const nav=`<nav>${[18,1,15,0,3].map((n,i)=>`<b class="${i?'':'chosen'}">${icon(n)}${tabNames[i]}</b>`).join('')}</nav>`
const zone=`<div class="zone">${icon(3)}<div><small>พื้นที่ล่า</small>ทุ่งใบอ่อน</div></div>`
const mode='<div class="choices"><b>รอบจุดที่ยืน</b><span>ทั่วทั้งพื้นที่</span></div>'
const fair='<div class="fair"><span>✓</span>ข้ามมอนสเตอร์ที่ผู้เล่นอื่นกำลังโจมตี</div>'
const skills=`<div class="skills">${['sweep','thrust','bash'].map((k,i)=>`<div><img src="../../art/proposals/growth-v109/skill-${k}.png"><b>${i+1}</b></div>`).join('<span>›</span>')}<div class="more">+</div></div>`
const potion=(hp,n)=>`<div class="pot ${hp?'hp':'mp'}">${icon(hp?15:16)}<span>เมื่อ ${hp?'HP':'MP'} ต่ำกว่า</span><div class="track" style="--v:${n}%"><div></div></div><strong>${n}%</strong></div>`
const row=(ico,text,value)=>`<div class="row">${icon(ico)}${text}<strong>${value}</strong><span>›</span></div>`
const count='<span class="count">เลือก 2 / 4</span>'
const head=(n,t,extra='')=>`<h2>${icon(n)}${t}${extra}</h2>`
const cards={
 A:`<aside>${nav}${zone}</aside>
 <section>${head(18,'เลือกมอนสเตอร์',count)}
 ${targets('tile')}
 <h3>ระยะล่า</h3>${mode}${fair}</section>`,
 B:`<section>
 ${head(18,'เป้าหมาย',count)}${targets('strip')}
 ${mode}${fair}
 <h3>ลำดับการใช้สกิล</h3>${skills}
 </section><section>
 ${head(15,'ใช้ยาอัตโนมัติ')}${potion(true,55)}${potion(false,30)}
 <h3>เก็บของและหยุดล่า</h3>
 ${row(0,'เก็บวัตถุดิบ','เปิด')}${row(22,'เก็บอุปกรณ์','หายากขึ้นไป')}
 <div class="stop">${icon(19)}<div>หยุดเมื่อน้ำหนักถึง 90%<small>เมื่อกระเป๋าใกล้เต็มหรือยาหมด ให้ยืนรอ</small></div></div></section>`,
 C:`<section>${zone}
 <div class="pair">${target(0)}${target(1)}<div>${mobs[0].name} · ${mobs[1].name}<small>ล่ารอบจุดที่ยืน</small></div><span>›</span></div>
 <h3>ลำดับการใช้สกิล</h3>${skills}
 ${row(15,'ใช้ยา','HP 55% · MP 30%')}${row(0,'เก็บอุปกรณ์','หายากขึ้นไป')}${row(19,'หยุดเมื่อน้ำหนักถึง','90%')}
 <div class="details">ตั้งค่าเพิ่มเติม　›</div>
 </section>`
}
const layout=k=>`<header>${icon(23)}ตั้งค่า AUTO${k==='B'?'<span>ทุ่งใบอ่อน</span>':''}<img src="${art}close.png"></header>
 <div class="inside">${cards[k]}</div>
 <footer>${k==='C'?'':'<span class="autosave">บันทึกแยกตามพื้นที่</span>'}<span class="reset">บันทึก</span><span class="ok">▶　เริ่มล่า</span></footer>`
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.route('**/*',route=>{
  const u=new URL(route.request().url())
  const file=path.resolve(root,'.'+decodeURIComponent(u.pathname))
  if(u.origin!=='http://review.local'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404})
  if(file.endsWith('.mjs')){
   let body=fs.readFileSync(file,'utf8')
   if(file.endsWith('screen.mjs'))body=body.replace("art+'final/skill-vfx/ground.jpg'","'../youngleaf-field/ground-B.png'")
     .replace("chip(867,407,'AUTO','#16815a');txt('Lv. 12  Aster',934","txt('Lv. 12  Aster',900")
     .replace('[655,371,1]', '[594,553,1]').replace('[848,298,0]', '[770,541,0]')
   if(file.endsWith('hud32.mjs'))body=body.replace('กำลังล่า','ยังไม่เริ่ม').replace("shell(548,953", "shell(548,893,242,56,grad(893,56,'#28544e','#13292e'),14);icon(17,574,921,36);txt('Shift',625,921,16,cream);icon(1,691,921,36);txt('คลิกซ้าย',750,921,16,cream);shell(548,953")
     .replace(/const slots=.+?;/,"const slots=[[20,'1','#9c4129'],[21,'2','#187793'],[22,'3','#3d5683'],[1,'4','#755942'],[null,'5','#273638'],[null,'6','#273638'],[15,'7','#653940'],[16,'8','#294976']];")
   return route.fulfill({contentType:'text/javascript',body})
  }
  return route.fulfill({path:file})
 })
 await page.goto('http://review.local/previews/field-hud/compact.html?map=forest&size=85')
 await page.waitForSelector('body[data-ready=yes]',{timeout:7000})
 await page.evaluate(()=>{
  const el=document.createElement('main');el.id='window'
  document.body.replaceChildren(document.querySelector('canvas'),el)
 })
 for(const url of ['../hud-settings-50/style.css','../auto-settings/auto.css'])await page.addStyleTag({url})
 for(const k of Object.keys(cards)){
  const bad=await page.evaluate(async({k,html})=>{
   const el=document.querySelector('#window')
   el.className='auto variant'+k;el.innerHTML=html
   await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready
   const box=el.getBoundingClientRect()
   if(box.left<0||box.top<0||box.right>innerWidth||box.bottom>innerHeight)throw Error('panel off screen')
   if(el.querySelectorAll('.picked').length!==2)throw Error('count mismatch')
   return [...el.querySelectorAll('section,.inside,nav b,.row,.pot,.pair,.stop,.mob label,.skills,footer')].filter(x=>x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+2).map(x=>x.className+':'+[x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight])
  },{k,html:layout(k)})
  await page.screenshot({path:path.join(__dirname,k+'.jpg'),quality:94})
  await page.locator('#window').screenshot({path:path.join(__dirname,k+'.png')})
  console.log(k,bad.length?bad:'layout OK')
  if(bad.length)errors.push(k+' overflow '+bad)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
