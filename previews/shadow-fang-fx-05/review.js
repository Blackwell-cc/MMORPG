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
const green='#123e39'
const bar=bg.createLinearGradient(0,0,0,75)
bar.addColorStop(0,'#24594f');bar.addColorStop(1,'#0d332f')
bg.fillStyle=bar;bg.fillRect(0,0,1280,75)
stroke(bg,0,75,1280,75,'#dfac58',3)
label(bg,'✦',30,49,31,'#edbc6a')
label(bg,'UPCLASS ONLINE',73,48,25,'#fff2d3','left',true)
label(bg,'Shadow Fang',638,52,38,'#ffefc9','center',true)
label(bg,'เขี้ยวอำมหิต    /    คลาส 2',1240,47,21,'#ffe7b9','right')

// SCENE
let t=0,dir=1,rate=1,playing=true,locked=false,prev=performance.now()
function render(){
 paint(ctx,t,dir,rate,lit,$('#case').value)
 $('#fx').textContent=lit?'เปิดแสง':'ปิดแสง'
 $('#fx').setAttribute('aria-pressed',String(lit))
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
$('#case').onchange=()=>{t=0;play()}
$('#fx').onclick=()=>{lit=!lit;render()}
for(const b of document.querySelectorAll('[data-k]'))b.onclick=()=>pauseAt(Number(b.dataset.k))
window.addEventListener('keydown',e=>{
 if((e.target.tagName==='SELECT'&&e.code.startsWith('Arrow'))||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.code==='Space'){if(!e.repeat)$('#pause').click()}
 else if(e.code==='KeyF'){if(!e.repeat)$('#fx').click()}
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
window.review={combo,paint,venom,frame(ms,d=1,v=1){locked=true;t=ms;dir=d;rate=v;render()},get state(){return {playing,t,dir,rate,lit,mode:$('#case').value}}}
}
