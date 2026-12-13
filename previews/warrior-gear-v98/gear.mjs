import { trim } from './fittings.mjs';
// Per-frame attachment renderer. Source art is immutable. Only appearance is cached.
const dark='#32222a', sheen='#fff7ee';
const tau=2*Math.PI;
function outline(c,d,col,edge=dark,w=2.7){
  const p=typeof d==='string'?new Path2D(d):d;
  if(col){c.fillStyle=col;c.fill(p)}
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
}
function polygon(points){
  const p=new Path2D();p.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)p.lineTo(points[i],points[i+1]);
  p.closePath();return p;
}
function ramp(c,x,y,u,v,...cols){
  const g=c.createLinearGradient(x,y,u,v);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
}
function disk(c,x,y,rx,ry,col,line,w=2){
  const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,tau);outline(c,p,col,line||null,w);
}
const bright=c=>ramp(c,0,-17,0,23,'#fff6ee','#b8adbb','#776779');
const cream=c=>ramp(c,0,-6,0,16,'#fff9ea','#fbe3c9','#c8a286');
function clasp(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  outline(c,'M-16 -2 L-17 -17 L-8 -12 Q0 -15 8 -12 L17 -17 L16 -2 L20 2 L11 7 L0 21 L-11 7 L-20 2Z',bright(c));
  outline(c,'M-16 -13 L-8 -9 L-12 -6Z M16 -13 L8 -9 L12 -6Z M-12 -3 L-3 0 L-3 5 L-9 2Z M12 -3 L3 0 L3 5 L9 2Z M-3 11 L3 11 L0 15Z',dark,null);
  outline(c,'M-6 -10 L0 -12 L4 -10 L0 -2Z M-1 0 L3 6 L0 10Z',sheen,null);
  c.restore();
}
function collar(c,[x,y,u,v,amount],band){
  if(!amount)return;
  if(band){
    const [a,b,d,e]=band;
    c.save();c.translate(a,b);c.rotate(Math.atan2(e-b,d-a));const length=Math.hypot(e-b,d-a);
    c.beginPath();c.moveTo(0,0);c.lineTo(length,0);
    for(const [width,col] of [[19,dark],[14,'#784738'],[9,'#9d6552']]){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
    c.translate(length*.51,0);c.beginPath();c.roundRect(-8,-10,16,20,3);
    for(const [width,col] of [[7,dark],[3.5,'#e9d6bc']]){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
    c.restore();
  }
  c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x));
  const len=Math.hypot(u-x,v-y);
  c.scale(len/100,Math.max(.52,amount));
  outline(c,'M-20 8 Q-16 -6 -3 -6 L-9 -11 Q7 -12 22 -6 Q43 5 67 2 Q78 1 84 -6 Q94 -9 103 -5 L100 -1 Q113 1 117 14 L106 10 L109 23 L91 15 L86 22 L76 15 L68 21 Q60 18 54 13 L56 20 Q44 19 32 12 L35 19 Q18 16 11 9 L9 13 L1 7 L-11 13 L-8 7Z',cream(c),'#412e28',2.7);
  outline(c,'M-16 5 Q-10 -6 4 -3 L0 -8 Q17 -6 26 -1 L19 -1 L35 8 L14 3 L14 7 L3 2Z M32 1 Q59 8 71 3 L62 9 L49 6 L53 11Z M91 -3 L101 -3 L97 1 L108 6 L94 4Z','#fffbed',null);
  outline(c,'M10 4 L20 10 L16 6 L35 14 L32 10 L54 17 L51 11 L43 9 L46 13 L27 6 L28 10Z M92 6 L106 16 L103 10 L97 7Z','#dfb69c',null);
  c.restore();
  if(amount>.27)clasp(c,u-(u-x)*.15,v+12,Math.min(.90,amount*.87));
}
function cuff(c,[x,y,r,rotation,hidden]){
  if(hidden)return;
  c.save();c.translate(x,y);c.rotate(rotation);c.scale(r/32,r/32);
  outline(c,'M-15 -4 L-12 -17 L1 -31 L16 -14 L16 -3 L1 5Z',bright(c));
  outline(c,'M1 -27 L12 -14 L3 -15 L0 -6 L-9 -14Z','#fbf1e7',null);
  outline(c,'M-33 1 Q-28 -11 -12 -10 L-14 -13 Q-3 -12 2 -8 Q16 -14 26 -8 L24 -6 Q34 -3 35 7 L30 5 Q28 15 18 15 L17 11 Q9 17 0 18 L1 14 Q-11 19 -20 14 L-18 11 L-30 13 L-28 5 L-35 7Z',cream(c),dark,2.7);
  outline(c,'M-29 2 Q-21 -10 -9 -6 L-10 -9 Q0 -7 3 -4 L19 -7 L14 -3 Q25 -4 30 3 L16 0 L19 6 L4 0 L-5 5 L-4 0 L-20 6 L-17 0Z','#fff8e7',null);
  outline(c,'M-27 8 L-18 5 L-21 10 L-12 9 L-13 12 L-3 10 L0 7 L-2 12 L14 7 L9 13 L1 15 L2 12 L-12 15 L-18 13 L-16 9 L-27 11Z','#d6b099',null);
  c.restore();
}
function blade(c,[rx,ry,tx,ty,width]){
  const len=Math.hypot(tx-rx,ty-ry);
  c.save();c.translate(rx,ry);c.rotate(Math.atan2(ty-ry,tx-rx));
  c.scale(len/100,width/13);
  outline(c,'M-4 -13 L21 -16 Q36 -13 49 -24 Q88 -24 124 0 Q99 2 90 18 Q66 15 52 25 Q30 17 -4 14Z',ramp(c,0,-23,0,24,'#ddd1d8','#fff7f2','#837b92','#e6d9dd'),dark,3.3);
  outline(c,'M1 -7 Q32 -8 52 -17 Q83 -18 111 -2 Q91 -1 85 10 Q67 9 52 17 Q25 10 2 8Z',ramp(c,0,-16,0,16,'#3f5667','#559992','#22394b'),'#403446',1.65);
  outline(c,'M8 3 C27 -5 41 6 52 -6 C61 -14 81 -10 76 -1 C75 4 64 7 62 2 C67 3 72 -4 65 -4 C56 -5 58 8 41 6 Q22 -1 8 3Z','#adefe0',null);
  outline(c,'M49 -22 Q86 -22 118 -1 L83 -14 L50 -19Z M21 17 L51 23 L63 18 L51 19Z','#fff8ed',null);
  outline(c,'M-7 -4 Q-14 -26 -6 -33 Q-2 -16 13 -16 L20 -6 L13 0 L20 8 L10 15 Q-1 16 -8 30 Q-13 19 -7 4 L-10 1Z',bright(c),dark,3);
  outline(c,'M-5 -1 L4 -9 L12 0 L4 9Z','#efa730',dark,2.1);
  outline(c,'M-2 -1 L4 -6 L5 -1 L1 2Z',sheen,null);
  c.restore();
}
function cap(c,head){
  const [x,y,w,a]=head;
  c.save();c.translate(x,y);c.rotate(a);c.scale(w/200,w/200);
  outline(c,'M-104 12 Q-106 -55 -71 -76 Q-19 -107 46 -85 Q96 -69 101 -18 L103 3 Q63 -9 12 8 Q-70 29 -104 12Z',ramp(c,-64,-80,50,10,'#bc7450','#925031','#593225'),dark,4.2);
  outline(c,'M-91 -7 Q-74 -68 -12 -78 Q-70 -57 -76 -8Z M-44 -82 Q23 -106 63 -65 Q16 -86 -44 -82Z','#e49e6d',null);
  outline(c,'M-38 5 Q-45 -71 1 -89 M71 -78 Q46 -56 60 -7',null,'#422728',3.2);
  outline(c,'M-108 -5 Q-70 17 15 -8 Q84 -30 105 -8 L108 6 Q74 -9 14 12 Q-84 37 -105 15Z',ramp(c,0,-14,0,25,'#fff4ea','#b3a4aa','#594e51'),dark,3.8);
  disk(c,-63,11,6,6,'#ffce62',dark,2);
  outline(c,'M57 -1 Q33 -4 32 -24 Q51 -23 55 -12 Q59 -28 77 -30 Q78 -13 57 -1Z','#fbc75c','#593424',2.4);
  outline(c,'M56 -2 L65 -17 L58 -14 L66 -23 L74 -27 Q72 -14 56 -2Z','#fff1aa',null);
  c.restore();
}

// Four independently selectable pieces plus the separate leather cap.
export const pieces={coat:1,legs:2,sword:4,shield:8,cap:16};
const pad=78;
function mask(make,w,h,x,y,fn){
  const cv=make(w,h),g=cv.getContext('2d',{willReadFrequently:true});
  g.translate(-x,-y);fn(g);return g.getImageData(0,0,w,h).data;
}
function applyMaterial(p,j,cloth) {
  const v=(p[j]*.29+p[j+1]*.6+p[j+2]*.11)/255;
  const t=Math.max(0,Math.min(1,cloth?(v-.20)*1.5:(v-.18)*1.23));
  p[j]=15+48*t;p[j+1]=32+81*t;p[j+2]=38+76*t;
}
function reverse(c,[x,y,rx,ry,a]){
  c.save();c.translate(x-rx*.13,y);c.rotate(a);c.scale(rx/57,ry/73);
  outline(c,'M-47 -35 L-38 -76 L-17 -60 L0 -66 L20 -59 L38 -76 L46 -36 L59 -28 Q54 23 0 81 Q-55 26 -60 -27Z',
    ramp(c,-45,-52,52,69,'#75697d','#eee4e0','#958b9a','#6a5f75'),dark,3.5);
  outline(c,'M-37 -31 L-33 -56 L-16 -47 L1 -53 L16 -47 L31 -57 L37 -30 L47 -22 Q38 18 0 64 Q-37 20 -47 -20Z',
    ramp(c,-50,-16,45,36,'#0d2933','#346c6d','#20313d'),dark,3);
  outline(c,'M-32 -19 Q0 -43 34 -19 L23 15 L1 45 L-23 13Z','#55372d',dark,2.7);
  outline(c,'M-14 -36 L0 -39 L7 37 L-5 40Z','#8d5a42',dark,3);
  for(const yy of [-28,29])disk(c,-5,yy,4,4,'#f5c373',dark,2);
  c.restore();
}
function makeParts(make,images,f,i) {
  const extra=trim(i);
  const [x,y,w,h]=f.rect;
  const cell=make(w,h),g=cell.getContext('2d',{willReadFrequently:true});
  const sx=i>0&&i<9?(i-1)%4*424:x,sy=i>0&&i<9?Math.floor((i-1)/4)*512:y;
  const atlas=!i?images.idle:i<9?images.run:i<18?images.combo:images.between;
  g.drawImage(atlas,sx,sy,w,h,0,0,w,h);
  const all=g.getImageData(0,0,w,h);
  const cloth=mask(make,w,h,x,y,c=>{c.fill(polygon(f.pants))});
  const top=mask(make,w,h,x,y,c=>{c.fill(polygon(f.shirt))});
  const sword=mask(make,w,h,x,y,c=>{
    const [a,b,u,v,r]=f.mount;
    c.translate(a,b);c.rotate(Math.atan2(v-b,u-a));const len=Math.hypot(u-a,v-b);
    c.fill(polygon([-14,-r*1.9,5,-r*1.55,len*.74,-r*1.16,len+9,0,len*.74,r*1.16,3,r*1.42,-14,r*1.87]));
  });
  const shield=mask(make,w,h,x,y,c=>{
    const [a,b,rx,ry,angle]=f.shield;c.beginPath();c.ellipse(a,b,rx+3,ry+3,angle,0,tau);c.fill();
    c.globalCompositeOperation='destination-out';
    if(extra.grip)c.fill(polygon(extra.grip));
    else {c.beginPath();c.ellipse(...f.hand,0,0,tau);c.fill()}
  });
  const leg=make(w,h),body=make(w,h),front=make(w,h),uncovered=make(w,h);
  const pants=g.createImageData(w,h),armor=g.createImageData(w,h),steel=g.createImageData(w,h),free=g.createImageData(w,h);
  const p=all.data;
  for(let j=0;j<p.length;j+=4){
    let a=j+3;if(!p[a])continue;
    const r=p[j],green=p[j+1],b=p[j+2];
    const blue=b-r>7&&b-green>3;
    const sw=sword[a]>75;
    const tan=r>63&&r-green>=8&&green-b>=5&&green>=r*.68&&r-green<60;
    const low=cloth[a]>88&&tan&&!sw;
    const gx=x+(j/4)%w,gy=y+Math.floor((j/4)/w);
    const [ax,ay,rx,ry]=f.shield;
    // Keep the figure-side half of the guard. Only trim its outer silhouette.
    const topEdge=gy<ay-ry*.39;
    const far=topEdge ? (extra.cheek ?? -.14) : ((i<9||i===10)&&gy>ay+ry*.52) ? -.55 : -.14;
    const outer=extra.rear ? gx<ax-rx*.06 || gy<ay-ry*.49 && gx<ax+rx*.37 : gx>ax+rx*far;
    const back=shield[a]>64&&outer&&!blue&&!low&&!sw;
    const upper=top[a]>96&&blue&&!sw&&!back;
    const to=(img)=>{for(let k=0;k<4;k++)img.data[j+k]=p[j+k]};
    if(low){to(pants);applyMaterial(pants.data,j,true)}
    if(upper){to(armor);applyMaterial(armor.data,j,false)}
    if(sw)to(steel);
    if(!back)to(free);
  }
  for(const [cv,raw] of [[leg,pants],[body,armor],[front,steel],[uncovered,free]])cv.getContext('2d').putImageData(raw,0,0);
  return {cell,leg,body,front,uncovered,extra};
}
export function createLook(make,images,data){
  const prepared=[],cache=new Map();
  function drawFrame(i,bits){
    const id=bits*24+i;
    if(cache.has(id))return cache.get(id);
    const f=data.frames[i],part=prepared[i]??=makeParts(make,images,f,i);
    const [x,y,w,h,px,py,scale=.25]=f.rect;
    const {cell,leg,body,front,uncovered,extra}=part;
    const canvas=make(w+pad*2,h+pad*2),c=canvas.getContext('2d');
    c.translate(pad-x,pad-y);c.lineJoin='round';c.lineCap='round';
    const shield=!!(bits&8);
    if(shield&&extra.rear)reverse(c,f.shield);
    c.drawImage(shield?uncovered:cell,x,y);
    if(bits&1)c.drawImage(body,x,y);
    if(bits&2){
      c.drawImage(leg,x,y);
      for(const boot of extra.shins)cuff(c,boot);
    }
    if(bits&1)collar(c,extra.collar,extra.band);
    if(bits&16){
      const [a,b,d,theta]=f.head;
      c.save();c.translate(a,b);c.rotate(theta);
      c.globalCompositeOperation='destination-out';
      c.fillRect(-d,-d*1.18,d*2,d*1.17);c.restore();
      cap(c,f.head);
      if(f.headFront){c.save();c.clip(polygon(f.headFront));c.drawImage(cell,x,y);c.restore()}
    }
    if(shield&&!extra.rear) {
      const [cx,cy,rx,ry,theta]=f.shield;
      c.save();c.translate(cx+rx*.28,cy+ry*([9,11,12].includes(i) ? .20 : .055));c.rotate(theta);
      c.drawImage(images.shield,-rx*1.38,-ry*1.24,rx*2.76,ry*2.48);c.restore();
      if(extra.grip&&[10,19,21].includes(i)){
        c.save();c.clip(polygon(extra.grip));c.drawImage(cell,x,y);c.restore();
      }
    }
    // In the raised transition a second rim in the flattened atlas protrudes behind the belt.
    if(shield&&i===22){
      c.save();c.globalCompositeOperation='destination-out';
      c.fill(polygon([278,1248,285,1244,335,1249,355,1290,348,1356,310,1351,294,1343,282,1333,276,1315,289,1299,281,1280]));
      c.restore();
    }
    if(bits&4)blade(c,f.mount);
    else if(bits)c.drawImage(front,x,y);
    const frame={canvas,pivot:[px-x+pad,py-y+pad],scale};
    cache.set(id,frame);
    if(cache.size>64)cache.delete(cache.keys().next().value);
    return frame;
  }
  function paint(c,i,bits,x,y,zoom,direction,age){
    const {canvas,pivot,scale}=drawFrame(i,bits);
    const k=scale*data.unit*zoom;
    c.save();c.translate(x,y);c.scale(direction*k,k);c.translate(-pivot[0],-pivot[1]);
    if(i===0){
      const dy=-1.2*(1-Math.cos(2*Math.PI*age/3.7));
      const w=canvas.width,neck=218+pad,boot=400+pad;
      c.drawImage(canvas,0,0,w,neck,0,dy,w,neck);
      c.drawImage(canvas,0,neck,w,182,0,neck+dy,w,182-dy);
      c.drawImage(canvas,0,boot,w,112+pad,0,boot,w,112+pad);
    } else c.drawImage(canvas,0,0);
    c.restore();
  }
  return {drawFrame,paint};
}
