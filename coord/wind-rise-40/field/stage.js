function field(c,s,still=false){
 const {hero:h,mob:b,i}=s
 c.drawImage(maps[i],0,0,900,506)
 if(!still)sound(c,s)
 for(const who of [h,b])oval(c,who.x,who.y,who===h?37:atlas.height*s.m.size*.0036,10,'#30171669')
 if(h.y>b.y||h.y===b.y&&(!s.cast||i>2)){fighter(c,s,false,still);fighter(c,s,true,still)}else{fighter(c,s,true,still);fighter(c,s,false,still)}
 if(!still)feedback(c,s)
}
function hud(c,s){
 const {hero:h,mob:b,i,m,cast:a}=s,col=styles[i][3]
 box(c,12,12,876,66,'#091e20ef',13)
 label(c,'Warrior     '+h.hp+' / 1,000',29,34,16,'#fff5db','left')
 label(c,m.name+'   Lv.'+s.p.level,871,34,17,'#fff5db','right')
 for(const [x,y,n,color] of [[29,52,h.hp/1000,'#6ce1b6'],[659,47,b.hp/s.p.hp,'#ff936d'],[659,59,b.shield/s.p.shield,'#80e5ff']]){
  box(c,x,y,212,7,'#ffffff24',4);box(c,x,y,212*n,7,color,4)
 }
 const status=h.stun?'สตัน '+h.stun.toFixed(2)+' วิ':h.slow?'เหนื่อย  −15%  •  '+h.slow.toFixed(1)+' วิ':h.dash?'หลบ':b.break?'เกราะแตก':null
 const u=a?a.t-a.w:0
 const move=['ออกวิ่ง','กัด','หนีบ','เสียงกระดิ่ง','ขวิด','โฉบ'][i]
 const caption=s.over?'จบรอบ • '+s.over:status?status:!a?(s.cycles?'พัก':''):u<0?'':i===5?(u<a.turn?'โฉบผ่าน':'วกกลับ'):i===3?(u<.55?'เสียงแรก':'เสียงสะท้อน'):move
 label(c,m.skill,450,34,20,col);label(c,caption,450,59,15,'#fff')
 const footer=s.demo?styles[i][1]:styles[i][2]+'     •     '+(h.cool?'พุ่งอีก '+h.cool.toFixed(1)+' วิ':'พร้อมพุ่ง')
 box(c,12,453,876,41,'#091e20ef',10)
 label(c,footer,450,474,17,'#fff3cf')
 if(s.over)label(c,'กด R เพื่อเริ่มใหม่',450,224,26,'#fff9e6','center',5)
}
function render(c,s){c.save();c.scale(c.canvas.width/900,c.canvas.height/506);field(c,s);hud(c,s);c.restore()}
function at(i,t){
 const s=start(i)
 for(let j=0;j<Math.round(t/STEP);j++)tick(s)
 return s
}
function board(effects=false){
 const v=canvas(1740,1034),c=v.getContext('2d')
 c.fillStyle='#081d20';c.fillRect(0,0,v.width,v.height)
 label(c,'UPCLASS   /   W–03      •      เนินรวงลม',32,41,28,'#ffda8c','left')
 label(c,effects?'พาสซีฟ  •  จังหวะเข้าปะทะ':'Warrior = 100%    /    เทียบความสูงของภาพตัวละคร ไม่รวมระยะลอย',1708,41,21,'#dfefe3','right')
 for(let i=0;i<6;i++){
  const s=effects?at(i,[.63,1.40,1.36,.87,1.55,1.50][i]):start(i)
  const {m}=s,accent=styles[i][3]
  if(!effects){s.hero.x=360;s.mob.x=540}
  const x=24+i%3*568,y=82+Math.floor(i/3)*467
  c.save();c.translate(x,y);c.beginPath();c.roundRect(0,0,555,449,16);c.clip()
  box(c,0,0,555,449,'#153638')
  const img=canvas(1350,759),ctx=img.getContext('2d');ctx.scale(1.5,1.5);field(ctx,s,!effects)
  const w=effects?555:485
  c.drawImage(img,(effects?clamp((s.hero.x+s.mob.x-w)/2,0,900-w): (900-w)/2)*1.5,(effects?102:120)*1.5,w*1.5,w*304/555*1.5,0,71,555,304)
  label(c,'0'+(i+1),19,37,21,accent,'left')
  label(c,m.name,67,36,26,'#fff7de','left')
  label(c,effects?m.skill:m.size+'%',534,36,effects?18:26,accent,'right')
  if(!effects){
   const fy=71+(344-120)*555/w
   c.setLineDash([6,6]);c.beginPath();c.moveTo(64,fy+2);c.lineTo(490,fy+2);paint(c,null,'#fff6cd9c',1.5);c.setLineDash([])
   label(c,'Warrior',174,fy+24,17,'#fff','center',4)
   label(c,m.size+'%',380,fy+24,17,accent,'center',4)
  }
  label(c,effects?styles[i][1]:m.area,18,412,effects?16:19,'#fff2d7','left')
  if(!effects)label(c,m.element+'    Lv.'+m.profiles[0].level+'–'+m.profiles[2].level,535,412,18,accent,'right')
  c.restore()
 }
 return v
}
