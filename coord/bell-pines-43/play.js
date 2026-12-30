import {dress} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs';
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {solve} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs';
import {locomotion,scale} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
const $=s=>document.querySelector(s), screen=$('canvas'), {spots}=pack,pi=Math.PI;
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
async function load(src){let im=new Image();im.src=src;await im.decode();return im}
const clamp=n=>Math.max(0,Math.min(1,n)),ease=v=>(v=clamp(v),v*v*(3-2*v));
const art={},scenes=[],mobs=[];
const frame=[
 [8,20,504,484,254,475],[469,9,1020,499,735,491],[1026,19,1535,485,1273,477],
 [5,531,472,970,242,962],[480,484,976,980,728,975],[977,508,1535,997,1258,984]
];
// Joint masks are in source-sheet coordinates. The atlas is never rewritten.
const joints=[
 ['M0 140H165L153 322L193 359L255 376L287 435L267 488H0Z',236,416],
 ['M668 265L745 170L755 0H1024V327L793 343L744 328L680 286Z',725,294],
 ['M1408 248L1444 251L1536 285V496H1268L1288 413L1385 338L1415 317Z',1420,312],
 ['M251 837L278 755L320 748L338 786L377 847L367 971H266L284 878Z',304,793],
 ['M461 747L525 765L598 751L652 761L677 775L680 811L653 853L597 870L537 869L466 889Z',658,814],
 ['M1190 845L1266 786L1366 823L1295 884L1289 1000H1080L1090 924L1165 872Z',1295,827]
];
function atlas(sheet,i){
 const [x,y,r,b,ox,oy]=frame[i],w=r-x,h=b-y;
 const tile=cv(w,h),c=tile.getContext('2d');c.drawImage(sheet,-x,-y);
 const pix=c.getImageData(0,0,w,h),d=pix.data,queue=[],seen=new Uint8Array(w*h);
 function flood(n){
  if(seen[n])return;seen[n]=1;
  let p=n*4,R=d[p],G=d[p+1],B=d[p+2];
  if(R>224&&G>208&&B>178||R>167&&G>125&&B>97&&R-G>14&&R-G<65&&G-B<44&&(n/w+y>oy-67||i===5&&n/w+y>907))queue.push(n)
 }
 for(let p=0;p<w*h;p++)if(p%w===0||p%w===w-1||p<w||p>=w*(h-1))flood(p);
 if(i===5)flood((904-y)*w+1360-x);
 for(let k=0;k<queue.length;k++){
  const p=queue[k];d[p*4+3]=0;
  if(p%w)flood(p-1);if(p%w<w-1)flood(p+1);if(p>=w)flood(p-w);if(p<w*(h-1))flood(p+w)
 }
 // Keep the creature's contours, including light interiors. Remove neighbours.
 for(let p=0;p<w*h;p++){
  let u=p%w+x,v=Math.floor(p/w)+y;
  if((i===1&&u<528&&v<335)||(i===5&&u<1001&&v<810&&v>690&&u<990))d[4*p+3]=0;
  if((i===4&&u>744&&u<783&&v>510&&v<544&&d[4*p]>230&&d[4*p+1]>216&&d[4*p+2]>184))d[4*p+3]=0;
 }
 // Clear the negative spaces inside the silhouette and feather the keyed edge.
 for(let p=0;p<w*h;p++){
  const u=p%w+x,v=Math.floor(p/w)+y,q=p*4;
  if(i===0&&u>455&&v>360&&v<443)d[q+3]=0;
  if(i===3&&u>286&&u<428&&v>823&&d[q]>228&&d[q+1]>212&&d[q+2]>185)d[q+3]=0;
 }
 let alpha=d.slice();
 for(let p=w+1;p<w*h-w-1;p++){
  const q=p*4;if(!d[q+3])continue;
  let count=0;
  for(const b of [-1,1,w,-w,w+1,w-1,1-w,-1-w])if(!alpha[q+b*4+3])count++;
  if(count>0)d[q+3]=Math.max(0,255-count*48-(d[q]>147?106:0));
 }
 c.putImageData(pix,0,0);
 const [path,jx,jy]=joints[i],mask=new Path2D(path);
 function split(front){
  const piece=cv(w,h),g=piece.getContext('2d');g.translate(-x,-y);
  const clip=new Path2D(mask);if(!front)clip.rect(x-1,y-1,w+2,h+2);
  g.clip(clip,'evenodd');g.drawImage(tile,x,y);return piece
 }
 const fixed=split(false),part=split(true);
 return {tile,fixed,part,x:x-ox,y:y-oy,jx:jx-ox,jy:jy-oy,k:spots[i][5]*heroHeight/(oy-y-(i===0?13:6))};
}
function shadow(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r*.265);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'#100e06b8');g.addColorStop(.62,'#16130663');g.addColorStop(1,'#16130600');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function oval(c,x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fill()}
function text(c,str,x,y,size,color='#fff4d9',align='left',weight=700){
 c.save();c.fillStyle=color;c.font=weight+' '+size+'px Tahoma,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);c.restore()
}
const titles=['เกราะลูกสน','โฉบจิก','หางคลื่น','ยางเหนียว','ระฆังสะเทือน','ซุ่มตะปบ'];
const notes=['หดตัวรับดาบแรก ลดความเสียหายครึ่งหนึ่ง','โฉบเข้าจิกแล้วบินกลับขึ้นไปตั้งหลัก','กระโดดจากริมบ่อ ฟาดหางผลัก Warrior ถอยหลัง','กัดแล้วติดยาง เดินช้าลง 40% นาน 2 วินาที','หุบหัว ยกกระดอง แล้วกระแทกพื้นให้เสียหลัก','หมอบเล็งก่อนกระโจน ใช้กรงเล็บตะปบตอนลงพื้น'];
const impacts=[1.72,1.93,2.17,1.58,2.2,2.07];
let heroHeight;
function simulate(i,t){
 const at=impacts[i],since=t-at,phase=(a,b)=>ease((t-a)/(b-a)),pulse=(a,b,d)=>phase(a,b)-phase(b,d);
 let hx=-108,mx=108,up=0,ang=0,joint=0,jdx=0,jdy=0,dx=0,dy=0,lean=0,walk=0,strike=0,dir=1;
 let status='',damage=0,loss=0,hit=since>=0,linger=0;
 const pain=hit?Math.sin(pi*clamp(since/.32)):0;
 if(i===0){
  const step=phase(.66,1.34);hx+=166*step;walk=step>0&&step<1?166*step:0;
  const curl=phase(1.39,1.69)-phase(2.44,2.91);
  jdx=178*curl;jdy=-82*curl;joint=.27*curl;
  const slash=a=>pulse(a-.46,a-.22,a)*-1+1.5*(phase(a-.22,a)-phase(a+.04,a+.36));
  strike=slash(at)+slash(3.65);
  const second=t>=3.65;damage=second?40:hit?20:0;loss=hit?20+(second?40:0):0;
  status=second?'ดาบที่สอง  −40':hit?'ดาบแรก  −20  ·  ใช้เกราะแล้ว':'เกราะพร้อม';
  dx=5*(pain+Math.sin(pi*clamp((t-3.65)/.32)));
 }else if(i===1){
  const swoop=phase(1.02,at)-phase(at+.07,3.45);
  up=94+6*Math.sin(t*5)-65*swoop+44*pulse(2.1,2.85,3.8);
  mx-=148*swoop;ang=-.18*swoop+.19*pulse(2,2.65,3.2);
  joint=.24*Math.sin(t*18)*(1-swoop)+.25*swoop;
  status=hit?'จิกแล้วบินถอย':t<1.12?'บินวน':'โฉบลง';damage=hit?24:0;
 }else if(i===2){
  const p=clamp((t-1.08)/1.35),swing=pulse(1.78,2.17,2.54);
  up=8+4*Math.cos(t*5)+64*4*p*(1-p)-13*swing;mx-=154*(phase(1.10,at)-phase(at+.1,3.2));
  ang=.27*Math.sin(p*2*pi)+1.97*swing; joint=.2*Math.sin(8*t)-.55*swing;
  status=hit?'ถูกผลักถอยหลัง':p?'กระโดดฟาดหาง':'รอริมบ่อ';damage=hit?27:0;
  hx-=88*phase(at,at+.37);lean=-15*pain;
 }else if(i===3){
  const rush=phase(.9,at)-phase(1.72,2.48);
  mx-=158*rush;up=Math.abs(Math.sin(t*21))*rush*6;ang=.12*pulse(1.23,1.42,1.62);
  joint=.23*Math.sin(19*t)*rush;damage=hit?15:0;
  const elapsed=Math.max(0,t-1.83),slow=Math.min(elapsed,1.75);
  walk=Math.min(306,slow*72+(elapsed-slow)*120);hx-=walk;dir=elapsed>0?-1:1;
  linger=hit&&since<2?2-since:0;
  status=linger?'เดิน 60%  ·  '+linger.toFixed(1)+' วิ':hit?'เดิน 100%':'รอเข้ากัด';
 }else if(i===4){
  let tuck=phase(.9,1.49)-phase(2.69,3.28);
  jdx=191*tuck;jdy=-15*tuck;joint=.12*tuck;
  mx-=85*phase(.56,1.2);ang=.19*pulse(1.32,1.91,at);
  up=48*(phase(1.32,1.97)-phase(1.97,at));damage=hit?33:0;
  hx-=23*phase(at,at+.27);dy=0;lean=-13*pulse(at,at+.19,2.96);
  status=hit?(since<.76?'เสียหลัก':'ทรงตัวได้แล้ว'):t<1?'เข้าประชิด':'หุบหัวและยกกระดอง';
 }else{
  let crouch=phase(.59,1.26)-phase(1.47,1.69),p=clamp((t-1.5)/.64);
  mx+=17*crouch-122*phase(1.49,at);up=4*78*p*(1-p)-11*crouch;
  ang=-.15*crouch+.18*Math.sin(p*2*pi);
  joint=.33*pulse(1.5,1.85,2.14)-.18*pulse(1.93,2.12,2.39);
  jdy=-18*pulse(1.5,1.88,2.12)-14*crouch;
  hx-=35*phase(at,at+.21);damage=hit?39:0;
  status=hit?'ตะปบด้วยกรงเล็บ':t<.6?'เฝ้าทาง':t<1.5?'หมอบซุ่ม':'กระโจน';
 }
 if(i){loss=damage;lean-=12*pain;hx-=5*pain}
 return {t,hx,mx:mx+dx,up,ang,joint,jdx,jdy,lean,walk,strike,dir,status,damage,loss,linger,since,hit};
}
function renderHero(c,s){
 c.save();c.translate(s.hx,0);c.scale(s.dir*scale,scale);
 const pose=s.walk?locomotion('walk',s.walk):s.strike||s.lean?solve({lean:s.lean+s.strike*6,arm:[113-s.strike*55,-9-s.strike*6,34-s.strike*4],off:[86,-42,-5]}):evaluate('idle',s.t*1000);
 dress(c,art,pose,0);c.restore()
}
function monster(c,i,s){
 const {k,tile,fixed,part,jx,jy,x,y}=mobs[i],h=heroHeight*spots[i][5];
 c.save();c.translate(s.mx,-s.up-h*.48);c.rotate(s.ang);c.translate(0,h*.48);c.scale(k,k);
 if(Math.abs(s.joint)+Math.abs(s.jdx)+Math.abs(s.jdy)<.0001)c.drawImage(tile,x,y,mobs[i].w,mobs[i].h);
 else{
  const moving=()=>{c.save();c.translate(jx+s.jdx,jy+s.jdy);c.rotate(s.joint);c.drawImage(part,x-jx,y-jy,mobs[i].w,mobs[i].h);c.restore()};
  if(i===4){
   oval(c,-112,-164,90,64,'#291914');oval(c,-120,-166,75,47,'#42291b');
   oval(c,-121,-157,63,40,'#211817');
  }
  if(i===0)oval(c,-28,-92,68,61,'#34200c');
  if(i===1)oval(c,-5,-195,51,30,'#2e2020');
  if(i===5)oval(c,5,-134,52,40,'#853412');
  if(i===0||i===4) moving();
  c.drawImage(fixed,x,y,mobs[i].w,mobs[i].h);
  if(i!==0&&i!==4)moving()
 }
 c.restore()
}
function field(c,w,h,i,t,z,still=false){
 const s=simulate(i,t);if(still)Object.assign(s,{up:[0,42,13,0,0,0][i],joint:0,ang:0});
 const drift=i===3?Math.max(-224,w/(2*z)-671,(s.hx+108)*.72):0;
 const pool=i===2?151*(1-ease((t-1.08)/.95)+ease((t-2.28)/1.01)):0;
 if(i===2)s.up+=pool;
 c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
 c.translate(w/2-drift*z,h*.655+(i===2?16:0));c.scale(z,z);
 c.imageSmoothingQuality='high';
 c.drawImage(scenes[i],-672,-480,1344,756);
 shadow(c,s.hx,1,59);shadow(c,s.mx,1-pool,mobs[i].k*mobs[i].w*.54);
 if(i===2){
  const ring=(x,p)=>{c.strokeStyle='rgba(195,237,227,'+(1-p)*.8+')';c.lineWidth=2;
   c.beginPath();c.ellipse(x,-151,12+53*p,4+14*p,0,0,pi*2);c.stroke()};
  ring(108,(t%1.06)/1.06);if(t>3.12&&t<3.92)ring(108,(t-3.12)/.8)
 }
 if(s.linger){
  for(let j=0;j<5;j++)oval(c,s.hx-18+j*10,1-3*(j%2),10,4,'#ac621cce');
  for(let j=-1;j<=1;j++)oval(c,s.hx+j*14,-4,5,3,'#ffcd5e');
 }
 renderHero(c,s);monster(c,i,s);
 if(i===4||i===5){
  const p=clamp(s.since/.47);
  if(p>0&&p<1)for(let j=0;j<12;j++)oval(c,s.mx+(j%2?1:-1)*(44+p*54+j*2),-Math.sin(p*pi)*(5+j%5*4),2+j%5,2+j%4,'rgba(218,188,135,'+(.74*(1-p))+')')
 }
 if(!still){
  let dt=i===0&&t>=3.65?t-3.65:s.since;
  if(dt>=0&&dt<.86){
   let bx=i===0?s.mx:s.hx,by=-(i===0?heroHeight*.56:heroHeight)-14-26*ease(dt/.78);
   c.save();c.globalAlpha=clamp((.86-dt)*6);c.font='bold 22px Tahoma';c.textAlign='center';c.strokeStyle='#29180e';c.lineWidth=4;
   c.strokeText('−'+s.damage,bx,by);text(c,'−'+s.damage,bx,by-8,22,i?'#ffb592':'#ffdf71','center');c.restore()
  }
 }
 c.restore();return s
}
function video(i,t,wide=false){
 const c=screen.getContext('2d',{willReadFrequently:true}),s=field(c,1280,720,i,t,wide?1:1.58),row=spots[i];
 const g=c.createLinearGradient(0,0,0,720);
 [[0,'#051815ce'],[.23,'#05181500'],[.69,'#05181500'],[1,'#041613f7']].forEach(([a,b])=>g.addColorStop(a,b));c.fillStyle=g;c.fillRect(0,0,1280,720);
 text(c,'0'+(i+1)+'   /   หุบสนระฆังเก่า    ·    '+row[2],36,35,20,'#ffe2a4');
 text(c,row[3]+'   Lv. '+row[4],36,78,33);
 text(c,'0'+(i+1)+'   ·   '+Math.round(spots[i][5]*100)+'%  /  WARRIOR  100%',1244,38,20,'#ffe2a4','right');
 text(c,'เทียบความสูงตัวมอนกับ Warrior',1244,73,18,'#fff4d9','right',400);
 text(c,titles[i]+'    ·    '+s.status,36,619,27,'#ffdb90');
 text(c,notes[i],36,665,23,'#fff7e8','left',400);
 const hp=100-s.loss; text(c,(i?'Warrior':'หอยเกราะลูกสน')+'     '+hp+' / 100',1244,620,22,'#fff7e8','right');
 c.fillStyle='#281c18';c.fillRect(953,645,293,18);c.fillStyle='#e76a49';c.fillRect(956,648,287*hp/100,12);
 text(c,'ค่าจำลองเพื่อดูจังหวะ',1244,687,17,'#d9cec0','right',400);
 c.fillStyle='#e6b769';c.fillRect(0,716,1280*t/5,4)
}
function overview(c,w,h){
 c.drawImage(art.map,0,0,w,h);
 for(let i=0;i<6;i++){
  let [x,y,,name]=spots[i];x=(x+108)*w/7680;y=(y-(i===2?151:0))*h/4320;
  let dx=x>w*.65?-1:1;
  c.fillStyle='#0c2925ee';c.beginPath();c.roundRect(x+(dx<0?-225:0),y-21,225,42,20);c.fill();
  oval(c,x,y,24,24,'#112b26');oval(c,x,y,20,20,'#ffcf7e');text(c,''+(i+1),x,y,21,'#1b332d','center');
  text(c,name,x+dx*36,y,19,'#ffefd2',dx>0?'left':'right')
 }
}
function preview(key){
 let region=key==='regions',contact=key==='contact';
 const out=cv(region?1600:contact?1452:1600,region?900:contact?1200:1440),c=out.getContext('2d',{willReadFrequently:true});
 c.fillStyle='#0a211e';c.fillRect(0,0,out.width,out.height);
 if(region)overview(c,1600,900);
 else if(contact){
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   c.save();c.translate(j*363,i*200);field(c,361,198,i,[0,impacts[i]-.26,impacts[i],impacts[i]+.42][j],.66);c.restore()
  }
 }else{
  text(c,'UPCLASS   /   หุบสนระฆังเก่า',32,43,32,'#ffe6af');text(c,'Warrior  100%     •     สัดส่วนจากเท้าถึงยอดตัว   ไม่รวมความสูงที่บิน',1566,43,21,'#ebdabd','right',400);
  spots.forEach((row,i)=>{
   c.save();c.translate(24+i%2*784,87+Math.floor(i/2)*449);
   c.beginPath();c.roundRect(0,0,768,432,16);c.clip();field(c,768,432,i,0,1.14,true);
   const g=c.createLinearGradient(0,329,0,432);g.addColorStop(0,'#091c1900');g.addColorStop(1,'#081a18f9');
   c.fillStyle=g;c.fillRect(0,329,768,103);
   text(c,'0'+(i+1)+'    '+row[3]+'   Lv. '+row[4],22,390,24,'#ffdfa2');
   text(c,row[2]+'    /    '+Math.round(row[5]*100)+'%',746,390,20,'#fff5df','right');c.restore()
  })
 }
 return out.toDataURL('image/jpeg',.96)
}
async function init(){
 const [face,parts,sheet,map,...bg]=await Promise.all([pack.face,pack.parts,pack.sheet,pack.overview,...pack.backgrounds].map(load));
 Object.assign(art,{face,parts,map});scenes.push(...bg);
 let sample=cv(240,220),g=sample.getContext('2d');g.translate(120,200);g.scale(scale,scale);dress(g,art,evaluate('idle',0),0);
 const pixels=g.getImageData(0,0,240,220).data;
 let rows=Array.from({length:220},(_,y)=>y).filter(y=>pixels.slice(y*960,y*960+960).some((a,k)=>k%4===3&&a>127));
 heroHeight=rows.at(-1)-rows[0]+1;
 for(let i=0;i<6;i++){
  const m=atlas(sheet,i);
  for(const key of ['tile','fixed','part']){
   const g=m[key];
   m[key]=await createImageBitmap(g,{resizeWidth:Math.round(g.width*m.k*1.7),resizeHeight:Math.round(g.height*m.k*1.7),resizeQuality:'high'});
   m.w=g.width;m.h=g.height;
  }
  mobs.push(m)
 }
 for(let i=0;i<6;i++){
  const at=impacts[i];
  if(simulate(i,at-.01).loss!==0||!simulate(i,at).loss)throw Error('contact '+i);
  for(let f=0;f<=120;f++){
   const state=simulate(i,f/24);
   if(![state.mx,state.hx,state.up,state.joint,state.loss].every(Number.isFinite))throw Error('frame '+i);
  }
 }
 if(simulate(0,2).loss!==20||simulate(0,4).loss!==60||!simulate(3,3).linger||simulate(3,3.59).linger)throw Error('status');
 window.checks={heroHeight,heights:spots.map(r=>Math.round(r[5]*heroHeight)),hp:impacts.map((_,i)=>100-simulate(i,5).loss)};
 Object.assign(window,{preview,video,ready:true});controls()
}
function controls(){
 let index=0,t=0,running=true,last=performance.now(),speed=1,wide=false,map=false;
 const nav=$('nav'),scrub=$('input');
 function sync(){
  $('#play').textContent=running?'หยุดชั่วคราว':'เล่นต่อ';$('#wide').textContent=wide?'มุมใกล้':'มุมกว้าง';
  $('#map').textContent=map?'กลับไปดูท่า':'ดูแผนที่';
  Array.from(nav.children).forEach((btn,i)=>btn.classList.toggle('on',index===i))
 }
 function select(i){index=i;t=0;running=true;map=false;sync()}
 spots.forEach((r,i)=>{let b=document.createElement('button');b.textContent='0'+(i+1)+'  '+r[3];b.onclick=()=>select(i);nav.append(b)});
 $('#play').onclick=()=>{map=false;running=!running;sync()};
 $('#reset').onclick=()=>select(index);$('#next').onclick=()=>select((index+1)%6);
 $('#speed').onclick=()=>{$('#speed').textContent=(speed=speed===1?.5:1)+'×'};
 $('#wide').onclick=()=>{wide=!wide;map=false;sync()};
 $('#map').onclick=()=>{map=!map;sync()};
 scrub.oninput=()=>{running=false;map=false;t=+scrub.value/1000;sync()};
 document.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();$('#play').click()}else if(/^[1-6]$/.test(e.key))select(+e.key-1)};
 function tick(now){
  if(window.exporting)return;
  if(!map&&running)t=(t+Math.min(.1,(now-last)*.001)*speed)%5;
  last=now;scrub.value=t*1000;
  if(map)overview(screen.getContext('2d'),1280,720);else video(index,t,wide);
  requestAnimationFrame(tick)
 }
 sync();requestAnimationFrame(tick)
}
init();
