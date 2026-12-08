import { ReviewWorld, ACTIONS } from './sim.mjs';

const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const world=new ReviewWorld(), params=new URLSearchParams(location.search);
let look=params.get('style')==='cool'?'cool':'warm';
let calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let shake=0, last=0, exportFrame=false, sceneScale=1, ox=0, oy=0;
const keys=new Set(), fx=[], numbers=[], particles=[], images={};
const palettes={warm:{core:'#fff8db',edge:'#e8bd67',echo:'#b4cfce',spark:'#edcb82'},cool:{core:'#effbff',edge:'#7fbce7',echo:'#99d6ec',spark:'#d5ecff'}};
const ui={status:document.getElementById('status'),hp:document.getElementById('hero-hp'),cd:document.getElementById('cooldown')};
let bg=document.createElement('canvas'); bg.width=1280;bg.height=780;
const bgx=bg.getContext('2d');
function random(seed){let n=seed;return()=>{n=(n*1664525+1013904223)>>>0;return n/4294967296;};}
function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function makeBackground(){
  const c=bgx,r=random(7341),sky=c.createLinearGradient(0,0,0,780);
  sky.addColorStop(0,'#183a40');sky.addColorStop(.28,'#4c7770');sky.addColorStop(.58,'#8fa77b');sky.addColorStop(1,'#69866b');c.fillStyle=sky;c.fillRect(0,0,1280,780);
  for(let layer=0;layer<3;layer++){
    c.globalAlpha=.3+layer*.15;
    for(let i=0;i<26;i++){
      const x=i*65-110+r()*45,y=120+layer*42+r()*60;
      c.fillStyle=['#30534f','#31574e','#3f6555'][layer];c.fillRect(x+18,y-140,18,220);
      ellipse(c,x+18,y-38,73,95,c.fillStyle);ellipse(c,x-18,y+9,65,65,c.fillStyle);
    }
  }c.globalAlpha=1;
  const sun=c.createRadialGradient(730,120,5,730,120,430);sun.addColorStop(0,'#e5e3af66');sun.addColorStop(1,'#d8e8a900');c.fillStyle=sun;c.fillRect(0,0,1280,500);
  const ground=c.createLinearGradient(0,260,0,780);ground.addColorStop(0,'#8ca780');ground.addColorStop(1,'#688c63');c.fillStyle=ground;c.fillRect(0,285,1280,495);
  c.lineCap='round';c.strokeStyle='#9ca87c';c.lineWidth=166;c.beginPath();c.moveTo(-80,614);c.bezierCurveTo(330,545,440,400,795,453);c.bezierCurveTo(995,478,1080,588,1380,502);c.stroke();
  c.strokeStyle='#b4b18a';c.lineWidth=118;c.stroke();
  for(let i=0;i<1600;i++){
    const x=r()*1280,y=300+r()*490; c.globalAlpha=.15+r()*.19;
    c.strokeStyle=r()>.5?'#c7ce99':'#476d55';c.lineWidth=1+r()*2;c.beginPath();c.moveTo(x,y);c.lineTo(x-3+r()*6,y-3-r()*7);c.stroke();
  }c.globalAlpha=1;
  function bush(x,y,s){for(let i=0;i<15;i++){ellipse(c,x+(r()-.5)*80*s,y+(r()-.5)*35*s,(15+r()*19)*s,(12+r()*12)*s,['#2d5745','#406b4c','#527b54','#76965e'][i%4]);}}
  function rock(x,y,s){ellipse(c,x,y+8*s,50*s,14*s,'#34564c55');c.fillStyle='#637c73';c.beginPath();c.moveTo(x-39*s,y+8*s);c.lineTo(x-26*s,y-24*s);c.lineTo(x+9*s,y-34*s);c.lineTo(x+35*s,y-5*s);c.lineTo(x+29*s,y+16*s);c.closePath();c.fill();c.fillStyle='#82968a';c.beginPath();c.moveTo(x-26*s,y-24*s);c.lineTo(x+9*s,y-34*s);c.lineTo(x+2*s,y-8*s);c.lineTo(x-39*s,y+8*s);c.fill();bush(x+22*s,y+9*s,.4*s);}
  for(const [x,y,s] of [[35,400,1.5],[1200,340,1.2],[120,730,1.6],[1130,715,1.3],[40,640,.9],[1030,324,.7]])bush(x,y,s);
  rock(149,344,.8);rock(1090,600,.8);rock(81,652,.65);rock(1247,465,.65);
  for(let i=0;i<55;i++){const x=r()*1280,y=340+r()*410;if(x>260&&x<1010&&y>360&&y<590)continue;ellipse(c,x,y,2,2,['#eadfb5','#bfcf9c','#bdcce4'][i%3]);}
  const vignette=c.createRadialGradient(650,470,200,640,400,800);vignette.addColorStop(0,'#173f3000');vignette.addColorStop(1,'#102e39ab');c.fillStyle=vignette;c.fillRect(0,0,1280,780);
}
makeBackground();
function resize(){const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*d);canvas.height=Math.round(innerHeight*d);sceneScale=Math.min(innerWidth/1280,innerHeight/780);ox=(innerWidth-1280*sceneScale)/2;oy=(innerHeight-780*sceneScale)/2+Math.min(35,innerHeight*.025);}
addEventListener('resize',resize);resize();
function setLook(value){look=value;for(const name of ['warm','cool'])document.getElementById(name).setAttribute('aria-pressed',String(name===value));}
function disableDemo(){world.demo=false;world.paused=false;document.getElementById('pause').setAttribute('aria-pressed','false');document.getElementById('demo').setAttribute('aria-pressed','false');}
function act(kind){disableDemo();world.paused=false;document.getElementById('pause').setAttribute('aria-pressed','false');world.start(kind);canvas.focus({preventScroll:true});}
document.getElementById('warm').onclick=()=>setLook('warm');document.getElementById('cool').onclick=()=>setLook('cool');setLook(look);
document.getElementById('slash').onclick=()=>act('slash');document.getElementById('skill').onclick=()=>act('skill');
document.getElementById('demo').onclick=()=>{world.demo=!world.demo;if(world.demo&&world.patrol)world.target=world.hero.x<640?850:430;world.paused=false;document.getElementById('demo').setAttribute('aria-pressed',String(world.demo));document.getElementById('pause').setAttribute('aria-pressed','false');};
document.getElementById('pause').onclick=()=>{world.paused=!world.paused;document.getElementById('pause').setAttribute('aria-pressed',String(world.paused));};
function restart(walk){keys.clear();if(walk)world.walkReview();else world.reset();ui.status.textContent="ยืนพัก";fx.length=numbers.length=particles.length=0;shake=0;ui.hp.style.width='100%';document.getElementById('demo').setAttribute('aria-pressed','true');document.getElementById('pause').setAttribute('aria-pressed','false');world.enemyActive=document.getElementById('respond').checked;};
document.getElementById('reset').onclick=()=>restart(true);document.getElementById('fight').onclick=()=>restart(false);restart(true);
document.getElementById('calm').checked=calm;document.getElementById('calm').onchange=e=>{calm=e.target.checked;if(calm)shake=0;};
document.getElementById('respond').onchange=e=>{world.enemyActive=e.target.checked;if(!e.target.checked&&world.enemy.phase!=='dead')world.enemy.phase='idle';};
addEventListener('keydown',e=>{if(e.target.matches('textarea,input[type=text]'))return;const k=e.key.toLowerCase();if(['a','d','arrowleft','arrowright','j','k',' '].includes(k))e.preventDefault();if(['a','d','arrowleft','arrowright'].includes(k)){disableDemo();keys.add(k);}if(!e.repeat&&k==='j')act('slash');if(!e.repeat&&k==='k')act('skill');});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-move]')){const key=Number(b.dataset.move)>0?'d':'a';b.addEventListener('pointerdown',e=>{disableDemo();keys.add(key);b.setPointerCapture(e.pointerId);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(key));}
let audio;
const sound=document.getElementById('sound');
sound.onchange=async()=>{if(sound.checked){audio??=new AudioContext();await audio.resume();}};
function cue(hit,i){
 if(!audio||!sound.checked)return;
 const t=audio.currentTime,d=hit?(i===2?.21:.115):.095;
 const gain=audio.createGain(),filter=audio.createBiquadFilter(),noise=audio.createBufferSource();
 const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*d),audio.sampleRate);
 const samples=buf.getChannelData(0);
 for(let k=0;k<samples.length;k++)samples[k]=Math.random()*2-1;
 noise.buffer=buf;filter.type='bandpass';filter.frequency.setValueAtTime(hit?1900:750,t);
 filter.frequency.exponentialRampToValueAtTime(hit?330:3600,t+d);
 gain.gain.setValueAtTime(hit?.32:.001,t);gain.gain.linearRampToValueAtTime(hit?.23:.11,t+.02);gain.gain.exponentialRampToValueAtTime(.001,t+d);
 noise.connect(filter).connect(gain).connect(audio.destination);noise.start(t);
 if(hit){const o=audio.createOscillator(),g=audio.createGain();o.frequency.setValueAtTime([175,220,120][i],t);o.frequency.exponentialRampToValueAtTime(48,t+d);g.gain.setValueAtTime(.28,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d);}
}
function effects(events){
 for(const e of events){
   const i=e.beat,heavy=i===2;
   if(e.type==='swing'){cue(false,i);fx.push({...e,type:'slash',age:0,duration:heavy?.24:.16});}
   if(e.type==='hit'){
     cue(true,i);fx.push({...e,type:'impact',age:0,duration:heavy?.24:.17});
     numbers.push({x:e.x+e.dir*(35+13*i),y:e.y-50-14*i,text:String(e.damage),age:0,duration:.54});
     const count=calm?4:heavy?26:14;
     for(let k=0;k<count;k++){
       const a=[-.12,-.76,.36][i]+Math.sin(k*43)*1.05,v=(165+k%6*51)*(heavy?1.35:1);
       particles.push({x:e.x,y:e.y,vx:e.dir*Math.cos(a)*v,vy:Math.sin(a)*v-60,age:0,duration:.18+k%5*.045});
     }
     if(!calm)shake=heavy?1:.58;
     ui.status.textContent=['① ฟันขวาง','② ตวัดขึ้น','③ ฟันลงปิดชุด'][i];
   }
   if(e.type==='miss')ui.status.textContent='ไม่โดน · ลองขยับเข้าใกล้';
   if(e.type==='recover')ui.status.textContent='กลับมายืนพัก';
   if(e.type==='hero-hit')numbers.push({x:e.x,y:e.y,text:'−8',age:0,duration:.55,enemy:true});
   if(e.type==='defeat')ui.status.textContent='จบชุด · สไลม์พ่ายแพ้';
 }
 ui.hp.style.width=world.hero.hp+'%';
}
function trails(){
 const p=palettes[look];
 for(const e of fx){
   const t=e.age/e.duration,i=e.beat;
   ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.dir,1);ctx.globalAlpha=(1-t)**1.35*(calm?.65:1);
   ctx.shadowColor=p.edge;ctx.shadowBlur=calm?0:12;
   if(e.type==='slash'){
     // Each tapered trail follows its own quadratic curve through the contact area.
     const r=e.reach,points=[[-25,-78,r+9,-102,r+47,-74],[20,-5,r+51,-47,r+14,-176],[-22,-237,r+65,-156,r+18,3]][i];
     const [x,y,cx,cy,ex,ey]=points;
     const point=u=>[(1-u)**2*x+2*(1-u)*u*cx+u*u*ex,(1-u)**2*y+2*(1-u)*u*cy+u*u*ey];
     for(const [width,color] of [[1,p.edge],[.52,p.core],[.18,'white']]){
       ctx.strokeStyle=color;ctx.lineCap='round';
       const end=Math.min(1,.98+2*t);
       for(let k=0;k<56;k++){
         const a=t+(end-t)*k/56,b=t+(end-t)*(k+1)/56;
         ctx.lineWidth=.35+[13,15,23][i]*width*Math.sin(Math.PI*k/56)*(1-t);
         ctx.beginPath();ctx.moveTo(...point(a));ctx.lineTo(...point(b));ctx.stroke();
       }
       ctx.shadowBlur=0;
     }
   }else{
     ctx.rotate([.1,-.62,.74][i]);const size=(i===2?57:36)*(1+t*.45);
     for(const [scale,color] of [[1,p.edge],[.64,p.core],[.36,'white']]){
       ctx.fillStyle=color;ctx.beginPath();
       for(let k=0;k<16;k++){const a=k*Math.PI/8,r=size*scale*(k%2?.17:k%4?.49:1);ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}
       ctx.closePath();ctx.fill();
     }
   }
   ctx.restore();
 }
}
function shadow(x,y,size=1){ctx.save();ctx.translate(x,y-3);const g=ctx.createRadialGradient(0,0,1,0,0,65*size);g.addColorStop(0,'#183e365e');g.addColorStop(1,'#163d3100');ctx.scale(1,.25);ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,65*size,0,Math.PI*2);ctx.fill();ctx.restore();}
// Coordinates measured on the two original 1254px sheets. The root is on the ground.
const parts={
 head:[22,6,397,375],blink:[420,6,392,375],coat:[880,8,338,404],
 arm:[57,416,308,422],shield:[446,432,334,390]
};
const poses=[
 [12,9,366,381,191,386],[440,10,399,379,588,379],[862,10,328,377,998,376],
 [73,449,284,366,184,804],[450,420,369,393,579,802],[900,391,282,420,1031,804],
 [22,837,354,406,214,1233],[420,860,402,381,559,1222],[915,817,253,424,1040,1233],
 [70,10,350,499,247,498,.46],[550,10,405,500,729,494,.46],
 [32,547,473,464,218,998,.46],[581,513,345,490,738,991,.46],
 [27,1030,480,491,204,1505,.46],[540,1040,393,475,736,1503,.46]
];
function part(name,x,y,w,h,angle=0,px=.5,py=.5){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 ctx.drawImage(images.rig,...parts[name],-px*w,-py*h,w,h);ctx.restore();
}
// A single continuous drawing from trouser to sole. Bend above the ankle
// along a smooth knee curve in boot space. No separately rotating knee caps.
const limb=document.createElement('canvas');limb.width=720;limb.height=460;
const lc=limb.getContext('2d');
const smooth=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
function contactShadow(x,y,strength){
 ctx.save();ctx.translate(x,y);ctx.scale(1,.19);
 const g=ctx.createRadialGradient(0,0,1,0,0,26);
 g.addColorStop(0,'rgba(25,35,32,'+.52*strength+')');g.addColorStop(1,'rgba(25,35,32,0)');
 ellipse(ctx,0,0,26,26,g);ctx.restore();
}
function foot(near,phase,m,bob){
 const side=near?-1:1, swing=phase>.55,u=(phase-.55)/.45;
 // 55% stance, including a brief double support. Move the planted foot
 // opposite the root at exactly one world unit per unit of travel.
 const stride=swing?-33+66*smooth(u):33-120*phase;
 const lift=swing?14*Math.sin(Math.PI*u)**1.4:0;
 const roll=swing?.43*(1-smooth(u/.64))-.19*smooth((u-.51)/.44):
    -.19*(1-smooth(phase/.11))+.43*smooth((phase-.40)/.15);
 const angle=roll*m, c=Math.cos(angle),s=Math.sin(angle);
 const pivot=angle>0?20:-10;
 const ground=near?0:-3;
 const x=side*(20-17*m)+stride*m+pivot*(1-c)+13*s;
 const y=ground-13-lift*m-pivot*s+13*(1-c);
 const hipX=side*(19-13*m),hipY=-67+bob;
 const reach=Math.hypot(x-hipX,y-hipY);
 const bend=4+Math.max(0,54-reach)*.32+lift*m*.23;
 const kneeX=(hipX+x)*.5+bend,kneeY=(hipY+y)*.5-2;
 const local=(a,b)=>[(a-x)*c+(b-y)*s,(b-y)*c-(a-x)*s];
 const [hx,hy]=local(hipX,hipY),[kx,ky]=local(kneeX,kneeY);
 // The ankle is at source (1020,310). Keep the whole shoe rigid.
 const scale=.224, density=4, origin=355,base=368;
 const top=Math.round(base+hy*density-10*density);
 lc.clearRect(0,0,720,460);
 for(let row=top;row<base;row++){
   const z=(row-base)/density;
   const lower=z>=ky;
   const u=lower?z/ky:(z-ky)/(hy-ky);
   const offset=lower?kx*u:kx+(hx-kx)*u;
   const radius=6,dist=z-ky;
   const round=Math.abs(dist)<radius?((radius-Math.abs(dist))**2/(4*radius))*(kx/ky-(hx-kx)/(hy-ky)):0;
   const src=39+271*(row-top)/(base-top);
   lc.drawImage(images.legs,950,src,182,271/(base-top),origin+(offset+round-70*scale)*density,row,182*scale*density,1);
 }
 lc.drawImage(images.legs,950,310,182,64,origin-70*scale*density,base,182*scale*density,64*scale*density);
 contactShadow(x+5+pivot*Math.abs(angle),ground,1-lift*m/16);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 if(!near)ctx.filter='brightness(84%)';
 ctx.drawImage(limb,-origin/density,-base/density,720/density,460/density);ctx.restore();
}
function lowerBody(h,bob){
 if(h.blend<.03){
   // One intact two-foot stance, with the near toe turned out.
   contactShadow(-25,0,1);contactShadow(23,-3,1);
   ctx.drawImage(images.legs,850,870,362,330,-43,-74,86,76);
 }else{
   foot(false,(h.walk+.5)%1,h.blend,bob);
   foot(true,h.walk,h.blend,bob);
 }
}

function heroDraw(frame){
 const h=world.hero;shadow(h.x,h.y,1.16);ctx.save();ctx.translate(h.x,h.y);ctx.scale(h.dir,1);
 if(frame.sheet==='attack'){
   const [x,y,w,hg,px,py,s=.555]=poses[frame.index];
   ctx.drawImage(frame.index>=9?images.between:images.combo,x,y,w,hg,(x-px)*s,(y-py)*s,w*s,hg*s);
 }else{
   const m=h.blend,t=world.time,f=h.walk*Math.PI*2;
   const breath=Math.sin(t*2.55),swing=Math.cos(f)*m;
   const bob=m*(1+2.65*Math.sin(2*f+.18)),chest=bob-1.55*breath*(1-m);
   lowerBody(h,bob);
   ctx.translate(2*m+1.3*swing,chest);
   part('shield',25,-103,69,78,-.05+.12*swing,.15,.32);
   part('coat',0,-95,84,84,.025*swing);
   part('arm',-27,-118,65,87,-.08+.29*swing+.025*Math.sin(t*2.55-.6),.37,.13);
   part(t%3.36>1.07&&t%3.36<1.185?'blink':'head',-3,-129+.55*Math.sin(t*2.55-.5),113,103,.028*m+.014*breath,.5,.96);
 }
 ctx.restore();
}
function enemyDraw(){if(world.patrol)return;const e=world.enemy;shadow(e.x,e.y,.72);ctx.save();ctx.translate(e.x,e.y);let sx=1,sy=1,dy=0;if(e.phase==='dead'){const t=1-e.timer/1.8;ctx.globalAlpha=Math.max(0,1-t*2.5);sx=1+t*.25;sy=1-t*.65;}else if(e.hurt>0){const p=Math.sin((.26-e.hurt)/.26*Math.PI);sx=1+.18*p;sy=1-.21*p;}else if(e.phase==='tell'){sx=1.12;sy=.82;dy=3;}else if(e.phase==='bump'){sx=.89;sy=1.12;ctx.translate(Math.sign(world.hero.x-e.x)*Math.sin((.32-e.timer)/.32*Math.PI)*18,0);}else{const p=Math.sin(world.time*3);sx=1+p*.025;sy=1-p*.03;dy=-Math.max(0,p)*3;}if(e.hurt>0){
    const age=.26-e.hurt,k=Math.sin(Math.PI*age/.26);
    ctx.rotate(e.dir*k*(e.beat===2?.23:.09));dy-=k*[3,15,9][e.beat];
    if(age<.024)ctx.filter=calm?'brightness(1.4)':'brightness(0) invert(1)';
  }
  ctx.translate(0,dy);ctx.scale(world.hero.x>e.x?-sx:sx,sy);ctx.drawImage(images.slime,0,0,256,256,-77,-142,154,154);ctx.restore();
  if(e.phase!=='dead'){
    if(e.phase==='tell'){ctx.strokeStyle='#c98e6ba6';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.ellipse(e.x,e.y,67,22,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
    ctx.fillStyle='#193f40c9';ctx.beginPath();ctx.roundRect(e.x-44,e.y-159,88,6,3);ctx.fill();ctx.fillStyle=e.hurt>0?'#f1d491':'#bfd99a';ctx.beginPath();ctx.roundRect(e.x-43,e.y-158,86*e.hp/e.maxHp,4,2);ctx.fill();ctx.font='12px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.fillStyle='#eaf3df';ctx.shadowColor='#203d35';ctx.shadowBlur=4;ctx.fillText('สไลม์ทุ่งหญ้า',e.x,e.y-171);ctx.shadowBlur=0;
  }
}
function drawFx(){const p=palettes[look];trails();
  for(const e of particles){const t=e.age/e.duration;ctx.globalAlpha=(1-t)*.9;ctx.strokeStyle=p.spark;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x+e.vx*e.age,e.y+e.vy*e.age+110*e.age**2);ctx.lineTo(e.x+e.vx*(e.age-.03),e.y+e.vy*(e.age-.03)+110*e.age**2);ctx.stroke();}ctx.globalAlpha=1;
  ctx.textAlign='center';for(const e of numbers){const t=e.age/e.duration;ctx.globalAlpha=1-t;ctx.font=`650 ${e.enemy?18:24}px "Segoe UI",sans-serif`;ctx.strokeStyle='#29403ce6';ctx.lineWidth=3;ctx.strokeText(e.text,e.x,e.y-42*(1-(1-t)**3));ctx.fillStyle=e.enemy?'#f0c5b2':p.core;ctx.fillText(e.text,e.x,e.y-42*(1-(1-t)**3));}ctx.globalAlpha=1;
}
function render(now){const d=Math.min(devicePixelRatio||1,2);ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);ctx.drawImage(bg,0,0,innerWidth,innerHeight);ctx.save();const tremor=calm?0:shake*shake;ctx.translate(ox+Math.sin(world.time*47)*6*tremor,oy+Math.sin(world.time*61)*4*tremor);ctx.scale(sceneScale,sceneScale);const frame=world.frame();if(world.hero.y<world.enemy.y){heroDraw(frame);enemyDraw();}else{enemyDraw();heroDraw(frame);}drawFx();ctx.restore();if(world.demo&&world.fade>0){ctx.fillStyle='rgba(19,49,43,'+world.fade+')';ctx.fillRect(0,0,innerWidth,innerHeight);}if(exportFrame){ctx.fillStyle='#163a37cf';ctx.fillRect(22,22,340,64);ctx.fillStyle='#f6f1d8';ctx.font='600 22px "Leelawadee UI",sans-serif';ctx.fillText('WARRIOR / '+(look==='warm'?'คมเหล็ก · ทองอุ่น':'อัศวิน · ฟ้าเงิน'),40,61);}}
let accumulator=0;
function tick(now){const elapsed=Math.min(.05,(now-last)/1000||0);last=now;if(!world.paused){const delta=elapsed*Number(document.getElementById("speed").value);accumulator+=delta;while(accumulator>=1/60){world.step(1/60,{x:(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)});accumulator-=1/60;}effects(world.drain(),now);for(const list of [fx,numbers,particles])for(let i=list.length-1;i>=0;i--){list[i].age+=delta;if(list[i].age>=list[i].duration)list.splice(i,1);}shake=Math.max(0,shake-delta*4.5);if(world.patrol||world.hero.moving)ui.status.textContent=world.hero.moving?(world.hero.dir>0?'เดินไปขวา':'เดินไปซ้าย'):'ยืนพัก';}ui.cd.style.width=(world.hero.skillCooldown/ACTIONS.skill.cooldown*100)+'%';render(now);requestAnimationFrame(tick);}
document.getElementById('capture').onclick=()=>{exportFrame=true;render(performance.now());const data=canvas.toDataURL('image/png');exportFrame=false;document.getElementById('capture-img').src=data;const a=document.getElementById('capture-link');a.download=`warrior-${look}-preview.png`;a.href=data;document.getElementById('capture-dialog').showModal();};
document.getElementById('capture-close').onclick=()=>document.getElementById('capture-dialog').close();
async function launch(){for(const name of ['rig','combo','between','slime','legs']){images[name]=new Image();images[name].src=EMBEDDED_ASSETS[name];await images[name].decode();}if(params.has('fixture')){world.fixture(params.get('fixture'));effects(world.drain(),0);for(const e of fx)e.age=.032;for(const e of particles)e.age=.055;for(const e of numbers)e.age=.03;document.getElementById('demo').setAttribute('aria-pressed','false');document.getElementById('pause').setAttribute('aria-pressed','true');ui.status.textContent='พักภาพเพื่อตรวจท่า';}document.getElementById('loading').classList.add('hide');requestAnimationFrame(tick);}
launch().catch(error=>{document.getElementById('loading').textContent='เปิดภาพไม่สำเร็จ กรุณาเปิดไฟล์ตัวอย่างอีกครั้ง';console.error(error);});
