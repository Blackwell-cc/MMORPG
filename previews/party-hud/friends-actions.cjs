// G11.21 · offline stills, no account mutations or live connections.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {nav,locationRow,face,star}=require('./friends.cjs')
const panel=(n,title,content)=>'<article><h2><b>0'+n+'</b>'+title+'</h2><div class="stage">'+content+'</div></article>'
const golden=star.replace('width="21" height="21"','width="27" height="27"')
const stop='<i class="ban"></i>'
const glyph=shape=>'<svg width="27" height="27" viewBox="0 0 36 36" stroke="#542e19" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>'
const person='<path d="M3 29Q3 18 15 17Q27 18 27 29L26 31H4Z" fill="#5ab8d4"/><path d="m10 18 5 5 5-5" fill="#fff5d5"/><circle cx="15" cy="11" r="7.5" fill="#ffdc8e"/><path d="M8 12Q5 2 15 2L22 1 20 4Q25 5 22 12L18 7Q15 10 8 12" fill="#b2602e"/>'
const profile=glyph('<rect x="2" y="4" width="32" height="27" rx="4" fill="#d59035"/><rect x="4.5" y="6.5" width="27" height="22" rx="2" fill="#ffefb4"/><g transform="translate(4,8) scale(.58)">'+person+'</g><path d="M22 13h6m-6 5h6m-6 5h4" stroke="#844d23" stroke-width="2"/>')
const menu='<div class="pop"><div>'+profile+'ดูโปรไฟล์</div><div class="active">'+golden+'เพิ่มในคนโปรด</div><div><span class="minus">−</span>ลบเพื่อน</div><div>'+stop+'บล็อกแชต</div></div>'
const selected=locationRow(2).replace('row online','row online sel')
const manage='<div class="window manage">'+selected+'<div class="behind">'+locationRow(3)+locationRow(4)+locationRow(5)+'</div>'+menu+'</div>'
const favorite='<div class="window favorite">'+nav+'<h4>คนโปรด 3 คน</h4>'+locationRow(0).replace('online sel','online')+locationRow(1)+selected.replace('Luna</strong>','Luna'+star+'</strong>')+'</div>'
const remove='<div class="window remove"><header>ลบเพื่อน</header>'+face(2)+'<strong>ลบ Luna ออกจากรายชื่อเพื่อน?</strong><p>คุณทั้งคู่จะไม่อยู่ในรายชื่อเพื่อนของกันและกัน<br>แต่ยังส่งข้อความหากันได้</p><footer><div class="light">ยกเลิก</div><div class="gold">ลบเพื่อน</div></footer></div>'
const entry=(name,when)=>'<div class="muted">'+stop+'<div><strong>'+name+'</strong><small>'+when+'</small></div><div class="light">ปลดบล็อก</div></div>'
const blocked='<div class="window blocked">'+nav+'<h4>บล็อกแชตไว้ 2 คน</h4>'+entry('Taro','บล็อกเมื่อวาน')+entry('Kuro','บล็อกเมื่อ 3 วันก่อน')+'<p>เมื่อปลดบล็อก คุณจะเห็นข้อความใหม่<br>จากผู้เล่นคนนั้นในแชตอีกครั้ง</p></div>'
const markup=panel(1,'เมนูท้ายชื่อเพื่อน',manage)+panel(2,'แท็บคนโปรด',favorite)+panel(3,'ยืนยันการลบเพื่อน',remove)+panel(4,'จัดการผู้เล่นที่บล็อก',blocked)
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1160,height:1000}})
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(__dirname,'friends.css')).href)
  const css=['friends','friends-actions'].map(n=>fs.readFileSync(path.join(__dirname,n+'.css'),'utf8')).join('\n')
  await page.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><style>'+css+'</style><body class="A">'+markup+'</body></html>')
  const issues=await page.evaluate(async()=>{
   await document.fonts.ready
   await Promise.all([...document.images].map(img=>img.decode()))
   const bad=[]
   if([...document.fonts].some(f=>f.status!=='loaded'))bad.push('Prompt')
   for(const node of document.querySelectorAll('body,article,.window,.stage,nav,.row,.light,.gold,.muted,.pop,.who,.quick,strong,p')){
    if(node.scrollWidth>node.clientWidth+1||node.scrollHeight>node.clientHeight+1)bad.push([node.className||node.tagName,node.scrollWidth-node.clientWidth,node.scrollHeight-node.clientHeight])
   }
   const pos=s=>document.querySelector(s).getBoundingClientRect()
   if(pos('.pop').top<pos('.manage .sel').bottom)bad.push('menu overlaps selected row')
   return bad
  })
  await page.screenshot({path:path.join(__dirname,'friends-actions.jpg'),quality:97})
  assert.equal(await page.locator('.favorite strong svg').count(),3)
  assert.equal(await page.locator('.blocked .area,.blocked .realm,.blocked .face').count(),0)
  assert.equal(await page.locator('.muted .light').count(),2)
  assert.deepEqual([...errors,...issues],[])
  console.log('PASS · four stills, three stars, block list, bounds and fonts')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
