// G11.23 · Static studies using the approved member list. No live membership changes.
const {chromium}=require('playwright')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {table,face,icon,roster,close,guild}=require('./render.cjs')
const [lead,member]=roster.map(r=>r[0])
const art=(n,label,body)=>'<article><h2><span>0'+n+'</span>'+label+'</h2><div class="stage">'+body+'</div></article>'
const cmd=(pic,label,kind='')=>'<div class="cmd '+kind+'">'+pic+label+'</div>'
const out='<svg width="27" height="27" viewBox="0 0 28 28"><rect x="3" y="2" width="15" height="24" rx="3" fill="#b14e32" stroke="#592b1c" stroke-width="2"/><path d="M7 5h8v18H7Z" fill="#f4ce90"/><path d="M11 14h15m-6-6 6 6-6 6" stroke-linejoin="round" stroke="#862d1b" stroke-width="3" fill="none"/></svg>'
const dropdown='<div class="drop">'+cmd(icon('book'),'ดูโปรไฟล์')+cmd(icon('mail'),'กระซิบ')+cmd(icon('team'),'เชิญเข้าปาร์ตี้')+
 cmd(icon('shield'),'เปลี่ยนตำแหน่ง','picked')+cmd(icon('trophy'),'โอนหัวหน้ากิลด์','transfer')+cmd(out,'นำออกจากกิลด์','danger')+'</div>'
const menu='<div class="table" id="list">'+table+dropdown+'</div>'
const target='<div class="target">'+face(1)+'<div><strong>'+member+'</strong><small>นักธนู · Lv. 13</small></div><span class="role r1">รองหัวหน้า</span></div>'
const dialog=(id,k,title,content,ok)=>'<section class="window" id="'+id+'"><header>'+icon(k)+title+close+'</header><main>'+content+'</main><footer><div class="button invite">ยกเลิก</div><div class="button gold">'+ok+'</div></footer></section>'
const role=(label,detail,selected)=>'<div class="choice '+(selected?'chosen':'')+'"><i></i><div><strong>'+label+'</strong><small>'+detail+'</small></div>'+(selected?'':'<span>ปัจจุบัน</span>')+'</div>'
const change=dialog('role','shield','เปลี่ยนตำแหน่ง',target+role('รองหัวหน้า','ช่วยเชิญสมาชิกและเขียนประกาศ',false)+role('สมาชิก','ร่วมกิจกรรมและใช้แชตกิลด์',true),'เปลี่ยนเป็นสมาชิก')
const who=(i,label)=>'<div class="who">'+face(i)+'<strong>'+roster[i][0]+'</strong><small>'+label+'</small></div>'
const swap=dialog('swap','trophy','โอนหัวหน้ากิลด์','<div class="swap">'+who(0,'หัวหน้าปัจจุบัน')+'<svg width="74" height="34" viewBox="0 0 74 34"><path d="M4 16H63M51 5l14 11-14 11" fill="none" stroke="#bc772b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'+who(1,'หัวหน้าคนใหม่')+'</div>'+
 '<h3>มอบตำแหน่งหัวหน้ากิลด์ให้ '+member+'?</h3><p>เมื่อโอนแล้ว '+lead+' จะเป็นสมาชิกทั่วไป<br>และเสียสิทธิ์จัดการกิลด์ทันที</p>','โอนให้ '+member)
const kick=dialog('kick','team','นำออกจากกิลด์',target+'<h3>นำ '+member+' ออกจากกิลด์'+guild+'?</h3><p>'+member+' จะออกจากรายชื่อสมาชิกทันที<br>และจะอ่านหรือส่งข้อความในแชตกิลด์ไม่ได้</p>','นำ '+member+' ออก')
const markup=art(1,'เมนูท้ายชื่อสมาชิก',menu)+art(2,'เปลี่ยนตำแหน่ง',change)+art(3,'ยืนยันการโอนหัวหน้า',swap)+art(4,'ยืนยันการนำสมาชิกออก',kick)
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1320,height:1020}})
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(__dirname,'guild.css')).href)
  const css=['guild','member-actions'].map(n=>fs.readFileSync(path.join(__dirname,n+'.css'),'utf8')).join('\n')
  await page.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><style>'+css+'</style><body>'+markup+'</body></html>')
  const issues=await page.evaluate(async()=>{
   await document.fonts.ready
   await Promise.all([...document.images].map(im=>im.decode()))
   const bad=[]
   if([...document.fonts].some(f=>f.status!=='loaded'))bad.push('font')
   for(const el of document.querySelectorAll('body,article,.stage,.window,.target,.choice,.drop,.cmd,.tr.sel,.button,header,footer,h3,p')){
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push([el.className||el.tagName,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
   }
   const box=s=>document.querySelector(s).getBoundingClientRect()
   if(box('.tr.sel').bottom>box('.drop').top||box('.drop').bottom>box('#list').bottom)bad.push('menu bounds')
   return bad
  })
  await page.screenshot({path:path.join(__dirname,'member-actions.jpg'),quality:97})
  assert.equal(await page.locator('.cmd').count(),6)
  assert.equal(await page.locator('.tr.sel strong').innerText(),member)
  assert.deepEqual(await page.locator('.target strong').allTextContents(),[member,member])
  assert.deepEqual([...errors,...issues],[])
  console.log('PASS · 4 offline views, 6 commands, selected member, fonts and bounds')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
