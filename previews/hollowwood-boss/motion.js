// Hollowwood • deterministic presentation clock in seconds. No live state or gameplay events.
const $=s=>document.getElementById(s), cv=$('canvas'), c=cv.getContext('2d',{alpha:false});
const {sin,cos,PI,abs,min,max,sqrt}=Math,T=PI*2;
const kit=JSON.parse($('spec').textContent),spec=kit.moves;
const names=['ตื่นจากผืนป่า',...spec.map(m=>m.name),'เกราะแก่นไม้แตก','คืนสู่ผืนป่า'];
const notes=['รากไม้รวมตัวใต้ตอยักษ์ ก่อนที่ผู้พิทักษ์จะโผล่ขึ้นมา','อ้อมข้างหมัดให้พ้นแนวพัด','เมื่อเห็นรอยแยก ให้ก้าวออกด้านข้าง','เข้าหาบอสเพื่อหลบในวง หรือถอยให้พ้นขอบนอก','แยกออกจากตำแหน่งที่สปอร์ตกทั้งสองจุด','เมื่อบอสชูสองหมัด ให้ถอยออกจากวงแล้วกลับมาสวน','ตัดท่าที่กำลังง้าง • สตัน 4 วินาที • รับความเสียหายเพิ่ม 40%','แสงสุดท้ายในโพรงไม้กลายเป็นต้นอ่อน'];
const tags=['SPAWN','BASIC','SKILL  01','SKILL  02','SKILL  03','ULTIMATE','BREAK','DEFEAT'];
const cuts=[0,4.4,7.4,11.4,16,20,25.4,31.4,36.6];
const peaks=[1.85,...spec.map(m=>.75+m.windupMs/1000),1.2,1.65];
const clamp=v=>max(0,min(1,v)), s=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)},out=v=>1-(1-clamp(v))**3;
const rnd=i=>{let x=sin(i*398.02+3)*31415.926;return x-Math.floor(x)};
let fx=true,showUI=true,calm=false,clock=0,art={};
const box=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const label=(str,x,y,size,color='#fff4d4',align='left',bold=true)=>{c.font=(bold?'bold ':'')+size+'px Tahoma, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(str,x,y)};
function scope(fn){c.save();fn();c.restore()}
function alpha(v,fn){if(v>0)scope(()=>{c.globalAlpha*=clamp(v);fn()})}
function oval(x,y,r,h,col){if(r<=0||h<=0)return;c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,h,0,0,T);c.fill()}
function stroke(path,col,w){c.lineWidth=w;c.strokeStyle=col;c.stroke(path)}
function line(a,b,x,y,col,w=2){let p=new Path2D;p.moveTo(a,b);p.lineTo(x,y);stroke(p,col,w)}
function circle(x,y,r,col,w=2,h=r){if(r<=0)return;let p=new Path2D;p.ellipse(x,y,r,h,0,0,T);stroke(p,col,w)}
function flare(x,y,r,hex,lum=1){if(r<1||!fx)return;alpha(lum,()=>{c.globalCompositeOperation='lighter';let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hex);g.addColorStop(.32,hex+'70');g.addColorStop(1,hex+'00');oval(x,y,r,r,g)})}
function gem(x,y,r,col){if(r<=0)return;c.fillStyle=col;c.beginPath();c.moveTo(x,y-1.6*r);c.lineTo(x+r*.32,y-r*.3);c.lineTo(x+r,y);c.lineTo(x+r*.32,y+r*.3);c.lineTo(x,y+r*1.6);c.lineTo(x-r*.32,y+r*.3);c.lineTo(x-r,y);c.lineTo(x-r*.32,y-r*.3);c.fill()}
function leaf(x,y,a,r,col){scope(()=>{c.translate(x,y);c.rotate(a);const p=new Path2D('M-1 0Q-.38 -.95 1 0Q0 .85 -1 0');c.scale(r,r);c.fillStyle=col;c.fill(p);line(-.96,0,.75,0,'#52361188',.08)})}
const colors=['#fce866','#ffb538','#cef877','#94d33a','#f97e30'];
function ambient(t){for(let i=0;i<45;i++)alpha(.63,()=>{const x=(rnd(i+215)*1490+40*t)%1490-105,y=(rnd(i+4)*1020+t*(26+25*rnd(i)))%1020-110+17*sin(i+t);if(i%3)leaf(x,y,i+sin(t*2+i)*1.5,4+6*rnd(i+7),colors[i%5]);else{flare(x,y,12,'#ffc238',.5);oval(x,y,2,2,'#ffeba4')}})}
// Debris follows a ballistic arc. Crystal fragments, leaves, wood chips and sparks share a clock.
function burst(t,x,y,n,power,kind='wood'){
 if(!fx||t<0||t>1.9)return;
 const ice=kind==='ice',dust=kind==='pollen';
 for(let i=0;i<n;i++){const a=rnd(i+14)*T,dt=t-rnd(i+21)*.1,life=.48+rnd(i+42)*(dust?1.4:.95);
 if(dt<0||dt>life)continue;
 const v=power*(.18+.82*rnd(i+5)),dx=cos(a)*v*dt,dy=(.6*sin(a)-.72)*v*dt+(dust?65:390)*dt*dt;
 const X=x+dx,Y=y+dy,k=2+9*rnd(i+122);
 alpha(1-s(dt/life,.52,1),()=>{
 if(i%3===0){flare(X,Y,k*2,ice?'#36dcff':'#ff9f23',.7);gem(X,Y,k*.64,'#fff5bd')}
 else if(dust||i%5===1)leaf(X,Y,a+dt*6,k,colors[i%5]);
 else scope(()=>{c.translate(X,Y);c.rotate(a+dt*(4+i%8));c.scale(k,k);const p=new Path2D('M-1.2 0 L-.25 -.68 L1.6 -.4 L.2 .65 Z');c.fillStyle=ice?'#89ecff':i%2?'#995631':'#d5964c';c.fill(p);stroke(p,ice?'#edffff':'#502813',.12);line(-1,0,1.25,-.3,ice?'white':'#ffce75',.18)})})
 }}
function wave(t,x,y,r,col,h=1,d=.56){if(!fx||t<0||t>d)return;let u=t/d;alpha((1-u)**1.4,()=>{const R=r*out(u);circle(x,y,R,col,14*(1-u),R*h);circle(x,y,R*.88,'#fffacc',2,R*.88*h)})}
function fissure(t,x,y,r,count){
 if(!fx||t<0||t>1.65)return;
 alpha(1-s(t,.54,1.6),()=>{for(let i=0;i<count;i++){let a=i*T/count+.2*rnd(i),p=new Path2D();p.moveTo(x,y);for(let j=1;j<=6;j++){
 const v=r*out(t/.15)*(j/6)*(.7+.3*rnd(i+35)),q=a+(rnd(i*12+j)-.5)*.32;p.lineTo(x+cos(q)*v,y+sin(q)*v*.63)}
 stroke(p,'#3d210f',6);stroke(p,'#ffb225',2)}})}
// Tapered roots. Bent cubic silhouettes with bark grooves, edge light and a sprouting leaf.
function thorn(t,x,y,h,tilt,wait=.29){
 if(!fx||t<=0||t>wait+.59)return;
 const u=out(t/.21)*(1-s(t,wait,wait+.58)),w=h*.16;
 if(u<.03)return;oval(x,y,w*1.3*u,w*.4*u,'#24180999');
 scope(()=>{c.translate(x,y);c.rotate(tilt);c.scale(w*u,h*u);
 let bark=c.createLinearGradient(-1,0,1,0);['#401c13','#965328','#edaa4b','#9f5421','#4a2316'].forEach((k,i)=>bark.addColorStop(i/4,k));
 const p=new Path2D('M-1 0 C-1.7 -.54 .9 -.55 .33 -1 Q1.6 -.82 .78 -.46 Q.09 -.21 1.1 0 Q0 .11 -1 0');
 c.fillStyle=bark;c.fill(p);stroke(p,'#442712',.047);
 stroke(new Path2D('M-.71 -.03 C-1.15 -.44 1.25 -.6 .33 -1'),'#ffe481',.046);
 stroke(new Path2D('M.14 0 C-.61 -.32 1.2 -.54 .51 -.85'),'#733817',.038);
 });
 leaf(x+sin(tilt)*h*u*.57-w*.34,y-h*u*.51,tilt+.45,w*.78*u,'#b1cf4f');
 flare(x+sin(tilt)*h*u,y-cos(tilt)*h*u,20,'#ffe44b',.7)
}
function sunburst(t,x,y,col,r){
 if(!fx||t<0||t>.68)return;let p=out(t/.53);
 alpha(1-s(t,.07,.6),()=>{flare(x,y,r,col,.85);for(let j=0;j<23;j++){
 let a=j*T/23+.12*rnd(j),d=(.35+.65*rnd(j+3))*r*p;
 scope(()=>{c.translate(x,y);c.rotate(a);c.fillStyle=j%3?'#fff2ac':col;c.beginPath();c.moveTo(d*.23,-3);c.lineTo(d,0);c.lineTo(d*.23,3);c.fill()})}})
}
const cells=[
 [0,0,354,346,179,311,1.01],[355,0,368,346,538,301,1.04],[728,0,349,346,903,301,1.04],[1079,0,369,346,1292,300,1.1],
 [0,364,350,332,179,659,1.04],[351,364,379,332,541,654,1.05],[731,364,356,332,907,660,1.06],[1088,358,360,338,1264,660,1.18],
 [0,722,356,364,185,1023,1.04],[357,722,375,364,537,1018,1.07],[732,722,351,364,898,1020,1.02],[1084,722,364,364,1266,1015,.96]];
function pose(n,x,y,op=1){
 const [l,t,w,h,a,b,k]=cells[n];
 alpha(op,()=>c.drawImage(art.poses,l,t,w,h,x+(l-a)*k,y+(t-b)*k,w*k,h*k))
}
const X=688,Y=439;
const targets=[[-344,67],[282,58]],face=Math.PI-.55;
function danger(i,ratio,impact,front){
 const m=spec[i-1],p=new Path2D(),q=clamp(ratio);
 if(i===1){const a=m.angleDeg*PI/360;p.moveTo(0,0);p.arc(0,0,m.reach,face-a,face+a);p.closePath()}
 if(i===2) p.rect(-m.reach,-m.width/2,m.reach,m.width);
 if(i===3){p.arc(0,0,m.outerRadius,0,T);p.closePath();p.moveTo(m.innerRadius,0);p.arc(0,0,m.innerRadius,0,T,true);p.closePath()}
 if(i===4) for(const [x,y] of targets){p.moveTo(x+m.radius,y);p.arc(x,y,m.radius,0,T);p.closePath()}
 if(i===5)p.arc(0,0,m.radius,0,T);
 const lit=impact>=0;
 if(front){
 alpha(lit?1-s(impact,0,.18):.86,()=>{stroke(p,'#470e0788',5);c.setLineDash([10,7]);c.lineDashOffset= -clock*25;stroke(p,lit?'#fff9ac':'#ffddb2',2);c.setLineDash([])});
 return}
 alpha(lit?1-s(impact,0,.47):1,()=>{
 c.fillStyle=lit?'#ffbe46bd':'rgba(213,36,18,'+(.23+q*.31)+')';c.fill(p);
 stroke(p,'#4a160d',7);stroke(p,lit?'#fff8ae':'#ff6040',4);
 scope(()=>{c.clip(p);c.strokeStyle='#ffce8355';c.lineWidth=2;c.beginPath();for(let u=-780;u<700;u+=22){c.moveTo(u,-290);c.lineTo(u+310,290)}c.stroke();
 c.fillStyle='#ffb45955';if(i===2)c.fillRect(-q*m.reach,-70,q*m.reach,140);
 else for(let [x,y] of i===4?targets:[[0,0]]){const r=i===3?m.innerRadius+(m.outerRadius-m.innerRadius)*q:q*(m.radius||m.reach);oval(x,y,r,r,'#ffa32944');circle(x,y,r,'#ffd658',3)}
 })})
}
function hero(i,t,d,side=0){
 let x=-305,y=75,dx=0,dy=0,move=0;
 if(i===1){x=-110;y=59;dx=-123;dy=28;move=clamp((t-.88)/.62)}
 if(i===2){x=-421;y=0;dy=132;move=s(t,1.11,2.03)}
 if(i===3){x=-197;y=55;dx=87;dy=16;move=s(t,1.47,2.22)}
 if(i===4){[x,y]=targets[side];dx=side?126:-127;dy=48;move=s(t,1.21,2.17)}
 if(i===5){x=-119;y=68;dx=-181;dy=26;move=s(t,1.28,2.56)-s(t,3.45,4.73)}
 if(i===6||i===7){x=-196;y=48;dx=72;move=s(t,.1,.62)-s(t,1.25,1.98)}
 x+=dx*move;y+=dy*move;const moving=move>.005&&move<.995;
 scope(()=>{c.translate(x,y);if(side)c.scale(-1,1);oval(0,0,49,11,'#17120975');
 const id=moving?8+Math.floor(t*21)%16:Math.floor(t*5)%8;
 c.drawImage(art.warrior,id%8*180,Math.floor(id/8)*168,180,168,-90,-147,180,168)
 });
}
function actionPose(i,t,d){
 if(i===0)return t<1.92?8:t<2.17?4:t<2.38?6:t<2.91?7:t<3.19?6:t<3.35?5:0;
 if(i===6)return t<.56?0:t<.76?6:t<1.2?7:t<1.56?9:t<5.2?10:t<5.52?4:0;
 if(i===7)return t<.52?0:t<1.06?9:t<1.65?10:t<2.14?8:11;
 if(t<.75)return 0;
 if(d>=0){
  if(i===1||i===2)return d<.31?3:d<.47?4:d<.63?1:0;
  if(i===4)return d<.35?5:d<.62?1:0;
  return d<.54?8:d<.94?4:d<1.15?1:0
 }
 if(i<3)return d<-.53?1:2;
 if(i===3)return d<-.69?4:d<-.35?5:6;
 if(i===4)return d<-.88?6:5;
 return d< -1.64?4:d< -1.26?5:d<-.92?6:7;
}
function drawBoss(i,t,d){
 const n=actionPose(i,t,d);
 let x=0,y=0;
 if(i===0){y=260*(1-out((t-1.02)/1.02));if(t<1.02)return}
 if(i===1||i===2){x=11*s(t,.76,1.03)-26*s(d,-.18,.01)+15*s(d,.24,.59);y= -9*s(d,-.42,-.11)+9*s(d,-.11,0)}
 if(i===6 && t>=1.2&&t<5.2){x=4*sin(t*5);y=3*cos(5*t)}
 if(i===7)y=6*sin(t*44)*(1-s(t,1,2));
 if(i===5&&d<0){x=sin(t*49)*s(t,1.7,2.6)*3;y=-16*s(t,1.8,2.66)}
 scope(()=>{if(i===0&&t<2.03){c.beginPath();c.rect(-400,-550,800,574);c.clip()}
 pose(n,x,y);
 if(fx&&n===0){for(let a of [-16,17])flare(a,-144,20,'#ff970d',.52+.34*sin(t*4))}
 if(fx&&i===5&&n===7){oval(-8+x,-174+y,31,13,'#080301');flare(x-80,-297+y,63,'#ffd340',.9);flare(x+92,-297+y,63,'#ffc531',.9)}
 if(fx&&i===3&&n===4){let r=45+3*cos(t*20);flare(2,-191,105,'#f5ba24',.85);for(let j=1;j<=3;j++)circle(2,-191,j*r*.39,'#ffffb6',2,j*r*.24)}
 if(fx&&i===4&&d<0&&t>.8){for(let j=0;j<3;j++){let u=t*9+j;flare(97+j*9,-196+j*20,36+sin(u)*12,'#ff8b13',.88);circle(97+j*9,-196+j*20,17+sin(u)*5,'#ffef91',2,8)}}
 })
}
function lightColumns(t,x,y,hue,n=9){
 if(!fx||t<0||t>2.7)return;
 for(let j=0;j<n;j++){let k=t-rnd(j)*.5;
 alpha(.44*s(k,0,.4)*(1-s(k,.6,1.9)),()=>{
 let px=x+(rnd(j+60)-.5)*360,py=y+rnd(j+30)*70-45;
 const g=c.createLinearGradient(px,py,px,py-450);g.addColorStop(0,hue+"00");g.addColorStop(.1,hue);g.addColorStop(1,hue+'00');
 c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(px,py-475,5+18*rnd(j+50),475);gem(px,py-110*k,10,'#fffcbd')})
 }}
function eruption(t,r,count,big,front){
 for(let j=0;j<count;j++){
  const a=j*T/count+.08,depth=sin(a);if((depth>0)!==front)continue;
  let h=(.5+.48*rnd(j+37))*big;
  thorn(t-.055*rnd(j),cos(a)*r,depth*r,h,.53*cos(a),.37);
 }}
function effects(i,t,d,front){
 if(!fx)return;
 if(i===0){
 const p=s(t,.02,1.63)*(1-s(t,1.92,3.2));
 if(!front){lightColumns(t-.64,0,0,'#d1fa63');fissure(t-.59,0,0,237,15);
 alpha(p,()=>{for(let j=0;j<4;j++)circle(0,0,105+32*j+sin(6*t)*6,'#ddff79',2,60+j*19);flare(0,-17,255,'#c2fe51',.8)});
 wave(d,0,0,342,'#b9ff64',.63,.96)}
 eruption(t-1.17,157,16,178,front);
 if(front){burst(t-1.52,0,18,126,397,'wood');sunburst(d,0,-82,'#c3fc54',221);burst(t-2.25,0,-174,65,215,'pollen')}
 }
 if(i===1||i===2){
 if(front){
 if(i===1){fissure(d,-107,60,100,9);burst(d,-104,45,38,211);wave(d,-102,50,119,'#ffb335',.48)}
 if(d>-.13&&d<.19)alpha(1-s(d,0,.19),()=>{let p=new Path2D('M-100 -301 Q-248 -139 -122 56 Q-218 -153 -100 -301');c.fillStyle='#fff2acc9';c.fill(p)});
 sunburst(d,-122,18,'#ffc436',i===1?128:161)
 }else if(i===2){
 for(let j=0;j<10;j++){let x=-64-51*j,u=d-.019*j;fissure(u,x,0,60,5);thorn(u,x,(j%2?21:-17),77+75*rnd(j+39),-.47,.37);burst(u,x,0,9,155)}
 if(d>=0)alpha(1-s(d,.04,.65),()=>{line(0,0,-560,0,'#ffc747',9);line(0,0,-560,0,'#fff5a4',3)})}
 }
 if(i===3||i===5){
 const ult=i===5,r=ult?190:211;
 if(!front){
 if(ult&&t>1.3)lightColumns(t-1.35,0,0,'#ff9936',13);
 wave(d,0,0,ult?245:264,'#ffaf25',1,.65);wave(d+.01,0,0,ult?216:159,'#fff48a',1,.4);
 if(ult)fissure(d,0,0,271,22)}
 eruption(d,r,ult?22:28,ult?204:113,front);
 if(ult)eruption(d-.085,115,14,137,front);
 if(front){if(ult){burst(d,0,-23,119,453);sunburst(d,0,-38,'#ff8d26',285)}
 for(let j=0;j<10;j++)burst(d,r*cos(j*T/10),r*sin(j*T/10),8,165,'pollen')}
 }
 if(i===4&&front){
 for(let [x,y] of targets){
 if(t>1.2&&d<0){for(let k=0;k<6;k++){let u=clamp((t-1.2)-k*.034);let ax=97+(x-97)*u,ay=-197+(y+197)*u-165*sin(PI*u);
 flare(ax,ay,23-k*2,'#ff9824');oval(ax,ay,7-k,7-k,'#fff59c')}}
 wave(d,x,y,105,'#ffdd57');sunburst(d,x,y,'#ffd42e',123);
 if(d>=0){for(let j=0;j<18;j++){let a=j*2.39,dist=out(d/.47)*rnd(j)*79;
 alpha(.72*(1-s(d,.28,1.08)),()=>{const v=x+cos(a)*dist,b=y+sin(a)*dist-75*d;oval(v,b,27,23,j%2?'#fa8a28':'#ffc539');flare(v,b,36,'#f77913',.5)})}
 burst(d,x,y,46,191,'pollen')}
 }}
 if((i===6||i===7)&&front){
 const u=t-(i===6?.95:.3);
 if(u>=0&&u<.39)alpha(1-s(u,.18,.39),()=>{scope(()=>{c.translate(-113,-31);c.rotate(-1.05+out(u/.32)*2.55);
 const p=new Path2D("M-82 -57 Q82 -166 102 26 Q66 -125 -82 -57");
 c.fillStyle='#fff5bf';c.fill(p);stroke(p,'#ffae32',2);flare(81,-35,49,'#ff9c28',.8)})});
 }
 if(i===6&&front){
 sunburst(d,0,-128,'#6ceaff',265);burst(d,0,-136,116,390,'ice');wave(d,0,-111,242,'#8cf6ff',.85);
 if(d>=0&&d<4){for(let j=0;j<4;j++){const a=j*PI/2+4*t;gem(76*cos(a),-257+16*sin(a),10+3*sin(a),'#fff082');flare(76*cos(a),-257+16*sin(a),21,'#ffca24',.5)}}
 }
 if(i===7){
 if(!front){lightColumns(t-1.22,0,0,'#ecfd9a',13);wave(d,0,0,254,'#fdce70',.55,1)}
 else {burst(d,0,-43,99,321);sunburst(d+.04,0,-99,'#f8d14b',205);burst(d-.43,0,-140,85,210,'pollen');
 if(t>2.4){for(let j=0;j<43;j++){let u=(t-2.4)*.42-rnd(j)*.7;
 alpha(s(u,0,.12)*(1-s(u,.7,1.14)),()=>{let x=(rnd(j+15)-.5)*280+sin(t+j)*33,y=-75-u*229;gem(x,y,4+3*rnd(j),'#fff9b7');flare(x,y,21,'#dcff70',.49)})}flare(-25,-162,77,'#bdff5a',s(t,2.5,3.5)*.56)}}
 }
}
function hud(i,t,d,m){
 const g=c.createLinearGradient(0,0,0,800);g.addColorStop(0,'#051718ed');g.addColorStop(.18,'#0b232700');g.addColorStop(.80,'#0b232700');g.addColorStop(1,'#06191afa');c.fillStyle=g;c.fillRect(0,0,1280,800);
 label('HOLLOWWOOD   /   02      •      '+tags[i],34,30,16,'#ffda8c');
 label(names[i],33,70,33);
 const hp=[1,.95,.85,.78,.65,.36,.32,.02][i]*(i===7?1-s(t,.43,.52):1);
 const shield=i===6?1-s(t,.7,1.2):[1,.95,.62,.26,.8,.85,0,0][i];
 if(i!==0||t>1.76){
 label('Lv. 17   อสูรโพรงไม้บรรพกาล',660,30,20,'#fff3cc','center');
 box(476,48,368,28,9,'#142324db');if(hp)box(480,52,360*hp,11,5,'#f05a46');
 if(shield)box(480,66,360*shield,6,3,'#c0cfce');
 for(let v of [.4,.7])line(480+360*v,50,480+360*v,64,'#28181a',2)
 }
 if(m){
 label('เฟส '+m.phase+'   •   ดาเมจ '+m.damage,1247,34,20,'#fff6cb','right');
 label('ง้าง '+m.windupMs/1000+' วิ   /   ฟื้น '+m.recoveryMs/1000+' วิ',1247,66,17,'#edf3de','right',false);
 }
 if(i===6&&d>=0&&d<4){
 const u=clamp(d/.23);alpha(min(1,(4-d)*5),()=>{
 c.save();c.translate(X,126);c.scale(1+.35*(1-u),1+.35*(1-u));c.font='italic 900 53px Arial';c.textAlign='center';c.lineWidth=8;c.strokeStyle='#113441';c.strokeText('BREAK',0,0);c.fillStyle='#bbffff';c.fillText('BREAK',0,0);c.restore();
 box(X-125,150,250,33,11,'#0b2735ed');label('สตัน  '+(4-d).toFixed(1)+' วิ    •    +40%',X,167,19,'#fcffc8','center')})}
 const timing=i===6?(d<0?'ก่อนโล่แตก':d<4?'โล่แตก':'ฟื้นตัว'):m?(t<.75?'เตรียม':d<0?'เตือน  '+(-d).toFixed(2)+' วิ':d<.12?'โจมตี':d<m.recoveryMs/1000?'ฟื้นตัว':'พร้อม'):['ปรากฏตัว','','','','','','โล่แตก','สิ้นสุด'][i];
 box(30,726,1220,57,14,'#081f20ed');label(('0'+(i+1))+' / 08',52,755,20,'#ffd784');
 label(notes[i],158,755,21,'#fff5dc','left',false);label(timing,1226,755,20,d<0?'#ffbf86':'#a8f7d8','right');
 if(m){line(48,778,48+1178*clamp((t-.75)/(peaks[i]-.75)),778,d<0?'#f49343':'#f9dc8c',3)}
}
function draw(now){
 clock=now;let i=cuts.findIndex(v=>v>now)-1;if(i<0)i=7;
 const t=now-cuts[i],d=t-peaks[i],m=spec[i-1],cue=m&&t>=.75&&d<.47;
 const amp=(!fx||calm||d<0)?0:[6,5,6,6,3,11,8,7][i]*(1-s(d,.02,.33));
 c.save();c.translate(amp*sin(d*144),amp*cos(d*93));c.drawImage(art.field,X-750,Y-460);
 c.fillStyle='rgba(6,25,23,'+(.11+(fx?.2:0)*((i===5||i===0||i===7)?s(t,.06,1.1)*(1-s(d,.06,1.2)):0))+')';c.fillRect(-18,-18,1320,840);
 if(fx)ambient(now);
 scope(()=>{c.translate(X,Y);
 if(i!==0||t>1)oval(0,0,151,33,'#160f076b');
 if(cue)danger(i,(t-.75)/(peaks[i]-.75),d,false);
 if(i===6&&t>=.56&&d<0)danger(5,(t-.56)/2,d,false);
 effects(i,t,d,false);drawBoss(i,t,d);
 if(cue)danger(i,(t-.75)/(peaks[i]-.75),d,true);
 if(i===6&&t>=.56&&d<0)danger(5,(t-.56)/2,d,true);
 hero(i,t,d);if(i===4)hero(i,t,d,1);
 effects(i,t,d,true);
 });
 c.restore();
 if(showUI)hud(i,t,d,m);
 const fade=max(1-s(t,0,.18),s(now,cuts[i+1]-.19,cuts[i+1]));
 alpha(fade,()=>{c.fillStyle='#071e1d';c.fillRect(0,0,1280,800)});
 return i
}
const duration=cuts.at(-1);let play=true,speed=1,loop=false;
const menu=$('menu'),seek=$('seek'),playBtn=$('play');
seek.max=duration;
function render(t){
 const idx=draw(t);
 [...menu.children].forEach((el,k)=>el.setAttribute('aria-pressed',k===idx));
 $('read').textContent=t.toFixed(2)+' / '+duration+' s';seek.value=t;
 playBtn.textContent=play?'หยุด':'เล่น';
}
function jump(k){render(cuts[k]+.22)}
function current(){return Math.max(0,cuts.findLastIndex(v=>clock>=v&&v<duration))}
names.forEach((name,i)=>{let b=document.createElement('button');b.textContent='0'+(i+1)+'  '+name;b.onclick=()=>{play=true;jump(i)};menu.append(b)});
seek.oninput=()=>{play=false;render(+seek.value)};
$('speed').onchange=e=>speed=+e.target.value;
$('fx').onchange=e=>{fx=e.target.checked;render(clock)};
$('hud').onchange=e=>{showUI=e.target.checked;render(clock)};
$('loop').onchange=e=>loop=e.target.checked;
$('calm').onchange=e=>calm=e.target.checked;
$('hit').onclick=()=>{play=false;render(cuts[current()]+peaks[current()]+1e-8)};
playBtn.onclick=()=>{play=!play;render(clock)};
function step(n){play=false;render(Math.min(duration-.001,Math.max(0,clock+n/30)))}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
document.onkeydown=e=>{if(/INPUT|SELECT|BUTTON/.test(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();playBtn.click()}if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
let last;
function frame(ts){
 if(play&&!document.hidden){let next=clock+min(.08,(ts-(last??ts))*.001)*speed;
 if(loop&&next>=cuts[current()+1])next=cuts[current()];
 render(next%duration)}
 last=ts;requestAnimationFrame(frame)
}
window.review={draw,cuts,peaks,names,notes,duration,settings:(e,u)=>{fx=e;showUI=u}};
window.ready=Promise.all(['field','poses','warrior'].map(async id=>{let img=art[id]=new Image();img.src=$(id).textContent;await img.decode()})).then(()=>{
 render(.24);if(!location.search.includes('export'))requestAnimationFrame(frame)
})
