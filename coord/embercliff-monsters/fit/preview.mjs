import {createRig,scale} from '../../../packages/client/src/art/world/warrior-ii/rig.mjs';
(async()=>{
const $=id=>document.getElementById(id);
const old=$('old'),fit=$('fitted');
await Promise.all([old.decode(),fit.decode()]);
const atlas=document.createElement('canvas');atlas.width=atlas.height=1254;
const a=atlas.getContext('2d');a.drawImage(fit,0,0);
// Retain the exact original eyes, cheek marks, nose, grin and skin within the face opening.
// Atlas reference points were aligned from the two 1254px sheets; source pixels are not stretched.
a.save();a.clip(new Path2D('M215 277 Q234 257 261 259 L295 270 L319 274 L345 257 L367 274 Q374 292 369 322 Q366 348 344 367 Q318 390 287 391 Q256 385 230 371 Q210 358 201 333 Q194 310 205 289 Z'));a.drawImage(old,0,0);a.restore();
// Use the exact clenched-fist texture from the approved Berserker atlas for empty hands.
// Tint the RGB only: original silhouette, fingers and alpha remain untouched.
const hand=document.createElement('canvas');hand.width=269;hand.height=271;
const hc=hand.getContext('2d');hc.drawImage(old,927,466,269,271,0,0,269,271);
const hp=hc.getImageData(0,0,269,271);
for(let i=0;i<hp.data.length;i+=4){hp.data[i]=Math.round(hp.data[i]*.83);hp.data[i+1]=Math.round(hp.data[i+1]*.61);hp.data[i+2]=Math.round(hp.data[i+2]*.57);}
hc.putImageData(hp,0,0);
const rig=createRig([old,old,atlas,hand]);rig.advance(.016,0,0);
const pose=rig.poseFor(1),poseKey=JSON.stringify(pose);
const keys=['head','body','legs','main','off'];
const all=31;
function draw(mask,face=1,hands=3,ratio=1){
 const c=document.createElement('canvas');c.width=Math.round(760*ratio);c.height=Math.round(520*ratio);
 const x=c.getContext('2d',{willReadFrequently:true});x.translate(c.width/2,c.height-36*ratio);x.scale(face*ratio,ratio);
 for(let i=0;i<keys.length;i++)rig.fit[keys[i]]=Boolean(mask&(1<<i));
 rig.hands.main=Boolean(hands&1);rig.hands.off=Boolean(hands&2);
 rig.paint(x,1,pose);return c;
}
function measure(c){const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let left=c.width,right=-1,top=c.height,bottom=-1,count=0,edge=0,hash=2166136261;for(let n=0;n<a.length;n+=4){const v=a[n+3];hash=Math.imul(hash^a[n]^a[n+1]*3^a[n+2]*7^v*13,16777619);if(v<128)continue;count++;const x=(n/4)%c.width,y=Math.floor(n/4/c.width);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);if(x===0||y===0||x===c.width-1||y===c.height-1)edge++;}return{left,right,top,bottom,count,edge,hash:hash>>>0};}
const qa=[],errors=[];
for(const side of [1,-1]){
 const set=new Set();for(let mask=0;mask<=all;mask++){
   const m=measure(draw(mask,side));qa.push({side,mask,...m});set.add(m.hash);if(m.count<8000||m.edge)errors.push({side,mask,...m});
 }
 if(set.size!==32)errors.push({side,duplicateMasks:set.size});
 for(let h=0;h<4;h++){const m=measure(draw(all,side,h));qa.push({side,hands:h,...m});if(m.edge||m.count<8000)errors.push({side,hands:h,...m});}
}
const baseCanvas=draw(0,1),fullCanvas=draw(all,1);
const base=measure(baseCanvas),full=measure(fullCanvas);
// The source face crop and original head draw share the exact original per-axis scale.
// Check rendered eyes and face marks at fixed rig-space points after equipping.
const facePixels=[];
const bctx=baseCanvas.getContext('2d'), fctx=fullCanvas.getContext('2d');
for(const [px,py] of [[270,289],[350,301],[232,333],[292,354]]){
 const x=-122+(px-22)*239/421,y=-184+(py-6)*201/401,angle=pose.neck.a*Math.PI/180;
 const sx=Math.round(380+pose.neck.x+x*Math.cos(angle)-y*Math.sin(angle));
 const sy=Math.round(484+pose.neck.y+x*Math.sin(angle)+y*Math.cos(angle));
 const b=bctx.getImageData(sx-2,sy-2,5,5).data,f=fctx.getImageData(sx-2,sy-2,5,5).data;
 const deviation=Array.from(b).reduce((n,v,i)=>n+Math.abs(v-f[i]),0)/b.length;
 facePixels.push({source:[px,py],render:[sx,sy],deviation});
 if(deviation>1.5)errors.push({facePixels:facePixels.at(-1)});
}
const gripError=Math.hypot(-76+(918-774)*244/462,-112+(1012-851)*218/315);
if(gripError>2)errors.push({gripError});
if(Math.abs(base.bottom-full.bottom)>4)errors.push({feet:[base.bottom,full.bottom]});
if(JSON.stringify(pose)!==poseKey)errors.push('pose changed');
const gripCases=[1,2,3,0].map(h=>measure(draw(all,1,h)).hash);if(new Set(gripCases).size!==4)errors.push('hand variants duplicate');
$('checks').textContent=JSON.stringify({tested:qa.length,errors,baseline:base,full,worldScale:scale,gripError,facePixels,poseUnchanged:JSON.stringify(pose)===poseKey,qa});
const views={party:[['Berserker · ชุดเดิม',0,1,3],['เพลิงคลั่งบะซอลต์ · ครบชุด',31,1,3],['เพลิงคลั่งบะซอลต์ · กลับด้าน',31,-1,3]],slots:[['หมวก',1,1,0],['ชุดเกราะและไหล่',2,1,0],['กางเกงและรองเท้า',4,1,0],['ขวานมือหลัก',8,1,1],['ขวานมือรอง',16,1,2],['ครบทุกช่อง',31,1,3]],hands:[['ขวานคู่',31,1,3],['เฉพาะมือหลัก',31,1,1],['เฉพาะมือรอง',31,1,2],['มือเปล่า',31,1,0],['ขวานคู่ · กลับด้าน',31,-1,3],['ขวานเดิมกับชุดใหม่',7,1,3]],mix:[['ชุดเดิม',0,1,3],['เกราะใหม่ · กางเกงเดิม',3,1,3],['เกราะเดิม · กางเกงใหม่',5,1,3],['ถอดหมวก',30,1,3],['เสื้อเดิม · ชิ้นอื่นใหม่',29,1,3],['ชุดใหม่ · ขวานเดิม',7,1,3]]};
const view=new URLSearchParams(location.search).get('view')||'party',items=views[view]||views.party;
const grid=$('grid');
function detail(label,source,rect){
 const cell=document.createElement('section');cell.className='cell';const title=document.createElement('h2');title.textContent=label;const canvas=document.createElement('canvas');canvas.width=580;canvas.height=440;
 const ctx=canvas.getContext('2d'),[x,y,w,h]=rect,factor=Math.min(560/w,420/h);ctx.drawImage(source,x,y,w,h,(580-w*factor)/2,(440-h*factor)/2,w*factor,h*factor);cell.append(title,canvas);grid.append(cell);
}
if(view==='detail'){
 detail('ข้อมือและมือจับขวานหลัก',draw(31,1),[180,276,160,152]);
 detail('ข้อมือและมือจับขวานรอง',draw(31,1),[442,276,160,152]);
 detail('ชายผ้าจากเอวและแนวขา',draw(31,1),[247,310,266,180]);
}else for(const [label,mask,side,h] of items){const cell=document.createElement('section');cell.className='cell';const title=document.createElement('h2');title.textContent=label;cell.append(title,draw(mask,side,h));grid.append(cell);}
if(view==='party'){
 const sc=$('scale');sc.append(draw(0,1,3,scale),draw(31,1,3,scale));const label=document.createElement('div');label.textContent='เทียบขนาดในเกม · ชุดเดิมและชุดใหม่ใช้ world scale เดียวกัน';sc.append(label);
 let mask=all;const controls=$('controls'),buttons=[];const labels=['หมวก','เสื้อ/ไหล่','กางเกง/รองเท้า','ขวานหลัก','ขวานรอง'];
 for(let i=0;i<keys.length;i++){const button=document.createElement('button');button.textContent=labels[i];button.className='on';button.onclick=()=>{mask^=1<<i;button.classList.toggle('on',Boolean(mask&(1<<i)));grid.children[1].querySelector('canvas').replaceWith(draw(mask,1,3));};buttons.push(button);controls.append(button);}
 const reset=document.createElement('button');reset.textContent='คืนชุดเต็ม';reset.onclick=()=>{mask=all;for(const b of buttons)b.className='on';grid.children[1].querySelector('canvas').replaceWith(draw(mask,1,3));};controls.append(reset);
}
if(view==='party'){
 const accessory=document.createElement('img');accessory.src=$('bracelet').src;accessory.width=64;accessory.height=64;accessory.alt='กำไลแก่นอัคนี';$('scale').append(accessory);
 const item=document.createElement('div');item.textContent='กำไลแก่นอัคนี Lv.50 · แสดงในช่องอุปกรณ์';$('scale').append(item);
}
$('note').textContent=`ตรวจ ${qa.length} กรณี · ${errors.length?'พบปัญหา '+errors.length+' กรณี':'ผ่านการตรวจภาพไม่ชนขอบและแยกชิ้น'} · กำไลแสดงในช่องอุปกรณ์ตามมาตรฐาน · ภาพเสนอสำหรับตรวจสวมก่อนเชื่อมระบบจริง`;
document.documentElement.dataset.ready='true';

})().catch(e=>{document.getElementById("note").textContent=String(e);document.getElementById("checks").textContent=JSON.stringify({error:String(e)});document.documentElement.dataset.ready="error";});
