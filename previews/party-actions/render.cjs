// G11.10 — compose review stills only, using the approved roster's DOM, fonts and art.
const { chromium } = require('playwright')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const ui = path.join(__dirname, '../auto-settings/b-party/index.html')
async function render() {
 const browser = await chromium.launch({ channel: 'chrome' })
 try {
  const page = await browser.newPage({ viewport: { width: 1272, height: 856 } })
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  page.on('requestfailed', r=>errors.push(r.url()))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(ui).href)
  await page.addStyleTag({path:path.join(__dirname,'art.css')})
  await page.evaluate(()=>{
   document.getElementById('more').click()
   document.getElementById('members').click()
   document.activeElement.blur()
   document.querySelector('#stage').outerHTML='<div id="canvas"><div id="sheet">'+document.querySelector('#window').outerHTML+'</div></div>'
   const q=s=>document.querySelector(s)
   q('#window header i').outerHTML=icons(4)
   q('#message').textContent='เลือกสมาชิกเพื่อดูคำสั่ง'
   q('#inviteNote').textContent='เหลือที่ว่างสำหรับเพื่อนอีก 2 คน'
   q('#save').remove()
   q('#start').textContent='กลับหน้าตั้งค่า'
   const crest=(body)=>'<svg width="38" height="38" viewBox="0 0 48 48" fill="none" stroke="#633219" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
   const crown=crest('<path fill="#f0a432" d="M8 33 4 12l12 9 8-15 8 15 12-9-4 21Z"/><path fill="#ffdc60" d="M7 29h34l-2 9H9Z"/><path fill="#f3a22d" d="M9 38h30v4H9Z"/><path stroke="#fff3a8" d="M9 19l2 7m26 0 2-7M12 32h24"/><circle cx="5" cy="11" r="3.3" fill="#ffdb50"/><circle cx="43" cy="11" r="3.3" fill="#ffdb50"/><path d="m24 2 4 5-4 5-4-5Z" fill="#ef6552"/><path d="m24 15 5 7-5 6-5-6Z" fill="#d53e27"/>')
   const door=crest('<path d="M7 39V6h24v33h-7" fill="#e6c08b"/><path d="M8 7 23 11V44L8 39Z" fill="#bf7142"/><path stroke="#ffd99b" d="M11 11v25"/><circle cx="19" cy="26" r="1.8" fill="#ffdb68"/><path fill="#ee6441" d="M26 20h8v-7l12 11-12 11v-7h-8Z"/>')
   const arr='<svg width="68" height="26" viewBox="0 0 68 26"><path fill="#b87b2d" d="M0 13 48 10 45 2 66 13 45 24 48 16Z"/><path fill="#ffe393" stroke="#955413" d="m25 6 7 7-7 7-7-7Z"/></svg>'
   const heading=(icon,title)=>'<div class="cap">'+icon+title+'</div>'
   const buttons=(no,yes,danger=false)=>'<div class="buttons"><div class="reset">'+no+'</div><div class="ok '+(danger?'danger':'')+'">'+yes+'</div></div>'
   const person=(id,name)=>'<div class="person">'+avatar(id)+'<b>'+name+'</b></div>'
   const row=(ico,text,cls='')=>'<div class="task '+cls+'">'+ico+'<span>'+text+'</span></div>'
   const original=q('#sheet').innerHTML
   const cards={}
   function roster(leader){
    q('#sheet').innerHTML=original
    const [m,a,r]=q('#partyList').children
    if(leader){
     a.querySelector('em').textContent='คุณ · หัวหน้า'
     m.querySelector('em').remove()
     q('#partyList').prepend(a)
    }else{
     q('#invite').outerHTML='<div class="linked">'+icons(17)+'<div>กำลังติดตาม Rin<small>ทุ่งใบอ่อน · ช่อง 1</small></div><div class="reset">หยุดติดตาม</div></div>'
     q('#inviteNote').remove()
     q('#roster h3').textContent='ติดตามสมาชิก'
     q('#teamChoose').outerHTML='<div class="limited">หัวหน้าปาร์ตี้เป็นผู้ตั้งกติกา</div>'
     q('#message').textContent='ขยับตัวละครเองเพื่อหยุดติดตาม'
    }
    for(const el of [m,a,r])if(el!==a)el.querySelector('b').insertAdjacentHTML('afterend','<span class="dots">•••</span>')
    r.classList.add('highlight')
    if(leader){
     q('#sheet').insertAdjacentHTML('beforeend','<div class="popover">'+heading(avatar(2),'Rin <small>นักธนู · Lv. 13</small>')+
      row(icons(17),'ติดตามสมาชิก')+row(crown,'โอนหัวหน้าปาร์ตี้')+row(door,'เชิญออกจากกลุ่ม','warning')+'</div>')
    }else r.querySelector('.dots').outerHTML='<span class="tracking">กำลังติดตาม</span>'
    return q('#sheet').innerHTML
   }
   cards.member=roster(true)
   cards.follow=roster(false)
   cards.confirm='<div class="pairBoard">'+
    '<div class="box">'+heading(crown,'โอนหัวหน้าปาร์ตี้')+
    '<div class="transfer">'+person(1,'Aster')+arr+person(2,'Rin')+'</div>'+
    '<div class="question">โอนตำแหน่งให้ Rin ใช่ไหม?</div><div class="detail">Rin จะดูแลปาร์ตี้แทนคุณ<br>คุณยังอยู่ในกลุ่มในฐานะสมาชิก</div>'+buttons('ยกเลิก','โอนหัวหน้า')+'</div>'+
    '<div class="box remove">'+heading(door,'เชิญออกจากกลุ่ม')+
    '<div class="transfer">'+person(2,'Rin')+'</div>'+
    '<div class="question">เชิญ Rin ออกจากกลุ่มใช่ไหม?</div><div class="detail">Rin จะออกจากปาร์ตี้ทันที<br>สมาชิกจะเหลือ 2 จาก 5 คน</div>'+buttons('ยกเลิก','เชิญออก',true)+'</div></div>'
   cards.invite='<div class="box invitation">'+heading(icons(6),'คำเชิญเข้าปาร์ตี้')+
    '<div class="invBody"><div class="painting"><div class="rays"></div><img src="'+team[0][5]+'"><div class="who">Mali<small>นักเวท · Lv. 14</small></div></div>'+
    '<div class="offer"><div class="question">Mali ชวนคุณเข้าปาร์ตี้</div><div class="place">'+icons(3)+'ทุ่งใบอ่อน · ช่อง 1</div>'+
    '<div class="seats">'+avatar(0)+avatar(2)+'<span>สมาชิก 2 / 5 คน</span></div>'+
    '<div class="shortRules">'+icons(12)+'EXP <b>แบ่งเท่ากัน</b></div>'+
    '<div class="shortRules">'+icons(14)+'ของดรอป <b>ของใครของมัน</b></div></div></div>'+
    buttons('ปฏิเสธ','เข้าร่วมปาร์ตี้')+'</div>'
   window.stills=cards
  })
  for(const [name,width,height] of [['member',1232,760],['follow',1232,760],['confirm',1160,562],['invite',868,582]]){
   await page.evaluate(async({name,width,height})=>{
    const s=document.getElementById('sheet')
    s.innerHTML=window.stills[name]
    s.className='view-'+name
    s.style.width=width+'px'
    s.style.height=height+'px'
    await document.fonts.ready
    if(!document.fonts.check('600 20px Prompt'))throw Error('Missing Prompt')
    await Promise.all([...s.querySelectorAll('img')].map(img=>img.decode()))
   },{name,width,height})
   const clipped=await page.evaluate(()=>[...document.querySelectorAll('.cap,.question,.detail,.task,.offer,.linked,.buttons,.ok,.reset,.shortRules,.member>div')].filter(el=>el.offsetWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.textContent))
   assert.deepEqual(clipped,[],name+': '+clipped.join(','))
   await page.locator('#sheet').screenshot({path:path.join(__dirname,name+'.png')})
  }
  assert.deepEqual(errors,[])
  console.log('PASS G11.10: four static compositions, all fonts and portraits loaded offline')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
