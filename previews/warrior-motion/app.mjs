import { ReviewWorld, ACTIONS } from './sim.mjs';

const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
const world=new ReviewWorld(), params=new URLSearchParams(location.search);
let look=params.get('style')==='cool'?'cool':'warm';
let calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let shake=0, last=0, holdUntil=0, heldFrame=null, exportFrame=false, sceneScale=1, ox=0, oy=0;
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
function disableDemo(){world.demo=false;document.getElementById('demo').setAttribute('aria-pressed','false');}
function act(kind){disableDemo();world.paused=false;document.getElementById('pause').setAttribute('aria-pressed','false');world.start(kind);canvas.focus({preventScroll:true});}
document.getElementById('warm').onclick=()=>setLook('warm');document.getElementById('cool').onclick=()=>setLook('cool');setLook(look);
document.getElementById('slash').onclick=()=>act('slash');document.getElementById('skill').onclick=()=>act('skill');
document.getElementById('demo').onclick=()=>{world.demo=!world.demo;world.paused=false;document.getElementById('demo').setAttribute('aria-pressed',String(world.demo));document.getElementById('pause').setAttribute('aria-pressed','false');};
document.getElementById('pause').onclick=()=>{world.paused=!world.paused;document.getElementById('pause').setAttribute('aria-pressed',String(world.paused));};
document.getElementById('reset').onclick=()=>{world.reset();fx.length=numbers.length=particles.length=0;shake=0;ui.hp.style.width='100%';document.getElementById('demo').setAttribute('aria-pressed','true');document.getElementById('pause').setAttribute('aria-pressed','false');world.enemyActive=document.getElementById('respond').checked;};
document.getElementById('calm').checked=calm;document.getElementById('calm').onchange=e=>{calm=e.target.checked;if(calm)shake=0;};
document.getElementById('respond').onchange=e=>{world.enemyActive=e.target.checked;if(!e.target.checked&&world.enemy.phase!=='dead')world.enemy.phase='idle';};
addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','j','k',' '].includes(k))e.preventDefault();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){disableDemo();keys.add(k);}if(!e.repeat&&k==='j')act('slash');if(!e.repeat&&k==='k')act('skill');});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll('[data-move]')){const key=Number(b.dataset.move)>0?'d':'a';b.addEventListener('pointerdown',e=>{disableDemo();keys.add(key);b.setPointerCapture(e.pointerId);});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(key));}
function effects(events,now){
  for(const event of events){
    if(event.type==='swing')fx.push({type:'slash',kind:event.kind,x:event.x-80,y:event.y+85,age:0,duration:event.kind==='skill'?.40:.24});
    if(event.type==='hit'){
      fx.push({type:'impact',kind:event.kind,x:event.x,y:event.y,age:0,duration:.28});
      numbers.push({x:event.x,y:event.y-25,text:String(event.damage),age:0,duration:.72,enemy:false});
      const count=calm?4:event.kind==='skill'?17:9;
      for(let i=0;i<count;i++){const a=(i/count)*Math.PI*2;particles.push({x:event.x,y:event.y,vx:Math.cos(a)*(70+(i%3)*30),vy:Math.sin(a)*65-20,age:0,duration:.28+(i%4)*.06});}
      if(!calm)shake=Math.min(.7,shake+(event.kind==='skill'?.42:.22));
      heldFrame={sheet:'attack',index:1};holdUntil=now+(calm?0:45);ui.status.textContent=event.kind==='skill'?'ก้าวเข้าฟัน · มอนรับแรงกระแทก':'ดาบโดนเป้าหมาย';
    }
    if(event.type==='miss')ui.status.textContent='ฟันอากาศ · ขยับเข้าหามอนอีกนิด';
    if(event.type==='hero-hit'){numbers.push({x:event.x,y:event.y,text:'−8',age:0,duration:.7,enemy:true});ui.status.textContent='มอนสวนกลับ · ลองถอยหลบก่อนเข้าฟัน';}
    if(event.type==='defeat')ui.status.textContent='จัดการมอนแล้ว · เตรียมออกล่าต่อ';
  }ui.hp.style.width=world.hero.hp+'%';
}
function shadow(x,y,size=1){ctx.save();ctx.translate(x,y+2);const g=ctx.createRadialGradient(0,0,1,0,0,65*size);g.addColorStop(0,'#183e365e');g.addColorStop(1,'#163d3100');ctx.scale(1,.25);ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,65*size,0,Math.PI*2);ctx.fill();ctx.restore();}
function heroDraw(frame){const h=world.hero;shadow(h.x,h.y,.95);ctx.save();ctx.translate(h.x,h.y);const backLean=h.moving&&keys.has('a')?-.018:0;ctx.rotate(backLean);ctx.globalAlpha=h.hp===0?.5:1;ctx.drawImage(images[frame.sheet],(frame.index%2)*384,Math.floor(frame.index/2)*256,384,256,-192,-240,384,256);if(h.hurt>0&&h.hp>0){ctx.globalAlpha=Math.min(.2,h.hurt);ctx.fillStyle='#e9c891';ctx.beginPath();ctx.ellipse(0,-112,38,62,0,0,Math.PI*2);ctx.fill();}ctx.restore();}
function enemyDraw(){const e=world.enemy;shadow(e.x,e.y,.72);ctx.save();ctx.translate(e.x,e.y);let sx=1,sy=1,dy=0;if(e.phase==='dead'){const t=1-e.timer/1.8;ctx.globalAlpha=Math.max(0,1-t*2.5);sx=1+t*.25;sy=1-t*.65;}else if(e.hurt>0){const p=Math.sin((.26-e.hurt)/.26*Math.PI);sx=1+.18*p;sy=1-.21*p;}else if(e.phase==='tell'){sx=1.12;sy=.82;dy=3;}else if(e.phase==='bump'){sx=.89;sy=1.12;ctx.translate(-Math.sin((.32-e.timer)/.32*Math.PI)*18,0);}else{const p=Math.sin(world.time*3);sx=1+p*.025;sy=1-p*.03;dy=-Math.max(0,p)*3;}ctx.translate(0,dy);ctx.scale(sx,sy);ctx.drawImage(images.slime,0,0,256,256,-77,-142,154,154);ctx.restore();
  if(e.phase!=='dead'){
    if(e.phase==='tell'){ctx.strokeStyle='#c98e6ba6';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();ctx.ellipse(e.x,e.y,67,22,0,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);}
    ctx.fillStyle='#193f40c9';ctx.beginPath();ctx.roundRect(e.x-44,e.y-132,88,6,3);ctx.fill();ctx.fillStyle=e.hurt>0?'#f1d491':'#bfd99a';ctx.beginPath();ctx.roundRect(e.x-43,e.y-131,86*e.hp/e.maxHp,4,2);ctx.fill();ctx.font='12px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.fillStyle='#eaf3df';ctx.shadowColor='#203d35';ctx.shadowBlur=4;ctx.fillText('สไลม์ทุ่งหญ้า',e.x,e.y-144);ctx.shadowBlur=0;
  }
}
function drawFx(){const p=palettes[look];for(const e of fx){let t=e.age/e.duration;ctx.save();ctx.translate(e.x,e.y);ctx.globalAlpha=Math.max(0,Math.sin(Math.PI*Math.min(1,t*1.25)))*(calm?.65:1);
    if(e.type==='slash'){
      const powerful=e.kind==='skill',s=powerful?1.08:.81;ctx.scale(s,s);const reach=powerful?188:155;
      if(powerful){const g=ctx.createRadialGradient(105,-72,1,105,-72,110);g.addColorStop(0,p.edge+'45');g.addColorStop(1,p.edge+'00');ctx.fillStyle=g;ctx.fillRect(0,-185,235,200);}
      ctx.lineJoin='round';ctx.fillStyle=p.edge;ctx.shadowColor=p.edge;ctx.shadowBlur=powerful&&!calm?18:6;
      ctx.beginPath();ctx.moveTo(12,-181);ctx.bezierCurveTo(reach+22,-153,reach+47,-53,reach-37,7);ctx.bezierCurveTo(reach+7,-54,reach-14,-121,12,-181);ctx.fill();
      ctx.fillStyle=p.core;ctx.shadowBlur=4;ctx.beginPath();ctx.moveTo(27,-169);ctx.bezierCurveTo(reach+10,-138,reach+26,-58,reach-28,-5);ctx.bezierCurveTo(reach-1,-69,reach-20,-122,27,-169);ctx.fill();
      if(powerful){ctx.shadowBlur=0;ctx.strokeStyle=p.echo;ctx.lineWidth=2;ctx.globalAlpha*=.65;for(let j=0;j<2;j++){ctx.beginPath();ctx.moveTo(41+j*8,-185-j*10);ctx.quadraticCurveTo(reach+73+j*8,-95,reach-9+j*10,14);ctx.stroke();}}
    }else{
      ctx.strokeStyle=p.core;ctx.lineWidth=2;for(let i=0;i<7;i++){const a=i*Math.PI*2/7;ctx.beginPath();ctx.moveTo(Math.cos(a)*(4+t*5),Math.sin(a)*(4+t*5));ctx.lineTo(Math.cos(a)*(11+t*23),Math.sin(a)*(11+t*23));ctx.stroke();}
    }ctx.restore();}
  for(const e of particles){const t=e.age/e.duration;ctx.globalAlpha=(1-t)*.9;ctx.strokeStyle=p.spark;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x+e.vx*e.age,e.y+e.vy*e.age+110*e.age**2);ctx.lineTo(e.x+e.vx*(e.age-.03),e.y+e.vy*(e.age-.03)+110*e.age**2);ctx.stroke();}ctx.globalAlpha=1;
  ctx.textAlign='center';for(const e of numbers){const t=e.age/e.duration;ctx.globalAlpha=1-t;ctx.font=`650 ${e.enemy?18:24}px "Segoe UI",sans-serif`;ctx.strokeStyle='#29403ce6';ctx.lineWidth=3;ctx.strokeText(e.text,e.x,e.y-42*(1-(1-t)**3));ctx.fillStyle=e.enemy?'#f0c5b2':p.core;ctx.fillText(e.text,e.x,e.y-42*(1-(1-t)**3));}ctx.globalAlpha=1;
}
function render(now){const d=Math.min(devicePixelRatio||1,2);ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);ctx.drawImage(bg,0,0,innerWidth,innerHeight);ctx.save();const tremor=calm?0:shake*shake;ctx.translate(ox+Math.sin(now*.047)*6*tremor,oy+Math.sin(now*.061)*4*tremor);ctx.scale(sceneScale,sceneScale);const frame=now<holdUntil?heldFrame:world.frame();if(world.hero.y<=world.enemy.y){heroDraw(frame);enemyDraw();}else{enemyDraw();heroDraw(frame);}drawFx();ctx.restore();if(exportFrame){ctx.fillStyle='#163a37cf';ctx.fillRect(22,22,340,64);ctx.fillStyle='#f6f1d8';ctx.font='600 22px "Leelawadee UI",sans-serif';ctx.fillText('WARRIOR / '+(look==='warm'?'คมเหล็ก · ทองอุ่น':'อัศวิน · ฟ้าเงิน'),40,61);}}
let accumulator=0;
function tick(now){const elapsed=Math.min(.05,(now-last)/1000||0);last=now;if(!world.paused){accumulator+=elapsed;while(accumulator>=1/60){world.step(1/60,{x:(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),y:(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)});accumulator-=1/60;}effects(world.drain(),now);for(const list of [fx,numbers,particles])for(let i=list.length-1;i>=0;i--){list[i].age+=elapsed;if(list[i].age>=list[i].duration)list.splice(i,1);}}shake=Math.max(0,shake-elapsed*1.8);ui.cd.style.width=(world.hero.skillCooldown/ACTIONS.skill.cooldown*100)+'%';render(now);requestAnimationFrame(tick);}
document.getElementById('capture').onclick=()=>{exportFrame=true;render(performance.now());const data=canvas.toDataURL('image/png');exportFrame=false;document.getElementById('capture-img').src=data;const a=document.getElementById('capture-link');a.download=`warrior-${look}-preview.png`;a.href=data;document.getElementById('capture-dialog').showModal();};
document.getElementById('capture-close').onclick=()=>document.getElementById('capture-dialog').close();
async function launch(){for(const name of ['walk','attack','slime']){images[name]=new Image();images[name].src=EMBEDDED_ASSETS[name];await images[name].decode();}if(params.has('fixture')){world.fixture(params.get('fixture'));effects(world.drain(),0);for(const e of fx)e.age=.095;for(const e of particles)e.age=.055;for(const e of numbers)e.age=.03;document.getElementById('demo').setAttribute('aria-pressed','false');document.getElementById('pause').setAttribute('aria-pressed','true');ui.status.textContent='พักที่จังหวะปะทะ · สลับโทนสีเพื่อเทียบภาพ';}document.getElementById('loading').classList.add('hide');requestAnimationFrame(tick);}
launch().catch(error=>{document.getElementById('loading').textContent='เปิดภาพไม่สำเร็จ กรุณาเปิดไฟล์ตัวอย่างอีกครั้ง';console.error(error);});
