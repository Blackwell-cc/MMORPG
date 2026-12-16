// Still artwork only. Renders the existing V34 fixture in an isolated browser.

const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../..')
const src='../../art/final/quest-ui-v71/'
const glyph=[
 '<rect x="3" y="5" width="34" height="24" rx="4" fill="#eab35d"/><rect x="6" y="8" width="28" height="18" rx="2" fill="#358c93"/><path d="M9 17l6-6m-3 10 9-9" stroke="#b3f1da"/><path fill="#eab35d" d="M17 29h6l1 4 5 1v2H11v-2l5-1z"/>',
 '<path fill="#cd8943" d="M6 16h9l-2 18-5 1z"/><path fill="#ffda70" d="M4 14h8L24 6v25l-12-8H4z"/><path d="M12 14v9"/><path stroke="#fff4b2" d="M16 14l5-3"/><path d="M29 13q6 6 0 12M33 8q11 10 0 21" stroke="#408982" stroke-width="3.4"/>',
 '<path fill="#e8af61" d="M6 9h28l4 22H2z"/><path fill="#fff2c8" d="M7 8h26l4 20H3z"/><path d="M9 14h1m4 0h1m4 0h1m4 0h1m4 0h1M9 19h1m4 0h1m4 0h1m4 0h1m4 0h1M13 24h14"/>',
 '<path fill="#398b77" d="M20 4l15 5v10q0 10-15 17Q5 29 5 19V9Z"/><path fill="#ffd565" d="M20 8l4 7 8 1-6 6 1 8-7-5-7 5 1-8-6-6 8-1Z"/>'
]
const icon=i=>`<svg width="36" height="36" viewBox="0 0 40 40" fill="none" stroke="#543520" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">${glyph[i]}</svg>`
const item=n=>`<i style="background-position:${n%5*25}% ${Math.floor(n/5)*25}%"></i>`
const cats=['หน้าจอ','เสียง','การควบคุม','การเล่น']
const tabs=active=>`<nav>${cats.map((c,i)=>`<b class="${active===i?'chosen':''}">${icon(i)}${c}</b>`).join('')}</nav>`
const slider=(pct,hud=false)=>`<div class="track ${hud?'hud':''}" style="--v:${hud?(pct-50)*100/60:pct}%"><div></div>${hud?'<em>50%</em><em>85% · ค่าเริ่มต้น</em><em>110%</em>':''}</div>`
const toggle=(on=true)=>`<span class="toggle ${on?'':'off'}">${on?'เปิด':'ปิด'}</span>`
const row=(title,control=toggle())=>`<div class="row">${title}${control}</div>`
const volume=(n,label,p)=>`<div class="volume">${item(n)}${label}${slider(p)}<strong>${p}%</strong></div>`
const header=i=>`<h2>${icon(i)}${cats[i]}</h2>`
const hud=`<div class="scale"><div class="row">ขนาด HUD <output>50%</output></div>${slider(50,true)}</div>`
const listen='<span class="test">▶　ลองฟัง</span>'
const keys=(k)=>`<span class="keys">${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join('')}</span>`
const preview=(v)=>`<div class="sample"><div>${v===85?'ค่าเริ่มต้น':'กำลังใช้'} <strong>${v}%</strong></div><canvas width="${Math.round(670*v/100)}" height="${Math.round(112*v/100)}" data-pct="${v}"></canvas></div>`
const options={
 A:`<aside>${tabs(0)}<div class="forest"></div></aside>
 <section>${header(0)}${hud}
 <h3>ตัวอย่างแถบสกิล</h3>
 <div class="examples">${preview(85)}${preview(50)}</div>
 ${row('แสดงชื่อผู้เล่น')}${row('แสดงตัวเลขความเสียหาย')}</section>`,
 B:`${tabs(1)}<section>
 <div class="banner">${icon(1)}เสียงเกม ${toggle()}</div>
 <div class="mixer"><article>${volume(8,'เสียงรวม',70)}
 <h3>แยกตามประเภท ${listen}</h3>
 ${volume(1,'ต่อสู้และสกิล',80)}${volume(17,'ฝีเท้า',35)}${volume(14,'เก็บของและเลเวลอัป',60)}</article>
 <aside>${header(0)}${hud}<h3>แถบสกิลตอนนี้</h3>${preview(50)}</aside></div></section>`,
 C:`<section><article>${header(0)}${hud}${row('แสดงชื่อผู้เล่น')}</article>
 <article>${header(1)}${row('เสียงเกม')}${volume(8,'เสียงรวม',70)}<div class="details">ปรับเสียงแยกประเภท　›</div></article>
 <article>${header(2)}${row('เคลื่อนที่',keys('W A S D'))}${row('โจมตี',keys('คลิกซ้าย'))}${row('พุ่งหลบ',keys('Shift'))}</article>
 <article>${header(3)}${row('แสดงตัวเลขความเสียหาย')}${row('แสดงคำว่า “หลบ”')}${row('แสดงคำแนะนำปุ่ม',toggle(false))}</article></section>`
}
const panel=body=>`<header>${item(8)}ตั้งค่า<img src="${src}close.png"></header><div class="inside">${body}</div>
 <footer><span class="autosave"><img src="${src}check.png">บันทึกอัตโนมัติในเครื่องนี้</span><span class="reset">↶　คืนค่าเริ่มต้น</span><span class="ok">เสร็จสิ้น</span></footer>`
const extra=process.argv.includes('--tabs')
const pages=extra?require('./tabs.cjs')({tabs,header,keys,icon,item,volume,toggle,listen,row}):options
async function render(){
 const {chromium}=require('playwright')
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await page.route('**/*',route=>{
  const u=new URL(route.request().url())
  if(u.origin!=='http://review.local')return route.abort()
  const file=path.resolve(root,'.'+decodeURIComponent(u.pathname))
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404})
  // Only the in-memory review page gets the new scale range and the selected meadow.
  if(file.endsWith('compact.mjs'))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8')
    .replace('c.drawImage(field,0,0);','c.clearRect(0,0,1920,1080);')
    .replace("document.querySelector('output')","window.ground=field;document.querySelector('output')")})
  if(extra&&file.endsWith('hud32.mjs'))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8')
    .replace("shell(548,953", "shell(548,893,242,56,grad(893,56,'#28544e','#13292e'),14);icon(17,574,921,36);txt('Shift',625,921,16,cream);icon(1,691,921,36);txt('คลิกซ้าย',750,921,16,cream);shell(548,953")
    .replace(/const slots=.+?;/,"const slots=[[20,'1','#9c4129'],[21,'2','#187793',3,.53],[22,'3','#3d5683',8,.75],[1,'4','#755942'],[null,'5','#273638'],[null,'6','#273638'],[15,'7','#653940'],[16,'8','#294976']];")})
  if(file.endsWith('hud32.mjs'))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8')
    .replace("[17,'Q'","[17,'Shift'").replace("[1,'1'","[1,'คลิก'").replace("[20,'2'","[20,'Q'")
    .replace('x-2,y-5,23,22','x-2,y-5,i<2?42:23,22').replace('num(key,x+9,y+5,15,ink)','txt(key,x+(i<2?19:9),y+5,15,ink)')})
  if(file.endsWith('screen.mjs'))return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(file,'utf8').replace("art+'final/skill-vfx/ground.jpg'","'../youngleaf-field/ground-B.png'")})
  if(file.endsWith('compact.html'))return route.fulfill({contentType:'text/html;charset=utf-8',body:fs.readFileSync(file,'utf8').replace('min="75"','min="50"')})
  return route.fulfill({path:file,...(file.endsWith('.mjs')?{contentType:'text/javascript'}:{})})
 })
 await page.goto('http://review.local/previews/field-hud/compact.html?map=forest')
 await page.waitForSelector('body[data-ready=yes]',{timeout:7000}).catch(e=>{throw Error(errors.join(',')||e.message)})
 await page.evaluate(()=>{
  const input=document.querySelector('#size'), bg=document.querySelector('canvas')
  window.samples={}
  for(const p of [85,50]){
   input.value=p
   input.dispatchEvent(new Event('input'))
   const s=p/100, bar=document.createElement('canvas')
   bar.width=Math.round(670*s);bar.height=Math.round(112*s)
   bar.getContext('2d').drawImage(bg,Math.round(417*s)-960,Math.round(108*s)-1056)
   window.samples[p]=bar
  }
  const ctx=bg.getContext('2d')
  ctx.globalCompositeOperation='destination-over'
  ctx.drawImage(window.ground,0,0)
  document.body.replaceChildren(bg,document.createElement('main'))
  document.querySelector('main').id='window'
 })
 await page.addStyleTag({url:'../hud-settings-50/style.css'})
 if(extra)await page.addStyleTag({url:'../hud-settings-50/tabs.css'})
 for(const [id,body] of Object.entries(pages)){
  const bad=await page.evaluate(async({id,html})=>{
   const el=document.querySelector('#window')
   el.className=['sound','controls','gameplay'].includes(id)?'A '+id:id; el.innerHTML=html
   for(const c of el.querySelectorAll('canvas'))c.getContext('2d').drawImage(window.samples[c.dataset.pct],0,0)
   await Promise.all([...document.images].map(i=>i.decode())); await document.fonts.ready
   return [...el.querySelectorAll('.row, .volume, .inside, .sample, nav b, article, .A section, .pref, .keyhint')].filter(x=>x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+2).map(x=>x.className+':'+[x.scrollWidth-x.clientWidth,x.scrollHeight-x.clientHeight])
  },{id,html:panel(body)})
  console.log(id,bad.length?bad:'layout OK')
  await page.screenshot({path:path.join(__dirname,id+'.jpg'),quality:95})
  if(extra)await page.locator('#window').screenshot({path:path.join(__dirname,id+'.png')})
  if(bad.length) errors.push(id+' overflow '+bad)
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
module.exports={pages:[options.A,...Object.values(require('./tabs.cjs')({tabs,header,keys,icon,item,volume,toggle,listen,row}))].map(panel)}
if(require.main===module)render().catch(e=>{console.error(e);process.exitCode=1})
