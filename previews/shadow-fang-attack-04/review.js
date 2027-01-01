{
const $=s=>document.querySelector(s)
const cv=$('#stage'),ctx=cv.getContext('2d'),ground=$('#ground')
await Promise.all([ground.decode(),document.fonts.load('18px Prompt')])
const marks=[0,combo.guard,...combo.beats,combo.end]
const names=['ยืนพัก A','ย่อตั้งรับ','ตวัดขึ้น','ปาดแนวราบ','ฟันลง','คืนท่า A']
const sub=['มีดคู่ข้างตัว','ย่อเข่า ก้าวเท้าหน้า','มือขวาฟันเฉียงขึ้น','มือซ้ายกวาดผ่านกลางตัว','มือขวาฟันเฉียงลง','ผ่อนแขนกลับสู่ท่าพัก']
const packet=document.createElement('canvas')
packet.width=cv.width;packet.height=cv.height
const bg=packet.getContext('2d')
bg.scale(1.5,1.5)
function label(c,text,x,y,size,color,align='left',latin=false){
 c.font=(latin?'bold ':'')+size+'px '+(latin?'Georgia':'Prompt')
 c.fillStyle=color;c.textAlign=align;c.fillText(text,x,y)
}
function stroke(c,x,y,xx,yy,color,width=1){
 c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()
}
function disk(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
}
function panel(c,x,y,w,h,r,fill,line){
 c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 if(line){c.strokeStyle=line;c.lineWidth=1;c.stroke()}
}
const green='#123e39',ochre='#96633a'
const paper=bg.createRadialGradient(427,349,110,427,349,620)
paper.addColorStop(0,'#fffdf5');paper.addColorStop(.6,'#fff3d8');paper.addColorStop(1,'#ecd3a5')
bg.fillStyle=paper;bg.fillRect(0,0,1280,720)
for(const rad of [253,259]){
 bg.beginPath();bg.arc(428,372,rad,0,2*Math.PI);bg.strokeStyle='#c1954735';bg.lineWidth=1;bg.stroke()
}
for(let i=0;i<72;i++){
 bg.save();bg.translate(428,372);bg.rotate(i*Math.PI/36)
 stroke(bg,0,-264,0,i%6?-254:-244,'#bd872337',i%6?1:2)
 bg.restore()
}
stroke(bg,38,641,817,641,'#c19756')
for(let i=0;i<51;i++)stroke(bg,52+i*15,641,52+i*15,i%5?645:650,'#d8b87d')
const bar=bg.createLinearGradient(0,0,0,75)
bar.addColorStop(0,'#24594f');bar.addColorStop(1,'#0d332f')
bg.fillStyle=bar;bg.fillRect(0,0,1280,75)
stroke(bg,0,75,1280,75,'#dfac58',3)
label(bg,'✦',30,49,31,'#edbc6a')
label(bg,'UPCLASS ONLINE',73,48,25,'#fff2d3','left',true)
label(bg,'Shadow Fang',638,52,38,'#ffefc9','center',true)
label(bg,'เขี้ยวอำมหิต    /    คลาส 2',1240,47,21,'#ffe7b9','right')
panel(bg,852,106,395,574,15,'#fff7e5','#bd8d47')
label(bg,'คอมโบมีดเขี้ยวพิษคู่',880,154,26,green)
panel(bg,1126,126,95,32,15,'#eae2c9')
label(bg,'ปิดเอฟเฟกต์',1173,148,14,'#664525','center')
stroke(bg,877,173,1220,173,'#d3b27a')
bg.save();bg.beginPath();bg.roundRect(870,490,358,172,9);bg.clip()
bg.drawImage(ground,ground.naturalWidth*.45,ground.naturalHeight*.48,ground.naturalWidth*.28,ground.naturalWidth*.28*172/358,870,490,358,172)
bg.fillStyle='#11342e47';bg.fillRect(870,490,358,172)
label(bg,'กล้อง 100%',885,516,15,'#fff4d9')
bg.restore()
function outfit(){
 return $('#swap').checked?{...rigs.assassin}:rigs.fang
}
function paint(c,t,dir,rate,joints=false,compare=$('#compare').checked){
 c.save()
 c.setTransform(c.canvas.width/1280,0,0,c.canvas.height/720,0,0)
 c.drawImage(packet,0,0,1280,720)
 const kit=outfit(),r=combo.sample(t),id=t<30?0:t<113?1:t<268?2:t<445?3:t<657?4:5
 if(compare){
   const base=combo.reference(t)
   const x=dir===1?186:250,y=dir===1?592:656
   label(c,'Assassin',222,199,24,'#793933','center',true)
   label(c,'Shadow Fang',627,199,24,'#582861','center',true)
   draw(c,art,rigs.assassin,x,552,.667,dir,base,joints)
   renderF(c,'fang',kit,r,y,552,.667,dir,joints)
   stroke(c,36,553,816,553,'#bd8d47')
   label(c,'ท่าเดียวกัน  ·  เวลาเดียวกัน',425,606,18,ochre,'center')
 }else renderF(c,'fang',kit,r,428-dir*39,641,1.115,dir,joints)
 renderF(c,'fang',kit,r,1048-dir*9,636,.228*1.23*.805,dir)
 for(let i=1;i<=4;i++){
   const y=187+(i-1)*72,on=i===id
   if(on)panel(c,871,y,357,64,9,'#155046')
   disk(c,903,y+32,18,on?'#edc57c':'#f3e4c3')
   label(c,i===1?'◆':'0'+(i-1),903,y+38,16,on?'#472a17':'#8b613b','center',true)
   label(c,names[i],936,y+27,19,on?'#fff2cf':green)
   label(c,sub[i],936,y+49,14,on?'#d1e7d8':'#846449')
   label(c,(marks[i]/1000).toFixed(3),1208,y+38,16,on?'#ffe1a5':ochre,'right')
 }
 label(c,dir===1?'หันขวา  →':'←  หันซ้าย',46,691,17,ochre)
 label(c,names[id],425,691,23,green,'center')
 label(c,rate===1?'ความเร็วปกติ':'ภาพช้า  ¼',811,691,17,ochre,'right')
 c.restore()
}
let t=0,dir=1,rate=1,playing=true,locked=false,prev=performance.now()
function render(){
 paint(ctx,t,dir,rate,$('#bones').checked)
 $('#seek').value=Math.round(t)
 $('output').textContent=(Math.min(t,combo.end)/1000).toFixed(3)+' / 0.800 วิ'
 $('#pause').textContent=playing?'หยุดภาพ':'เล่นต่อ'
 $('#slow').setAttribute('aria-pressed',String(rate!==1))
 for(const b of document.querySelectorAll('[data-k]'))b.setAttribute('aria-pressed',String(!playing&&Math.abs(t-Number(b.dataset.k))<1))
}
function pauseAt(v){playing=false;t=Math.max(0,Math.min(combo.end,v));render()}
function play(){if(t>=combo.end)t=0;prev=performance.now();playing=true;render()}
$('#pause').onclick=()=>{if(playing)pauseAt(t);else play()}
$('#replay').onclick=()=>{$('#loop').checked=false;t=0;play()}
$('#slow').onclick=()=>{rate=rate===1?.25:1;render()}
$('#turn').onclick=()=>{dir=-dir;render()}
$('#seek').oninput=e=>pauseAt(Number(e.target.value))
$('#bones').onchange=render
$('#swap').onchange=render
$('#compare').onchange=render
for(const b of document.querySelectorAll('[data-k]'))b.onclick=()=>pauseAt(Number(b.dataset.k))
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='Space'){if(!e.repeat)$('#pause').click()}
 else if(e.code==='KeyC'){if(!e.repeat)$('#compare').click()}
 else if(['KeyA','KeyD'].includes(e.code)){dir=e.code==='KeyA'?-1:1;render()}
 else if(['ArrowLeft','ArrowRight'].includes(e.code))pauseAt(Math.min(t,combo.end)+(e.code==='ArrowRight'?1:-1)*1000/60)
 else if(['1','2','3'].includes(e.key))pauseAt(combo.beats[Number(e.key)-1])
 else return
 e.preventDefault()
})
function animate(now){
 const dt=Math.min(65,Math.max(0,now-prev));prev=now
 if(playing&&!locked){
  t+=dt*rate
  if(!$('#loop').checked&&t>=combo.end)pauseAt(combo.end)
  else{t%=combo.loop;render()}
 }
 requestAnimationFrame(animate)
}
render();requestAnimationFrame(animate)
window.review={combo,paint,frame(ms,d=1,v=1){locked=true;t=ms;dir=d;rate=v;render()},get state(){return {playing,t,dir,rate}}}
}
