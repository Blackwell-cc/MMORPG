// Artwork lives in joint-local coordinates. No frame number, clock or action state.
import { RAD } from "../../../../../../../previews/warrior-rig-v99/skeleton.mjs";
const dark='#32222a', sheen='#fff7ee';
const geometry=new Map();
function outline(c,d,col,edge=dark,w=2.7){
  let p=d;
  if(typeof d==='string'){
    p=geometry.get(d);
    if(!p){p=new Path2D(d);geometry.set(d,p)}
  }
  if(col){c.fillStyle=col;c.fill(p)}
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
}
function ramp(c,x,y,u,v,...cols){
  const g=c.createLinearGradient(x,y,u,v);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g;
}
function disk(c,x,y,rx,ry,col,line,w=2){
  const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,2*Math.PI);outline(c,p,col,line||null,w);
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

function pivot(c,node,fn,angle=0){
  c.save();c.translate(node.x,node.y);c.rotate((node.a+angle)*RAD);fn();c.restore();
}
function head(c,images){
  // Approved V8 head sprite. Ignore the collar below the jaw.
  c.save();c.translate(-147,-187);
  c.clip(new Path2D('M0 0 H300 V201 L207 201 L190 198 Q176 203 151 197 L130 190 L115 187 L97 191 L85 187 L63 188 L27 179 L10 164Z'));
  c.drawImage(images.face,0,0);c.restore();
}
const tea=(c,x=-27,u=28)=>ramp(c,x,0,u,6,'#162c38','#356262','#427876','#1e3941');
const leather=c=>ramp(c,-22,-12,33,8,'#5e3427','#ad6645','#89472f','#4c2a22');
function torso(c,img,wolf){
  if(!wolf){c.drawImage(img.parts,872,0,346,415,-80,-137,171,188);return}
  // Split panels, cream binding, bronze belt and fur mantle.
  outline(c,'M-45 -109 Q4 -139 50 -108 L55 -66 L48 -22 L76 19 Q47 39 12 38 L8 23 L5 41 Q-44 35 -70 16 L-47 -24 L-54 -57Z',tea(c,-64,56),dark,4);
  outline(c,'M-61 9 Q-28 24 -3 24 L-1 -12 L9 -14 L5 38 Q-43 33 -68 16Z M12 -16 L22 -13 L25 24 Q47 22 67 11 L73 18 Q52 31 13 36Z','#f1d5b1',dark,2);
  outline(c,'M-17 -40 L-32 19 L-48 14 L-29 -28Z M33 -26 L51 20 L37 24Z','#203942',null);
  outline(c,'M-45 -81 L-29 -110 L36 -100 L48 -62 L42 -24 Q8 -15 -39 -27Z',ramp(c,0,-92,0,-26,'#22404b','#487f78','#193544'));
  outline(c,'M-41 -31 Q2 -19 48 -30 L54 -10 Q14 1 -48 -10Z',leather(c),dark,4);
  outline(c,'M-45 -19 L-17 -17 L-25 8 Q-55 9 -62 -3Z','#72402e');
  outline(c,'M-47 -24 L-15 -21 L-21 -6 Q-47 -5 -57 -13Z','#925840');
  disk(c,-35,-12,4,4,'#dfa455',dark);
  outline(c,'M7 -29 L34 -30 L35 -8 L8 -7Z',bright(c));
  outline(c,'M13 -24 L29 -25 L29 -14 L14 -13Z','#4f3028','#432a28',2);
  outline(c,'M22 -20 L32 -20',null,'#f4dcb9',3);
  outline(c,'M-46 -114 Q-44 -137 -11 -135 L36 -126 L57 -107 Q58 -78 21 -75 Q-37 -84 -46 -114Z',tea(c,-42,46),dark,4);
  outline(c,'M-37 -113 Q-3 -89 47 -100 Q11 -78 -37 -113Z','#182e3a',null);
  collar(c,[-46,-103,49,-82,1],[-43,-37,37,-78]);
}
// One flexible silhouette in ankle coordinates. The upper contour follows
// the shin. The lower edge and toe remain rigid in the foot's own basis.
function boot(c,b,wolf,near){
  const a=b.ankle;
  pivot(c,a,()=>{
    const t=(b.knee.a-90-a.a)*RAD;
    const cs=Math.cos(t),sn=Math.sin(t);
    const to=(x,y)=>[x*cs-y*sn,x*sn+y*cs];
    const tilt=Math.min(.82,Math.max(-.65,Math.atan2(sn,cs)));
    const W=near?54:63;
    const [lx,ly]=to(-26,-62),[rx,ry]=to(26,-62);
    const [ox,oy]=to(-23,-42),[ix,iy]=to(23,-42);
    const seam=26+tilt*12;
    const path=new Path2D();
    path.moveTo(lx,ly);
    path.bezierCurveTo(ox,oy,-28+tilt*7,-31,-29,-5);
    path.quadraticCurveTo(-31,6,-30,16);
    path.bezierCurveTo(-20,22,W-16,22,W-1,16);
    path.bezierCurveTo(W+4,2,W-1,-14,W-11,-19);
    path.bezierCurveTo(W-18,-23,seam+2,-21,seam,-26);
    path.bezierCurveTo(seam,-30,ix,iy,rx,ry);
    path.quadraticCurveTo(...to(0,-66),lx,ly);
    path.closePath();
    c.save();c.clip(path);
    c.fillStyle=ramp(c,-28,-20,W,-29,'#452627','#84503c','#ac6746','#8e4e35','#623426');
    c.fillRect(-99,-110,200,144);
    // Broad curved folds stop at the instep so there is no horizontal ankle seam.
    c.save();c.rotate(t);
    outline(c,'M-34 -69 L31 -69 L31 -48 Q7 -48 -8 -42 L-29 -38Z','#48262795',null);
    outline(c,'M-30 -38 Q-21 -31 -3 -33 L-22 -26 L-25 -17 L-34 -22Z','#5e352b',null);
    outline(c,'M-14 -40 Q-6 -45 6 -44 L-4 -39 L-15 -37Z','#cd8456',null);
    c.restore();
    const cap=new Path2D();
    cap.moveTo(-15,10);cap.bezierCurveTo(-13,-14,5,-25,seam,-22);
    cap.quadraticCurveTo(W+7,-23,W+5,13);cap.closePath();
    outline(c,cap,ramp(c,0,-25,0,12,'#b77150','#a55d40','#75402e'),null);
    outline(c,'M-15 8 Q-14 -10 2 -17 Q11 -21 17 -20',null,'#693723',2.3);
    outline(c,'M-9 5 Q-4 -11 16 -14 Q3 -10 -3 6Z','#c67b54',null);
    outline(c,'M-3 -10 Q4 -17 13 -17 Q2 -13 -3 -5Z','#e39662',null);
    disk(c,W-20,-12,8,3,'#e6a066');
    outline(c,'M-33 0 Q-23 7 1 6 Q39 9 69 2 L67 28 L-34 26Z',
      ramp(c,-23,0,W,0,'#502927','#945038','#623626'),dark,3);
    outline(c,'M-28 6 Q-14 11 18 10 Q-9 15 -28 11Z','#c88256',null);
    if(!near){c.fillStyle='#34141c22';c.fillRect(-95,-105,190,140)}
    c.restore();
    outline(c,path,null,dark,3.9);
  });
  // One cuff anchored to the knee, with the shin top under its lower edge.
  pivot(c,b.knee,()=>{
    if(wolf)cuff(c,[0,3,32,0]);
    else{
      outline(c,'M-30 -9 Q-5 -5 29 -10 L35 12 L18 20 L12 7 L9 22 Q-21 23 -35 11Z',leather(c),dark,3.8);
      outline(c,'M-24 -5 L-5 -4 L-20 -1 L-27 9Z','#d18b64',null);
    }
  },-90);
}
function leg(c,b,wolf,near){
  pivot(c,b.hip,()=>{
    outline(c,'M-25 -6 Q-21 -21 5 -22 Q27 -23 28 -6 L30 50 Q35 78 22 86 Q2 101 -22 84 Q-31 72 -27 53Z',
      wolf?tea(c):ramp(c,-26,0,25,15,'#996b54','#deb997','#cca88e','#a07761'),dark,3.8);
    outline(c,'M-26 23 Q-14 33 12 36 L-5 41 L12 49 Q-13 45 -25 40 L-22 56 L-28 59Z',wolf?'#1e3b40':'#9a735d',null);
    outline(c,'M21 25 L21 47 L6 41Z',wolf?'#4e827a':'#eed2b6',null);
  },-90);
  boot(c,b,wolf,near);
}
function armParts(c,b,wolf){
  pivot(c,b.shoulder,()=>{
    outline(c,'M-26 2 Q-27 -19 -4 -21 Q23 -23 26 -3 L22 52 Q1 66 -21 53Z',wolf?tea(c):ramp(c,-24,1,28,8,'#16213a','#40577a','#1b2435'),dark,4);
    outline(c,'M-20 32 Q-3 26 23 36 L19 42 Q3 36 -19 40Z','#142535',null);
    outline(c,'M-32 13 Q-31 -22 -10 -27 Q17 -34 29 -7 L34 15 Q-5 4 -32 13Z',ramp(c,-27,-24,20,11,'#867681','#f4e7e6','#baadb3','#8c818d'),dark,3.8);
    outline(c,'M-31 10 Q-9 1 31 10 L35 21 Q8 13 -33 20Z',bright(c),dark,3);
    outline(c,'M-28 7 Q-24 -20 -3 -23 Q-13 -15 -16 5Z','#fff7f2',null);
    disk(c,24,-6,10,10,bright(c),dark,2.9);disk(c,24,-6,6,6,'#d8913e','#6c472b',2);disk(c,22,-9,2.6,2.6,sheen);
  },-90);
  pivot(c,b.elbow,()=>{
    outline(c,'M-21 -6 Q1 -19 22 -7 L20 30 L-18 34Z',ramp(c,-23,0,24,0,'#918190','#fff6f2','#a6979c','#746772'),dark,3.7);
    outline(c,'M-24 -9 Q0 -24 25 -9 L24 1 Q3 -12 -24 2Z',bright(c),dark,3.2);
    outline(c,'M-22 18 Q-7 9 22 17 L19 45 L-19 45Z',leather(c),dark,3.6);
  },-90);
}
function glove(c){
  outline(c,'M-23 2 Q-22 -20 -8 -22 Q7 -26 18 -14 L21 8 Q15 23 0 22 Q-22 20 -23 2Z',leather(c),dark,3.4);
  outline(c,'M-11 18 Q-15 10 -11 5 M-2 21 Q-7 13 -3 8 M8 20 Q2 12 8 7',null,'#482921',2.5);
  outline(c,'M-18 -3 Q-13 -16 -2 -17 Q11 -18 17 -9 L11 3 Q-7 6 -18 -3Z','#965437','#573225',2.3);
  outline(c,'M-14 -8 Q-5 -17 9 -11 L1 -10 L-6 -8Z','#c57c55',null);
}
function sword(c,wolf,drawHand=glove){
  disk(c,-32,0,11,13,wolf?bright(c):'#efb444',dark,3.4);
  outline(c,'M-27 -8 H34 V9 H-27Z','#66372b',dark,3);
  if(wolf)blade(c,[28,0,127,0,13]);
  else{
    outline(c,'M25 -13 L99 -11 L132 0 L99 12 L25 14Z',ramp(c,0,-12,0,14,'#fcf4fa','#dbd5da','#898294','#c9c1c7'),dark,3);
    outline(c,'M31 -9 L97 -8 L121 -1 L33 -1Z',sheen,null);
    outline(c,'M21 -25 Q27 -34 34 -26 L32 25 Q27 33 20 25Z',ramp(c,20,0,34,0,'#a0682f','#ffde71','#bc7b24'),dark,3);
  }
}
function shield(c,img,wolf,drawHand=glove){
  if(wolf){drawHand(c);c.drawImage(img.shield,-30,-81,131,171);return}
  disk(c,22,1,43,69,ramp(c,-14,-53,54,77,'#978490','#fff6f6','#a398a4','#635567'),dark,4);
  disk(c,17,1,34,58,ramp(c,-12,1,43,6,'#34201e','#6c463a','#45271f'),dark,3);
  for(let i=-1;i<=1;i++)disk(c,i?17:37,i*42+1,5,7,'#f5ad3f',dark,2.6);
}
export function dress(c,img,rig,bits){
  c.save();c.lineCap='round';c.lineJoin='round';
  const wolf=!!(bits&1);
  leg(c,rig.far,bits&2,false);leg(c,rig.near,bits&2,true);
  armParts(c,rig.left,wolf);
  pivot(c,rig.chest,()=>torso(c,img,wolf));
  pivot(c,rig.neck,()=>head(c,img));
  pivot(c,rig.left.hand,()=>shield(c,img,bits&8));
  armParts(c,rig.right,wolf);
  pivot(c,rig.right.hand,()=>sword(c,bits&4));
  c.restore();
}

export {head,torso,boot,sword,shield,glove};
export function thigh(c,b,wolf,near){
  pivot(c,b.hip,()=>{
    outline(c,'M-25 -6 Q-21 -21 5 -22 Q27 -23 28 -6 L30 50 Q35 78 22 86 Q2 101 -22 84 Q-31 72 -27 53Z',
      wolf?tea(c):ramp(c,-26,0,25,15,'#996b54','#deb997','#cca88e','#a07761'),dark,3.8);
    outline(c,'M-26 23 Q-14 33 12 36 L-5 41 L12 49 Q-13 45 -25 40 L-22 56 L-28 59Z',wolf?'#1e3b40':'#9a735d',null);
    outline(c,'M21 25 L21 47 L6 41Z',wolf?'#4e827a':'#eed2b6',null);
  },-90);
}

export function upperArm(c,b,wolf){
  pivot(c,b.shoulder,()=>{
    outline(c,'M-26 2 Q-27 -19 -4 -21 Q23 -23 26 -3 L22 52 Q1 66 -21 53Z',wolf?tea(c):ramp(c,-24,1,28,8,'#16213a','#40577a','#1b2435'),dark,4);
    outline(c,'M-20 32 Q-3 26 23 36 L19 42 Q3 36 -19 40Z','#142535',null);
    outline(c,'M-32 13 Q-31 -22 -10 -27 Q17 -34 29 -7 L34 15 Q-5 4 -32 13Z',ramp(c,-27,-24,20,11,'#867681','#f4e7e6','#baadb3','#8c818d'),dark,3.8);
    outline(c,'M-31 10 Q-9 1 31 10 L35 21 Q8 13 -33 20Z',bright(c),dark,3);
    outline(c,'M-28 7 Q-24 -20 -3 -23 Q-13 -15 -16 5Z','#fff7f2',null);
    disk(c,24,-6,10,10,bright(c),dark,2.9);disk(c,24,-6,6,6,'#d8913e','#6c472b',2);disk(c,22,-9,2.6,2.6,sheen);
  },-90);
  }
export function lowerArm(c,b,wolf){
  pivot(c,b.elbow,()=>{
    outline(c,'M-21 -6 Q1 -19 22 -7 L20 30 L-18 34Z',ramp(c,-23,0,24,0,'#918190','#fff6f2','#a6979c','#746772'),dark,3.7);
    outline(c,'M-24 -9 Q0 -24 25 -9 L24 1 Q3 -12 -24 2Z',bright(c),dark,3.2);
    outline(c,'M-22 18 Q-7 9 22 17 L19 45 L-19 45Z',leather(c),dark,3.6);
  },-90);
}
