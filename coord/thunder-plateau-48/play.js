import {dress} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs';
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
import {solve} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs';
import {locomotion,scale} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs';
const {specs}=pack,$=s=>document.querySelector(s),screen=$('canvas'),pi=Math.PI;
const cv=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
async function load(src){let im=new Image();im.src=src;await im.decode();return im}
const clamp=n=>Math.max(0,Math.min(1,n)),ease=v=>(v=clamp(v),v*v*(3-2*v));
const art={},scenes=[],mobs=[];
const frame=[
 [12,78,516,464,239,428,83],[517,4,1015,468,745,458,12],[1090,5,1496,470,1250,457,12],
 [7,508,531,985,264,970,515],[522,472,990,990,708,978,477],[879,486,1530,1002,1245,990,494]
];
function atlas(sheet,i){
 const [x,y,r,b,ox,oy,top]=frame[i], w=r-x,h=b-y;
 const tile=cv(w,h),c=tile.getContext('2d');c.drawImage(sheet,-x,-y);
 const pix=c.getImageData(0,0,w,h),d=pix.data,queue=[],seen=new Uint8Array(w*h);
 function flood(n){
  if(seen[n])return;seen[n]=1;
  const p=n*4,R=d[p],G=d[p+1],B=d[p+2],v=Math.floor(n/w)+y;
  if(R>226&&G>207&&B>180 || v>oy-42&&R>157&&G>106&&B>73&&R-G>12&&R-G<66&&G-B<42)queue.push(n)
 }
 for(let p=0;p<w*h;p++){
  const u=x+p%w,v=y+Math.floor(p/w),j=p*4;
  if(i===3&&u>519&&v<758 || i===4&&(v>753&&u>873||v<520&&u>960) || i===5&&v<737&&u<990)d[j+3]=0;
  if(!d[j+3]||p%w===0||p%w===w-1||p<w||p>=w*(h-1))flood(p);
  if(i===2&&u>1160&&u<1420&&v<143&&d[j]>248&&d[j+1]>228&&d[j+2]>210&&d[j]-d[j+2]>13)flood(p);
 }
 for(let k=0;k<queue.length;k++){
  const p=queue[k];d[p*4+3]=0;
  if(p%w)flood(p-1);if(p%w<w-1)flood(p+1);if(p>=w)flood(p-w);if(p<w*(h-1))flood(p+w)
 }
 const alpha=d.slice();
 for(let p=w+1;p<w*h-w-1;p++){
  const q=p*4;if(!d[q+3])continue;
  let count=0;for(const b of [-1,1,w,-w,w+1,w-1,1-w,-1-w])if(!alpha[q+b*4+3])count++;
  if(count)d[q+3]=Math.max(0,255-count*46-(d[q]>162?98:0));
 }
 c.putImageData(pix,0,0);
 function layer(path){const out=cv(w,h),g=out.getContext('2d');g.translate(-x,-y);g.clip(new Path2D(path));g.drawImage(tile,x,y);return out}
 function segment(path){const part=layer(path),g=tile.getContext('2d');g.save();g.translate(-x,-y);g.clip(new Path2D(path));g.clearRect(x,y,w,h);g.restore();return part}
 const parts=[];
 if(i===0)parts.push(segment('M300 210L309 139L400 79H520V401L406 423L317 394L285 353L322 277Z'))
 if(i===1)parts.push(segment('M516 65H670L573 185L560 283H516Z'),segment('M888 135L981 165H1020V411H832L919 339L946 272Z'))
 if(i===2)parts.push(segment('M1080 0H1500V410L1332 340L1252 325L1161 372L1080 324Z'))
 if(i===3)parts.push(segment('M5 500H274V775L233 850L126 808L5 852Z'),segment('M295 508H516V813L420 821L305 858L268 792Z'))
 if(i===5)parts.push(segment('M870 729L1047 696L1079 779L1109 832L1125 998H870Z'),segment('M1150 865L1353 831L1447 735L1532 687V1004H1150Z'))
 return {tile,parts,x,y,ox,oy,w,h,k:specs[i].ratio*125/(oy-top)};
}
function shadow(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r*.265);const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,'#100e06b8');g.addColorStop(.62,'#16130663');g.addColorStop(1,'#16130600');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
}
function oval(c,x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fill()}
function text(c,str,x,y,size,color='#fff4d9',align='left',weight=700){
 c.save();c.fillStyle=color;c.font=weight+' '+size+'px Tahoma,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);c.restore()
}
function renderHero(c,s){
 c.save();c.translate(s.hx,0);c.scale(s.dir*scale,scale);
 const pose=s.walk?locomotion('walk',s.walk):s.strike||s.lean?solve({lean:s.lean+s.strike*6,arm:[113-s.strike*55,-9-s.strike*6,34-s.strike*4],off:[86,-42,-5]}):evaluate('idle',s.t*1000);
 dress(c,art,pose,0);c.restore()
}
const rad=[45,40,78,67,49,52],times=[.94,.97,1.16,1.23,1.05,1.04];
function simulate(i,t,how='stand'){
 const r=specs[i],profile=r.profiles.at(-1),start=times[i];
 const P=(a,b,u=t)=>ease((u-a)/(b-a)),B=(a,b,c,u=t)=>P(a,b,u)-P(b,c,u);
 const dodge=how==='dodge',interrupt=how==='break',freeze=interrupt?start+.18:Infinity;
 const off=u=>dodge?86*(P(start,start+.40,u)-P(3.15,3.85,u)):0;
 const reach=u=>i===3?126*P(.28,1.22,u):i===4?141*P(.18,.90,u):0;
 const hxAt=u=>-113+reach(u)-(i===3?off(u):0),hyAt=u=>i===3?0:-off(u);
 const center=i===3?64:i===4?28:-113;
 const hits=[];
 for(const [j,beat]of r.beats.entries()){
  const at=beat/1000;
  if(at>t||at>=freeze)continue;
  if(Math.hypot(hxAt(at)-center,hyAt(at))<=rad[i])hits.push({at,n:j?profile.echo:profile.hit});
 }
 const impact=hits.at(-1),dt=t-(impact?.at??-5);
 const s={t,hx:hxAt(t),hy:hyAt(t),mx:i===3?64:108,my:0,up:0,rot:0,flip:1,dir:1,walk:0,strike:0,lean:-16*Math.sin(pi*clamp(dt/.27)),hits,impact,dt,loss:hits.reduce((a,h)=>a+h.n,0),status:'',action:0};
 let dx=s.hx-hxAt(t-.016),dy=s.hy-hyAt(t-.016);
 if(Math.hypot(dx,dy)>.01){s.dir=dx<0?-1:1;s.walk=reach(t)+off(t)}
 if(i===4)s.strike=B(.84,1.045,1.29);
 if(i===0){
 s.up=41+4*Math.sin(t*5)-24*B(.93,1.35,1.8);
 s.mx=108+20*B(.69,.93,1.18)-311*P(.94,1.608)+311*P(2,3.6);
 s.my=-59*B(1.6,2.7,3.6);s.flip=t>1.86&&t<3.68?-1:1;s.dir=t>1.43&&t<3?-1:1;
 s.rot=-.23*B(.84,1.08,1.43)+.16*B(1.4,1.7,1.94);
 s.status=t<.94?'ชายธงพับเก็บลม':t<1.68?'พุ่งผ่านครั้งเดียว':t<3.6?'วกกลับโดยไม่โจมตี':'พักเก็บลม';
 }else if(i===1){
 s.rot=.16*Math.sin(t*7)-.23*B(.61,.94,1.33)-.26*B(1.43,1.71,2.05);
 s.status=t<.97?'รวงหญ้าขมวดตัว':t<1.78?'เคียวใบแรก':t<2.76?'ใบที่สองวิ่งแนวเดิม':'ใบหญ้าคืนรูป'
 }else if(i===2){
 const flight=clamp((t-1.16)/.84),back=clamp((t-2.92)/.93);
 s.up=4*(105*flight*(1-flight)+58*back*(1-back));
 s.mx-=221*(flight-back);s.action=B(.59,1.13,1.24)+.71*B(1.97,2.08,2.43);
 s.rot=-.41*Math.sin(pi*flight)+.24*Math.sin(pi*back);
 if(impact)s.hx-=75*P(2,2.32);
 s.status=t<1.16?'ยุบขดลวด':t<2?'กระโดดลงจุดเดิม':t<2.78?impact?'กระแทกและผลักถอย':'พ้นจุดตก':'ดีดกลับโดยไม่โจมตี';
 }else if(i===3){
 s.action=-.22*B(1.03,1.48,1.78)+.71*(P(1.58,1.84)-P(2.49,3.09));
 s.status=t<1.06?'รอเป้าเข้าใกล้':t<1.84?'กรามกางออก':impact&&t<2.49?'ถูกหนีบ · เท้ายึด 0.65 วิ':t<2.49?'หนีบพลาด':'คลายกราม';
 }else if(i===4){
 s.up=18+6*Math.sin(t*5);s.rot=.22*B(1.04,1.17,1.46)-.14*B(1.62,1.91,2.15);
 s.status=t<1.05?'ผู้เล่นเข้าตี':t<1.95?'สะสมประจุ ณ จุดที่ถูกตี':t<2.35?'ฟ้าผ่าจุดเดิม':'คายประจุแล้ว';
 }else{
 s.a=B(.98,1.51,1.99);s.b=B(2.03,2.58,3.11);
 s.status=t<1?'เงาหมุนวน':t<1.94?'ตะปบด้านหน้า':t<2.2?'เงาเคลื่อนผ่านซุ้ม':t<3.12?'ตะปบซ้ำด้านหลัง':'ปิดช่องเงา';
 }
 if(t>=freeze){
 const base=simulate(i,freeze,'stand'),stop=freeze+r.stun/1000;
 Object.assign(s,{mx:base.mx,my:base.my,up:Math.max(0,base.up-135*P(freeze,freeze+.3)),rot:-.18,action:0,a:0,b:0,interrupted:true,status:t<stop?'BREAK · ยกเลิกท่าและหยุด '+(r.stun/1000).toFixed(2)+' วิ':'ฟื้นตัว · ไม่ตีซ้ำ'});
 if(t>=stop){s.rot=0;s.up=i===0?42:i===4?18:0}
 }
 return s
}
function actor(c,i,s){
 const {tile,parts,x,y,ox,oy,k}=mobs[i],t=s.t,q=s.interrupted?0:1
 c.save();c.translate(s.mx,s.my-s.up);c.scale(s.flip*k,k);c.rotate(s.rot);c.translate(-ox,-oy)
 function part(n,X,Y,a,dx=0,dy=0){c.save();c.translate(X+dx,Y+dy);c.rotate(a);c.drawImage(parts[n],x-X,y-Y);c.restore()}
 if(i===0)part(0,308,278,.07*Math.sin(t*12));
 if(i===2){
  const sink=s.action*96
  if(sink>1){c.save();c.translate(0,457);c.scale(1,1-sink/136);c.drawImage(tile,x,y-457);c.restore()}
  else c.drawImage(tile,x,y)
  part(0,1220,349,.04*Math.sin(7*t),0,sink*.84)
 }else c.drawImage(tile,x,y)
 if(i===1)for(let j=0;j<2;j++){
 const shot=q?clamp((t-.97-.76*j)/.84):0
 if(shot===1) {if(t>2.83){c.globalAlpha=clamp((t-2.83)/.46);part(j,760,260,0);c.globalAlpha=1}continue}
 if(shot===0){part(j,760,260,.08*Math.sin(6*t));continue}
 c.save();c.translate(ox,oy);c.rotate(-s.rot);c.scale(1/k,1/k)
 const cx=j?963:555,cy=j?296:176
 c.translate((cx-ox)*k*(1-shot/.607)-221*shot/.607,-60+10*Math.sin(shot*2*pi))
 c.rotate(-shot*pi*2);c.scale(k,k);c.drawImage(parts[j],x-cx,y-cy);c.restore()
 }
 if(i===3){part(0,182,820,s.action);part(1,330,820,-s.action)}
 if(i===5){for(let j=0;j<2;j++){
 const g=j?s.b:s.a;
 if(g>0&&!j){const xx=998;
 c.save();c.strokeStyle='#301653';c.lineWidth=77;c.lineCap='round';c.beginPath();c.moveTo(xx,796);c.quadraticCurveTo(xx-g*165,764,xx-g*318,879);c.stroke();c.restore()}
 if(!j)part(0,1003,862,-.5*g,-403*g,12*g);
 else{c.save();c.globalAlpha=1-clamp(g*2);part(1,1350,863,0);c.restore()}
 }}
 c.restore()
 if(i===5&&s.b>0){
  const xp=-206+75*s.b;c.save();c.globalAlpha=clamp(s.b*1.7)
  shadow(c,xp,0,40);c.translate(xp,0);c.scale(-k,k);c.rotate(.32*s.b);c.drawImage(parts[1],x-1350,y-993);c.restore()
 }
}
function bolt(c,t){
 c.save();c.beginPath();c.moveTo(24,-280);for(let j=1;j<=8;j++)c.lineTo(28+Math.sin(j*32+t*24)*16,-280+30*j);c.lineTo(28,-6);c.strokeStyle='#73441a';c.lineWidth=7;c.stroke();c.strokeStyle='#ffda52';c.lineWidth=5;c.stroke();c.strokeStyle='white';c.lineWidth=2;c.stroke();c.restore()
}
function video(i,t,mode='stand'){
 if(mode===false)mode='stand'
 const r=specs[i],s=simulate(i,t,mode),c=screen.getContext('2d'),a=r.profiles.at(-1);
 c.save();c.translate(640,447);c.scale(1.56,1.56);c.imageSmoothingQuality='high'
 c.drawImage(scenes[i],-672,-480,1344,756)
 shadow(c,s.hx,s.hy,47);shadow(c,s.mx,s.my,Math.min(101,mobs[i].k*mobs[i].w*.48))
 const hero=()=>{c.save();c.translate(0,s.hy);renderHero(c,s);c.restore()}
 if(s.hy<s.my){hero();actor(c,i,s)}else{actor(c,i,s);hero()}
 if(i===4&&t>1.87&&t<2.08&&!s.interrupted)bolt(c,t)
 if(s.dt>=0&&s.dt<.68){const y=s.hy-155-32*ease(s.dt/.68);c.lineWidth=4;c.strokeStyle='#391009';c.font='bold 19px Tahoma';c.textAlign='center';c.textBaseline='middle';c.strokeText('−'+s.impact.n,s.hx,y);text(c,'−'+s.impact.n,s.hx,y,19,'#fff1cf','center')}
 c.restore()
 const box=(x,y,w,h,col)=>{c.beginPath();c.roundRect(x,y,w,h,15);c.fillStyle=col;c.fill()};
 box(20,18,1240,82,'#0c2224f2');text(c,'0'+(i+1)+'  '+r.name,45,58,32);text(c,'Lv.'+a.level+'   /   '+r.area,610,58,22,'#ffd690','center')
 text(c,'ที่ราบอัสนีบาต',1229,58,24,'#b9ead9','right')
 box(20,535,1240,164,'#0c2224f2')
 text(c,r.skill,46,574,30,'#ffcf79')
 text(c,s.status,1232,574,28,'#fff6dc','right')
 text(c,'วิธีหลบ   '+r.avoid,46,624,24)
 text(c,(mode==='stand'?'ยืนรับ':mode==='dodge'?'ลองหลบ':'ตีโล่แตก')+'   •   ดาเมจก่อน DEF   '+s.loss+'   •   '+s.hits.length+' ฮิต',46,666,22,'#9fe8d8')
 text(c,'ภาพจำลอง   /   '+t.toFixed(2)+' วิ',1231,666,19,'#d5ddd4','right')
}
function check(){
 return specs.map((r,i)=>{
 const at=t=>simulate(i,t,'stand').hits.length
 for(let [j,b] of r.beats.entries())if(at(b/1000-.001)!==j||at(b/1000)!==j+1)throw Error('time '+i)
 if(simulate(i,4,'dodge').loss||simulate(i,4,'break').loss)throw Error('miss '+i)
 const p=r.profiles.at(-1);if(simulate(i,4).loss!==p.hit+p.echo)throw Error('dmg')
 return [r.key,at(4),p.hit+p.echo]
 })
}
async function init(){
 const [face,parts,sheet,...bg]=await Promise.all([pack.face,pack.parts,pack.sheet,...pack.backgrounds].map(load))
 Object.assign(art,{face,parts});scenes.push(...bg);mobs.push(...specs.map((_,i)=>atlas(sheet,i)))
 let index=0,t=0,running=!matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1,mode='stand',last=performance.now()
 function sync(){
  const r=specs[index];$('#description').textContent=r.details
  $('#stats').innerHTML='<tr>'+['Lv.','HP','เกราะ','โล่','ดาเมจ','Base / Job EXP'].map(n=>'<th>'+n+'</th>').join('')+'</tr>'+r.profiles.map(a=>'<tr>'+[a.level,a.hp,a.level,a.shield,a.hit+(a.echo?' + '+a.echo:''),a.exp+' / '+Math.floor(a.exp/2)].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
  $('#break').textContent='BREAK · สตัน '+(r.stun/1000).toFixed(2)+' วิ   /   ดาเมจเพิ่ม '+r.bonus+'%   /   รอบท่า '+(r.period/1000).toFixed(2)+' วิ'
  document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('on',j===index))
  document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode))
  $('#play').textContent=running?'หยุด':'เล่น'
 }
 function start(){t=0;running=true;sync()}
 specs.forEach((v,i)=>{const b=document.createElement('button');b.textContent='0'+(i+1)+'   '+v.name;b.onclick=()=>{index=i;start()};$('nav').append(b)})
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;start()})
 $('#play').onclick=()=>{running=!running;sync()}
 $('#reset').onclick=start;$('#speed').onclick=()=>{speed=speed===1?.5:1;$('#speed').textContent=speed+'×'}
 $('#scrub').oninput=e=>{t=+e.target.value/1000;running=false;sync()}
 function tick(now){if(window.exporting)return;if(running)t=(t+Math.min(.075,(now-last)/1000)*speed)%5;last=now;video(index,t,mode);$('#scrub').value=t*1000;requestAnimationFrame(tick)}
 sync();window.check=check;window.video=video;window.ready=true;tick(last)
}
init()
