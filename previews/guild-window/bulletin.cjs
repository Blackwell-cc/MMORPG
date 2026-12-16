// G11.27 · Two offline stills, shared guild navigation and art. No network or game state.

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {bar,icon,face,figure,close,guild,crest,roster,news}=require('./render.cjs')
const svg=shape=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">'+shape+'</svg>'
const pin=svg('<path fill="currentColor" d="M15 2l7 7-3 1-4 4v4l-9-9h4l4-4z"/><path d="m4 20 7-7"/>')
const pencil=svg('<path d="M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4"/>')
const seen=svg('<path d="M1 12Q12-4 23 12Q12 28 1 12Z"/><circle cx="12" cy="12" r="3"/>')
const place=svg('<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0116 0Z"/><circle cx="12" cy="10" r="3"/>')
const clock=svg('<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>')
const dots=svg('<path stroke-width="4" d="M5 12h.1M12 12h.1M19 12h.1"/>')
const button=(title,style='invite')=>'<div class="button '+style+'">'+title+'</div>'
const segment=(a,b)=>'<div class="segment"><b>'+a+'</b><span>'+b+'</span></div>'
const posts=[
 [0,'คืนนี้เจอกันที่สะพานตะวันออก','วันนี้ 16:30'],
 [1,'เปิดรับทีมสำรวจป่าโพรงไม้','วันนี้ 14:10'],
 [3,'รับยาได้ที่ลานหน้ากิลด์','เมื่อวาน 18:00'],
 [0,'ยินดีต้อนรับสมาชิกใหม่','14 ธ.ค. 09:30']
]
const calendar=[
 [16,'ออกล่าที่ทุ่งใบอ่อน','วันนี้ 19:30','8 / 12'],
 [17,'สำรวจป่าโพรงไม้','พรุ่งนี้ 20:00','5 / 8'],
 [19,'ฝึกคอมโบที่ลานฝึก','เสาร์ 18:00','4 / 10'],
 [20,'ถ่ายรูปหน้ากิลด์','อาทิตย์ 17:00','9 / 18']
]
const row=(i,pic,title,meta,end)=>'<div class="entry '+(i===0?'selected':'')+'">'+pic+'<div><strong>'+title+'</strong><small>'+meta+'</small></div>'+end+'</div>'
const notices='<aside><h2>'+icon('scroll')+'ประกาศกิลด์</h2>'+segment('ทั้งหมด','ยังไม่อ่าน <em>2</em>')+
 posts.map(([n,t,d],i)=>row(i,face(n),t,roster[n][0]+'　·　'+d,i===0?pin:i<3?'<i class="unread"></i>':'')).join('')+
 '</aside><article class="letter"><div class="line"><span class="tag">'+pin+'ปักหมุด</span><span class="grow"></span><span class="edit">'+pencil+'แก้ไข</span><span class="options">'+dots+'</span></div>'+
 '<div class="subject">'+news.split('<p>')[0]+'</div><div class="writer">'+face(0)+'<b>Aster</b> · หัวหน้ากิลด์<time>วันนี้ 16:30</time></div><p>'+news.split('<p>')[1]+
 '<h4>กิจกรรมที่เกี่ยวข้อง</h4><div class="outing"><div class="day">วันนี้<b>19:30</b></div><div><strong>ออกล่าที่ทุ่งใบอ่อน</strong><small>ทุ่งใบอ่อน　·　เซิร์ฟ 1　·　CH 1</small></div><span>ดูกิจกรรม　›</span></div>'+
 '<div class="read">'+seen+'อ่านแล้ว 12 จาก 18 คน</div></article>'
const events='<aside><h2>'+icon('date')+'กิจกรรมกิลด์</h2>'+segment('เร็ว ๆ นี้ <em>4</em>','ย้อนหลัง')+
 calendar.map(([d,t,when,num],i)=>row(i,'<div class="sheet"><b>'+d+'</b>ธ.ค.</div>',t,when+' น.','<span class="count">'+num+'</span>')).join('')+
 '</aside><article class="schedule"><div class="landscape"><span class="tag">เปิดรับสมาชิก</span><h3>ออกล่าที่ทุ่งใบอ่อน</h3><div class="line">'+clock+'วันนี้ 19:30 – 20:30 น.</div><div class="party">'+figure(0)+figure(1)+'</div></div>'+
 '<div class="details"><div class="destination">'+icon('map-icon')+'<div><strong>สะพานตะวันออก</strong><small>ทุ่งใบอ่อน　·　เซิร์ฟ 1　·　CH 1</small></div>'+button(place+'ดูแผนที่')+'</div>'+
 '<p>มาช่วยกันเคลียร์เควสสไลม์ ใครเพิ่งเริ่มเล่นก็มาได้<br>ถ้ายังไม่รู้ทาง รอที่หน้ากิลด์ตอน 19:15 น. แล้วเดินไปพร้อมกัน</p>'+
 '<div class="line"><h2>ผู้เข้าร่วม　<b>8 / 12 คน</b></h2><span class="more">ดูรายชื่อ　›</span></div>'+
 '<div class="line attendees">'+[1,2,3,4,5].map(face).join('')+'<b>+3</b><span>ผู้จัด　<b>Rin</b></span></div></div></article>'
function screen(activity){
 const actions=activity?button('＋　สร้างกิจกรรม')+button(icon('team')+'เข้าร่วมกิจกรรม','gold'):button(icon('team')+'แชตกิลด์')+button(pencil+'เขียนประกาศ','gold')
 return '<section class="window bulletin"><header>'+icon('shield')+'กิลด์'+bar(activity?3:2)+close+'</header><main>'+(activity?events:notices)+'</main><footer>'+crest+guild+'<i class="pipe"></i>กิลด์ Lv. 5<div class="grow"></div>'+actions+'</footer></section>'
}
async function render(build=screen,names=['notices','events'],extra){
 const {chromium}=require('playwright')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  page.on('requestfailed',req=>errors.push(req.url()))
  await page.context().setOffline(true)
  const file=n=>path.join(__dirname,n)
  const css=['guild.css','bulletin.css',extra].filter(Boolean).map(n=>fs.readFileSync(file(n),'utf8')).join('\n')
  for(const [i,name] of names.entries()){
   await page.goto(pathToFileURL(file('guild.css')).href)
   await page.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><style>'+css+'</style><body>'+build(i===1)+'</body></html>')
   const overflow=await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(i=>i.decode()))
    const nodes=document.querySelectorAll('.window,header,footer,article,aside,.entry,.details,p,.line,.destination,.outing,.writer,.segment,.fields,.input,.label,.example,.mapbox,.rendezvous,.compose main,.multi')
    return [...nodes].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>[e.tagName,e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight])
   })
   await page.screenshot({path:file(name+'.jpg'),quality:97})
   console.log(name,overflow)
   errors.push(...overflow)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
module.exports={screen,render,svg,pin,clock,seen,place,button}
if(require.main===module)render().catch(e=>{console.error(e);process.exitCode=1})
