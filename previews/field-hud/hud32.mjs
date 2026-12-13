// Static review. Buff durations and skill cooldowns deliberately use different notation.
export function drawHud({c,hero,ink,cream,white,pi,grad,box,oval,txt,num,icon,badge,bar,clip,landscape,mobs},review=null){
 // Anchor each group independently so changing the HUD scale never zooms the map.
 c.save();
 function anchor(x,y){
   c.restore();c.save();
   if(review){c.translate(x,y);c.scale(review.scale,review.scale);c.translate(-x,-y)}
 }
 anchor(24,24);
 const dark='#102e32',pine='#1c4544',brass='#e6b865',gold='#ffe1a0',mint='#a0efc6';
 const line=(x,y,X,Y,color,w=1)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke()};
 function shell(x,y,w,h,fill=dark,r=18){
   c.save();c.shadowColor='#11241eb0';c.shadowBlur=9;c.shadowOffsetY=4;
   box(x,y,w,h,[r,7,r,7],dark,'#172526',3);c.restore();
   box(x+1,y+1,w-2,h-2,[r,6,r,6],grad(y,h,'#ffe5a0','#a06e36'));
   box(x+4,y+4,w-8,h-8,[r-3,4,r-3,4],fill,dark,1.5);
 }
 function sprig(x,y,side=1,s=1){
   c.save();c.translate(x,y);c.scale(side*s,s);
   for(const [a,k,color] of [[-.83,.8,'#9ece76'],[-.29,1,'#46aa82'],[.32,.68,'#a0d66f']]){
     c.save();c.rotate(a);c.scale(k,k);const leaf=new Path2D('M0 0 Q-1 -19 29 -15 Q22 7 0 0');
     c.fillStyle=color;c.fill(leaf);c.strokeStyle=dark;c.lineWidth=2;c.stroke(leaf);
     line(2,-1,19,-10,'#e7f7a7',1.5);c.restore()
   }
   oval(0,0,5,5,brass,ink,1.5);oval(-1,-1,2,2,cream);c.restore()
 }
 // Character crest and slim progression panel. No timed effects in this corner.
 shell(28,27,346,170,grad(27,170,'#275752','#122e36'),24);
 oval(76,78,56,56,brass,dark,3);oval(76,78,51,51,'#658c74',dark,2);
 clip(27,29,98,98,49,()=>c.drawImage(hero,18,23,124,182));
 sprig(33,119,1,.86);
 num('Aster',145,51,26,white,'left');num('Lv. 12',353,51,22,gold,'right');
 txt('Warrior',145,79,15,'#cde6d6','left');num('Job Lv. 4',353,79,16,'#cde6d6','right');
 for(const [i,name,v,p,a,b] of [[0,'HP','246 / 300',.82,'#ff9987','#d43849'],[1,'MP','84 / 120',.70,'#7edbff','#2a7ce0']]){
   const y=96+24*i;num(name,153,y+9,14,cream);bar(172,y,182,18,p,a,b);num(v,263,y+8,16,white,'center',3)
 }
 for(const [i,n,p,a,b] of [[0,'Base EXP',.624,'#ffe080','#e69728'],[1,'Job EXP',.38,'#e0b9ff','#a270e8']]){
   const y=157+20*i;num(n,46,y,14,cream,'left');bar(121,y-5,166,10,p,a,b);num((p*100).toFixed(1)+'%',354,y,15,white,'right')
 }
 if(review)review.wallet();
 anchor(1896,24);
 // Grow the map inward from its upper right corner. Keep adjacent gaps constant.
 const mapScale=review?.mapScale??1;
 const extraWidth=260*(mapScale-1),extraHeight=202*(mapScale-1);
 // A single row of secondary shortcuts leaves the upper field open.
 for(const [i,[id,n,count]] of [[10,'รางวัล',1],[11,'กิจกรรม'],[12,'อันดับ'],[13,'สมุดล่า'],[7,'ตลาด'],[6,'จดหมาย',2]].entries()){
   const x=1204-extraWidth+i*73;
   shell(x-26,26,52,51,grad(26,51,'#fff1c6','#e4c48a'),16);
   icon(id,x,51,37);txt(n,x,94,15,white,'center',4);if(count)badge(x+23,27,count)
 }
 c.save();
 c.translate(1894,26);c.scale(mapScale,mapScale);c.translate(-1894,-26);
 shell(1634,26,260,202,pine,26);
 txt('ทุ่งใบอ่อน',1654,51,19,cream,'left');num('CH 1',1873,50,17,gold,'right');
 clip(1642,72,244,148,12,()=>{
   landscape(1642,72,244,148);
   for(const [x,y] of mobs)oval(1642+x*244/1920,72+y*148/1080,3.2,3.2,'#f76651',ink,1.3);
   const pin=new Path2D('M1776 151 L1755 142 L1759 151 L1755 160Z');c.fillStyle='#ffed69';c.fill(pin);c.strokeStyle=ink;c.lineWidth=2;c.stroke(pin)
 });
 sprig(1639,218,1,.95);
 for(const [i,n] of ['+','−'].entries()){oval(1866,95+i*34,14,14,cream,dark);num(n,1866,94+i*34,22,dark)}
 c.restore();
 c.translate(0,extraHeight);
 shell(1634,245,260,108,'#fff1d1');
 icon(2,1660,272,28);txt('ผู้พิทักษ์ทุ่งใบอ่อน',1683,272,17,dark,'left');num('−',1872,271,21,dark);
 txt('กำจัดสไลม์ใบอ่อน',1653,306,16,ink,'left',0,'Tahoma',400);num('6 / 10',1875,306,18,pine,'right');
 bar(1653,327,221,10,.6,'#a1ed9c','#30946b');
 anchor(24,1056);
 // Chat stays quiet and translucent, with a small gold marker on the selected tab.
 box(24,857,385,198,16,'#10292be8','#253331',2);
 for(const [i,n] of ['ทั้งหมด','โลก','ปาร์ตี้','กิลด์','ระบบ'].entries())txt(n,68+i*74,880,15,i?white:gold);
 line(38,899,395,899,'#73948b');line(38,899,98,899,brass,3);
 for(const [i,[tag,msg,col]] of [['ระบบ','เข้าสู่ทุ่งใบอ่อน  •  ช่อง 1',gold],['โลก','Mali   มีใครไปล่าสไลม์ด้วยกันไหม','#8de5ff'],['ได้รับ','วุ้นสไลม์ ×1',mint],['ต่อสู้','ได้รับ 24 Base EXP และ 12 Job EXP',gold]].entries()){
   txt('['+tag+']',40,918+i*25,16,col,'left');txt(msg,109,918+i*25,16,white,'left',0,'Tahoma',400)
 }
 box(35,1011,363,33,9,'#f4edd8');txt('กด Enter เพื่อแชท…',49,1027,15,'#645947','left',0,'Tahoma',400);
 anchor(1896,1056);
 if(review)review.menu();
 else {
 // Only frequent actions sit on the lower right shelf. Social and storage share More.
 shell(1525,968,370,88,grad(968,88,'#315a50','#173637'),22);
 for(const [i,[id,n,count]] of [[0,'กระเป๋า',3],[1,'สกิล',1],[2,'ภารกิจ'],[3,'แผนที่'],[4,'ปาร์ตี้'],[null,'เพิ่มเติม']].entries()){
   const x=1560+i*60;
   if(id===null){for(let j=-1;j<=1;j++)oval(x+j*11,1000,3.5,3.5,gold)}
   else icon(id,x,1000,40);
   txt(n,x,1034,14,cream);if(count)badge(x+18,983,count)
 }
 box(1742,919,114,37,17,dark,brass,1.6);icon(9,1763,937,25);num('1,248',1838,937,18,gold,'right');
 oval(1878,937,18,18,dark,brass);icon(8,1878,937,26);
 }
 anchor(960,1056);
 if(review)review.buffs();
 else {
 // Read buff identity and remaining mm:ss together. Amber marks an imminent expiry.
 const buffs=[[22,'เกราะเหล็ก','04:18',.72],[17,'เร่งฝีเท้า','01:42',.41],[1,'พลังโจมตี','00:09',.1]];
 for(const [i,[id,n,time,p]] of buffs.entries()){
   const x=654+i*158,y=885,col=p<.15?'#ffae63':mint;
   box(x,y,148,55,14,'#112d30f7',p<.15?'#ffab58':'#a6c8ac',1.7);
   oval(x+28,y+27,19,19,'#284847','#0e2324',3);
   c.beginPath();c.arc(x+28,y+27,20,-pi/2,2*pi*p-pi/2);c.strokeStyle=col;c.lineWidth=3;c.stroke();
   icon(id,x+28,y+27,30);txt(n,x+58,y+16,14,white,'left');num(time,x+58,y+37,21,col,'left')
 }
 }
 shell(548,953,660,102,grad(953,102,'#28544e','#13292e'),24);
 const slots=[[17,'Q','#247482'],[1,'1','#755942'],[20,'2','#9c4129'],[21,'3','#187793',3,.53],[22,'4','#3d5683',8,.75],[null,'5','#273638'],[15,'6','#653940'],[16,'7','#294976']];
 slots.forEach(([id,key,tint,seconds,p],i)=>{
   const x=564+i*80,y=970;
   box(x,y,68,69,13,grad(y,69,tint,'#201e27'),i===2?'#ffe27f':'#a68e69',i===2?3:1.6);
   if(id!==null)icon(id,x+35,y+35,52);else num('+',x+34,y+33,27,'#9ca99b');
   if(seconds){
     clip(x+1,y+1,66,67,12,()=>{
       c.fillStyle='#06151f68';c.fillRect(x,y,68,69);
       c.beginPath();c.moveTo(x+34,y+34);c.arc(x+34,y+34,54,-pi/2,-pi/2+2*pi*p);c.fillStyle='#030812ae';c.fill()
     });
     num(String(seconds),x+34,y+36,32,white,'center',5);
   }
   box(x-2,y-5,23,22,6,cream,ink);num(key,x+9,y+5,15,ink);
   if(i>5)num(i===6?'18':'12',x+61,y+55,17,white,'right',4)
 });
 sprig(554,1048,1,.87);
 shell(1219,953,153,102,grad(953,102,'#32875e','#154739'),25);
 icon(23,1248,991,36);num('AUTO',1311,990,26,'#fff2bf');
 oval(1261,1024,4,4,mint);txt('กำลังล่า',1274,1024,16,white,'left');
 oval(1365,959,18,18,cream,dark);icon(8,1365,959,25);
 c.restore();
}
