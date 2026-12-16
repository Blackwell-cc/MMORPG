// Render the contact sheet from unmodified captures and approved references.
const path=require('node:path'),{chromium}=require('playwright')
const {pathToFileURL}=require("node:url")
const src=(url,x,y,w,h,scale=1)=>`<div class="crop" style="width:${w*scale}px;height:${h*scale}px"><img src="${url}.png" style="transform:scale(${scale});left:${-x*scale}px;top:${-y*scale}px"></div>`
const ref='../growth-v109/overview'
const style=`
@font-face{font-family:P;src:url(../field-hud/prompt/Prompt-Medium.ttf);font-weight:500}
@font-face{font-family:P;src:url(../field-hud/prompt/Prompt-SemiBold.ttf);font-weight:600}
*{box-sizing:border-box}body{margin:0;background:#102d2b;color:#fff4d3;font:500 21px P;width:1560px;padding:32px 40px 36px}header,h2,section,.row{display:flex;align-items:center}
header{gap:20px;font-size:32px;font-weight:600;border-bottom:1px solid #887a4c;padding-bottom:15px}header span{color:#eac478;font-size:19px}header small{margin-left:auto;color:#b7d1be;font-size:18px}
section{gap:24px;align-items:start}article{width:728px;flex-shrink:0}
h2{font:600 21px P;color:#fbce73;margin:20px 0 9px;gap:12px}h2 span{color:#a8ccbe;font-size:17px;font-weight:500;margin-left:auto}
.crop{position:relative;overflow:hidden;flex-shrink:0}.crop img{position:absolute;transform-origin:top left}
a{color:inherit;text-decoration:none;display:block}.frame{background:#0c2221;display:flex;align-items:center;justify-content:center;height:410px;overflow:hidden;outline:1px solid #a78b52;border-radius:10px}
p{margin:10px 0 0;font-size:19px;line-height:1.55;color:#ffeecd}
.stats{height:190px;background:linear-gradient(#ffedc0,#f4daa3);flex-direction:column;gap:9px}
.row{gap:14px}.hot{height:303px;flex-direction:column;gap:10px}.hot .row{gap:0;width:100%;justify-content:center}.hot b{width:81px;color:#ffd381;text-align:center}
`
const after=process.argv.includes('--v109')
const dest=after?path.resolve(__dirname,'../g411-after'):__dirname
const description=after?[
 'V109', 'ผ่าหนักเป็นสีเทากรอบทอง เรียนได้เมื่อดาบกวาดถึง Lv. 3',
 'ปุ่มปรับแต้ม คืนแต้ม และยืนยันใช้ภาพชุด V109',
 'ภาพสกิลทั้งสี่ช่องตรงกับผังที่ขนาด HUD 85% และ 50%'
]:[
 '43a44ad', 'ผ่าหนักเปลี่ยนเป็นเรียนได้แล้ว แต่หลายท่ายังใช้ภาพดาบไขว้ซ้ำกัน',
 'แสดงแต้มที่วางไว้เป็นสีเขียว แต่ปุ่มยืนยันยังใช้สีทอง',
 'เกมจำสกิลครบทั้งสี่ช่อง แต่ภาพช่อง 2–4 ยังเหมือนกันทั้งสองขนาด'
]
const body=`<header><span>UPCLASS ONLINE　 /　 G4.11</span>ผังสกิล สเตตัส และแถบลัด<small>Warrior　 ·　 1440 × 810　 ·　 ${description[0]}</small></header>
<section><article><h2>แบบที่อนุมัติ <span>ผังสกิล B</span></h2><a href="../skills/live/preview.png" class="frame">${src('../skills/live/preview',0,0,1366,768,728/1366)}</a>
<p>แต่ละท่ามีภาพเฉพาะ กรอบทองคือเรียนได้ แม่กุญแจคือยังไม่ผ่านเงื่อนไข</p></article>
<article><h2>ภาพจากเกม <span>หลังอัปดาบกวาดเป็น Lv. 3</span></h2><a href="unlocked.png" class="frame">${src('unlocked',0,0,1440,810,728/1440)}</a>
<p>${description[1]}</p></article></section>
<section><article><h2>แบบที่อนุมัติ <span>ส่วนประกอบ V109</span></h2>
<div class="frame stats">${src(ref,85,680,1286,66,.544)}<div class="row">${src(ref,95,774,310,55)}${src(ref,1045,774,322,55)}</div></div>
<p>ไอคอนพลังต่อสู้ 7 ค่า และปุ่มยืนยันสีเขียว</p></article>
<article><h2>ภาพจากเกม <span>ทดลองวาง STR +2 ก่อนยืนยัน</span></h2>
<a class="frame stats" href="stats-plan.png">${src('stats-plan',451,167,317,45,1.45)}${src('stats-plan',451,420,317,56,1.45)}</a>
<p>${description[2]}</p></article></section>
<section><article><h2>แบบที่อนุมัติ <span>แถบลัด A</span></h2><a href="../hud-settings-50/hotbar.png" class="frame hot">
<div class="row"><b>85%</b>${src('../hud-settings-50/hotbar',337,131,726,155,.87)}</div>
<div class="row"><b>50%</b>${src('../hud-settings-50/hotbar',337,331,726,140,.87)}</div></a>
<p>ช่อง 1–4 เรียงดาบกวาด แทงเปิดทาง ตั้งโล่ กระแทกโล่</p></article>
<article><h2>ภาพจากเกม <span>หลังโหลดเกมใหม่</span></h2><div class="frame hot">
<a class="row" href="hotbar.png"><b>85%</b>${src('hotbar',0,0,750,170,.84)}</a><a class="row" href="hotbar-50.png"><b>50%</b>${src('hotbar-50',0,0,750,170,.84)}</a></div>
<p>${description[3]}</p></article></section>`
async function build(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1560,height:900}})
 await page.context().setOffline(true)
 const html='<!doctype html><html lang="th"><meta charset="utf-8"><title>ตรวจ G4.11</title><style>'+style+'</style><body>'+body+'</body></html>'
 await page.goto(pathToFileURL(path.join(__dirname,'review.cjs')).href)
 await page.setContent(html.replace("<title>",`<base href="${pathToFileURL(dest+path.sep).href}"><title>`))
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 await page.screenshot({path:path.join(dest,"compare.jpg"),quality:96,fullPage:true})
 }finally{await browser.close()}
}
build().catch(e=>{console.error(e);process.exitCode=1})
