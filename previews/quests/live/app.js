const icon=n=>'<i style="background-position:'+n%5*25+'% '+Math.floor(n/5)*25+'%"></i>'
const person='<div class="person"><div class="npc"></div><div class="name"><b>มีนา</b><span>ผู้ดูแลทุ่งใบอ่อน</span></div></div>'
const title='<div class="title">'+icon(2)+'<div><small>ภารกิจเสริม　·　แนะนำ Lv. 10</small><h1>เปิดทางให้รถส่งยา</h1></div></div>'
const talk='<p class="talk">สไลม์ขวางสะพานจนรถส่งยาผ่านไม่ได้ค่ะ<br>ช่วยเปิดทางหน่อยได้ไหมคะ? ฉันจะแบ่งยาให้คุณไว้ใช้ตอนออกล่า</p>'
const reward='<h3>รางวัลเมื่อส่งภารกิจ</h3><div class="rewards"><div><em>EXP</em><b>+240</b><small>ตัวละคร</small></div><div><em>JOB</em><b>+120</b><small>อาชีพ</small></div><div>'+icon(9)+'<b>150</b><small>เหรียญ</small></div><div>'+icon(15)+'<b>3 ขวด</b><small>ยา HP</small></div></div>'
const $=s=>document.querySelector(s),dialog=$('dialog'),ctx=$('canvas').getContext('2d')
const sprites={}
for(const [k,url] of Object.entries(art)){const img=new Image();img.src=url;sprites[k]=img}
function size(){document.documentElement.style.setProperty('--scale',Math.min(innerWidth/1680,innerHeight/945));dialog.style.zoom=Math.min(1,innerWidth/1150,innerHeight/720)}
window.onresize=size;size()
let audio,enabled=true,timer
function unlock(){if(enabled){audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}}
document.addEventListener('click',unlock,true)
function chime(type){
 if(!enabled||!audio)return
 const notes={talk:[494,659],accept:[523,659,784],hit:[175,82],pop:[820,1200],ready:[587,740,880,1175],paid:[523,659,784,1047,1319,1568],step:[90]}[type]
 notes.forEach((hz,i)=>{
  const short=['hit','step','pop'].includes(type),t=audio.currentTime+i*(short?.038:.09),len=short?.105:.47
  const o=audio.createOscillator(),g=audio.createGain()
  o.type=type==='hit'?'triangle':'sine';o.frequency.setValueAtTime(hz,t)
  if(short)o.frequency.exponentialRampToValueAtTime(hz*.48,t+len)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(type==='step'?.04:.115,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len)
 })
}
function say(text){clearTimeout(timer);$('output').textContent=text;timer=setTimeout(()=>$('output').textContent='',2300)}
let phase,count,hero,mobs,target,attack,auto,fx,walk
const spots=[[826,385],[1040,338],[1250,455],[733,610],[960,543],[1135,655],[1360,590],[908,745]]
function reset(){
 resetJournal();phase='offer';count=0;hero={x:666,y:478,dir:-1};target=attack=null;auto=false;fx=[];walk=0
 mobs=spots.map(([x,y],id)=>({x,y,id,alive:true}));say('');dialog.close();hud()
}
function hud(){
 const paid=phase==='paid',active=phase==='active',ready=phase==='ready'
 $('#stats').innerHTML='<h2>Aster　·　นักรบ　Lv. 12</h2><div>EXP ตัวละคร<b>'+(paid?660:420)+' / 1,000</b></div><progress max="1000" value="'+(paid?660:420)+'"></progress><div>EXP อาชีพ<b>'+(paid?310:190)+' / 500</b></div><progress max="500" value="'+(paid?310:190)+'"></progress><div>'+icon(9)+(paid?'1,398':'1,248')+' เหรียญ　'+icon(15)+(paid?21:18)+' ขวด</div>'
 $('#mark').textContent=paid?'✓':ready?'?':active?'…':'!'
 $('#track').innerHTML='<h2>'+(paid?'รับรางวัลแล้ว':ready?'พร้อมส่งภารกิจ':active?'กำลังติดตาม':'มีภารกิจใหม่')+'</h2>เปิดทางให้รถส่งยา'+(phase==='offer'?'':'<small>สไลม์ใบอ่อน　'+count+' / 8</small><progress max="8" value="'+count+'"></progress>')+'<small>'+(paid?'ดูรางวัลที่ได้รับ':active?'คลิกสไลม์ในทุ่งเพื่อโจมตี':'กดที่นี่เพื่อไปหามีนา')+'</small>'
 syncJournal()
 $('#hint').textContent=paid?'ส่งภารกิจแล้ว · ดูรางวัลได้ที่มีนา':ready?'กลับไปหามีนาเพื่อรับรางวัล':active?'คลิกสไลม์เพื่อวิ่งเข้าโจมตี หรือเปิดล่าอัตโนมัติ':'คลิกมีนาเพื่อรับภารกิจ'
 $('#auto').hidden=!active;$('#auto').textContent=auto?'หยุดล่าอัตโนมัติ':'ล่าอัตโนมัติ';$('#auto').setAttribute('aria-pressed',auto)
 $('#targets').innerHTML=mobs.filter(m=>m.alive).map(m=>'<button aria-label="สไลม์ใบอ่อน '+(m.id+1)+'" class="mob '+(target===m?'aim':'')+'" data-id="'+m.id+'" style="left:'+(m.x-53)+'px;top:'+(m.y-93)+'px"><b>สไลม์ใบอ่อน</b></button>').join('')
}
function talkTo(){
 auto=false;target=attack=null;hud()
 const done=phase==='paid',ready=phase==='ready',offer=phase==='offer'
 const line=offer?talk:'<p class="talk">'+(done?'ขอบคุณนะคะ รถส่งยาข้ามสะพานได้แล้ว เดินทางปลอดภัยนะคะ!':ready?'ทางโล่งแล้วค่ะ! ขอบคุณที่ช่วยเปิดทางนะคะ รับของตอบแทนไปได้เลย':'ยังเหลือสไลม์อีก '+(8-count)+' ตัวค่ะ ลองดูแถวสะพานฝั่งตะวันออกนะคะ')+'</p>'
 dialog.innerHTML='<main class="'+(done?'done':'')+'">'+person+'<section>'+title+line+'<h3>เป้าหมาย</h3><div class="goal"><img src="'+art.slime+'"><div><b>กำจัดสไลม์ใบอ่อน 8 ตัว</b><small>ทุ่งใบอ่อน · ใกล้สะพานฝั่งตะวันออก</small></div><strong>'+count+' / 8</strong></div>'+reward.replace('รางวัลเมื่อส่งภารกิจ',done?'ได้รับรางวัลแล้ว':'รางวัลเมื่อส่งภารกิจ')+'<div class="end">'+(done?'ส่งภารกิจสำเร็จ · ได้รับค่าประสบการณ์ เหรียญ และยา HP แล้ว':'กลับมาส่งที่ <b>มีนา</b> · ทุ่งใบอ่อน')+'</div><footer>'+(offer||ready?'<button data-close>ไว้ก่อน</button>':'')+'<button class="accept" id="action">'+(offer?'รับภารกิจ':ready?'ส่งภารกิจและรับรางวัล':done?'เรียบร้อย':'ออกล่าต่อ')+'</button></footer></section><button class="x" data-close aria-label="ปิด">×</button></main>'
 if(!dialog.open)dialog.showModal()
 $('#action').focus({preventScroll:true})
}
function visit(){auto=false;attack=null;target='mina';hud()}
document.onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.hasAttribute('data-close'))dialog.close()
 if(b.id==='sound'){enabled=!enabled;b.textContent=enabled?'เสียงเปิด':'ปิดเสียงแล้ว';if(enabled){unlock();chime('talk')}else audio?.suspend()}
 if(b.id==='book'){openBook();return}
 if(b.id==='restart'){reset();talkTo()}
 if(b.id==='mina'||b.id==='track'&&phase!=='active')visit()
 if(b.id==='action'){
  if(phase==='ready'){phase='paid';pins.delete('medicine');guide=null;chime('paid');talkTo();return}
  if(phase==='offer'){phase='active';pins.add('medicine');chime('accept');say('รับภารกิจแล้ว · เปิดทางให้รถส่งยา')}
  dialog.close();hud()
 }
 if(b.id==='auto'&&phase==='active'){auto=!auto;if(!auto&&!attack)target=null;hud()}
 if(b.dataset.id!=null||b.id==='track'&&phase==='active'){
  if(phase==='offer'){say('คุยกับมีนาเพื่อรับภารกิจก่อน');return}
  if(!attack){target=b.dataset.id!=null?mobs[+b.dataset.id]:nearest();auto=false;hud()}
 }
}
document.onkeydown=e=>{if(!dialog.open&&!journal.open&&!areaMap.visible&&!e.repeat&&e.key.toLowerCase()==='e'){unlock();visit()}}
function nearest(){return mobs.filter(m=>m.alive).sort((a,b)=>dist(a)-dist(b))[0]}
function dist(m){return Math.hypot(m.x-hero.x,m.y-hero.y)}
function hit(m,t){
 if(phase!=='active'||!m.alive)return
 m.alive=false;count++;practiceKills++;if(practiceKills>=3)pins.delete('practice');fx.push({...m,t});chime('hit');chime('pop')
 if(count===8){phase='ready';auto=false;chime('ready');say('ครบ 8 ตัวแล้ว! กลับไปส่งภารกิจกับมีนา')}
 hud()
}
function update(t,dt){
 if(dialog.open||journal.open||areaMap.visible)return
 if(attack){if(t-attack.t>=155)hit(attack.m,t);if(t-attack.t>=395)attack=target=null;return}
 if(auto&&!target){target=nearest();hud()}
 if(!target)return
 const npc=target==='mina',m=npc?{x:640,y:451}:target
 if(!npc&&!m.alive){target=null;return}
 const dir=npc?-1:(m.x>=hero.x?1:-1),dx=m.x-(npc?0:dir*91)-hero.x,dy=m.y-hero.y,d=Math.hypot(dx,dy)
 if(d>4){const step=Math.min(d,dt*.59);hero.dir=dx<0?-1:1;hero.x+=dx*step/d;hero.y+=dy*step/d
 if(Math.floor(walk/90)!==Math.floor((walk+step)/90))chime('step');walk+=step;return}
 hero.dir=dir
 if(npc){chime('talk');talkTo()}else attack={m,t}
}
const c=ctx
function text(s,x,y,color='#fff',size=23){
 c.font='bold '+size+'px P';c.textAlign='center';c.lineJoin='round';c.strokeStyle='#252434';c.lineWidth=6;c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y)
}
function draw(t,walking){
 c.clearRect(0,0,1680,945)
 for(const m of mobs)if(m.alive){
  c.drawImage(sprites.shadow,m.x-49,m.y-10,98,23)
  c.drawImage(sprites.slime,m.x-55,m.y-93+2*Math.sin(t/300+m.id),110,103)
  c.fillStyle='#252235';c.fillRect(m.x-31,m.y-110,62,9);c.fillStyle='#f66a67';c.fillRect(m.x-28,m.y-108,56,5)
 }
 const {x,y,dir}=hero
 c.drawImage(sprites.shadow,x-41,y-11,82,22)
 c.save();c.translate(x,y);c.scale(dir,1)
 if(attack){
  const a=t-attack.t,[sx,sy,w,h,px,py]=a<100?[12,9,366,381,191,386]:a<230?[440,10,399,379,588,379]:[862,10,328,377,998,376]
  c.drawImage(sprites.combo,sx,sy,w,h,(sx-px)*.34,(sy-py)*.34,w*.34,h*.34)
  if(a>80&&a<270){const f=(a-80)/190;c.globalAlpha=Math.sin(Math.PI*f);c.shadowColor='#ffaf16';c.shadowBlur=16;c.strokeStyle='#fff9b1';c.lineWidth=11;c.beginPath();c.ellipse(18,-66,108,42,-.4,-1.2+f,1.4+f);c.stroke()}
 }else if(walking){const f=Math.floor(walk/28)%8;c.drawImage(sprites.run,f%4*424,Math.floor(f/4)*512,424,512,-64,-138,128,154)}
 else c.drawImage(sprites.idle,-53,-138+Math.sin(t/460),106,154)
 c.restore();text('Aster  Lv. 12',x,y-146)
 fx=fx.filter(v=>t-v.t<780)
 for(const v of fx){
  const a=(t-v.t)/780;c.save();c.globalAlpha=Math.min(1,(1-a)*2)
  if(a<.2){c.filter='brightness(3)';c.drawImage(sprites.slime,v.x-55,v.y-93,110,103);c.filter='none'}
  for(let i=0;i<18;i++){
   const r=18+115*Math.sqrt(a)*(i%2?.72:1),q=i*2.4
   c.fillStyle=['#fff7bb','#68e5f8','#fff'][i%3];c.beginPath();c.arc(v.x+r*Math.cos(q),v.y-46+r*Math.sin(q)+40*a*a,8*(1-a),0,7);c.fill()
  }
  text('+1  สไลม์ใบอ่อน',v.x,v.y-77-55*a,'#baffbc',21);text('128',v.x,v.y-112-75*a,'#fff3ab',39);c.restore()
 }
}
let last=0
function frame(t){const prev=walk;if((journal.open||areaMap.visible)&&attack)attack.t+=t-last;update(t,Math.min(50,t-last));last=t;draw(t,prev!==walk);requestAnimationFrame(frame)}
Promise.all(Object.values(sprites).map(i=>i.decode())).then(()=>{reset();talkTo();requestAnimationFrame(frame)})
