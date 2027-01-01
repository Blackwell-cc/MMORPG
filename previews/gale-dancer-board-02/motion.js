// Illustrative timing and positions, not combat or server outcomes.
function motion(){
 const {box}=modal('จังหวะล่า · ลมและความมืด','sequence')
 const controls=el('div','flow',box),ids=[1,2,0,7],times=[0,660,1390,2400],end=3340
 const field=el('canvas','track',box)
 field.width=1320;field.height=572
 const note=el('p','explain',box)
 const row=el('div','scrub',box)
 const toggle=el('button','skw-nav',row,'หยุด')
 const slider=el('input','',row);slider.type='range';slider.max=end;slider.min=0;slider.setAttribute('aria-label','เลื่อนจังหวะการเคลื่อนไหว')
 const stamp=el('span','time',row)
 const slow=el('button','skw-nav',row,'× 0.5')
 const again=el('button','skw-nav',row,'ดูซ้ำ')
 el('small','caption',box,'แผนภาพการเคลื่อนที่  ·  สีฟ้าคือตัวเรา  ·  สีม่วงคือเงา  ·  สีทองคือมอนสเตอร์')
 let t=0,speed=.5,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,last=performance.now(),index=-1
 const tabs=ids.map((id,i)=>{
  const b=el('button','option',controls)
  art(b,id);el('b','',b,skills[id].name)
  b.onclick=()=>{playing=false;t=times[i]+[330,400,240,510][i];draw()}
  return b
 })
 const c=field.getContext('2d')
 c.scale(2,2)
 const mix=(x,y,k)=>x+(y-x)*k
 const at=(x,d)=>Math.min(1,Math.max(0,(t-x)/d))
 function path(points,color,width=2,fill=false){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
  if(fill){c.fillStyle=fill;c.fill()}
 }
 function dot(x,y,r,color,inner){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=inner;c.fill()
  c.lineWidth=2;c.strokeStyle=color;c.stroke()
 }
 const mint='#63f5dc',violet='#c6a1ff',gold='#ffd381',origin=[120,160]
 const mobs=[[155,160],[242,109],[280,146],[237,175],[345,190],[316,215],[409,163],[420,206],[381,120],[363,75]]
 const wing=(x,y,r,color)=>{
  c.save();c.translate(x,y);c.rotate(r);c.fillStyle=color
  c.beginPath();c.moveTo(-13,9);c.quadraticCurveTo(-3,-10,20,-10);c.quadraticCurveTo(8,11,-13,9);c.fill()
  path([[-13,9],[8,-4]],'#123643',1.5);c.restore()
 }
 function point(k){
  const a= -1.32+k*2.32
  return [325+142*Math.cos(a),154+83*Math.sin(a)]
 }
 function draw(){
  const phase=times.filter(v=>t>=v).length-1
  if(index!==phase){
   index=phase
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===phase)))
   note.textContent=[
    'ถีบตัวออกจากฝูง ทิ้งเงาไว้ฟันจุดเดิมใน 0.3 วินาที',
    'ขึงด้ายจากเงาถึงตัวเรา แล้ววิ่งเปลี่ยนแนวตัดให้ผ่านศัตรู',
    'โฉบอ้อมด้านข้างใน 0.24 วินาที ลากด้ายกวาดฝูงพร้อมเก็บขนนกใบที่สาม',
    'ใช้ขนนก 3 ใบ ขึงกรงสามเหลี่ยมแล้วดึงทุกด้านเข้าหากัน ปิดท้ายด้วยขนมีด'
   ][phase]
  }
  const arc=at(1390,240),u=at(0,190),v=at(660,730),[ax,ay]=point(arc)
  const x=mix(120,ax,u)-50*(1-v)*u,y=mix(160,ay,u)-18*(1-v)*u
  c.clearRect(0,0,660,286)
  c.save();c.lineJoin='round';c.lineCap='round'
  const close=at(2400,800),s=1-close**3
  if(phase===3){
   const tri=[[46,250],[309,5],[582,250],[46,250]].map(([a,b])=>[mix(300,a,s),mix(160,b,s)])
   c.shadowBlur=16;c.shadowColor=violet
   path(tri,violet,4,'#ab79ff22')
   path(tri,'#fff5ea',1)
   for(const [a,b] of tri.slice(0,3))wing(a,b,-.4,mint)
   c.shadowBlur=0
  }
  for(const [a,b] of mobs){
   const l=Math.hypot(x-120,y-160)
   const gap=Math.abs((a-120)*(y-160)-(b-160)*(x-120))/(l||1)
   const hit=(phase===0&&t>=300&&a<200)||(phase>0&&phase<3&&gap<18&&a<x+10)||(close>.77)
   dot(a,b,11,hit?'white':gold,hit?'#ffb035':'#81532e')
   path([[a-5,b-1],[a-2,b+1]],'#ffebc3');path([[a+5,b-1],[a+2,b+1]],'#ffebc3')
  }
  if(phase===1||phase===2){
   c.shadowColor=mint;c.shadowBlur=18
   path([origin,[x,y]],violet,6);path([origin,[x,y]],'#defff8',2);c.shadowBlur=0
  }
  if(phase===2)path(Array.from({length:19},(_,i)=>point(arc*i/18)),mint,3)
  if(phase===0&&t>265&&t<560){
   c.beginPath();c.arc(120,160,34+21*at(265,295),-.8,2.4);c.strokeStyle=violet;c.lineWidth=5;c.stroke()
  }
  if(close>.8)for(let j=0;j<12;j++){
   const a=j*Math.PI/6,d=130*at(3040,300)
   wing(300+d*Math.cos(a),160+d*.7*Math.sin(a),a+.45,j%2?mint:violet)
  }
  const count=phase===3?0:Number(t>=300)+Number(t>=690)+Number(t>=1430)
  for(let i=0;i<3;i++)wing(539+35*i,33,0,i<count?mint:'#415460')
  for(const [a,b,col,txt] of [[...origin,violet,'เงา'],[x,y,mint,'เรา']]){
   dot(a,b,16,col,'#183244');wing(a,b,0,col)
   c.textAlign='center';c.font='600 14px Prompt';c.fillStyle=col;c.fillText(txt,a,b-23)
  }
  c.restore();slider.value=t;stamp.textContent=(t/1000).toFixed(2)+' วิ'
  toggle.textContent=playing?'หยุด':'เล่น'
 }
 const run=now=>{
  if(!box.isConnected)return
  if(playing){t=Math.min(end,t+(now-last)*speed);if(t>=end)playing=false;draw()}
  last=now;requestAnimationFrame(run)
 }
 slider.oninput=()=>{playing=false;t=+slider.value;draw()}
 again.onclick=()=>{t=0;playing=true;draw()}
 toggle.onclick=()=>{if(t>=end)t=0;playing=!playing;draw()}
 slow.onclick=()=>{speed=speed===1 ? .5 : 1;slow.textContent='× '+speed}
 draw();requestAnimationFrame(run)
}
