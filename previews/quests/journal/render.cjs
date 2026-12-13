// Static design review. Run with Node, Playwright and Chrome. No game logic.
const {chromium}=require('playwright'),fs=require('fs'),url=require('url').pathToFileURL
const art=n=>'<i style="background-position:'+n%5*25+'% '+Math.floor(n/5)*25+'%"></i>'
const rows=[
 [2,'เปิดทางให้รถส่งยา','ภารกิจเสริม','ทุ่งใบอ่อน','4 / 8'],
 [5,'ผู้พิทักษ์ทุ่งใบอ่อน','เนื้อเรื่อง','ทุ่งใบอ่อน','6 / 10'],
 [13,'ตำราของครูฝึก','อาชีพ','ลานฝึกกลางเมือง','พร้อมส่ง'],
 [10,'เสบียงของหมู่บ้าน','รายวัน','หมู่บ้านต้นสน','2 / 5'],
 [3,'สำรวจทางเข้าป่า','สำรวจ','ป่าต้นสน','0 / 3']]
const title='เปิดทางให้รถส่งยา'
const pin='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>'
const search='<div class="search"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>ค้นหาชื่อภารกิจหรือพื้นที่</div>'
const tabs='<nav><b>รับแล้ว　5</b><span>พร้อมส่ง　1</span><span>สำเร็จแล้ว　12</span></nav>'
const filters='<div class="filters">'+search+'<span>ทุกประเภท　⌄</span></div>'
const row=(r,n)=>'<div class="row r'+n+'">'+art(r[0])+'<div><b>'+r[1]+'</b><small>'+r[2]+' · '+r[3]+'</small></div><strong>'+r[4]+'</strong>'+(n<2?pin:'<u>›</u>')+'</div>'
const header='<header>'+art(13)+'<b>สมุดภารกิจ</b><span>'+pin+'ติดตามอยู่ 2 / 3</span><em>×</em></header>'
const brief='<div class="brief"><small>ภารกิจเสริม　·　แนะนำ Lv. 10</small><h1>'+title+'</h1><p>สไลม์ขวางสะพานจนรถส่งยาผ่านไม่ได้ ช่วยมีนาเปิดทางให้รถไปถึงหมู่บ้าน</p></div>'
const goal='<h3>เป้าหมาย</h3><div class="goal"><img src="../../../art/final/warrior-preview/slime.png"><div><b>กำจัดสไลม์ใบอ่อน</b><strong>4 / 8</strong><div class="meter"></div><small>ทุ่งใบอ่อน · สะพานฝั่งตะวันออก</small></div></div>'
const npc='<div class="npc"><div class="face"></div><div><small>ส่งภารกิจที่</small><b>มีนา</b>　·　ผู้ดูแลทุ่งใบอ่อน</div></div>'
const rewards='<h3>รางวัลเมื่อส่งภารกิจ</h3><div class="rewards">'+[['<abbr>EXP</abbr>','+240','ตัวละคร'],['<abbr>JOB</abbr>','+120','อาชีพ'],[art(9),'150','เหรียญ'],[art(15),'3 ขวด','ยา HP']].map(([i,v,t])=>'<div>'+i+'<div><b>'+v+'</b><small>'+t+'</small></div></div>').join('')+'</div>'
const actions='<footer><a>ยกเลิกภารกิจ</a><button>'+pin+'กำลังติดตาม</button><button class="gold">'+art(3)+'ดูตำแหน่ง</button></footer>'
const list=rows.map(row).join('')
const A=header+tabs+'<section><aside>'+filters+list+'</aside><article>'+brief+goal+npc+rewards+actions+'</article></section>'
const B='<div class="ribbons"><b>รับแล้ว　5</b><span>พร้อมส่ง　1</span><span>สำเร็จแล้ว　12</span></div><em>×</em><section><aside><div class="bookhead">'+art(13)+'สมุดภารกิจ</div>'+filters+list+'<div class="folio">ติดตามอยู่ 2 / 3</div></aside><article><div class="panorama"><div>ทุ่งใบอ่อน</div></div>'+brief+goal+npc+rewards+actions+'</article><div class="spine"></div></section>'
const C=header+tabs+filters+'<section>'+row(rows[0],0)+'<article><small>แนะนำ Lv. 10</small><p>ช่วยมีนากำจัดสไลม์ที่ขวางทางรถส่งยาบนสะพาน</p>'+goal+npc+rewards+actions+'</article>'+rows.slice(1).map((r,i)=>row(r,i+1)).join('')+'</section>'
const css=`
@font-face{font-family:P;src:url(../../field-hud/prompt/Prompt-Medium.ttf)}@font-face{font-family:P;font-weight:bold;src:url(../../field-hud/prompt/Prompt-SemiBold.ttf)}
*{box-sizing:border-box}body{margin:0;height:100vh;display:grid;place-items:center;font:500 19px/1.5 P;color:#27392f;background:linear-gradient(#0b202380,#0a171a92),url(../../field-hud/hud34.png) center/cover}
main{width:1270px;background:#fff2d5;border:3px solid #ceab67;outline:4px solid #172725;box-shadow:0 20px 58px #0009;border-radius:16px 7px;overflow:hidden}
h1,h3,p{margin:0}h1{font-size:34px;line-height:1.4}small{display:block;font-size:15px;color:#646353}
i{display:inline-block;flex:none;width:46px;height:46px;background:url(../../field-hud/icons.png) 0 0/500% 500%}
svg{width:22px;height:22px;fill:#c58d2a;flex:none}
header,header span,nav,.row,.filters,.search,.goal,.npc,.rewards,.rewards>div,footer,button,.bookhead,.ribbons{display:flex;align-items:center}
header{padding:14px 24px;background:linear-gradient(#23574c,#153b37);color:#fff3d6;gap:15px;border-bottom:2px solid #ab834b}
header b,.bookhead{font-size:29px;font-weight:bold}header span{margin-left:auto;gap:6px;color:#ffe2a4;font-size:17px}header svg,button svg{fill:#ffce63}
em{font:32px/32px Arial;text-align:center;width:34px;color:#fff1ca}
nav{gap:6px;background:#ecdbb7;padding:12px 23px;border-bottom:1px solid #bfa478}
nav>*{padding:8px 25px;border-radius:8px;font-size:18px}nav b,.ribbons b{background:#1c5044;color:#fff5d5}
section{display:grid;grid-template-columns:485px 1fr}
aside,article{padding:24px}aside{background:#f4e6c7;border-right:1px solid #bc9f6e}article{display:flex;flex-direction:column;padding:26px 34px}
.filters{gap:9px;margin-bottom:16px}.filters>*{border:1px solid #b8a078;background:#fff9e9;border-radius:7px;font-size:16px;padding:10px 13px}
.search{flex:1;gap:10px;color:#746a54}.search svg{fill:none;stroke:currentColor;stroke-width:2;width:18px;height:22px}
.row{gap:13px;padding:16px 14px;background:#fff7e4;border:1px solid #cbb58a;border-radius:9px;margin-bottom:10px;min-height:88px}
.row strong{margin-left:auto;font-size:16px;white-space:nowrap}.row u{text-decoration:none;width:22px;text-align:center;font-size:23px;color:#806f53}
.r0{background:#19463e;color:#fff3d1;border:2px solid #d9aa53;box-shadow:0 0 0 1px #4d5032}.r0 small{color:#cbe2d5}.r0 svg{fill:#ffcb60}
.r2 strong{background:#d6ecd0;color:#1e613e;padding:3px 9px;border-radius:20px;font-size:14px}
.brief small,article>small{color:#8a5517;font-weight:bold}p{color:#534c3a;margin-top:7px}
h3{display:flex;align-items:center;gap:14px;font-size:20px;margin:21px 0 10px}h3:after{content:'';height:1px;background:#cbb383;flex:1}
.goal{gap:19px;padding:12px 19px;background:#f4e6c6;border:1px solid #c2a574;border-radius:10px}
.goal img{width:68px;height:68px}.goal>div{flex:1}.goal strong{float:right;color:#145941}
.meter{height:12px;border:2px solid #413730;background:#433934;border-radius:10px;margin:7px 0;overflow:hidden}
.meter:before{content:'';display:block;width:50%;height:100%;background:linear-gradient(#94e59a,#31ab75);border-radius:8px}
.npc{gap:12px;margin-top:18px}.face{width:57px;height:57px;border:2px solid #b78b42;border-radius:50%;background:#244d42 url(../concepts/mina.png) 42% 5%/146% auto no-repeat}
.rewards{gap:9px;margin-bottom:24px}.rewards>div{flex:1;gap:10px;background:#fff9e9;border:1px solid #cbb187;padding:12px;border-radius:9px}
abbr{font:bold 16px Georgia;display:grid;place-items:center;width:46px;height:46px;color:#ffe99b;background:linear-gradient(#bb7929,#743c16);border:2px solid #dfaa4b;border-radius:10px}
.rewards>div:nth-child(2) abbr{color:white;background:linear-gradient(#a177cf,#54317f);border-color:#be99ec}
footer{gap:11px;margin-top:auto;padding-top:18px;border-top:1px solid #c4aa78}
a{color:#945044;font-size:16px;margin-right:auto}
button{font:bold 18px P;padding:10px 19px;gap:8px;border-radius:9px;background:#1b5145;color:#fff1d2;border:2px solid #144135;box-shadow:0 2px #433627}
.gold{background:linear-gradient(#ffebac,#dea044);color:#3b2916;border-color:#966524;box-shadow:inset 0 0 0 2px #ffebae,0 2px #68431b}.gold i{width:30px;height:30px}
.B main{position:relative;overflow:visible;margin-top:39px;width:1330px;padding:12px;background:#553723;border:3px solid #c19b54;border-radius:21px}
.B section{position:relative;grid-template-columns:47% 53%;border-radius:13px;overflow:hidden;border:2px solid #402b1d;box-shadow:0 4px #c4a272,0 7px #68482b}
.B aside{background:linear-gradient(90deg,#e6cda1,#fff2d4 5%,#faedcd 89%,#bf9965);padding:25px 45px 18px 32px}
.B article{background:linear-gradient(90deg,#bb9668,#fff2d4 9%,#fff1d1 96%,#e8cfa1);padding:24px 32px 24px 48px}
.bookhead{justify-content:center;gap:14px;color:#47331e;margin-bottom:20px}
.B .row:not(.r0){background:transparent;border:0;border-bottom:1px solid #c9ac7b;border-radius:0}
.B .row{min-height:91px}.folio{text-align:center;color:#8a6336;margin-top:21px;font-size:16px}
.spine{position:absolute;left:47%;top:0;height:100%;width:16px;transform:translateX(-50%);background:linear-gradient(90deg,#481e0b00,#59351f88,#42291d,#58362077,#481e0b00)}
.spine:before{content:'';position:absolute;inset:7% -12px;background:repeating-linear-gradient(transparent 0 104px,#512e16 104px 106px,#f9da88 106px 109px,#93612d 109px 114px,#512e16 114px 116px);border-radius:6px}
.ribbons{position:absolute;bottom:100%;left:36px;gap:8px}.ribbons>*{border:2px solid #b99355;border-bottom:0;border-radius:11px 11px 0 0;padding:12px 25px;font-size:17px}.ribbons span{background:#d6bb88;color:#46331f}
.B em{position:absolute;right:4px;top:-45px;background:#183a33;border-radius:50%;border:1px solid #daba78}
.panorama{height:110px;border-radius:8px;border:1px solid #ae8b4f;background:linear-gradient(0deg,#142b22c9,transparent 70%),url(../../field-hud/meadow.png) right 88%/115% auto;display:flex;align-items:end;padding:10px 16px;color:white;text-shadow:0 2px 3px #222;margin-bottom:15px}
.B h3{margin-top:13px}.B .npc{margin-top:11px}.B .rewards>div{padding:8px}.B .rewards{margin-bottom:14px}
.C{background:linear-gradient(#13231c19,#13231c25),url(../../field-hud/hud34.png) center/cover}
.C main{width:580px;position:absolute;right:22px;top:18px}
.C header{padding:10px 15px}.C header b{font-size:25px}.C nav{justify-content:space-between;padding:8px 14px}.C nav>*{font-size:16px;padding:7px 12px}
.C .filters{margin:13px 16px}.C section{display:block;padding:0 16px 15px}
.C .row{min-height:57px;padding:7px 13px;margin-bottom:6px;font-size:17px}.C .row i{width:36px;height:36px}.C .r0{border-radius:9px 9px 0 0;margin:0}
.C article{padding:12px 17px 16px;border:1px solid #b49359;border-top:none;border-radius:0 0 9px 9px;margin-bottom:10px;background:#fff8e8}
.C p{font-size:16px;margin-top:3px}.C h3{font-size:17px;margin:10px 0 5px}.C .goal{padding:7px 12px;font-size:17px}.C .goal img,.C .face{width:45px;height:45px}
.C .npc{margin-top:10px;font-size:16px}.C small{font-size:14px}.C .meter{height:9px;margin:4px 0}
.C .rewards{gap:6px;margin-bottom:12px}.C .rewards>div{gap:6px;padding:7px 5px;font-size:16px}.C .rewards small{font-size:12px}.C abbr,.C .rewards i{width:34px;height:34px;font-size:12px}
.C .row:not(.r0) small{display:none}.C .row:not(.r0){min-height:44px;padding:4px 13px;margin-bottom:4px}.C section{padding-bottom:10px}.C footer{padding-top:10px}.C button{font-size:16px;padding:7px 12px}
`
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});try{
for(const [k,body] of Object.entries({A,B,C})){
 const p=await b.newPage({viewport:{width:1680,height:945}})
 await p.goto(url(__filename).href)
 await p.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><base href="'+url(__dirname+'/').href+'"><style>'+css+'</style><body class="'+k+'"><main>'+body+'</main></body></html>')
 await p.evaluate(()=>document.fonts.ready)
 console.log(k,await p.evaluate(()=>[document.querySelector('main').getBoundingClientRect().toJSON(),[...document.querySelectorAll('main *')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+2).map(e=>e.className)]))
 await p.screenshot({path:__dirname+'/journal-'+k+'.png'})
}}finally{await b.close()}})()
