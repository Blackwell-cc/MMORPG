const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d'), D=meadowMini;
c.scale(2,2);
const art=path=>{const i=new Image();i.src='../../'+path;return i};
const bg=art('art/final/meadow-gates-live/meadow-01.webp'),slime=art('packages/client/public/art/v62/slime/slime.png'),hero=art('packages/client/public/art/v62/warrior/idle.png');
for(const [,name,role,pct] of D.hands)$('#hands').insertAdjacentHTML('beforeend','<div class="row"><span>'+name+'</span><small>'+role+'</small><b>'+pct+'%</b></div>');
for(const [,name,pct,a,b] of D.extras)$('#extra').insertAdjacentHTML('beforeend','<div class="row"><span>'+name+'</span><small>×'+a+(a===b?'':'–'+b)+'　</small><b>'+pct+'%</b></div>');
function loot(n){
 const bag=new Map();
 for(let i=0;i<n;i++)for(const item of rollMini()){
  const k=item.id+'-'+item.grade;
  if(!bag.has(k))bag.set(k,{...item,qty:0});
  bag.get(k).qty+=item.qty;
 }
 $('#loot').innerHTML='<b>'+n+' รอบ</b>'+[...bag.values()].map(i=>'<span class="'+(i.id==='ring.amber'?'rare':'g'+i.grade)+'">'+i.name+(i.grade?' '+['','Ⅰ','Ⅱ','Ⅲ'][i.grade]:'')+' ×'+i.qty+'</span>').join('');
}
$('#once').onclick=()=>loot(1);$('#ten').onclick=()=>loot(10);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),unit=(x,y)=>{let n=Math.hypot(x,y)||1;return {x:x/n,y:y/n}};
const bound=o=>{o.x=clamp(o.x,45,855);o.y=clamp(o.y,170,451);return o};
const advance=(p,d,n)=>bound({x:p.x+d.x*n,y:p.y+d.y*n});
function lineDist(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
 return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
let state,P,B,time,cast,cd,cycle,broken,marks,waves,dir,goal,follow,prev,attack,keys=new Set();
function reset(mode='ready'){
 state=mode;time=broken=cycle=attack=0;cd=3.3;marks=[];waves=[];goal=cast=null;follow=false;dir={x:1,y:0};keys.clear();
 P={x:234,y:355,hp:330,sw:0,pot:3,heal:0,dash:0,flash:0};B={x:600,y:341,hp:D.hp,shield:D.shield,refill:true,atk:1.8,flash:0};
 $('#play').textContent=mode==='play'?'หยุดพัก':'ลองสู้เอง';
 $('#status').textContent=mode==='ready'?'ตัวทดลอง Warrior Lv.10 • ตี 115 ทุก 0.75 วิ • โล่ฟื้นหนึ่งครั้งเมื่อ HP เหลือครึ่งเดียว':mode==='bot'?'บอทจะหลบพื้นที่เตือนและกลับมาตีอัตโนมัติ':'กดฟันค้างในระยะประชิด หรือแตะตัวบอสเพื่อตีต่อเนื่อง';
}
reset();
$('#play').onclick=()=>{if(state==='play'){state='pause';$('#play').textContent='เล่นต่อ'}else if(state==='pause'){state='play';$('#play').textContent='หยุดพัก'}else reset('play');canvas.focus()};
$('#auto').onclick=()=>reset('bot');$('#reset').onclick=()=>reset();
function note(o,s,col){marks.push({x:o.x,y:o.y-(o===P?112:158),s,col,t:.65})}
function damage(v){
 P.hp=Math.max(0,P.hp-v);P.flash=.17;note(P,'−'+v,'#ffbab1');
}
function heal(){if(P.pot&&P.heal<=0&&P.hp<330){let n=Math.min(110,330-P.hp);P.pot--;P.hp+=n;P.heal=10;note(P,'+'+n,'#99ffb4')}}
function dash(){if(P.dash<=0){Object.assign(P,advance(P,dir,122));P.dash=3;goal=null;follow=false}}
function action(k){if(state==='ready')reset('play');if(state!=='play')return;
 if(k==='KeyE')heal();if(k.startsWith('Shift'))dash();if(k==='Space')attack=.22;}
for(const [id,code] of [['hit','Space'],['heal','KeyE'],['dash','ShiftLeft']])$('#'+id).onclick=()=>{action(code);canvas.focus()};
window.onkeydown=e=>{if(!['KeyW','KeyA','KeyS','KeyD','KeyE','ShiftLeft','ShiftRight','Space'].includes(e.code))return;
 e.preventDefault(); if(!e.repeat)action(e.code);keys.add(e.code)};
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear();
canvas.onpointerdown=e=>{if(state==='ready')reset('play');if(state!=='play')return;canvas.focus();
 const r=canvas.getBoundingClientRect();goal=bound({x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*487/r.height});
 follow=dist(goal,{x:B.x,y:B.y-61})<94;if(follow)goal=null;else dir=unit(goal.x-P.x,goal.y-P.y);
};
function swing(){
 const v=Math.round(115*(broken>0?1+D.breakBonus:1));
 P.sw=.75;B.hp=Math.max(0,B.hp-v);B.flash=.13;note(B,''+v,'#fff1ac');
 if(B.shield>0){
  B.shield=Math.max(0,B.shield-v);
  if(!B.shield){cast=null;broken=D.breakSec;cd=2.5;waves.push({x:B.x,y:B.y,r:130,t:.52});}
 }
}
function start(){
 const sk=D.skills[cycle++%2],v=unit(P.x-B.x,P.y-B.y);
 cast={...sk,a:{x:B.x,y:B.y},b:sk.length?advance(B,v,sk.length):null,t:sk.windup,hit:false};
}
function update(dt){
 if(state!=='bot'&&state!=='play')return;
 time+=dt;for(const k of ['sw','heal','dash','flash'])P[k]-=dt;
 B.flash-=dt;attack-=dt;broken-=dt;
 for(const m of [...marks,...waves])m.t-=dt;
 marks=marks.filter(m=>m.t>0);waves=waves.filter(m=>m.t>0);
 const bot=state==='bot',near=dist(P,B),to=unit(B.x-P.x,B.y-P.y);
 let motion=null;
 if(bot&&P.hp<215)heal();
 if(bot&&cast){
  // Choose a reachable escape heading with enough clearance, including at the arena edge.
  const gap=o=>cast.b?lineDist(o,cast.a,cast.b):dist(o,cast.a);
  if(gap(P)<cast.radius+28){
   let best=-1;
   for(let n=0;n<16;n++){
    const v={x:Math.cos(n*Math.PI/8),y:Math.sin(n*Math.PI/8)},score=gap(advance(P,v,70));
    if(score>best){best=score;motion=v}
   }
  }
 }else if(bot||follow){if(near>78)motion=to}
 if(!bot){
  const x=+keys.has('KeyD')-keys.has('KeyA'),y=+keys.has('KeyS')-keys.has('KeyW');
  if(x||y){goal=null;follow=false;motion=unit(x,y)}
  else if(goal){if(dist(goal,P)<5)goal=null;else motion=unit(goal.x-P.x,goal.y-P.y)}
 }
 if(motion){dir=motion;Object.assign(P,advance(P,dir,dt*209))}
 P.walk=!!motion;
 if((bot||follow||keys.has('Space')||attack>0)&&P.sw<=0&&dist(P,B)<=108)swing();
 B.walk=false;
 if(B.hp<=0){state='win';loot(1);$('#status').textContent='ชนะใน '+time.toFixed(1)+' วิ • ดูรางวัลตัวอย่างด้านล่าง';$('#play').textContent='ลองอีกครั้ง';return}
 if(broken>0)return;
 if(B.refill&&B.hp<=D.hp*.5){B.shield=D.shield;B.refill=false;note(B,'โล่ฟื้น','#c3f1ff')}
 if(cast){
  const s=cast;s.t-=dt;
  if(s.t<=0){
   if(s.b){
    let t=clamp(-s.t/s.duration,0,1),last={x:B.x,y:B.y};
    B.x=s.a.x+(s.b.x-s.a.x)*t;B.y=s.a.y+(s.b.y-s.a.y)*t;
    if(!s.hit&&lineDist(P,last,B)<=s.radius+12){damage(s.damage);s.hit=true}
    if(t<1)return;
   }else{if(dist(P,s.a)<=s.radius+12)damage(s.damage);waves.push({...s.a,r:s.radius,t:.52})}
   cd=4.8;B.atk=1.5;cast=null;
  }
 }else{
  B.atk-=dt;cd-=dt;
  if(cd<=0&&dist(P,B)<(cycle%2?335:130))start();
  else if(dist(P,B)>83){Object.assign(B,advance(B,unit(P.x-B.x,P.y-B.y),D.moveSpeed*dt));B.walk=true}
  else if(B.atk<=0){damage(D.attack);B.atk=D.period}
 }
 if(!P.hp){state='lose';$('#play').textContent='ลองอีกครั้ง';$('#status').textContent='ลองหลบตอนขอบวงสว่าง แล้วกลับเข้าตีตอนบอสพัก'}
}
const box=(x,y,w,h,r,col)=>{c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
function text(str,x,y,size=16,col='#fff5dd',align='center'){
 c.font='bold '+size+'px Tahoma, sans-serif';c.textAlign=align;c.lineWidth=3.5;c.lineJoin="round";c.strokeStyle='#102521dc';c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y);
}
function bar(x,y,w,h,f,col){box(x-2,y-2,w+4,h+4,h/2+2,'#081e20');box(x,y,w,h,h/2,'#403936');if(f>0)box(x,y,w*f,h,h/2,col)}
function ellipse(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
function coronet(){
 c.save();c.translate(7,-98);c.rotate(-.11);
 c.lineJoin='round';c.beginPath();c.moveTo(-41,-15);c.lineTo(-21,-5);c.lineTo(-14,-22);c.lineTo(0,-10);c.lineTo(15,-23);c.lineTo(24,-6);c.lineTo(41,-15);c.lineTo(33,5);c.quadraticCurveTo(0,-3,-33,5);c.closePath();
 let g=c.createLinearGradient(0,-20,0,6);g.addColorStop(0,'#fff480');g.addColorStop(.55,'#83bd42');g.addColorStop(1,'#276433');
 c.strokeStyle='#37270f';c.lineWidth=5;c.stroke();c.fillStyle=g;c.fill();
 c.beginPath();c.moveTo(-34,4);c.quadraticCurveTo(0,-4,34,4);c.lineWidth=4;c.strokeStyle='#ffc751';c.stroke();
 ellipse(0,-2,10,12,'#4c3316');ellipse(0,-2,8,10,'#ffd65d');ellipse(0,-2,5,7,'#18c7db');ellipse(-1,-5,2,3,'white');c.restore();
}
function paint(now){
 if(bg.naturalWidth)c.drawImage(bg,597,437,609,330,0,0,900,487);
 else box(0,0,900,487,0,'#355f44');
 const fade=c.createLinearGradient(0,0,0,487);fade.addColorStop(0,'#0b211ce0');fade.addColorStop(.45,'#1230281c');fade.addColorStop(.8,'#1426141a');fade.addColorStop(1,'#0e251fd0');c.fillStyle=fade;c.fillRect(0,0,900,487);
 if(cast){
  const s=cast,t=clamp(1-s.t/s.windup,0,1);
  c.save();c.lineCap='round';c.shadowColor='#77f9ff';c.shadowBlur=17;
  if(s.b){
   c.beginPath();c.moveTo(s.a.x,s.a.y);c.lineTo(s.b.x,s.b.y);
   c.strokeStyle='#adffff38';c.lineWidth=2*s.radius;c.stroke();
   c.beginPath();c.moveTo(s.a.x,s.a.y);c.lineTo(s.a.x+t*(s.b.x-s.a.x),s.a.y+t*(s.b.y-s.a.y));c.lineWidth=2*s.radius-7;c.strokeStyle='#b6ffff61';c.stroke();c.lineWidth=3;c.strokeStyle='#caffff';c.stroke();
  }else{
   ellipse(s.a.x,s.a.y,s.radius,s.radius,'#a2fff632');
   for(let r of [s.radius,s.radius*t]){c.beginPath();c.arc(s.a.x,s.a.y,r,0,2*Math.PI);c.lineWidth=3;c.strokeStyle='#afffffab';c.stroke()}
  }
  c.restore();
 }
 for(const w of waves){c.save();c.globalAlpha=w.t*1.8;c.beginPath();c.arc(w.x,w.y,w.r*(1-w.t/.52),0,Math.PI*2);c.lineWidth=9;c.strokeStyle='#beffff';c.stroke();c.restore()}
 const drawHero=()=>{
  c.save();c.translate(P.x,P.y);
  ellipse(0,0,43,10,'#09241e99');c.scale(P.x<=B.x?1:-1,1);
  let sw=clamp((P.sw-.49)/.26,0,1),kick=Math.sin(sw*Math.PI);
  c.translate(kick*10,P.walk?-Math.abs(Math.sin(time*12))*6:0);
  c.rotate(.09*kick);if(P.flash>0)c.filter='brightness(1.7)';
  if(hero.naturalWidth)c.drawImage(hero,-50,-131,100,146);
  if(sw>0){c.beginPath();c.arc(2,-46,80,-1.3+1.7*(1-sw),1.4-1.6*sw);c.strokeStyle='#fff0a4';c.lineWidth=5;c.stroke()}
  c.restore();
 };
 const drawBoss=()=>{
  c.save();c.translate(B.x,B.y);ellipse(0,0,79,17,'#09241ea1');
  if(P.x>B.x)c.scale(-1,1);
  let jump=B.walk?Math.abs(Math.sin(time*6)):0;
  c.translate(0,-jump*21);
  let k=broken>0?-.21:cast?-.10:Math.sin(now*3)*.022+jump*.05;
  c.scale(1-k*.65,1+k);
  if(B.flash>0)c.filter='brightness(1.65)';
  if(slime.naturalWidth)c.drawImage(slime,-114,-173,208,192);
  coronet();
  for(let i=0;i<7;i++){
   let a=now*1.35+i*5;let x=Math.cos(a)*96,y=-61+Math.sin(a)*37+8*Math.sin(now*3+i);
   ellipse(x,y,3,4,'#c4ffffcb');ellipse(x-1,y-2,1,1,'#ffffff');
  }
  c.restore();
  if(broken>0)text('BREAK  '+broken.toFixed(1),B.x,B.y-137,23,'#ffdd78');
 };
 if(P.y>B.y){drawBoss();drawHero()}else{drawHero();drawBoss()}
 if(state==='ready'){
  text('Warrior  •  Lv.10',P.x,P.y-143,16);
  text('สไลม์ใบไม้  ×2',B.x,B.y-161,15,'#fff295');
  if(slime.naturalWidth)c.drawImage(slime,707,314,104,96);
  text('×1',756,418,14);
 }
 for(const m of marks)text(m.s,clamp(m.x,45,855),Math.max(115,m.y-(.65-m.t)*75),21,m.col);
 box(16,14,868,81,13,'#061e1ced');
 text('Lv.10   Warrior',35,43,17,'#ffe8b6','left');bar(36,56,196,16,P.hp/330,'#df6053');text(P.hp+' / 330',134,69,13);
 text('Lv.10   '+D.name,485,42,20,'#ffdb88');bar(273,53,425,15,B.hp/D.hp,'#db5546');text(B.hp.toLocaleString('en-US')+' / 12,500',486,66,13);
 bar(273,76,425,8,B.shield/D.shield,'#c1cbd4');
 text('ธาตุน้ำ',791,43,18,'#98efff');text('โล่ '+B.shield.toLocaleString('en-US'),791,72,15);
 if(cast){const s=cast;box(248,101,404,36,16,'#092825e8');text(s.name+'   /   '+s.hint+'   '+Math.max(0,s.t).toFixed(1)+' วิ',450,126,17,'#baf8fa')}
 const message=state==='ready'?'เทียบขนาดกับสไลม์ปกติ • เริ่มเมื่อพร้อม':state==='win'?'ปราบสำเร็จ':state==='lose'?'พ่ายแพ้':state==='pause'?'หยุดพัก':(state==='bot'?'บอทฝึกสู้':'ผู้เล่น')+'   •   '+time.toFixed(1)+' วิ';
 box(270,443,360,33,16,'#0b2523dd');text(message,450,466,16);
 $('#heal').textContent=P.heal>0?'ยา · '+Math.ceil(P.heal)+' วิ':'ยา · E ×'+P.pot;
 $('#dash').textContent=P.dash>0?'พุ่ง · '+Math.ceil(P.dash)+' วิ':'พุ่ง · Shift';
}
function frame(now){const dt=Math.min(.1,(now-(prev||now))/1000);prev=now;for(let j=0;j<4;j++)update(dt/4);paint(now/1000);requestAnimationFrame(frame)}
requestAnimationFrame(frame);
