// G11.15 stills. Use the approved G11.14 template and the existing chat A between portraits.
// No client, messaging service, friendship data or party state is connected.
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1550,height:1080}})
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(__dirname,'actions.html')).href)
  await page.addStyleTag({path:path.resolve(__dirname,'social.css')})
  await page.evaluate(async()=>{
   const q=s=>document.querySelector(s)
   const panels=(key,label,body,n)=>'<article id="'+key+'"><h1><span>0'+n+'</span>'+label+'</h1><div class="scene">'+body+'</div></article>'
   const glyph=shape=>'<svg class="art" viewBox="0 0 36 36" stroke="#542e19" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+shape+'</svg>'
   const person='<path d="M3 29Q3 18 15 17Q27 18 27 29L26 31H4Z" fill="#5ab8d4"/><path d="m10 18 5 5 5-5" fill="#fff5d5"/><circle cx="15" cy="11" r="7.5" fill="#ffdc8e"/><path d="M8 12Q5 2 15 2L22 1 20 4Q25 5 22 12L18 7Q15 10 8 12" fill="#b2602e"/>'
   const plus=glyph(person+'<circle cx="26" cy="24" r="9" fill="#47a565"/><path d="M21 24h10m-5-5v10" stroke="#fff3c8" stroke-width="3"/>')
   const profile=glyph('<rect x="2" y="4" width="32" height="27" rx="4" fill="#d59035"/><rect x="4.5" y="6.5" width="27" height="22" rx="2" fill="#ffefb4"/><g transform="translate(4,8) scale(.58)">'+person+'</g><path d="M22 13h6m-6 5h6m-6 5h4" stroke="#844d23" stroke-width="2"/>')
   const party='<i class="ico group"></i>',mail='<i class="ico mail"></i>',guild='<i class="ico guild"></i>'
   const face=(src,c='')=>'<div class="pic '+c+'"><img alt="" src="'+src+'"></div>'
   const hunter=feed[1][2],warrior=feed[2][2],mage=feed[0][2],healer='../../art/final/village-v69/healer.png'
   const action=(icon,text,extra='')=>'<div class="do '+extra+'">'+icon+text+'</div>'
   const cap=(icon,text,close=false)=>'<div class="cap">'+icon+text+(close?'<span class="close">×</span>':'')+'</div>'
   const confirm=text=>'<div class="buttons"><div class="btn">ยกเลิก</div><div class="btn yes">'+text+'</div></div>'
   const ball='<span class="online"></span>'
   const chat=q('#nameMenu .chat')
   chat.querySelector('.composer b').textContent='โลก'
   const lines=[['Mali','ขาดอีกคน ใครมาทุ่งใบอ่อนบ้าง?'],['Rin','มีทีมว่างไหมคะ อยู่ช่อง 1 ค่ะ'],['Aster','ทีมเราว่าง เดี๋ยวชวนครับ']]
   chat.querySelectorAll('.msg').forEach((el,i)=>el.innerHTML=sender(lines[i][0])+lines[i][1])
   const menu='<div class="box menu"><div class="cap">'+rin+'Rin<small>นักธนู · Lv. 13</small></div>'+
    action(profile,'ดูโปรไฟล์','chosen')+action(mail,'กระซิบ')+action(plus,'เพิ่มเพื่อน')+action(party,'เชิญเข้าปาร์ตี้')+
    action(deny,'บล็อกผู้เล่น','separate')+action(flag,'รายงานข้อความ')+'</div>'
   const emblem='<div class="crest"><div></div></div>'
   const identity='<div class="identity"><b>Rin</b><span>'+ball+'ออนไลน์</span></div><div class="job">นักธนู　·　Lv. 13</div>'
   const card='<div class="box profile">'+cap(profile,'โปรไฟล์ผู้เล่น',true)+
    '<div class="split"><div class="painting">'+emblem+'<img src="'+hunter+'" alt=""></div>'+
    '<div class="bio">'+identity+'<div class="info">'+guild+'กิลด์ <b>ใบไม้พเนจร</b></div>'+
    '<div class="info">'+party+'ปาร์ตี้ <b>ยังไม่มีปาร์ตี้</b></div></div></div>'+
    '<div class="buttons"><div class="btn">'+mail+'กระซิบ</div><div class="btn">'+plus+'เพิ่มเพื่อน</div><div class="btn yes">'+party+'เชิญเข้าปาร์ตี้</div></div></div>'
   const friend='<div class="box friend">'+cap(plus,'เพิ่มเพื่อน')+
    '<div class="request"><div class="duo">'+face(warrior,'self')+'<div class="dash"></div>'+mail+'<div class="dash"></div>'+rin+'</div>'+
    '<h2>ส่งคำขอเป็นเพื่อนถึง Rin ไหม?</h2><p>เมื่อ Rin ตอบรับ คุณจะเห็นกันในรายชื่อเพื่อน</p></div>'+
    confirm('ส่งคำขอ')+'</div>'
   const invitation='<div class="box invitation">'+cap(party,'เชิญเข้าปาร์ตี้')+
    '<div class="inviteBody"><div class="target">'+rin+'<div><h2>ชวน Rin เข้าปาร์ตี้ของคุณ?</h2><p>นักธนู　·　Lv. 13</p></div></div>'+
    '<div class="team">'+face(warrior,'self')+face(mage,'mage')+face(healer,'heal')+
    '<div class="vacant">+</div><div class="vacant">+</div><div>สมาชิก <b>3 / 5 คน</b></div></div>'+
    '<div class="loot"><i class="ico xp"></i>EXP <b>แบ่งเท่ากัน</b><i class="ico chest"></i>ของดรอป <b>ของใครของมัน</b></div></div>'+
    confirm('ส่งคำเชิญ')+'</div>'
   q('main').innerHTML=panels('nameMenu','กดชื่อในแชตโลก',chat.outerHTML+menu,1)+panels('profile','ดูโปรไฟล์',card,2)+panels('friend','เพิ่มเพื่อน',friend,3)+panels('party','เชิญเข้าปาร์ตี้',invitation,4)
   await document.fonts.ready
   await Promise.all([...document.images].map(i=>i.decode()))
   if(!document.fonts.check('600 20px Prompt'))throw Error('missing Prompt')
  })
  const problems=await page.evaluate(()=>{
   const problems=[]
   const box=s=>document.querySelector(s).getBoundingClientRect()
   if(box('.online').width!==box('.online').height)problems.push('presence dot')
   if(box('.menu').left<box('.chat').right+10)problems.push('menu over chat')
   for(const el of document.querySelectorAll('article,.scene,.cap,.do,.entry,.msg,.composer,.team,.loot,.buttons,.btn,.info,.box,.bio,.identity')){
    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)problems.push([el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
   }
   return problems
  })
  await page.locator('main').screenshot({path:path.join(__dirname,'social.jpg'),quality:97})
  assert.deepEqual(await page.locator('.do').allTextContents(),['ดูโปรไฟล์','กระซิบ','เพิ่มเพื่อน','เชิญเข้าปาร์ตี้','บล็อกผู้เล่น','รายงานข้อความ'])
  assert.deepEqual(await page.locator('.entry strong').allTextContents(),['Mali:', 'Rin:', 'Aster:'])
  assert.deepEqual([...errors,...problems],[])
  console.log('PASS 4 offline stills, 6 menu items, sender colons and text bounds')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
