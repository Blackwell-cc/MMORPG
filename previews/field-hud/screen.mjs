// Static PC concept, all values and hotkeys are illustrative.
const c=document.querySelector('canvas').getContext('2d');
const art='../../art/';
const options=new URLSearchParams(location.search);
const compact=document.body.hasAttribute('data-compact');
const forest=options.get('map')==='forest';
const [field,icons,hero,attack,slime]=await Promise.all([forest?art+'final/skill-vfx/ground.jpg':'meadow.png','icons.png',art+'final/warrior-v8/idle.png',art+'raw/warrior-v2/combo.png',art+'final/warrior-preview/slime.png'].map(async src=>{const im=new Image();im.src=src;await im.decode();return im}));
if(compact)await Promise.all([500,600].map(w=>document.fonts.load(w+' 24px Prompt','ไทย Aster 123')));
else await document.fonts.load('700 24px Round');
const ink='#36251e',cream='#fff1ce',gold='#edb958',green='#194f45',white='#fffaf0',pi=Math.PI;
c.lineJoin='round';c.imageSmoothingQuality='high';
function grad(y,h,a,b){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function box(x,y,w,h,r,fill,edge='',lw=2){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}}
function oval(x,y,w,h,fill,edge='',lw=2){c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=lw;c.stroke()}}
function txt(s,x,y,n=18,col=ink,align='center',stroke=0,font='Tahoma',weight=700){
 if(compact){font='Prompt';weight=weight===400?500:600}
 c.font=weight+' '+n+'px '+font+',Tahoma,sans-serif';c.textAlign=align;c.textBaseline='middle';
 if(stroke){c.lineWidth=stroke;c.strokeStyle='#302128';c.strokeText(s,x,y)}
 c.fillStyle=col;c.fillText(s,x,y)
}
const num=(s,x,y,n=18,col=white,align='center',stroke=0)=>txt(s,x,y,n,col,align,stroke,'Round');
function frame(x,y,w,h,fill=cream,r=15){
 box(x,y+4,w,h,r,'#241f1fa0');box(x,y,w,h,r,grad(y,h,'#ffdf90','#ac6c32'),ink,3);
 box(x+4,y+4,w-8,h-8,r-4,fill,ink,1.7)
}
function chip(x,y,s,col=green){box(x,y,57,23,10,col,ink,1.7);num(s,x+28.5,y+11,15)}
const xs=[3,252,503,746,986,1253],ys=[4,259,515,756,1006,1253];
function icon(i,x,y,size){
 const a=i%5,b=Math.floor(i/5),sx=xs[a],sy=ys[b],w=xs[a+1]-sx,h=ys[b+1]-sy;
 c.drawImage(icons,sx,sy,w,h,x-size/2,y-size/2,size,size)
}
function badge(x,y,s){oval(x,y,11,11,'#e44734',ink,2);num(s,x,y-1,15)}
function bar(x,y,w,h,p,a,b){
 box(x,y,w,h,h/2,'#3a3032',ink,2);
 const f=(w-4)*p;box(x+2,y+2,f,h-4,h/2,grad(y,h,a,b));box(x+5,y+3,Math.max(1,f-7),Math.max(1,h*.18),4,'#ffffff61')
}
function clip(x,y,w,h,r,fn){c.save();c.beginPath();c.roundRect(x,y,w,h,r);c.clip();fn();c.restore()}
function spark(x,y,r){c.beginPath();for(let i=0;i<8;i++){const a=i*pi/4,v=i%2?r*.22:r;c.lineTo(x+v*Math.cos(a),y+v*Math.sin(a)*1.35)}c.closePath();c.fillStyle='#fffbc0';c.fill()}
function landscape(x,y,w,h){c.save();c.filter=forest?'none':'saturate(65%) brightness(95%)';c.drawImage(field,x,y,w,h);c.restore()}
landscape(0,0,1920,1080);
const shade=c.createRadialGradient(963,525,235,963,525,1120);shade.addColorStop(0,'#fff0a000');shade.addColorStop(1,'#11352f52');c.fillStyle=shade;c.fillRect(0,0,1920,1080);
// Small meadow details break up the open ground without competing with combat.
for(let j=0;!forest&&j<105;j++){
 const x=345+1200*Math.abs(Math.sin(j*71.27)*43758.5453%1),y=240+658*Math.abs(Math.sin(j*17.73)*31827.113%1);
 if(Math.abs(y-(485-.14*(x-750)))<58||Math.hypot(x-990,y-520)<160)continue;
 c.save();c.translate(x,y);const k=.5+(j%6)*.13;c.scale(k,k);
 c.fillStyle='#56752b60';c.fill(new Path2D('M-5 1 Q-7 -6 -11 -8 Q-4 -7 -2 -3 Q-2 -11 2 -14 L2 -3 Q5 -8 10 -8 Q6 -4 5 1Z'));
 if(j%4===0){
   for(let i=0;i<5;i++)oval(Math.cos(i*1.257)*3.2,Math.sin(i*1.257)*2.9-7,2.6,2.4,j%8?'#fff9d9':'#ffde62');
   oval(0,-7,2,2,'#df912c');
 }
 c.restore();
}
const mobs=[[442,667,0],[655,371,1],[775,707,0],[1094,565,0],[1256,329,1],[1345,624,0],[1157,787,1],[558,724,1],[1436,488,0],[848,298,0],[1435,676,0]];
function mob(x,y,type,active=false){
 const flip=x>950?-1:1;
 oval(x,y,35,9,'#20332157');
 if(active){oval(x,y,45,16,'#ffe95b35',ink,5);oval(x,y,45,16,null,'#ffdf69',3)}
 c.save();c.translate(x,y);c.scale(flip,1);
 if(type)c.filter='hue-rotate(-77deg) saturate(1.25)';
 c.drawImage(slime,-48,-81,92,83);c.restore();
 bar(x-32,y-88,64,9,active?.46:1,'#ff9281','#db343c');
 if(active)txt('สไลม์ใบอ่อน Lv. 10',x,y-106,16,white,'center',4);
}
mobs.forEach(([x,y,t],i)=>mob(x,y,t,i===3));
oval(950,579,46,11,'#25322c5c');
c.drawImage(attack,440,10,399,379,900,456,140,133);
c.save();c.shadowColor='#ffae23';c.shadowBlur=14;c.fillStyle='#fff3a2';c.fill(new Path2D('M993 529 Q1057 526 1082 514 Q1063 537 993 529'));c.fillStyle='#fff';c.fill(new Path2D('M1011 529 L1074 518 L1051 527Z'));
for(const [x,y,r] of [[1068,527,20],[1083,507,6],[1057,545,5],[1094,534,6],[1048,510,4]])spark(x,y,r);
c.restore();
c.save();c.translate(1143,422);c.transform(1,0,-.16,1,0,0);num('128',0,0,42,'#fff6d1','center',6);num('×2',54,-11,19,'#ffb83f','center',4);c.restore();
chip(867,407,'AUTO','#16815a');txt('Lv. 12  Aster',934,419,18,white,'left',5);
bar(900,437,103,9,.82,'#acff8b','#35b35f');bar(900,448,103,7,.7,'#85dfff','#388ee8');
if(compact){
 const {mount}=await import('./compact.mjs');
 mount({c,hero,ink,cream,white,pi,grad,box,oval,txt,num,icon,badge,bar,clip,landscape,mobs});
}else if(options.get('hud')==='32'){
 const {drawHud}=await import('./hud32.mjs');
 drawHud({c,hero,ink,cream,white,pi,grad,box,oval,txt,num,icon,badge,bar,clip,landscape,mobs});
}else{
// Portrait, two independent progression tracks and timed buffs.
frame(23,24,343,177,grad(25,176,'#fff9df','#f5dfb1'));
box(29,30,331,41,[10,10,4,4],green);
num('Aster',137,49,27,white,'left');num('Lv. 12',342,50,22,'#ffe395','right');
txt('Warrior',137,84,16,green,'left');num('Job Lv. 4',342,84,16,ink,'right');
oval(76,76,56,56,gold,ink,3);oval(76,76,51,51,'#355f5b',ink);
clip(27,27,98,98,49,()=>c.drawImage(hero,17,23,125,182));
bar(162,99,180,18,.82,'#ff8a74','#cd3437');bar(162,123,180,18,.7,'#73cfff','#2576ce');
num('HP',143,108,15,ink);num('MP',143,132,15,ink);
num('246 / 300',252,107,16,white,'center',3);num('84 / 120',252,131,16,white,'center',3);
for(const [i,name,p,a,b] of [[0,'Base EXP',.624,'#ffde73','#ec961f'],[1,'Job EXP',.38,'#c5afff','#9564da']]){
 const y=159+i*22;num(name,40,y,15,ink,'left');bar(125,y-6,156,12,p,a,b);num((p*100).toFixed(1)+'%',343,y,15,ink,'right')
}
for(const [i,id,time] of [[0,22,'4m'],[1,17,'2m']]){const x=48+i*54;oval(x,236,22,22,cream,ink,2.5);icon(id,x,235,34);num(time,x,259,15,white,'center',4)}
// Upper right shortcuts, map and tracker.
function shortcut(x,y,id,name,count){
 oval(x,y+3,27,27,'#271e19a8');oval(x,y,27,27,gold,ink,2.5);oval(x,y,24,24,grad(y-24,48,'#fffcdf','#f5d699'),ink,1);
 icon(id,x,y-1,39);txt(name,x,y+39,15,white,'center',4);if(count)badge(x+20,y-18,count)
}
;[[10,'รางวัล',1],[11,'กิจกรรม'],[12,'อันดับ'],[13,'สมุดล่า'],[7,'ตลาด'],[6,'จดหมาย',2]].forEach(([id,n,b],i)=>shortcut(1413+i%3*78,52+Math.floor(i/3)*86,id,n,b));
frame(1630,23,267,211,green);
txt('ทุ่งใบอ่อน',1646,48,20,white,'left');chip(1824,36,'CH 1','#3d6752');
clip(1637,69,253,157,7,()=>{
 landscape(1637,69,253,157);
 for(const [x,y] of mobs)oval(1637+x*.132,69+y*.145,3.4,3.4,'#ec5245',ink,1.4);
 c.fillStyle='#fff564';c.strokeStyle=ink;c.lineWidth=2.5;const pin=new Path2D('M1774 147 L1754 139 L1758 148 L1754 156Z');c.fill(pin);c.stroke(pin);
});
for(const [i,s] of ['+','−'].entries()){oval(1870,91+i*34,14,14,cream,ink);num(s,1870,90+i*34,22,ink)}
frame(1630,254,267,155,'#fff1cfeF');
box(1636,260,255,37,[9,9,1,1],green);icon(2,1658,278,29);txt('ติดตามภารกิจ',1681,278,17,white,'left');num('−',1871,278,22);
txt('ผู้พิทักษ์ทุ่งใบอ่อน',1649,321,18,ink,'left');txt('กำจัดสไลม์ใบอ่อน',1649,349,16,'#564535','left',0,'Tahoma',400);
num('6 / 10',1876,349,18,green,'right');bar(1650,374,226,12,.6,'#90dd92','#349e68');
// Chat, gameplay shortcuts and inventory dock.
frame(22,856,397,201,'#152e29ed');
for(const [i,s] of ['ทั้งหมด','โลก','ปาร์ตี้','กิลด์','ระบบ'].entries()){
 if(!i)box(32,865,80,30,8,'#ffe1a1');
 txt(s,72+i*77,880,16,i?white:ink)
}
for(const [i,tag,msg,col] of [[0,'ระบบ','เข้าสู่ทุ่งใบอ่อน  •  ช่อง 1','#ffe08d'],[1,'โลก','Mali   มีใครไปล่าสไลม์ด้วยกันไหม','#8de5ff'],[2,'ได้รับ','วุ้นสไลม์ ×1','#a9f6bf'],[3,'ต่อสู้','ได้รับ 24 Base EXP และ 12 Job EXP','#ffe08d']]){
 const y=917+i*25;txt('['+tag+']',40,y,16,col,'left');txt(msg,115,y,16,white,'left',0,'Tahoma',400)
}
box(34,1012,373,33,8,cream);txt('กด Enter เพื่อแชท…',48,1028,15,'#6d6252','left',0,'Tahoma',400);num('↵',383,1027,21,ink);
frame(1574,848,323,209,grad(848,209,'#fff8db','#edd09b'));
for(const [i,id,n,b] of [[0,0,'กระเป๋า',3],[1,1,'สกิล',1],[2,2,'ภารกิจ'],[3,3,'แผนที่'],[4,4,'ปาร์ตี้'],[5,5,'กิลด์'],[6,14,'คลัง'],[7,8,'ตั้งค่า']]){
 const x=1619+i%4*78,y=879+Math.floor(i/4)*69;
 icon(id,x,y,42);txt(n,x,y+30,15);if(b)badge(x+17,y-12,b)
}
box(1587,1000,297,43,9,'#493725');icon(9,1613,1022,30);num('1,248',1637,1021,21,'#ffe396','left');txt('เมนูเพิ่มเติม',1848,1021,15,cream,'right');num('›',1867,1020,24);
frame(548,962,642,94,'#49372a');
const slots=[[17,'Q','#247482'],[1,'1','#755942'],[20,'2','#9c4129'],[21,'3','#187793'],[22,'4','#3d5683'],[null,'5','#392e28'],[15,'6','#653940'],[16,'7','#294976']];
slots.forEach(([id,key,tint],i)=>{
 const x=562+i*78;box(x,975,68,68,10,grad(975,68,tint,'#251f29'),i===2?'#ffdf73':'#c79a5c',i===2?3:2);
 if(id!==null)icon(id,x+35,1009,53);
 else num('+',x+34,1009,26,'#998570');
 box(x-2,970,23,22,5,cream,ink);num(key,x+9,980,15,ink);
 if(i>5)num(i===6?'18':'12',x+61,1030,17,white,'right',4)
});
frame(1200,962,175,94,grad(967,84,'#38965f','#145341'));
icon(23,1236,1008,47);num('AUTO',1304,995,26,'#fff6c3');txt('กำลังล่า',1304,1024,16,white);
oval(1365,968,19,19,cream,ink);icon(8,1365,968,26);
}
document.body.dataset.ready='yes';
