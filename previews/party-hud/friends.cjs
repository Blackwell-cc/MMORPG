// G11.18 Offline concept art only. Run from the repository using Playwright and Chrome.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const people=[
 ['Rin','นักธนู',13,'hunter','ทุ่งใบอ่อน'],
 ['Mali','นักเวท',14,'../../proposals/mage-class1/A','หมู่บ้านนักผจญภัย'],
 ['Luna','ผู้รักษา',12,'healer','ทุ่งใบอ่อน'],
 ['Theo','นักรบ',15,'gate-guard','ลานฝึก'],
 ['Ivy','นักปรุงยา',11,'potion-seller','2 ชม. ที่แล้ว'],
 ['Nori','พ่อค้า',18,'merchant','เมื่อวาน']
]
const icon=k=>'<i class="icon '+k+'"></i>'
const dots='<span class="dots">•••</span>'
const search='<div class="find"><i></i>ค้นหาชื่อเพื่อน</div>'
const add='<div class="gold add"><b>+</b> เพิ่มเพื่อน</div>'
const star='<svg viewBox="0 0 24 24" width="21" height="21"><path d="M12 2 15.3 8.4 22.6 9.6 17.4 14.8 18.7 22 12 18.5 5.3 22 6.6 14.8 1.4 9.6 8.7 8.4Z" fill="#ffcb45" stroke="#a15916" stroke-width="1.5" stroke-linejoin="round"/></svg>'
const body=i=>'<img alt="" class="unit u'+i+'" src="../../art/final/village-v69/'+people[i][3]+'.png">'
const face=i=>'<div class="face">'+body(i)+'</div>'
const badge=i=>'<span class="state"><i></i>'+(i<4?'ออนไลน์':'ออฟไลน์')+'</span>'
const head='<header>'+icon('team')+'รายชื่อเพื่อน<small><i></i>ออนไลน์ 4 / 6</small><b>×</b></header>'
const nav='<nav><span>เพื่อนทั้งหมด</span><span>คนโปรด</span><span>คำขอ <b>2</b></span><span>บล็อก</span></nav>'
const tools='<section>'+search+add+'</section>'
const label=(i,fav=true)=>'<strong>'+people[i][0]+(fav&&i<2?star:'')+'</strong><div class="job">'+people[i][1]+' · Lv. '+people[i][2]+'</div>'
const row=(i,v)=>'<div class="row '+(i===0?'sel':i>3?'off':'')+'">'+face(i)+'<div class="who">'+label(i)+'</div>'+
 (v==='A'?(i<4?'<em>'+icon('letter')+'</em><em>'+icon('team')+'</em>':'<small>'+people[i][4]+'</small>')+dots:
 '<div class="where">'+badge(i)+'<small>'+people[i][4]+'</small></div>')+'</div>'
const rows=v=>people.map((p,i)=>(v==='A'?(i===0?'<h4>ออนไลน์ <b>4</b></h4>':i===4?'<h4>ออฟไลน์ <b>2</b></h4>':''):'')+row(i,v)).join('')
const actions='<div class="actions"><div class="light">'+icon('letter')+'กระซิบ</div><div class="gold">'+icon('team')+'เชิญเข้าปาร์ตี้</div>'+dots+'</div>'
const info=(key,val)=>'<div class="stat">'+key+'<b>'+val+'</b></div>'
const detail='<article><div class="scenery"><div class="sun"></div>'+body(0)+'<div class="ribbon">'+star+'</div><div class="view">ดูโปรไฟล์　›</div></div>'+
 '<div class="meta"><div class="id">Rin '+badge(0)+'</div><div class="job">นักธนู · Lv. 13</div>'+
 info('พื้นที่','ทุ่งใบอ่อน · CH 1')+info('กิลด์','ใบไม้พเนจร')+info('ปาร์ตี้','ยังไม่มีปาร์ตี้')+actions+'</div></article>'
const card=i=>'<div class="card c'+i+(i===0?' chosen':i>3?' off':'')+'"><div class="mini">'+body(i)+badge(i)+(i<2?star:'')+'</div><div class="desc"><div>'+label(i,false)+'</div><small>'+people[i][4]+'</small></div></div>'
// Confirmed fields for online friends only. Server and channel IDs are sample data.
const realms=[[1,1],[1,3],[2,1],[1,2]]
const pin='<svg viewBox="0 0 20 24" width="14" height="16"><path fill="currentColor" fill-rule="evenodd" d="M10 23 Q1 13 1 9a9 9 0 1 1 18 0Q19 13 10 23M6 9a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/></svg>'
const locationRow=i=>{
 if(i>3)return row(i,'A')
 const [sv,ch]=realms[i]
 return '<div class="row online'+(i===0?' sel':'')+'">'+face(i)+'<div class="who">'+label(i)+
  '<div class="area">'+pin+people[i][4]+'</div></div><div class="quick"><div class="realm">เซิร์ฟ '+sv+'<span>CH '+ch+'</span></div>'+
  '<div class="shortcuts"><em>'+icon('letter')+'</em><em>'+icon('team')+'</em>'+dots+'</div></div></div>'
}
const roster='<h4>ออนไลน์ <b>4</b></h4>'+realms.map((_,i)=>locationRow(i)).join('')+
 '<h4>ออฟไลน์ <b>2</b></h4>'+locationRow(4)+locationRow(5)
const request=(name,job,avatar,time,sent=false)=>
 '<div class="request"><div class="summary"><div class="face"><img alt="" src="../../art/final/village-v69/'+avatar+'.png"></div>'+
 '<div><strong>'+name+'</strong><div class="job">'+job+'</div></div><small>'+time+'</small></div>'+
 '<div class="choices"><span>ดูโปรไฟล์　›</span>'+(sent?'<div class="light">ยกเลิกคำขอ</div>':
 '<div class="light">ปฏิเสธ</div><div class="gold">ตอบรับ</div>')+'</div></div>'
const inbox='<h4>คำขอที่ได้รับ <b>2</b></h4>'+request('Finn','นักรบ · Lv. 16','traveler','5 นาทีที่แล้ว')+
 request('Mira','ผู้รักษา · Lv. 12','guild-clerk','30 นาทีที่แล้ว')+
 '<h4>ส่งแล้ว · รอตอบรับ <b>1</b></h4>'+request('Bran','นักรบ · Lv. 18','smith','เมื่อวาน',true)
const art={
 A:head+nav+'<main>'+tools+roster+'</main>',
 requests:head+nav+'<main>'+inbox+'</main>',
 B:head+'<div class="split"><main>'+nav+tools+rows('B')+'</main>'+detail+'</div>',
 C:head+'<main><div class="top">'+nav+tools+'</div><div class="grid">'+people.map((_,i)=>card(i)).join('')+'</div></main><footer>'+face(0)+'<strong>Rin</strong><div class="link">ดูโปรไฟล์　›</div>'+actions+'</footer>'
}
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(__dirname,'friends.css')).href)
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  const base=pathToFileURL(__dirname+path.sep).href
  const css=fs.readFileSync(path.join(__dirname,'friends.css'),'utf8')
  for(const [key,markup] of Object.entries(art)){
   if(process.argv.includes('--selected')&&['B','C'].includes(key))continue
   const theme=key==='requests'?'A requests':key
   await page.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><base href="'+base+'"><style>'+css+'</style><body class="'+theme+'"><div class="window">'+markup+'</div></body></html>')
   const issues=await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all(Array.from(document.images,im=>im.decode()))
    const bad=[]
    if(!document.fonts.check('600 18px Prompt')||[...document.fonts].some(f=>f.status!=='loaded'))bad.push('font')
    for(const el of document.querySelectorAll('.row,.stat,.job,.top,header,nav,nav span,.gold,.light,.actions,.desc,footer,.who,.where,.find,section,.meta,.id,.grid,main,.window,.quick,.area,.realm,.request,.choices,.summary')){
     const r=el.getBoundingClientRect()
     if(r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)bad.push([el.className||el.tagName,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,r.bottom])
    }
    return bad
   })
   await page.screenshot({path:path.join(__dirname,'friends-'+key+'.jpg'),quality:96})
   if(key==='requests'){
    assert.equal(await page.locator('.request').count(),3)
    assert.equal(await page.locator('.choices .gold').count(),2)
    assert.equal(await page.locator('.choices .light').last().textContent(),'ยกเลิกคำขอ')
   }else{
    assert.equal(await page.locator('.row,.card').count(),6)
    assert.equal(await page.locator('.off').count(),2)
   }
   if(key==='A'){
    assert.equal(await page.locator('.off .realm,.off .area').count(),0)
    assert.deepEqual(await page.locator('.area').allTextContents(),people.slice(0,4).map(p=>p[4]))
    assert.deepEqual(await page.locator('.realm').allTextContents(),realms.map(([sv,ch])=>'เซิร์ฟ '+sv+'CH '+ch))
    assert.ok((await page.locator('.window').boundingBox()).x>990)
   }
   console.log(key,issues)
   errors.push(...issues)
  }
  // Review pair at full text scale from the same two still layouts.
  await page.setViewportSize({width:930,height:800})
  await page.evaluate(([a,b])=>{
   document.body.className='pair A'
   document.body.innerHTML='<div class="window">'+a+'</div><div class="window requests">'+b+'</div>'
  },[art.A,art.requests])
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
  const heights=await page.locator('.window').evaluateAll(nodes=>nodes.map(n=>n.offsetHeight))
  assert.equal(heights[0],heights[1])
  await page.screenshot({path:path.join(__dirname,'friends-pair.jpg'),quality:98})
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
module.exports={nav,locationRow,face,star}
if(require.main===module)render().catch(e=>{console.error(e);process.exitCode=1})
