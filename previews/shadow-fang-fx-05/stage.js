const kit=rigs.fang
let lit=true
function clearing(x,y,w,h,r){
 bg.save();bg.beginPath();bg.roundRect(x,y,w,h,r);bg.clip()
 const side=ground.naturalWidth*.33
 bg.drawImage(ground,ground.naturalWidth*.40,ground.naturalHeight*.39,side,side*h/w,x,y,w,h)
 bg.fillStyle='#071f24a3';bg.fillRect(x,y,w,h)
 const shade=bg.createRadialGradient(x+w*.5,y+h*.56,0,x+w*.5,y+h*.56,w*.61)
 shade.addColorStop(0,'#78ac8b41');shade.addColorStop(1,'#01111cc2')
 bg.fillStyle=shade;bg.fillRect(x,y,w,h);bg.restore()
}
clearing(0,77,1280,643,0)
panel(bg,886,108,363,580,15,'#fff6e1','#dbb76b')
label(bg,'คอมโบมีดเขี้ยวพิษคู่',911,155,25,green)
stroke(bg,907,175,1228,175,'#d3b27a')
clearing(904,490,327,180,10)
label(bg,'กล้อง 100%',917,516,15,'#fff4d9')
const mapScale=.228*1.23*.805
function duel(c,t,dir,x,y,s,fx,mode){
 const pose=combo.sample(venom.time(t,mode))
 c.save();c.translate(x,y);c.scale(s*dir,s)
 venom.enemy(c,t,mode,fx)
 if(fx)venom.paint(c,t,mode,true)
 renderF(c,'fang',kit,pose,0,0,1,1)
 if(fx)venom.paint(c,t,mode)
 c.restore()
}
function paint(c,t,dir,rate,fx=lit,mode=$('#case').value){
 c.save()
 c.setTransform(c.canvas.width/1280,0,0,c.canvas.height/720,0,0)
 c.clearRect(0,0,1280,720)
 c.drawImage(packet,0,0,1280,720)
 const miss=mode==='miss',cancel=mode==='cancel',s=miss?.834:1.016
 const id=cancel?(t<30||t>134?0:t<62?1:5):t<30?0:t<113?1:t<268?2:t<445?3:t<657?4:5
 duel(c,t,dir,443-dir*(miss?186:130),614,s,fx,mode)
 duel(c,t,dir,1066-dir*(miss?51:31),649,mapScale,fx,mode)
 panel(c,1141,126,86,34,16,fx?'#176154':'#e7dabb')
 label(c,fx?'เปิดแสง':'ปิดแสง',1184,149,16,fx?'#dafff5':'#664525','center')
 for(let i=1;i<=4;i++){
  const y=190+(i-1)*71,on=i===id
  if(on)panel(c,903,y,328,64,8,'#145047')
  disk(c,930,y+32,17,on?'#edc57c':'#f2e4c5')
  label(c,i===1?'◆':'0'+(i-1),930,y+38,16,on?'#472a17':'#8b613b','center',true)
  label(c,names[i],958,y+27,19,on?'#fff2cf':green)
  label(c,sub[i],958,y+49,14,on?'#d1e7d8':'#846449')
  label(c,(marks[i]/1000).toFixed(3),1215,y+38,16,on?'#ffe1a5':'#96633a','right')
 }
 const title=cancel?'ยกเลิกก่อนฟัน':miss?'ฟันพลาด':'ฟันโดน'
 panel(c,32,106,172,39,19,'#0a2828cd','#dfc28f7a')
 disk(c,55,125,5,miss||cancel?'#ffcb7c':'#64ffd8')
 label(c,title,72,132,17,'#f9eed3')
 label(c,dir===1?'หันขวา  →':'←  หันซ้าย',40,678,17,'#f6d097')
 label(c,cancel&&t>=62?'ยกเลิก':names[id],443,678,23,'#fff6dc','center')
 label(c,rate===1?'ความเร็วปกติ':'ภาพช้า  ¼',845,678,17,'#f6d097','right')
 c.restore()
}
