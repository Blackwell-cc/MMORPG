// Static HUD studies. Serve existing assets only inside the screenshot browser.
const {chromium}=require('playwright'),path=require('path'),fs=require('fs')
const root=path.resolve(__dirname,'../../..')
const css=`
body,main{margin:0!important;width:1920px!important;max-width:none!important;height:1080px!important;display:block!important;overflow:hidden}
footer,#targets,#tip{display:none!important}
aside{position:absolute;right:24px;top:25px;width:292px;color:#fff0cb;font:600 18px Prompt;filter:drop-shadow(0 4px 5px #15261eb0)}
.frame,.task,.cap,.round,.key{background:linear-gradient(#24534a,#132f31);border:2px solid #e2b96b;outline:2px solid #192822;border-radius:16px 7px;overflow:hidden}
.cap{display:flex;align-items:center;padding:7px 13px;gap:10px;border:0;outline:none;border-radius:0;background:none}
.cap small{margin-left:auto;color:#ffe3a0;font-size:14px}
kbd,.key{font:600 15px Prompt;color:#28322a;background:#fff1cc;border:1px solid #795630;border-radius:6px;padding:0 6px;box-shadow:0 2px #382a1a}
.map{position:relative;overflow:hidden;margin:0 5px 5px;border:1px solid #17251c;border-radius:9px;height:178px;background:#596442}
.land{position:absolute;inset:0;background-image:url(/previews/maps/area/terrain.png);filter:saturate(.85) brightness(.91)}
.point{position:absolute;transform:translate(-50%,-50%);line-height:0}
.dot{width:8px;height:8px;background:#ff7661;border:2px solid #411e1c;border-radius:50%;box-shadow:0 0 0 1px #ffdab3}
.zone{border:2px dashed #ffdf76;border-radius:50%;background:#ffca3436;box-shadow:0 0 0 1px #43351980}
.n{position:absolute;top:8px;left:10px;text-align:center;font:700 14px Georgia;color:white;text-shadow:0 1px 3px #000,1px 0 3px #000}
.controls{position:absolute;right:7px;bottom:9px;display:grid;gap:7px}
.key{display:grid;place-items:center;border-radius:50%;width:29px;height:29px;padding:0;font:600 22px Arial;outline:1px solid #192822}
.task{margin-top:14px;background:#fff0cf;color:#213e35;padding:11px 14px;font-size:17px}
.task div{display:flex;align-items:center;gap:9px}.task small{font:500 15px Prompt}.task strong{margin-left:auto}
.scroll{width:27px;height:27px;background:url(/previews/field-hud/icons.png) 50% 0/500% 500%}
.track{height:10px;border:2px solid #35291e;border-radius:12px;background:#403634;margin-top:5px;overflow:hidden}
.track:before{content:'';width:50%;height:100%;background:linear-gradient(#a4e78b,#3c9e71)}
.B .frame{background:none;border:0;outline:none;overflow:visible}
.B .map{width:242px;height:242px;border-radius:50%;border:4px solid #153c36;outline:3px solid #dfb766;box-shadow:0 0 0 5px #23271b;margin:9px auto 0}
.B .cap{position:relative;z-index:2;margin:0 auto -16px;width:232px;border:2px solid #d9b66d;outline:2px solid #192822;border-radius:24px;background:#163d36}
.B .n{left:48%;top:12px}.B .controls{right:4px;bottom:23px}.B .task{margin-top:19px}
.C .map{margin:0;height:167px;border-radius:0;border-inline:0}
.C .task{margin:0;border:0;border-radius:0;outline:none;padding:9px 14px}
.C .controls{display:flex;bottom:8px}.C .cap{background:#fff1ce;color:#15382f}.C .cap small{color:#755327}
.strip{padding:6px 13px;font:500 15px Prompt;color:#ffdf94}
`
const arrow='<svg width="30" height="30" viewBox="0 0 30 30"><path d="M27 7 3 4l7 11-1 12Z" fill="#ffdd4f" stroke="#1a2229" stroke-width="3" stroke-linejoin="round"/><path d="m8 7 15 1-12 5Z" fill="#fff6b1"/></svg>'
const goal='<svg width="28" height="34" viewBox="0 0 28 34"><path d="M14 32 3 18V7L14 1l11 6v11Z" fill="#ffce4b" stroke="#40280d" stroke-width="2.5"/><path d="M14 7v7m0 5v.1" stroke="#40280d" stroke-width="4" stroke-linecap="round"/></svg>'
function card(k){
 const [w,h,s]=k==='B'?[234,234,495]:k==='C'?[288,165,445]:[276,176,540]
 const point=(x,y,a,c='',style='')=>'<div class="point '+c+'" style="left:'+(w/2+(x-55)*s/100)+'px;top:'+(h/2+(y-52)*s/150)+'px;'+style+'">'+a+'</div>'
 const land='<div class="land" style="background-size:'+s+'px auto;background-position:'+(w/2-.55*s)+'px '+(h/2-.52*s/1.5)+'px"></div>'
 const markers=point(71,41,'','zone','width:'+s*.17+'px;height:'+s*.12+'px')+
 [[65,39],[67,47],[74,46],[49,69],[46,72],[52,72],[64,69],[66,71]].map(([x,y])=>point(x,y,'','dot')).join('')+
 [58,61,64,67].map(x=>point(x,52-(x-55)*.55,'','','width:6px;height:6px;border-radius:50%;background:#ffe07b;border:1px solid #463319')).join('')+point(55,52,arrow)+point(71,41,goal)
 const controls='<div class="controls"><span class="key">+</span><span class="key">−</span></div>'
 const task='<div class="task"><div><span class="scroll"></span>เปิดทางให้รถส่งยา<strong>−</strong></div><div><small>กำจัดสไลม์ใบอ่อน</small><strong>4 / 8</strong></div><div class="track"></div></div>'
 return '<aside class="'+k+'"><div class="frame" style="position:relative"><div class="cap">ทุ่งใบอ่อน<small>CH 1</small><kbd>M</kbd></div><div class="map">'+land+markers+'<div class="n">N<br>▲</div>'+(k==='B'?'':controls)+'</div>'+(k==='B'?controls:'')+(k==='C'?'<div class="strip">◆　เป้าหมายใกล้สะพานตะวันออก</div>'+task:'')+'</div>'+(k==='C'?'':task)+'</aside>'
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 await p.route('**/*',async r=>{
  const f=path.resolve(root,'.'+new URL(r.request().url()).pathname)
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.abort()
  if(f.endsWith('hud32.mjs')){
   const src=fs.readFileSync(f,'utf8').replaceAll('\r\n','\n')
   return r.fulfill({contentType:'text/javascript',body:src.replace('1204-extraWidth','1180-extraWidth').slice(0,src.indexOf(' c.save();\n c.translate(1894,26)'))+src.slice(src.indexOf(' anchor(24,1056)'))})
  }
  if(f.endsWith('screen.mjs'))return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f,'utf8').replace('saturate(65%) brightness(95%)','saturate(45%) brightness(84%) sepia(16%)')})
  return r.fulfill({path:f})
 })
 await p.goto('http://local/previews/field-hud/compact.html?size=85')
 await p.waitForSelector('#targets button',{state:'attached',timeout:5000})
 await p.addStyleTag({content:css})
 for(const k of 'ABC'){
  await p.evaluate(html=>{document.querySelector('aside')?.remove();document.body.insertAdjacentHTML('beforeend',html)},card(k))
  await p.waitForLoadState('networkidle');await p.evaluate(()=>document.fonts.ready)
  await p.screenshot({path:path.join(__dirname,k+'.png')})
 }
 await p.evaluate(cards=>{document.body.innerHTML=cards.map((c,i)=>'<div style="position:absolute;left:'+i*360+'px;width:360px;height:530px;background:linear-gradient(#162f2777,#162f2777),url(/previews/maps/area/terrain.png) center/cover"><b style="position:absolute;left:158px;top:8px;color:white;font:600 27px Prompt">'+('ABC'[i])+'</b>'+c+'</div>').join('')},Array.from('ABC',card))
 await p.addStyleTag({content:'body{display:block!important}aside{right:34px;top:65px}'})
 await p.waitForLoadState('networkidle')
 await p.screenshot({path:path.join(__dirname,'compare.png'),clip:{x:0,y:0,width:1080,height:530}})
 }finally{await b.close()}
})()


