// Scene HUD. Draw only when movement, zoom, quest or marker data changes.
const miniMap=(()=>{
 const rail=document.createElement('div')
 rail.id='miniRail'
 rail.innerHTML='<div id="miniFrame"><div id="miniTitle">ทุ่งใบอ่อน<small>CH 1</small><button id="area" title="เปิดแผนที่ใหญ่ (M)" aria-label="แผนที่ใหญ่">M</button></div><div id="miniPort"><button id="miniOpen" aria-label="เปิดแผนที่ทุ่งใบอ่อน"><canvas width="560" height="356"></canvas></button><div id="miniControls"><button id="miniPlus" aria-label="ขยายมินิแมป">+</button><button id="miniMinus" aria-label="ย่อมินิแมป">−</button></div></div></div><div id="miniCard"><button id="miniFold" aria-label="ย่อรายการภารกิจ" aria-expanded="true">−</button></div>'
 $('#scene').append(rail)
 $('#miniCard').append($('#track'))
 rail.append($('#extra'),$('#book'))
 const port=$('#miniPort'),canvas=$('#miniOpen canvas'),c=canvas.getContext('2d')
 const terrain=new Image()
 let zoom=1,dirty=true,oldX,oldY,oldDir,oldPin
 const W=280,H=178
 c.scale(2,2)
 terrain.onload=()=>dirty=true
 terrain.src=mapTerrain
 function change(step){
  zoom=Math.max(.7,Math.min(2,Math.round((zoom+step)*10)/10))
  $('#miniPlus').disabled=zoom>=2
  $('#miniMinus').disabled=zoom<=.7
  port.setAttribute('aria-label','ระดับซูม '+Math.round(zoom*100)+'%')
  dirty=true
 }
 change(0)
 $('#miniPlus').onclick=()=>change(.1)
 $('#miniMinus').onclick=()=>change(-.1)
 port.addEventListener('wheel',e=>{e.preventDefault();change(e.deltaY<0?.1:-.1)},{passive:false})
 $('#area').onclick=$('#miniOpen').onclick=()=>areaMap.open()
 $('#miniFold').onclick=()=>{
  const folded=rail.classList.toggle('folded')
  $('#miniFold').textContent=folded?'+':'−'
  $('#miniFold').setAttribute('aria-expanded',String(!folded))
  $('#miniFold').setAttribute('aria-label',folded?'ขยายรายการภารกิจ':'ย่อรายการภารกิจ')
 }
 function circle(x,y,r,fill,line,width){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
 }
 function glyph(path,fill,line='#38240f',width=2){
  const p=new Path2D(path);c.fillStyle=fill;c.fill(p)
  if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
 }
 function draw(){
  if(!terrain.naturalWidth||!hero)return
  const pin=areaMap.pin
  if(!dirty&&oldX===hero.x&&oldY===hero.y&&oldDir===hero.dir&&oldPin===pin)return
  dirty=false;oldX=hero.x;oldY=hero.y;oldDir=hero.dir;oldPin=pin
  const [px,py]=projectField(hero),w=540*zoom,h=w*2/3
  const ox=Math.min(0,Math.max(W-w,W/2-px*w/100)),oy=Math.min(0,Math.max(H-h,H/2-py*h/100))
  const point=([x,y])=>[ox+x*w/100,oy+y*h/100]
  const [ax,ay]=point([px,py])
  c.drawImage(terrain,ox,oy,w,h)
  c.fillStyle='#0b221836';c.fillRect(0,0,W,H)
  const id=guide||(pins.has('medicine')||phase==='offer'?'medicine':pins.has('practice')?'practice':pins.has('bridge')?'bridge':null)
  const dest=pin??(id==='bridge'?5:id==='medicine'&&phase!=='active'?6:id===null?null:0)
  const label=dest===null?'':areaMap.names[dest]
  $('#miniOpen').title='เปิดแผนที่ใหญ่ (M)'+(label?' · '+(pin===null?'เป้าหมาย ':'ปักหมุด ')+label:'')
  let gx,gy,edge=false
  if(dest!==null){
   const [tx,ty]=point(areaMap.places[dest])
   const dx=tx-ax,dy=ty-ay,dist=Math.hypot(dx,dy)
   const t=Math.min(1,dx>0?(W-17-ax)/dx:dx<0?(16-ax)/dx:1,dy>0?(H-19-ay)/dy:dy<0?(19-ay)/dy:1)
   gx=ax+t*dx;gy=ay+t*dy;edge=t<1
   if(gx>W-51&&gy>H-91)gx=W-51
   if(gx<39&&gy<48)gx=39
   if(dest<5){
    c.beginPath();c.ellipse(tx,ty,w*.082,h*.09,0,0,Math.PI*2)
    c.fillStyle='#ffce462e';c.fill();c.setLineDash([5,4]);c.lineWidth=2;c.strokeStyle='#ffdf78';c.stroke();c.setLineDash([])
   }
   const d=Math.hypot(gx-ax,gy-ay)
   for(let i=21;i<d-17;i+=11)circle(ax+(gx-ax)*i/d,ay+(gy-ay)*i/d,2.7,'#ffe274','#513812',1)
   if(dist<29){gx=ax+(ax>W-78?-30:30);gy=ay-18}
  }
  for(const m of mobs)if(m.alive){
   const [x,y]=point(projectField(m))
   circle(x,y,5,'#411e1c','#fbe5b2',1);circle(x,y,3.2,'#ff735d')
  }
  c.save();c.translate(ax,ay);c.scale(hero.dir,1)
  glyph('M13 0L-10 -10L-6 0L-10 10Z','#ffe066','#18231e',2.7)
  glyph('M9 0L-7 -7L-4 0Z','#fff8c2',null);c.restore()
  if(dest!==null){
   c.save();c.translate(gx,gy)
   glyph('M0 15L-11 3V-8L0 -14L11 -8V3Z',pin===null?'#ffdc63':'#96f5ed')
   c.font='bold 18px P';c.textAlign='center';c.fillStyle='#372514';c.fillText(pin!==null?'⚑':dest===6&&phase==='ready'?'?':'!',0,5)
   if(edge){c.rotate(Math.atan2(gy-ay,gx-ax));glyph('M11 -5L17 0L11 5Z','#fff1bc','#302918',1.5)}
   c.restore()
  }
  c.save();c.textAlign='center';c.font='bold 14px Georgia';c.fillStyle='#fff6dc';c.shadowBlur=4;c.shadowColor='#000';c.fillText('N',17,18)
  glyph('M17 20L12 30L17 28L22 30Z','#fff6dc','#29291f',1);c.restore()
 }
 return {draw,refresh(){dirty=true;$('#miniCard').hidden=$('#track').hidden},reset(){
  zoom=1;change(0);if(rail.classList.contains('folded'))$('#miniFold').click()
 }}
})()
