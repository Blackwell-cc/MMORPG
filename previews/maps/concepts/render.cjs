// Static visual comparison only. Coordinates share the 960 × 540 meadow illustration.
const {chromium}=require('playwright'),path=require('path'),url=require('url').pathToFileURL
const icon=n=>'<i style="background-position:'+n%5*25+'% '+Math.floor(n/5)*25+'%"></i>'
const north='<div class="north">N<svg viewBox="0 0 44 52"><path d="M22 2 39 46 22 36 5 46Z" fill="#fff0b6" stroke="#30291d" stroke-width="2"/><path d="M22 3v33l16 9z" fill="#ba6530"/></svg></div>'
const player='<svg viewBox="0 0 52 52"><path d="M6 6 47 37 28 34 17 47Z" fill="#ffdb57" stroke="#292539" stroke-width="4" stroke-linejoin="round"/><path d="M10 10 28 34 17 43Z" fill="#ed9125"/></svg>'
const marks=[['npc',295,258,'มีนา','<div class="face"></div>'],['player',480,275,'Aster',player],['target',727,353,'สไลม์ใบอ่อน','<img src="../../../art/final/warrior-preview/slime.png">'],['exit',85,286,'หมู่บ้านต้นสน','‹'],['exit east',762,121,'ป่าต้นสน','↗'],['bridge',837,441,'สะพานตะวันออก','']]
const road='M-8 301 Q70 307 133 270 C210 245 239 238 288 225 C370 196 441 249 537 228 S650 139 746 124 S842 106 918 30 L978 0 M136 270 C102 226 173 164 135 120 Q70 45 33 -18'
const river='M649 565 Q707 485 813 448 T990 357'
const crown='M-24 5 Q-34 0-25-11 Q-23-20-14-18 Q-10-29 1-24 Q12-29 17-17 Q31-16 27-6 Q35 3 22 9 Q15 18 6 12 Q-5 21-12 12 Q-22 17-24 5Z'
const tree=(x,y,s,pine)=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="var(--ink)" stroke-width="1.8" stroke-linejoin="round"><ellipse cy="28" rx="23" ry="4" fill="var(--shade)" stroke="none"/><path d="M-4 4L-7 28H7L4 4" fill="var(--wood)"/><path d="${pine?'M0-39L-17-13L-9-15L-24 5L-14 2L-29 20Q0 28 29 20L14 2L24 5L9-15L17-13Z':crown}" fill="var(--leaf)"/><path d="${pine?'M-12-4L0 0L10-4M-17 10L0 14L17 10':'M-23 0Q-18 9-10 5Q-4 13 6 6M-16-12L-9-18M10 1L14-3M14 3L18-1'}" fill="none"/></g>`
const forest=[[0,28],[72,14],[108,32],[158,45],[212,20],[257,38],[302,9],[371,19],[435,8],[479,41],[556,11],[626,22],[704,6],[777,28],[20,96],[48,130],[4,168],[24,220],[946,95],[915,147],[966,178],[862,227],[913,225],[947,247],[902,269],[960,315],[19,349],[44,387],[0,411],[108,441],[12,479],[75,503],[164,486],[204,505],[263,537],[323,505],[389,481],[436,450],[468,502],[539,541],[585,510],[643,475],[923,521],[956,478]]
function terrain(k){
 if(k==='A')return ''
 if(k==='C')return '<path d="'+road+'" fill="none" stroke="#ffebaf" stroke-width="3" opacity=".85"/><path d="'+river+'" fill="none" stroke="#62dce0" stroke-width="5" opacity=".85"/>'
 return '<g>'+Array.from({length:180},(_,i)=>'<path d="M'+(i*137%958)+' '+(i*i*7%539)+'l2 4m3 0 2-6m2 5 3-3" stroke="var(--ink)" opacity=".24" fill="none"/>').join('')+
 '<path d="'+river+'" stroke="var(--ink)" stroke-width="67" fill="none"/><path d="'+river+'" stroke="#80b4aa" stroke-width="63" fill="none"/><path d="'+river+'" stroke="#e4f1ce" stroke-width="2" stroke-dasharray="22 18 6 45" fill="none"/><g transform="translate(838 440) rotate(-33)" stroke="var(--ink)" stroke-width="2"><rect x="-32" y="-49" width="64" height="98" fill="#bf8950"/>'+Array.from({length:9},(_,i)=>'<path d="M-31 '+(i*10-40)+'h62"/>').join('')+'</g><path d="'+road+'" stroke="#986735" stroke-width="22" fill="none"/><path d="'+road+'" stroke="#fbe9b1" stroke-width="18" fill="none"/>'+forest.map(([x,y],i)=>tree(x,y,.8+i%4*.15,i%3===0)).join('')+'</g>'
}
function map(k,mini=false){
 const path='M480 275 Q526 318 591 306 T727 353'
 return '<div class="map '+(mini?'mini':'large')+'"><svg class="land" viewBox="0 0 960 540" preserveAspectRatio="none">'+terrain(k)+
 '<ellipse cx="727" cy="353" rx="82" ry="56" fill="#ffb52944" stroke="#71411c" stroke-width="5"/><ellipse cx="727" cy="353" rx="82" ry="56" fill="none" stroke="#ffdc60" stroke-dasharray="11 6" stroke-width="4"/><path d="'+path+'" fill="none" stroke="#33291a" stroke-opacity=".65" stroke-width="7"/><path d="'+path+'" fill="none" stroke="#ffdf67" stroke-width="4" stroke-dasharray="9 6"/>'+
 [[423,143],[627,165],[605,304],[375,397],[674,385],[778,328],[765,390],[512,441],[225,360]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="'+(mini?10:5)+'" fill="#f15c54" stroke="#441e24" stroke-width="'+(mini?5:2)+'"/>').join('')+'</svg>'+
 marks.map(([cls,x,y,t,a])=>'<div class="mark '+cls+'" style="left:'+(mini&&k==='C'?50+(x/9.6-50)*1.44:x/9.6)+'%;top:'+y/5.4+'%"><div>'+a+'</div><b>'+t+'</b></div>').join('')+north+
 (!mini?'<div class="zoom">+<hr>−</div>':'')+'</div>'
}
const quest='<div class="quest">'+icon(2)+'<div><b>เปิดทางให้รถส่งยา</b><span>กำจัดสไลม์ใบอ่อน　4 / 8</span><div class="progress"></div></div></div>'
const legend='<div class="legend"><span>'+player+'คุณ</span><span><div class="face"></div>NPC</span><span><u></u>มอนสเตอร์</span><span><s></s>พื้นที่ภารกิจ</span><span><strong>↗</strong>ทางออก</span></div>'
const tools='<div class="tools"><button>ล้างหมุด</button><button class="gold">'+icon(18)+'กลับมาที่ตัวฉัน</button></div>'
const heading='<header>'+icon(3)+'<b>แผนที่</b><span>ทุ่งใบอ่อน</span><small>แนะนำ Lv. 1–15</small><em>×</em></header>'
const filters='<div class="filters"><b>แผนที่พื้นที่</b><span>แผนที่โลก</span><div>แสดงสัญลักษณ์　⌄</div></div>'
function hud(k){return '<aside><div class="radar"><div class="zone"><b>ทุ่งใบอ่อน</b><small>CH 1</small></div>'+map(k,true)+'<div class="miniTools"><span>＋</span><span>−</span></div><div class="coords">X 480　Y 275 <b>M　แผนที่</b></div></div>'+quest+'</aside>'}
function screen(k){
 if(k==='A')return heading+filters+map(k)+'<footer>'+legend+tools+'</footer>'
 if(k==='B')return '<div class="tabs"><b>แผนที่พื้นที่</b><span>แผนที่โลก</span></div><em>×</em><section><h1>ทุ่งใบอ่อน</h1><small>แนะนำ Lv. 1–15　 ·　 เขตเริ่มต้น</small>'+map(k)+legend+'</section><div class="index"><h2>จุดสำคัญ</h2><div class="find">ค้นหาชื่อหรือสถานที่</div><h3>ภารกิจที่ติดตาม</h3>'+quest+'<h3>ตัวละครในพื้นที่</h3><p><span class="face"></span>มีนา</p><h3>เส้นทางเชื่อมต่อ</h3><p>หมู่บ้านต้นสน　 ‹</p><p>ป่าต้นสน　　　 ↗</p>'+tools+'</div>'
 return heading+filters+map(k)+'<footer>'+legend+tools+'</footer>'
}
const css=`
@font-face{font-family:P;src:url(../../field-hud/prompt/Prompt-Medium.ttf)}@font-face{font-family:P;font-weight:bold;src:url(../../field-hud/prompt/Prompt-SemiBold.ttf)}
*{box-sizing:border-box}body{margin:0;height:100vh;background:linear-gradient(#0c211f66,#081e2166),url(../../field-hud/hud34.png) center/cover;font:500 19px/1.5 P;color:#ffeeca;--ink:#674724;--wood:#bc8550;--leaf:#9ba95e;--shade:#87612d33}
i{display:block;width:44px;height:44px;background:url(../../field-hud/icons.png) 0 0/500% 500%;flex:none}
main,aside .radar,.quest{border:3px solid #d7ad61;outline:4px solid #142723;border-radius:16px 8px;background:#163d38;box-shadow:0 12px 34px #00171477;overflow:hidden}
main{position:absolute;left:50%;top:49%;transform:translate(-50%,-50%);width:1190px}
header,footer,.legend,.legend span,.zone,.coords,.tools,button,.filters,.quest,.tabs,p{display:flex;align-items:center;gap:14px}
header{padding:12px 21px;background:linear-gradient(#285847,#143833);border-bottom:2px solid #b6924e}
header b{font-size:29px}header span{border-left:1px solid #ffffff44;padding-left:22px;font-size:23px}
small{font-size:16px}header small,.zone small{border:1px solid #a88f5e;border-radius:20px;padding:2px 13px}
em{margin-left:auto;font:32px Arial}
.filters{background:#fff0d0;color:#374137;padding:11px 20px;font-size:17px}
.filters b,.tabs b{background:#185147;color:#fff2d5;padding:6px 20px;border-radius:7px}
.filters div{margin-left:auto;border:1px solid #b29c70;padding:5px 16px;border-radius:8px;background:#fff9e9}
.map{position:relative;isolation:isolate;background:center/100% 100% url(../../field-hud/meadow.png);overflow:hidden}
.large{aspect-ratio:16/9;border-block:2px solid #bc9956}
.land{position:absolute;inset:0;width:100%;height:100%}
.mark{position:absolute;transform:translate(-50%,-50%);text-align:center}
.mark b{position:absolute;top:calc(100% + 5px);left:50%;transform:translateX(-50%);font-size:19px;white-space:nowrap;background:#182b28ec;padding:2px 11px;border-radius:6px;color:#fff6dd}
.face{display:inline-block;width:100%;height:100%;background:#204940 url(../../quests/concepts/mina.png) 40% 6%/145% auto;border-radius:50%}
.npc>div,.target>div,.exit>div,.legend strong{width:54px;height:54px;border:3px solid #ffe6a5;background:#224843;border-radius:50%;box-shadow:0 0 0 3px #292322,0 3px 6px #0007}
.target>div{background:#57351f;border-color:#ffce43;box-shadow:0 0 0 3px #522e12,0 0 20px 6px #ffef76}
.target img{width:100%;height:100%;object-fit:contain}.target b{background:#ffdc71;color:#34230e;border:2px solid #563a15}
.exit>div,.legend strong{width:39px;height:39px;color:#faf1ff;background:#645296;display:grid;place-items:center;font:bold 26px Arial}
.player{width:54px;height:54px;filter:drop-shadow(0 0 5px #fff)}.player b{background:#165348}
.north,.zoom{position:absolute;right:19px;text-align:center}
.north{top:14px;font:bold 20px Georgia;color:white;text-shadow:0 2px 3px black}.north svg{width:32px;display:block}
.zoom,.miniTools span{background:#fff6d9;color:#26352d;border:2px solid #443722;border-radius:10px;font:bold 26px Arial}
.zoom{bottom:20px;left:18px;right:auto;padding:7px 12px}.zoom hr{border:0;border-top:1px solid #b49f73;margin:7px 0}
footer{padding:14px 22px;justify-content:space-between}
.legend{gap:22px;font-size:17px}.legend span{gap:8px}.legend svg,.legend .face{width:29px;height:29px}.legend .face{border:2px solid #eac67e}
.legend strong{width:22px;height:22px;font-size:16px;border:1px solid white;box-shadow:none}
u,s{width:13px;height:13px;background:#f15c54;border:2px solid #371b18;border-radius:50%}
s{width:24px;height:24px;background:#e9b73755;border:2px dashed #efb740}
button{font:bold 17px P;color:#ffefcd;background:#224b45;border:1px solid #b89659;border-radius:8px;padding:9px 17px}
.gold{background:linear-gradient(#ffe6a0,#dfaa51);color:#322719;box-shadow:inset 0 0 0 2px #fff3bb66}.gold i{width:28px;height:28px}
aside{position:absolute;top:16px;right:17px;width:293px;z-index:5}
.zone,.coords{justify-content:space-between;padding:7px 12px}.coords{font-size:14px}.coords b{color:#ffda84}
.mini{height:161px}.mini .mark b,.mini .bridge,.mini .north svg{display:none}
.mini .npc>div,.mini .target>div,.mini .exit>div{width:20px;height:20px;border-width:1px;box-shadow:0 0 0 1px #212123;font-size:14px}
.mini .target>div{width:25px;height:25px;border:2px solid gold}.mini .player{width:25px;height:25px}
.mini .north{top:5px;right:10px;font-size:15px}
.miniTools{position:absolute;right:10px;top:132px;display:grid;gap:5px}.miniTools span{width:26px;height:26px;font-size:17px;text-align:center}
.quest{margin-top:14px;background:#fff0ce;color:#2a382d;padding:13px;gap:12px}.quest div{flex:1}.quest span{display:block;font-size:16px}.progress{height:8px;border-radius:8px;border:2px solid #3b3326;background:linear-gradient(90deg,#55c884 50%,#413529 50%);margin-top:6px}
.B main{display:flex;width:1250px;top:51%;padding:12px;background:#593b25;overflow:visible;color:#442e1f}
.B section{width:922px;background:linear-gradient(90deg,#edd6a0,#fff1d0 4%,#fff0ce 94%,#ba915c);padding:18px 30px 24px 20px;border-radius:12px 0 0 12px;text-align:center}
.B h1{font-size:34px;margin:0}.B .map{background:radial-gradient(#ffefbc,#e6c287)}
.B .large{margin:16px 0 22px;border:2px solid #856034;border-radius:5px;box-shadow:inset 0 0 0 5px #fff4c0}
.B .large .mark b{background:#fff0c9;color:#452c1b;border:1px solid #865c2c;font-size:17px}
.B .legend{justify-content:center}
.index{flex:1;background:linear-gradient(90deg,#b48b55,#fff1d0 10%);padding:19px 18px 18px 29px;border-left:2px solid #6b4628;border-radius:0 12px 12px 0;display:flex;flex-direction:column}
h2,h3,p{margin:0}h3{font-size:18px;color:#71512c;margin:22px 0 8px;border-bottom:1px solid #c9ab73;padding-bottom:6px}
.find{background:#fff9e9;border:1px solid #b39a68;border-radius:7px;padding:10px;color:#786851;font-size:16px;margin-top:14px}
.index .quest{background:#19473d;color:#fff0c7;margin:5px 2px;box-shadow:none;outline:0;padding:10px;font-size:17px}
.index .quest span{font-size:14px;white-space:nowrap}.index .quest i{width:34px;height:34px}.index .face{width:38px;height:38px}p{padding:6px 0;font-size:17px}.index .tools{margin-top:auto;justify-content:center}.index button{padding:8px 10px;font-size:15px;gap:5px}
.tabs{position:absolute;bottom:100%;left:35px;gap:7px}.tabs>*{padding:10px 24px;border:2px solid #b48b52;border-bottom:none;border-radius:10px 10px 0 0}.tabs span{background:#e4c591}
.B em{position:absolute;right:0;bottom:101%;color:#ffe8bc;background:#1a3934;border-radius:50%;width:39px;text-align:center;border:1px solid #ddbb71}
.B .radar{background:#f4deb0;color:#402d1c}.B .coords b{color:#67441e}
.C{background:linear-gradient(#0b292ab8,#081c24ae),url(../../field-hud/hud34.png) center/cover}
.C main{position:absolute;inset:0;transform:none;width:auto;overflow:visible;background:none;border:none;outline:none;box-shadow:none}
.C main header,.C main footer{position:absolute;left:50%;transform:translateX(-50%);width:970px;z-index:2;background:#122e31f7;border:2px solid #ceab67;border-radius:12px}
.C header{top:40px}.C footer{bottom:44px}.C .filters{display:none}
.C .large{position:absolute;inset:0;background:none;border:none}
.C .large .mark b{font-size:22px}.C .large .player b{top:-40px}.C .large .north{right:335px;top:146px}.C .large .zoom{right:auto;left:55px;bottom:300px}
.C .large .bridge b{top:-30px;left:-90px}
.C .radar{background:#122e31}.C .mini{width:245px;height:245px;border-radius:50%;border:3px solid #d2b16c;margin:0 auto;background:linear-gradient(#102e2688,#102e2688),url(../../field-hud/meadow.png) center/144% 100%}
.C .mini .land{width:144%;left:-22%}.C .mini .north{left:50%;right:auto;transform:translateX(-50%)}.C .miniTools{top:226px}.player svg,.legend svg{transform:rotate(158deg)}.B .north{right:8px;top:5px}.B .large .east{margin-left:-8px}.C .large .player{margin-top:0}.C .large .target b{top:-43px}.C .large .npc b{top:56px}
`
;(async()=>{const b=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});try{
for(const k of 'ABC'){
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 await p.goto(url(__filename).href)
 await p.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><base href="'+url(__dirname+'/').href+'"><style>'+css+'</style><body class="'+k+'"><main>'+screen(k)+'</main>'+hud(k)+'</body></html>')
 await p.evaluate(()=>document.fonts.ready)
 console.log(k,await p.evaluate(()=>[...document.querySelectorAll('button,footer,header,.quest,.index')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className)))
 await p.screenshot({path:__dirname+'/map-'+k+'.png'})
}
const p=await b.newPage({viewport:{width:1110,height:555},deviceScaleFactor:1.5})
await p.goto(url(__filename).href)
await p.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><base href="'+url(__dirname+'/').href+'"><style>'+css+'body{display:flex;align-items:flex-start;justify-content:space-evenly;background:linear-gradient(#0d2626aa,#0d2626aa),url(../../field-hud/meadow.png) center/cover}body>div.C{background:none}aside{position:relative;inset:auto}h2{text-align:center;margin:20px auto 15px;text-shadow:0 2px 4px #111}</style><body>'+Array.from('ABC',(k,i)=>'<div class="'+k+'"><h2>'+k+'　'+['ภาพสนาม','แผนที่กระดาษ','วงกลม'][i]+'</h2>'+hud(k)+'</div>').join('')+'</body></html>')
await p.evaluate(()=>document.fonts.ready)
await p.screenshot({path:__dirname+'/minimaps.png'})
}finally{await b.close()}})()
