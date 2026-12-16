// G11.22 · Offline UI studies for a player guild. No live data or interactions.

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const roster=[
 ['Aster','นักรบ',12,'หัวหน้ากิลด์','ทุ่งใบอ่อน','1','../../art/final/warrior-v8/idle.png'],
 ['Rin','นักธนู',13,'รองหัวหน้า','ทุ่งใบอ่อน','1','hunter'],
 ['Mali','นักเวท',14,'สมาชิก','หมู่บ้านนักผจญภัย','3','../../art/proposals/mage-class1/A.png'],
 ['Luna','ผู้รักษา',12,'สมาชิก','ทุ่งใบอ่อน','1','healer'],
 ['Theo','นักรบ',15,'สมาชิก','2 ชม. ที่แล้ว','','gate-guard'],
 ['Ivy','นักปรุงยา',11,'สมาชิก','เมื่อวาน','','potion-seller']
]
const figure=i=>'<img alt="" class="u'+i+'" src="'+(roster[i][6].endsWith('.png')?roster[i][6]:'../../art/final/village-v69/'+roster[i][6]+'.png')+'">'
const face=i=>'<div class="face">'+figure(i)+'</div>'
const icon=k=>'<i class="ic '+k+'"></i>'
const crest='<img class="crest" alt="" src="../../art/final/quest-ui-v71/guild-crest.png">'
const hall='<img class="hall" alt="" src="../../art/final/village-v69/guild-hall.png">'
const close='<b class="close">×</b>'
const dot='<i class="dot"></i>'
const guild='ใบไม้พเนจร'
const rep='<div class="rep"><div>ชื่อเสียงกิลด์ <b>12,840</b></div><div class="track"><i></i></div><small>อีก 2,160 ถึงระดับถัดไป</small></div>'
const bar=active=>'<nav>'+['ภาพรวม','สมาชิก','ประกาศ','กิจกรรม','ตั้งค่า'].map((s,i)=>'<div class="'+(i===active?'current':'')+'">'+icon(['shield','team','scroll','date','cog'][i])+s+'</div>').join('')+'</nav>'
const knobs='<div class="button invite"><b>＋</b>เชิญสมาชิก</div><div class="button gold"><svg width="24" height="24" viewBox="0 0 24 24"><path fill="#225445" stroke="#112f2b" stroke-width="1.4" d="M5 3h14q3 0 3 3v9q0 3-3 3h-8l-6 4v-4q-3 0-3-3V6q0-3 3-3Z"/><path stroke="#fff3ca" stroke-width="2" d="M6 9h12M6 13h8"/></svg>แชตกิลด์</div>'
const name=i=>'<strong>'+roster[i][0]+(i===0?'<small>คุณ</small>':'')+'</strong>'
const on='<span class="on">'+dot+'ออนไลน์ 4 คน</span>'
const news='<h3>คืนนี้เจอกันที่สะพานตะวันออก</h3><p>ใครยังเก็บเควสสไลม์ไม่ครบ มารวมทีมกันได้เลย<br>มือใหม่มาด้วยกันได้ เดี๋ยวพาเดินจากหมู่บ้าน</p>'
const byline='<div class="by">'+face(0)+'<b>Aster</b> · หัวหน้ากิลด์ <time>วันนี้ 16:30</time></div>'
const event='<div class="meet"><div class="day">วันนี้<b>19:30</b></div><div><strong>ออกล่าที่ทุ่งใบอ่อน</strong><span>เซิร์ฟ 1　·　CH 1</span></div><b class="arrow">›</b></div>'
const footer='<footer>'+icon('team')+'สมาชิก 18 / 30 คน <i class="pipe"></i>'+on+'<div class="grow"></div>'+knobs+'</footer>'
const flag='<div class="flag">'+crest+'</div>'
const all='<span class="more">ดูทั้งหมด　›</span>'
const list=roster.slice(0,4).map(([n,j,l,r,a,c],i)=>'<div class="ally">'+face(i)+'<div>'+name(i)+'<small>'+j+' · Lv. '+l+'</small></div><div class="where">'+a+'<small>เซิร์ฟ '+(i===3?2:1)+' · CH '+c+'</small></div></div>').join('')
const A='<section class="window overview"><header>'+icon('shield')+'กิลด์'+bar(0)+close+'</header>'+
 '<div class="hero">'+hall+flag+'<div><h1>'+guild+'</h1><div class="sub"><b>กิลด์ Lv. 5</b> หัวหน้ากิลด์　Aster</div></div>'+rep+'</div>'+
 '<main><div class="news"><h2>'+icon('scroll')+'ประกาศกิลด์'+all+'</h2><div class="paper">'+news+byline+'</div>'+event+'</div>'+
 '<div class="roster"><h2>'+icon('team')+'สมาชิกออนไลน์ <b>4</b>'+all+'</h2>'+list+'</div></main>'+footer+'</section>'
const table=roster.map(([n,j,l,r,a,c],i)=>'<div class="tr '+(i===1?'sel':c?'':'off')+'"><div>'+face(i)+'<div>'+name(i)+'<small>'+j+' · Lv. '+l+'</small></div></div><span class="role r'+i+'">'+r+'</span><div class="place">'+(c?dot:'')+a+'</div><span>'+(c?'S'+(i===3?2:1)+' · CH '+c:'ออฟไลน์')+'</span><b>•••</b></div>').join('')
const B='<section class="window directory"><aside><div class="seal">'+crest+'</div><h1>'+guild+'</h1><span>กิลด์ Lv. 5</span>'+rep+bar(1)+'</aside>'+
 '<main><h2>สมาชิกกิลด์ <span>18 / 30 คน</span>'+on+close+'</h2><div class="search"><div><i></i>ค้นหาชื่อสมาชิก</div><b>ทุกตำแหน่ง　⌄</b><b>ออนไลน์ก่อน　⌄</b></div>'+
 '<div class="table"><div class="thead"><span>ตัวละคร</span><span>ตำแหน่ง</span><span>พื้นที่ / เข้าเกมล่าสุด</span><span>เซิร์ฟ / ช่อง</span><span></span></div>'+table+'</div>'+
 '<div class="pages">‹　 <b>1</b>　 2　 3　 ›</div><footer>'+knobs+'</footer></main></section>'
const C='<section class="book">'+bar(0)+close+'<div class="leaves"><div class="left"><h2>'+icon('book')+'สมุดกิลด์</h2>'+
 '<div class="painting">'+hall+'<div class="cast">'+[2,0,1,3].map(figure).join('')+'</div>'+flag+'</div>'+
 '<h1>'+guild+'</h1><div class="sub">กิลด์ Lv. 5　·　หัวหน้ากิลด์ Aster</div>'+rep+'</div>'+
 '<div class="rings">'+('<i></i>'.repeat(5))+'</div><div class="right"><h2>'+icon('scroll')+'ข่าวจากหัวหน้ากิลด์'+all+'</h2>'+news+byline+
 '<h2>'+icon('date')+'นัดหมายถัดไป</h2>'+event+'<h2>'+icon('team')+'สมาชิก 18 / 30 คน'+all+'</h2><div class="portraits">'+[0,1,2,3].map(face).join('')+on+'</div><div class="buttons">'+knobs+'</div></div></div></section>'
async function render(){
 const {chromium}=require('playwright')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',err=>errors.push(err.message))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(__dirname,'guild.css')).href)
  const css=fs.readFileSync(path.join(__dirname,'guild.css'),'utf8')
  for(const [key,html] of Object.entries({A,B,C})){
   await page.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><style>'+css+'</style><body class="'+key+'">'+html+'</body></html>')
   const bad=await page.evaluate(async()=>{
    await document.fonts.ready
    await Promise.all([...document.images].map(im=>im.decode()))
    const issues=[]
    if([...document.fonts].some(f=>f.status!=='loaded'))issues.push('font')
    for(const el of document.querySelectorAll('section,main,aside,header,footer,nav,nav div,.button,h1,h2,h3,.paper,p,.tr,.thead,.news,.roster,.ally,.meet,.where,.left,.right,.rep,.sub,.portraits,.buttons,.search,.by')){
     const r=el.getBoundingClientRect()
     if(r.top<0||r.right>innerWidth||r.left<0||r.bottom>innerHeight||el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)issues.push([el.className||el.tagName,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,r.bottom])
    }
    return issues
   })
   await page.screenshot({path:path.join(__dirname,key+'.jpg'),quality:96})
   assert.equal(await page.locator('h1').innerText(),guild)
   assert.equal(await page.locator('nav .current').count(),1)
   assert.equal(await page.locator('.button').count(),2)
   console.log(key,bad)
   errors.push(...bad)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
module.exports={table,face,icon,roster,close,guild,bar,crest,figure,news}
if(require.main===module)render().catch(e=>{console.error(e);process.exitCode=1})
