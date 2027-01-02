import {createRig,scale} from '../../../packages/client/src/art/world/warrior-ii/rig.mjs';
import {fittingPose,fittingDraw} from '../../../packages/client/src/art/world/codex/drake/drake.mjs';
const $=id=>document.getElementById(id);
const old=$('lion'),wolf=$('wolf'),fitted=$('lionfit');
await Promise.all([old.decode(),wolf.decode(),fitted.decode()]);
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const atlas=canvas(1448,1086),ac=atlas.getContext('2d');
ac.drawImage(fitted,0,0);
// Restore precisely the original facial features and skin inside the open helmet.
ac.save();ac.clip(new Path2D('M119 246 Q125 232 150 231 L174 239 L194 232 L214 220 L247 211 L277 202 L300 221 L325 213 L335 244 Q334 282 321 305 Q300 326 271 335 Q226 328 189 312 Q166 298 150 294 Q131 291 123 272 Z'));ac.drawImage(old,0,0);ac.restore();
const body=canvas(274,314),bc=body.getContext('2d');
bc.drawImage(old,405,34,274,314,0,0,274,314);
// Use the newly drawn breastplate; the individual lion pauldron is attached separately by the rig.
bc.save();bc.translate(-405,-34);
bc.clip(new Path2D('M508 44 L625 38 L677 73 L679 161 L661 230 L659 316 L620 337 L505 332 L454 309 L450 260 L470 219 L482 172 L518 146 L535 128 L540 101Z'));
bc.drawImage(fitted,0,0);bc.restore();
const hand=canvas(221,280),hc=hand.getContext('2d');
hc.drawImage(old,779,380,221,280,0,0,221,280);
const hp=hc.getImageData(0,0,221,280);
for(let i=0;i<hp.data.length;i+=4){const glow=hp.data[i]-hp.data[i+2];if(glow<45){hp.data[i]=Math.round(hp.data[i]*.94);hp.data[i+1]=Math.min(255,Math.round(hp.data[i+1]*.99+4));hp.data[i+2]=Math.min(255,Math.round(hp.data[i+2]*1.06+8));}}
hc.putImageData(hp,0,0);
const lion=createRig([wolf,old,atlas,body,hand]);lion.advance(.016,0,0);
const lionPose=lion.poseFor(2),drakePose=fittingPose();
const poseBefore=[JSON.stringify(lionPose),JSON.stringify(drakePose)];
const classes=[{name:'Lion Knight',set:'ราชสีห์มงกุฎขาว',lv:60,slots:['หมวก','เสื้อ / ไหล่','กางเกง / รองเท้า','ดาบ','โล่']},{name:'Drake Ranger',set:'มังกรเกล็ดธารขาว',lv:65,slots:['ผ้าคาดศีรษะ','เสื้อ / ไหล่','กางเกง / รองเท้า','ธนู','ซองลูกธนู']}];
const keys=['head','body','legs','main','off'];
function draw(index,mask,face=1,held=3,factor=1){
  const c=canvas(Math.round(460*factor),Math.round(470*factor)),ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.translate(c.width/2,c.height-26*factor);
  ctx.scale(factor*.88,factor*.88);
  if(index===0){ctx.scale(face,1);keys.forEach((key,i)=>lion.fit[key]=Boolean(mask&(1<<i)));lion.hands.main=Boolean(held&1);lion.hands.off=Boolean(held&2);lion.paint(ctx,2,lionPose);}
  else fittingDraw(ctx,drakePose,mask,face,Boolean(held&1));
  return c;
}
function measure(c){
 const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 let left=c.width,right=-1,top=c.height,bottom=-1,count=0,edge=0,hash=2166136261;
 for(let i=0;i<a.length;i+=4){hash=Math.imul(hash^a[i]^a[i+1]*3^a[i+2]*7^a[i+3]*13,16777619);if(a[i+3]<128)continue;count++;const x=i/4%c.width,y=Math.floor(i/4/c.width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);if(x===0||y===0||x===c.width-1||y===c.height-1)edge++;}
 return {left,right,top,bottom,count,edge,hash:hash>>>0};
}
const errors=[],qa=[],summary=[];
for(let i=0;i<2;i++){
 for(const face of [1,-1]){
  const signatures=new Set();
  for(let mask=0;mask<32;mask++){
   const m=measure(draw(i,mask,face));qa.push({class:classes[i].name,face,mask,...m});signatures.add(m.hash);
   if(m.count<6000||m.edge)errors.push({class:classes[i].name,face,mask,...m});
  }
  if(signatures.size!==32)errors.push({class:classes[i].name,face,distinct:signatures.size});
  for(const held of (i===0?[0,1,2,3]:[0,1])){const m=measure(draw(i,31,face,held));qa.push({class:classes[i].name,face,held,...m});if(m.edge||m.count<6000)errors.push({class:classes[i].name,held,face,...m});}
 }
 const baseline=measure(draw(i,0)),full=measure(draw(i,31));
 if(Math.abs(baseline.bottom-full.bottom)>4)errors.push({class:classes[i].name,feet:[baseline.bottom,full.bottom]});
 summary.push({class:classes[i].name,baseline,full,groundOffset:full.bottom-baseline.bottom});
}
const facePixels=[];
for(const [index,points] of [[0,[[234,257],[309,257],[209,287],[278,300]]],[1,[[681,466],[773,466],[726,522]]]]){
 const baseline=draw(index,0),full=draw(index,31),p=index===0?lionPose.neck:drakePose.neck,a=p.a*Math.PI/180;
 for(const [sx,sy] of points){
  const x=index===0?-122+(sx-15)*239/387:(sx-638)*.401;
  const y=index===0?-184+(sy-14)*201/335:(sy-535)*.401;
  const px=Math.round(230+.88*(p.x+x*Math.cos(a)-y*Math.sin(a)));
  const py=Math.round(444+.88*(p.y+x*Math.sin(a)+y*Math.cos(a)));
  const old=baseline.getContext('2d').getImageData(px-2,py-2,5,5).data;
  const fitted=full.getContext('2d').getImageData(px-2,py-2,5,5).data;
  const difference=Array.from(old).reduce((n,v,i)=>n+Math.abs(v-fitted[i]),0)/old.length;
  const point={class:classes[index].name,source:[sx,sy],render:[px,py],difference};
  facePixels.push(point);if(difference>1.5)errors.push(point);
 }
}
const poseUnchanged=JSON.stringify(lionPose)===poseBefore[0]&&JSON.stringify(drakePose)===poseBefore[1];
if(!poseUnchanged)errors.push('Pose mutated');
$('checks').textContent=JSON.stringify({tested:qa.length,errors,summary,facePixels,poseUnchanged,worldScale:scale,qa});
const grid=$('grid'),view=new URLSearchParams(location.search).get('view')||'party';
function cell(title){const e=document.createElement('section');e.className='cell';const h=document.createElement('h2');h.textContent=title;e.append(h);grid.append(e);return e;}
function caption(node,str){const p=document.createElement('p');p.className='caption';p.textContent=str;node.append(p)}
function pair(index,first,second,title){
 const e=cell(title),row=document.createElement('div');row.className='pair';e.append(row);
 for(const [label,mask,face,held] of [first,second]){const box=document.createElement('div');box.append(draw(index,mask,face,held));caption(box,label);row.append(box);}
 return {e,row};
}
if(view==='showcase'){
 classes.forEach((job,i)=>{const e=cell(job.name+' Lv.'+job.lv+' · '+job.set);e.append(draw(i,31,1,3,2));caption(e,job.slots.join(' · '));});
}else if(view==='party'){
 classes.forEach((job,i)=>{
   const {e,row}=pair(i,['ชุดเดิม',0,1,3],['ชุดใหม่ · ครบ 5 ช่อง',31,1,3],job.name+' Lv.'+job.lv+' · '+job.set);
   const buttons=document.createElement('div');buttons.className='controls';e.append(buttons);let mask=31,face=1;
   const update=()=>row.children[1].querySelector('canvas').replaceWith(draw(i,mask,face));
   for(let j=0;j<5;j++){const b=document.createElement('button');b.textContent=job.slots[j];b.className='on';b.onclick=()=>{mask^=1<<j;b.classList.toggle('on',Boolean(mask&(1<<j)));update();};buttons.append(b);}
   const flip=document.createElement('button');flip.textContent='กลับด้าน';flip.onclick=()=>{face*=-1;update()};buttons.append(flip);
 });
}else if(view==='mix'){
 for(let i=0;i<2;i++){pair(i,['เสื้อใหม่ กางเกงเดิม',3,1,3],['เสื้อเดิม กางเกงใหม่',5,1,3],classes[i].name+' · สลับชุด');pair(i,['ไม่ใส่หมวก',30,1,3],['มือเปล่า',31,-1,0],classes[i].name+' · ถอดชิ้น');}
}else if(view==='slots'){
 for(let i=0;i<2;i++){pair(i,[classes[i].slots[0],1,1,3],[classes[i].slots[1],2,1,3],classes[i].name+' · ศีรษะ / ลำตัว');pair(i,[classes[i].slots[2],4,1,3],[classes[i].slots[3]+' / '+classes[i].slots[4],24,1,3],classes[i].name+' · ขา / ของถือ');}
}else{
 for(let i=0;i<2;i++){
  const full=draw(i,31,1,3,2);
  for(const [label,rect] of [['คอ ศีรษะ และไหล่',[100,35,260,245]],['แขน ข้อมือ ชายผ้า และรองเท้า',[60,220,340,245]]]){
   const e=cell(classes[i].name+' · '+label),c=canvas(640,450),ctx=c.getContext('2d');
   const [x,y,w,h]=rect,sz=Math.min(620/w,430/h);ctx.drawImage(full,2*x,2*y,2*w,2*h,(640-w*sz)/2,(450-h*sz)/2,w*sz,h*sz);e.append(c);
  }
 }
}
$('note').textContent='ตรวจ '+qa.length+' กรณี · '+(errors.length?'ต้องแก้ '+errors.length+' กรณี':'ผ่านการตรวจภาพและการแยกช่อง')+' · สร้อยมงกุฎหิมะ Lv.65 ใช้ช่องเครื่องประดับเดิม · ภาพทดลองสำหรับรับรองก่อนนำลงแมพ';
document.documentElement.dataset.ready='true';
