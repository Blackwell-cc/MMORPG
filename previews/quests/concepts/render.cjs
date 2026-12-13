// Render static review images only. Run from this directory with Playwright and Chrome.
const {chromium}=require('playwright'),fs=require('fs'),url=require('url').pathToFileURL
const icon=n=>'<i style="background-position:'+n%5*25+'% '+Math.floor(n/5)*25+'%"></i>'
const person='<div class="person"><div class="npc"></div><div class="name"><b>มีนา</b><span>ผู้ดูแลทุ่งใบอ่อน</span></div></div>'
const title='<div class="title">'+icon(2)+'<div><small>ภารกิจเสริม　·　แนะนำ Lv. 10</small><h1>เปิดทางให้รถส่งยา</h1></div></div>'
const talk='<p class="talk">สไลม์ขวางสะพานจนรถส่งยาผ่านไม่ได้ค่ะ<br>ช่วยเปิดทางหน่อยได้ไหมคะ? ฉันจะแบ่งยาให้คุณไว้ใช้ตอนออกล่า</p>'
const goal='<h3>เป้าหมาย</h3><div class="goal"><img src="../../../art/final/warrior-preview/slime.png"><div><b>กำจัดสไลม์ใบอ่อน 8 ตัว</b><small>ทุ่งใบอ่อน · ใกล้สะพานฝั่งตะวันออก</small></div><strong>0 / 8</strong></div>'
const reward='<h3>รางวัลเมื่อส่งภารกิจ</h3><div class="rewards"><div><em>EXP</em><b>+240</b><small>ตัวละคร</small></div><div><em>JOB</em><b>+120</b><small>อาชีพ</small></div><div>'+icon(9)+'<b>150</b><small>เหรียญ</small></div><div>'+icon(15)+'<b>3 ขวด</b><small>ยา HP</small></div></div>'
const end='<div class="end">กลับมาส่งที่ <b>มีนา</b> · ทุ่งใบอ่อน</div><footer><button>ไว้ก่อน</button><button class="accept">รับภารกิจ</button></footer>'
const close='<span class="x">×</span>'
const world='<div class="field"><div class="hero"></div><div class="marker">!</div><div class="pin"></div><div class="tag">มีนา</div></div>'
const screens={
 A:'<main>'+person+'<section>'+title+talk+goal+reward+end+'</section>'+close+'</main>',
 B:world+'<main>'+person+'<section>'+talk+'</section><aside>'+close+title+goal+reward+end+'</aside></main>',
 C:world+'<main><header>'+icon(13)+'บันทึกภารกิจ</header><section><div class="speaker">'+person+talk+'</div>'+title+goal+reward+end+'</section>'+close+'</main>'
}
const css=`
@font-face{font-family:P;src:url(../../field-hud/prompt/Prompt-Medium.ttf)}
@font-face{font-family:P;font-weight:bold;src:url(../../field-hud/prompt/Prompt-SemiBold.ttf)}
*{box-sizing:border-box}body{margin:0;width:100vw;height:100vh;background:linear-gradient(#08262975,#09191c95),url(../../field-hud/hud34.png) center/cover;display:grid;place-items:center;color:#213a33;font:19px/1.55 P}
main{position:relative;display:flex;background:#fff3d8;border:3px solid #d6af66;outline:5px solid #112524;box-shadow:0 18px 55px #001a1dcc;border-radius:17px 6px}
section,aside{padding:30px 34px;width:675px}
h1,h3,p{margin:0}h1{font-size:36px;line-height:1.28}small{display:block;font-size:16px;color:#596155}
i{display:inline-block;flex:none;width:45px;height:45px;background:url(../../field-hud/icons.png) 0 0/500% 500%}
.title,.goal,footer,.rewards,header,.speaker{display:flex;align-items:center;gap:15px}
.title i{width:64px;height:64px}.title small{color:#8b5520}
.talk{margin-top:20px;line-height:1.75}
h3{display:flex;align-items:center;gap:14px;margin:22px 0 10px;font-size:20px}
h3:after{content:'';height:1px;flex:1;background:#c7af7c}
.goal{border:1px solid #b6a377;border-radius:11px;background:#f6e6c1;padding:9px 17px}
.goal img{width:64px;height:64px}.goal strong{margin-left:auto;color:#21614c}
.rewards{gap:10px}.rewards>div{flex:1;display:grid;grid-template-columns:46px 1fr;align-items:center;column-gap:9px;background:#fff9ea;border:1px solid #c9af7e;border-radius:9px;padding:11px 8px}
.rewards small{font-size:14px}.rewards i,em{grid-row:1/3}em{font:bold 16px Georgia;text-align:center;color:#fff4ad;background:linear-gradient(150deg,#af7322,#663614);border-radius:10px;padding:12px 0;border:2px solid #e2b455}
.rewards div:nth-child(2) em{background:linear-gradient(150deg,#9363c6,#45266c);color:#fff;border-color:#c4a2e6}
.end{margin:18px 0;color:#60583e;font-size:17px}
footer{border-top:1px solid #bca674;padding-top:18px;justify-content:end}
button{font:bold 20px P;padding:10px 34px;border:2px solid #8d784e;border-radius:9px;background:#fff7e6;color:#35463c;box-shadow:0 2px #604a2b}
.accept{background:linear-gradient(#ffea9a,#e3aa48);border-color:#965c20;color:#3b2c18;min-width:210px;box-shadow:inset 0 0 0 2px #ffe8a2,0 3px #70421d}
.x{position:absolute;right:17px;top:13px;font:32px Arial;color:#fff5dc;background:#183c37;border-radius:50%;width:35px;height:35px;text-align:center;line-height:32px}
.person{position:relative;width:430px;background:radial-gradient(ellipse at 55% 42%,#7eaa77,#244e44 61%,#0d302d);overflow:hidden;border-radius:13px 0 0 3px}
.npc{position:absolute;inset:0;background:url(mina.png) center bottom/contain no-repeat}
.name{position:absolute;bottom:0;width:100%;text-align:center;background:#133934;color:#f7eacf;border-top:2px solid #c5a05a;padding:20px}
.name b{display:block;color:#ffdc90;font-size:35px}
.A .npc{bottom:116px;background-size:124% auto}
.A .person:before{content:'';position:absolute;inset:0;background:url(../../skills/astrolabe.svg) center 25%/135% auto no-repeat;opacity:.22}
.field{position:absolute;inset:0;background:linear-gradient(#031c201a,#09191942),url(../../field-hud/meadow.png) center/cover;mask-image:radial-gradient(ellipse 39% 42% at 46% 48%,black 65%,transparent 96%)}
.hero,.pin,.tag,.marker{position:absolute;left:38%;top:40%}
.hero{width:107px;height:148px;background:url(../../../art/final/warrior-v8/idle.png) center/contain no-repeat;filter:drop-shadow(0 9px 4px #13241166)}
.pin{left:48%;width:116px;height:116px;background:#23544b url(mina.png) center bottom/cover;border:3px solid #e2b14e;border-radius:50%;box-shadow:0 0 0 3px #202e25,0 9px 12px #15281555}
.tag,.marker{left:calc(48% + 58px);transform:translateX(-50%);color:white;text-shadow:0 2px #142b24,-2px 0 #142b24,2px 0 #142b24,0 -2px #142b24;font-weight:bold;top:calc(40% + 122px)}
.marker{top:calc(40% - 65px);font-size:45px;color:#ffdd53}
.B main{position:absolute;bottom:57px;left:7%;right:7%;height:255px;background:linear-gradient(115deg,#153d38,#10292e);color:#fff6dd}
.B .person{width:370px;overflow:visible;background:none}.B .npc{inset:-235px 0 0;background-size:124% auto;filter:drop-shadow(0 7px 9px #0005)}
.B .name{padding:7px;border-radius:0 18px 0 0}
.B section{width:515px;padding:35px 15px}.B .talk{margin:0;font-size:21px;line-height:1.65}.B .talk:after{content:'◆';display:block;color:#ffd379;font-size:14px;margin-top:15px}
.B aside{position:absolute;bottom:0;right:0;width:555px;background:#fff3d8;color:#213a33;border:2px solid #b68e50;border-radius:15px 4px 13px 0;box-shadow:0 -5px 20px #0003;padding:28px}
.B .x{top:13px}.B section{padding-left:30px}.B .npc{background-size:110% auto;background-position:center bottom 45px}.A .npc{background-size:110% auto;bottom:124px}.B .rewards>div,.C .rewards>div{display:flex;flex-direction:column;gap:2px}.B em,.C em{width:45px}
.B .hero,.B .pin{top:29%}.B .marker{top:calc(29% - 65px)}.B .tag{top:calc(29% + 122px)}
.C main{position:absolute;right:5%;display:block;width:550px}
header{background:linear-gradient(#25574c,#163c36);color:#fff1c7;font-size:25px;font-weight:bold;padding:12px 24px;border-radius:13px 3px 0 0}
.C section{width:100%;padding:19px 24px}.C .person{flex:none;width:125px;height:143px;border-radius:11px}.C .name{padding:3px}.C .name b{font-size:17px}.C .name span{display:none}.C .npc{bottom:33px}
.C .talk{margin:0;font-size:17px}.C .speaker{padding-bottom:18px;border-bottom:1px solid #c9af7e;margin-bottom:17px}
.C h1{font-size:29px}.C h3{margin-top:12px}.C footer button{flex:1}.C .end{margin:12px 0}
`
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});try{
for(const [k,html] of Object.entries(screens)){
 const p=await b.newPage({viewport:{width:1680,height:945}})
 await p.goto(url(__filename).href)
 await p.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><base href="'+url(__dirname+'/').href+'"><style>'+css+'</style><body class="'+k+'">'+html+'</body></html>')
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:'quest-'+k+'.png'})
}}finally{await b.close()}})()
