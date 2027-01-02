const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright-core')
const out=path.resolve(__dirname,'../../../coord/fashion-icon-frame')
const game=process.env.UPCLASS_ART || path.resolve(__dirname,'../../../packages/client/public/art')
const src=file=>'data:image/'+(file.endsWith('svg')?'svg+xml':file.split('.').pop())+';base64,'+fs.readFileSync(file).toString('base64')
const wisp=src('wisp.png'),crown=src(path.join(game,'fashion/soul-crown-icon.webp')),deer=src(path.join(game,'fashion/new-year-antlers.webp'))
const base=src('backing.svg'),frame=src('frame.svg')
const compact=src('compact.svg')
const style=`
*{box-sizing:border-box}body{margin:0;background:transparent;font-family:Prompt,Tahoma;color:#f9edda}
.slot{position:relative;display:inline-grid;place-items:center;width:var(--size);height:var(--size);flex:none;background:var(--base) center/contain no-repeat}
.slot img{width:80%;height:80%;object-fit:contain;position:absolute;top:11.5%;left:9%;filter:drop-shadow(0 2px 1px #24043370)}
.slot.small:after{background-image:var(--sm)} .slot.crown img{width:83%;height:83%;left:7%;top:10%}
.slot.deer img{width:78%;height:78%;left:9%;top:14%}
.slot:after{content:'';position:absolute;inset:0;background:var(--frame) center/contain no-repeat;pointer-events:none}
#board{width:1080px;padding:35px 46px 40px; background:radial-gradient(ellipse at 22% 24%,#3d2446,transparent 47%),linear-gradient(135deg,#141126,#151227 56%,#102832);position:relative}
header{display:flex;align-items:center;justify-content:space-between;margin-bottom:32px;border-bottom:1px solid #ecd1c537;padding-bottom:14px}
header strong{font: bold 18px Georgia;color:#f6d3a8;letter-spacing:3px}header span{color:#dac7df;font-size:14px;letter-spacing:2px}
.hero{display:flex;align-items:center;gap:63px;margin:14px 0 38px 25px}
h1{font-size:40px;line-height:1.28;margin:0;font-weight:600;letter-spacing:-.4px}
.subtitle{font-size:18px;color:#d9c5e2;margin:6px 0 23px}
.row{display:flex;align-items:center;gap:17px}
.pink{font-size:16px;letter-spacing:3px;font-weight:600;color:#ffabda;margin-bottom:6px}
section{display:flex;gap:35px;align-items:flex-start;border-top:1px solid #ecd1c537;padding-top:24px}
h2{font-size:20px;font-weight:500;margin:0 0 15px}
section>div:first-child{width:449px}
.sizes{height:110px;display:flex;align-items:flex-end;justify-content:space-between;padding:0 9px}
.sizes div{display:flex;align-items:center;flex-direction:column;gap:9px}
small{color:#d1c4e0;font:500 14px Prompt,Tahoma}
.bag{padding:16px;background:#efdfbb;border-radius:16px;display:flex;gap:8px;box-shadow:inset 0 0 0 2px #b88654,inset 0 0 0 5px #ffeed4}
.gear{flex:none;width:68px;height:68px;position:relative;background:radial-gradient(ellipse at 52% 48%,color-mix(in srgb,var(--color) 42%,#182133) 0%,#1b2537 80%);box-shadow:inset 0 0 0 2px var(--color),0 2px 4px #02142150;border-radius:9px}
.gear img{position:absolute;inset:7px;width:54px;height:54px;object-fit:contain}
.gear:after,.gear:before{position:absolute;z-index:1;font:bold 13px/16px Arial}
.gear:before{content:attr(data-rank);right:0;top:0;color:#09182a;border-radius:0 9px 0 6px;background:var(--color);padding:1px 4px}
.gear:after{content:'Lv.20';bottom:2px;left:2px;padding:0 3px;color:white;background:#08101cf5;border-radius:0 5px 0 7px}
`
const slot=(pic,size)=>'<div class="slot '+(size<=48?'small ':'')+(pic===crown?'crown':pic===deer?'deer':'wisp')+'" style="--size:'+size+'px"><img src="'+pic+'"></div>'
const normal=(pic,grade,color)=>'<div class="gear" style="--color:'+color+'" data-rank="'+grade+'"><img src="'+src(path.join(game,'oakheart/oakheart-'+pic+'.png'))+'"></div>'
const sheet=`<div id="board"><header><strong>UPCLASS ONLINE</strong><span>FASHION &nbsp; / &nbsp; 01</span></header>
<div class="hero">${slot(wisp,304)}<div><div class="pink">OPAL ROSE</div><h1>กรอบไอเทมแฟชั่น</h1>
<div class="subtitle">ขอบม่วงอมชมพูเหลือบมิ้นต์ · ตราไม้แขวนเสื้อสีทอง</div>
<div class="row">${slot(crown,136)}${slot(deer,136)}${slot(wisp,136)}</div></div></div>
<section><div><h2>ตัวอย่างในกระเป๋า</h2><div class="bag">${normal('sword','III','#69baff')}${normal('cuirass','IV','#c18cff')}${slot(wisp,68)}${normal('staff','V','#ffb748')}${slot(crown,68)}</div></div>
<div style="flex:1"><h2>ขนาดแสดงผล</h2><div class="sizes">${[96,68,48,36,24].map(n=>'<div>'+slot(wisp,n)+'<small>'+n+' px</small></div>').join('')}</div></div></section></div>`
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:1200,height:900}})
 await p.setContent('<meta charset="UTF-8"><style>'+style+'body{--sm:url("'+compact+'");--base:url("'+base+'");--frame:url("'+frame+'")}</style>'+sheet+'<div id="export"></div>')
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 await p.locator('#board').screenshot({path:path.join(out,'preview.png')})
 for(const [name,html] of [['wisp-fashion',slot(wisp,256)],['wisp-icon','<img style="display:block;width:256px;height:256px" src="'+wisp+'">'],['frame','<img style="display:block" src="'+frame+'">'],['compact','<img style="display:block" src="'+compact+'">'],['backing','<img style="display:block" src="'+base+'">']]){
 await p.locator('#export').evaluate((e,h)=>{e.style.cssText='display:grid;width:256px;height:256px';e.innerHTML=h},html)
 await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()))})
 await p.locator('#export').screenshot({path:name+'.png',omitBackground:true})}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
