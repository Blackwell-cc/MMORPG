// Static G15.2 review. Node + Playwright + Chrome. Does not launch the game.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path'),assert=require('node:assert/strict')
const keys=require('node:fs').readFileSync(path.resolve(__dirname,'../../packages/client/src/logic/hotbar-items.ts'),'utf8')
assert(keys.includes('["1", "2", "3", "4", "5", "6", "7", "8"]'))
const embed=html=>html.replace(/\.\.\/[a-zA-Z0-9.\/_-]+\.(png|webp|ttf)/g,(url,type)=>'data:'+(type==='ttf'?'font':'image')+'/'+type+';base64,'+fs.readFileSync(path.resolve(__dirname,url)).toString('base64'))
const v95='../../art/proposals/hud-v95/'
const icon=n=>`<i style="background-position:${n%5*25}% ${Math.floor(n/5)*25}%"></i>`
const image=(name)=>`<img src="${v95}${name}.png">`
const slot=(n,art,extra='')=>`<div class="slot ${art||'empty'}">
 ${art==='off'||!art?image(art?'slot-disabled':'slot-empty'):''}
 ${art==='hp'?icon(15):art==='mp'?icon(16):art?`<img class="skill" src="../../art/proposals/growth-v109/skill-${art==='off'?'sweep':art}.png">`:''}
 ${extra==='cd'?'<b>3</b>':extra?`<u>${extra}</u>`:''}<kbd>${n}</kbd></div>`
const menu=`<div class="menus"><div>${icon(0)}<span>กระเป๋า</span></div><div>${icon(5)}<span>กิลด์</span>${image('lock')}</div></div>`
function row(title,note,s,min){
 return `<section style="--s:${s};--key:${Math.max(min,15*s)}px;--lock:${Math.max(min?18:0,22*s)}px">
 <aside><h2>${title}</h2>${note}</aside><div class="zone"><div class="bar">
 <div class="actions">${icon(17)}<span>Shift</span>${icon(1)}<span>คลิกซ้าย</span></div>
 <div class="slots">${slot(1,'sweep')}${slot(2,'thrust','cd')}${slot(3,'guard')}${slot(4,'bash')}${slot(5)}${slot(6)}${slot(7,'hp',18)}${slot(8,'mp',12)}</div>
 <div class="auto">${icon(23)}<span>AUTO</span>${image('lock')}</div></div></div>${menu}</section>`
}
async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:1352,height:872}})

 const bad=[]
 page.on('requestfailed',r=>bad.push(r.url()))
 await page.setContent(embed(`<!doctype html><html lang="th"><meta charset="utf-8"><style>
 @font-face{font-family:Prompt;src:url(../field-hud/prompt/Prompt-SemiBold.ttf)}
 *{box-sizing:border-box;margin:0}body{font:17px Prompt;color:#fff2d4;background:linear-gradient(110deg,#0a302dec,#12342ec9),url(../youngleaf-field/ground-B.png) center/cover;padding:33px 54px;height:100vh;white-space:nowrap}
 header,section,.zone,.bar,.slots,.actions,.auto,.menus,article,figure{display:flex;align-items:center}
 header{gap:15px;margin-bottom:22px;border-bottom:1px solid #b7995d;padding-bottom:17px}h1{font-size:33px}header small{margin-left:auto;color:#ffdc8d;letter-spacing:2px}
 i{display:block;background:url(../field-hud/icons.png) 0 0/500% 500%;width:46px;height:46px}
 section{border:1px solid #c4a36b;border-radius:16px;height:171px;margin-bottom:14px;padding:0 26px;background:linear-gradient(90deg,#102e2b 15%,#0c231c9c),url(../../art/final/sound-strip/ground-B-panel.webp) center 52%/cover}
 section:nth-of-type(2){box-shadow:inset 0 0 0 2px #ffdc83;border-color:#ffcd60}
 aside{width:245px;font-size:17px;color:#d8e9da}h2{color:#ffdf97;font-size:27px;margin-bottom:3px}
 .zone{width:748px;justify-content:center}.bar{position:relative;font-size:calc(var(--s)*1px);height:164em;align-items:end;gap:11em}
 .actions,.slots,.auto{border:2em solid #e0b16a;box-shadow:0 0 0 2em #102321,0 4em 0 2em #10181780,inset 0 0 0 3em #193b38;background:linear-gradient(#2a5b53,#122c2c);border-radius:21em}
 .actions{position:absolute;left:0;top:0;width:242em;height:56em;justify-content:space-evenly;border-radius:15em}
 .actions i{width:39em;height:39em}.actions span{font-size:min(21em,var(--key))}
 .slots{width:660em;height:102em;justify-content:center;gap:12em}
 .slot{position:relative;width:68em;height:69em;border-radius:13em;background:linear-gradient(#476557,#181e22);box-shadow:inset 0 0 0 2em #cba769}
 .off,.empty{background:none;box-shadow:none}
 .slot img,.slot i,.menus img,.auto img{position:absolute;width:100%;height:100%;top:0;left:0}
 .slot .skill,.slot i{width:90%;height:90%;left:5%;top:5%;border-radius:11em}.off .skill,.off kbd{opacity:.45}
 kbd{position:absolute;left:-.08em;top:-.42em;color:#2d2217;font:var(--key) Prompt;line-height:1.22;background:#fff3d3;border:1px solid #553928;padding:0 .23em;border-radius:.32em}
 .slot b{color:white;text-shadow:0 1px 2px #03151e;position:absolute;background:#07162199;inset:0;text-align:center;font-size:32em;line-height:2.23;border-radius:.4em}
 .slot u{position:absolute;bottom:-.05em;right:.08em;font-size:max(17em,var(--key));text-decoration:none;text-shadow:1px 1px 1px black,-1px -1px 1px black}
 .auto{position:relative;width:153em;height:102em;justify-content:center;gap:8em;background:linear-gradient(#32875e,#154739)}
 .auto i{width:36em;height:36em}.auto span{font-size:max(23em,var(--key))}
 .menus{margin-left:auto;gap:10em;font-size:calc(var(--s)*1px)}
 .menus div{position:relative;width:81em;height:79em;display:grid;place-items:center;border-radius:12em;background:linear-gradient(#fff7df,#ebce94);box-shadow:0 0 0 2em #dba558,0 0 0 5em #132525;color:#422f1b}
 .menus i{width:42em;height:42em}.menus span{font-size:17em;line-height:1}
 .menus img,.auto img{width:var(--lock);height:var(--lock);top:-5em;right:-5em;left:auto}
 article{background:linear-gradient(#fff6dd,#f1d7a4);height:153px;border:3px solid #c99957;box-shadow:inset 0 0 0 3px #fff2cb;border-radius:15px;color:#3d3021;padding:0 28px;justify-content:space-between;--key:15px}
 article h2{color:#174239;font-size:23px}figure{gap:16px;font-size:1px}figcaption{font-size:18px}footer{text-align:center;margin-top:14px;color:#e1eadd;font-size:16px}
 </style><header>${icon(1)}<h1>แถบสกิลและเมนูที่ยังล็อก</h1><small>UPCLASS ONLINE　 /　 HUD</small></header>
 ${row('85%　ค่าเริ่มต้น','ขนาดปกติก่อนปรับ',.85,0)}
 ${row('50%　แบบ A','เลือกใช้ · ย่อตามสัดส่วน',.5,0)}
 ${row('50%　แบบ B','คงเลขปุ่มและกุญแจให้อ่านง่าย',.5,12)}
 <article><h2>สถานะช่องลัด</h2>${[['sweep','','พร้อมใช้'],['thrust','cd','รอคูลดาวน์'],[null,'','ช่องว่าง'],['off','','ใช้ในเมืองไม่ได้']].map(([art,n,label],i)=>`<figure>${slot(i+1,art,n)}<figcaption>${label}</figcaption></figure>`).join('')}</article>
 <footer>ตัวอย่างภาพที่ขนาดจอปกติ　·　ปุ่มพุ่งหลบและโจมตีอยู่แยกจากช่องลัด 1–8　·　แสดงกุญแจเฉพาะเมนูที่ยังไม่เปิด</footer></html>`))
 const widths=await page.evaluate(async()=>{
  await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{throw Error(i.src)})))
  if(document.body.scrollHeight>innerHeight||document.body.scrollWidth>innerWidth)throw Error('page overflow')
  const selected=document.querySelector('section:nth-of-type(2)')
  if(selected.querySelectorAll('.slot').length!==8 || parseFloat(getComputedStyle(selected.querySelector('kbd')).fontSize)!==7.5 ||
    selected.querySelector('.menus img').getBoundingClientRect().width!==11)throw Error('check proportional scaling')
  return [...document.querySelectorAll('.slots')].map(x=>x.getBoundingClientRect().width)
 })
 assert.deepEqual(bad,[]);assert.deepEqual(widths,[561,330,330])
 await page.screenshot({path:path.join(__dirname,'hotbar.png')})
 console.log('slot widths',widths)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
