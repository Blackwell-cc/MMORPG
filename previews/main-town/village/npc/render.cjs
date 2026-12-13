// Static NPC placement study. Point coordinates use the source image pixels.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const stay=[[1250,275,'ยามประตู'],[183,276,'ชาวบ้าน'],[1438,374,'นักล่าพักแรม']]
const talk=[[561,336,'ช่างตีเหล็ก'],[846,224,'เจ้าหน้าที่กิลด์'],[1060,361,'แม่ค้ายา'],[1198,403,'พ่อค้าอุปกรณ์'],[504,615,'เจ้าของโรงเตี๊ยม'],[917,515,'ผู้รักษา'],[1217,716,'คนดูแลม้า']]
const act=[[721,335,'กระดานภารกิจ'],[1253,145,'ออกสู่ทุ่งใบอ่อน'],[1508,466,'ลานฝึก']]
const chat='<svg width="26" height="25" viewBox="0 0 26 25"><path fill="#aeefd3" d="M2 9Q2 2 10 2H16Q24 2 24 10T16 18H12L6 23V17Q2 15 2 9"/><path d="M8 10h.1M13 10h.1M18 10h.1" stroke="#14372e" stroke-width="3" stroke-linecap="round"/></svg>'
const diamond='<svg width="23" height="24" viewBox="0 0 24 24"><path d="M12 2 22 12 12 22 2 12Z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12 7 17 12 12 17 7 12Z" fill="currentColor"/></svg>'
const dot='<span class="dot"></span>'
const symbols={stay:dot,talk:chat,act:diamond}
function mark(kind,[x,y,title]){
 return '<div class="mark '+kind+'" style="left:'+x+'px;top:'+y+'px">'+symbols[kind]+title+'</div>'
}
const css=`
@font-face{font-family:P;src:url(../../../field-hud/prompt/Prompt-Medium.ttf)}
@font-face{font-family:P;font-weight:bold;src:url(../../../field-hud/prompt/Prompt-SemiBold.ttf)}
*{box-sizing:border-box}
body{margin:0;font:500 19px P;color:#fff3d6;overflow:hidden;background:#173931}
main{position:relative;width:1672px;height:941px;overflow:hidden}
.back{position:absolute;inset:0;width:100%;height:100%}
.mark,.panel,.hint,header{display:flex;gap:8px;align-items:center;background:linear-gradient(#235449,#133732);color:#fff6dc;box-shadow:0 2px 0 2px #16261e,0 5px 10px #12221c77;border:2px solid #ebbe73;border-radius:13px 6px;position:absolute;z-index:3}
.mark{transform:translate(-50%,-100%);padding:4px 12px;font-weight:bold;white-space:nowrap;font-size:17px;border-radius:9px;border-color:#9cd8b6;line-height:1.35}
.mark:after{content:'';position:absolute;left:calc(50% - 5px);bottom:-7px;width:9px;height:9px;transform:rotate(45deg);background:#133732;border:solid #9cd8b6;border-width:0 2px 2px 0}
.act{color:#ffdb80;border-color:#ffc858;background:linear-gradient(#5e4022,#402c1b)}
.mark.act:after{background:#402c1b;border-color:#ffc858}
.mark.stay{background:#363c3dd9;border-color:#e3e4d9;color:#f9f7ea;font-size:15px}
.mark.stay:first-of-type:after{top:-7px;bottom:auto;transform:rotate(225deg)}.mark.stay:after{background:#363c3d;border-color:#e3e4d9}
.dot{width:12px;height:12px;border:2px solid #f9f7ea;border-radius:50%;display:inline-block}
header{left:23px;top:21px;padding:10px 19px;gap:16px;font-size:24px;font-weight:bold}
header small{color:#ffda96;font:500 16px P;border-left:1px solid #dab67299;padding-left:15px}
footer{display:flex;gap:42px;justify-content:center;align-items:center;height:72px;background:#133b34;color:#fff5de;border-top:3px solid #e4b669;font:500 19px P}
footer div{display:flex;align-items:center;gap:10px}footer div:last-child{color:#ffda85}
.yard .mark{font-size:18px}
#hero{position:absolute;left:699px;top:434px;width:167px;transform:scaleX(-1);filter:drop-shadow(0 3px 1px #48321533)}
.shadow{position:absolute;left:719px;top:638px;width:128px;height:28px;background:radial-gradient(ellipse,#33251696 0%,#40271154 55%,transparent 73%)}
#name{position:absolute;left:782px;top:408px;transform:translateX(-50%);font:bold 19px P;text-shadow:0 2px 2px #1d1915;-webkit-text-stroke:5px #2b251d;paint-order:stroke;white-space:nowrap}
#name b{color:#ffe096}
.hint{left:539px;top:614px;transform:translateX(-50%);padding:7px 16px;background:linear-gradient(#ffe9a9,#e6ad50);color:#342411;font:bold 19px P;box-shadow:0 0 0 3px #563414,0 5px 12px #3e29127a}
kbd{font:bold 18px P;color:#fff4d2;background:#234338;border:1px solid #453118;border-radius:6px;padding:1px 9px}
.focus{position:absolute;inset:0;filter:drop-shadow(0 1px 2px #4d320a) drop-shadow(0 0 6px #ffd04a)}
.panel{right:20px;top:20px;display:block;width:231px;padding:6px}
.panel div{display:flex;align-items:center;justify-content:space-between;padding:0 6px 5px;font:bold 17px P}
.panel img{display:block;width:100%;border-radius:7px}
.panel small{font-size:14px;color:#ffdb8d}
.panel:after{content:'';position:absolute;left:106px;top:96px;background:#ffe474;clip-path:polygon(0 40%,100% 0,72% 53%,93% 100%);width:20px;height:18px}
.yard header{font-size:20px}
.yard .mark.act{top:329px!important}
`
const overview='<header>หมู่บ้านนักผจญภัย<small>ตำแหน่งตัวละครและจุดใช้งาน</small></header>'+
 [...stay.map(v=>mark('stay',v)),...talk.map(v=>mark('talk',v)),...act.map(v=>mark('act',v))].join('')
const yard='<header>ลานหน้ากิลด์<small>หมู่บ้านนักผจญภัย</small></header><div class="panel"><div>หมู่บ้านนักผจญภัย<small>CH 1</small></div><img src="region.png"></div>'+
 [[263,321,'ช่างตีเหล็ก'],[968,232,'เจ้าหน้าที่กิลด์'],[1454,351,'แม่ค้ายา']].map(v=>mark('talk',v)).join('')+
 '<div class="shadow"></div><img id="hero" src="../../../../art/final/warrior-v8/idle.png"><div id="name"><b>Lv. 12</b>　Aster</div>'+
 '<svg width="1672" height="941" class="focus"><path fill="none" stroke="#ffea90" stroke-width="5" stroke-linecap="round" d="M401 387v-37h36 M643 350h37v37 M401 552v37h36 M643 589h37v-37"/></svg>'+
 '<div class="hint"><kbd>E</kbd> อ่านกระดานภารกิจ</div>'
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const [key,content] of [['region',overview],['yard',yard]]){
  const p=await b.newPage({viewport:{width:1672,height:key==='region'?1013:941}})
  await p.goto(pathToFileURL(__filename).href)
  await p.setContent('<!doctype html><html lang="th"><meta charset="utf-8"><base href="'+pathToFileURL(__dirname+path.sep).href+'"><style>'+css+'</style><main class="'+key+'"><img class="back" src="'+key+'.png">'+content+'</main>'+(key==='region'?'<footer><div>'+dot+'ตัวประกอบ · ไม่มีป้ายในเกม</div><div>'+chat+'NPC ประจำจุด · กดคุยได้</div><div>'+diamond+'วัตถุหรือทางออก · กดใช้งานได้</div></footer>':''))
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,i=>i.decode()))})
  await p.screenshot({path:path.join(__dirname,key==='region'?'npc-plan.png':'guild-view.png')})
 }
 }finally{await b.close()}
})()
