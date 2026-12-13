import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { paintWalkMarker } from '../../art/proposals/walk-marker-v96/paint-walk-marker.mjs';
import { presses } from './presses.mjs';
import { samples } from './samples.mjs';
import { root, asset, createCanvas, GlobalFonts, scenery, paintScene } from './scenery.mjs';

for (const [id, name] of [['Normal','Medium'],['Heavy','SemiBold']]) {
  if (!GlobalFonts.registerFromPath(root + 'previews/field-hud/prompt/Prompt-' + name + '.ttf', id)) throw Error(name);
}
const shots = samples();
const out = root + 'coord/screens-v96/';
mkdirSync(out, {recursive:true});
const finish = (canvas,name) => writeFileSync(out + name + '.png',canvas.toBuffer('image/png'));
const board = await asset('quest-ui-v71/quest-board.png');
const crest = await asset('quest-ui-v71/guild-crest.png');
const sampleList = [shots.bridge, shots.bank, shots.failure];
const title = ['เดินไปยังจุดที่คลิก','ขยับจุดหมาย','ไปไม่ได้'];
const labels = [
  ['คลิกบนสะพาน','วงแสงฟ้าขาวบอกจุดที่เลือก'],
  ['คลิกลงน้ำใกล้ฝั่ง','ลูกศรโค้งชี้จุดที่เดินถึงบนฝั่ง'],
  ['หาเส้นทางไม่ได้','กากบาทขึ้นตรงที่คลิก  ·  ภาพจำลอง'],
];
const W = 1920, H = 1080;
const panelW = 578, panelH = 790, left = 63, top = 172, dx = 608;
const winW = 554, winH = 432;
function text(c, label, x, y, size, color, bold = true) {
  c.font = size + 'px ' + (bold ? 'Heavy' : 'Normal');
  c.textAlign = 'center';
  c.fillStyle = color;
  c.fillText(label,x,y + 0.34*size);
}
function box(c, x, y, w, h, r, color) {
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fillStyle = color;
  c.fill();
}
function circle(c,x,y,r,color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x,y,r,0,2*Math.PI);
  c.fill();
}
function frame(c,x,y) {
  c.save();
  c.translate(x,y);
  c.shadowColor = '#0d120cdf';
  c.shadowBlur = 24;
  c.shadowOffsetY = 9;
  box(c,5,5,panelW-10,panelH-10,14,'#3b2516');
  c.shadowColor = 'transparent';
  const X = [0,96,board.width-96,board.width], Y = [0,120,board.height-116,board.height];
  const X2 = [0,50,panelW-50,panelW], Y2 = [0,90,panelH-32,panelH];
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
    c.drawImage(board,X[i],Y[j],X[i+1]-X[i],Y[j+1]-Y[j],X2[i],Y2[j],X2[i+1]-X2[i]+.25,Y2[j+1]-Y2[j]+.25);
  }
  c.restore();
}
function decoration(c,x,y,dir) {
  c.save();c.translate(x,y);c.scale(dir,1);
  const g=c.createLinearGradient(0,0,485,0);
  g.addColorStop(0,'#ffdb8d');g.addColorStop(1,'#c69a4000');
  box(c,0,-1,485,2,1,g);
  for(const [a,b] of [[0,13],[22,6]]) {
    c.save();c.translate(a,0);c.rotate(Math.PI/4);
    box(c,-b/2,-b/2,b,b,1,'#e3ad56');
    box(c,-b/4,-b/4,b/2,b/2,1,'#fff3c3');
    c.restore();
  }
  c.restore();
}
const backdrop = await scenery(shots.bridge,W,H,0.805,4230,2050);
const base = createCanvas(W,H);
const bg = base.getContext('2d');
bg.drawImage(backdrop.floor,0,0);
bg.drawImage(backdrop.front,0,0);
const shade=bg.createLinearGradient(0,0,0,H);
shade.addColorStop(0,'#071e1cf5');shade.addColorStop(.43,'#092319b8');shade.addColorStop(1,'#081e1af2');
box(bg,0,0,W,H,0,shade);
bg.drawImage(crest,663,58,74,74);
text(bg,'จุดหมายเมื่อคลิกขวา',1005,95,51,'#fff2c9');
decoration(bg,610,95,-1);decoration(bg,1310,95,1);
const scenes = [],insets = [];
for (let i=0;i<3;i++) {
  const s = sampleList[i], m = s.marker, x = left + dx*i, mid = x + panelW/2;
  frame(bg,x,top);
  text(bg,title[i],mid,top+49,33,'#fff4cf');
  text(bg,labels[i][0],mid,top+642,30,'#174435');
  text(bg,labels[i][1],mid,top+695,23,'#61462d',false);
  const scene = await scenery(s,winW,winH,0.805,(s.origin.x + m.x)*.5,m.y-41);
  scenes.push(scene);
  const close = await scenery(s,164,164,1.46,m.x,m.y-15);
  const medallion = createCanvas(164,164);

  insets.push({medallion,close});
}

function mouse(c) {
  c.beginPath(); c.moveTo(0,0); c.lineTo(6,31);c.lineTo(13,23);c.lineTo(22,34);
  c.lineTo(28,29);c.lineTo(19,18);c.lineTo(29,14);c.closePath();
  c.lineJoin='round'; c.strokeStyle='#1e221c'; c.lineWidth=4;c.stroke();
  c.fillStyle='#fff7d5';c.fill(); c.lineWidth=1.5;c.strokeStyle='#f4be62'; c.stroke();
}
const sheet=createCanvas(W,H),c=sheet.getContext('2d');
function states(calm=false) {
  c.drawImage(base,0,0);
  for (let i=0;i<3;i++) {
    const s=sampleList[i], scene=scenes[i], x=left+dx*i, mid=x+panelW/2;
    c.save();
    c.translate(x+12,top+86);
    c.beginPath();c.rect(0,0,winW,winH);c.clip();
    paintScene(c,scene,s,.31,{still:true,calm});
    c.restore();
    box(c,x+12,top+518,winW,5,0,'#743e1f');
    box(c,x+12,top+520,winW,2,0,'#e6ac4e');
    const y = top+511;
    circle(c,mid,y+3,91,'#301a11');
    circle(c,mid,y,90,'#6a3919');circle(c,mid,y,88,'#f6bd4d');
    circle(c,mid,y-1,86,'#ffefaa');circle(c,mid,y,84,'#472914');
    c.save();c.beginPath();c.arc(mid,y,82,0,Math.PI*2);c.clip();
    const {medallion,close}=insets[i];
    paintScene(medallion.getContext('2d'),close,s,.31,{markerOnly:true,calm});
    c.drawImage(medallion,mid-82,y-82);c.restore();
  }
  const note=calm ? 'ลดการเคลื่อนไหว   ·   วงอยู่กับที่แล้วค่อยจาง' : 'คลิกขวาเพื่อเดิน   ·   แสดงเฉพาะจุดหมาย  0.42  วินาที';
  text(c,note,960,1016,25,'#f9e5b6',false);
}

states();
finish(sheet,'V96-states');
states(true);
finish(sheet,'V96-calm');

// Enlarged light studies above two actual-size crops with matching endpoints.
const stages = [.13,.19,.31];
const names = ['แสงโค้งเข้าหากัน','แตะพื้น','วงแสงแผ่ออก'];
const ink = '#93e6ff';
const landscape = createCanvas(W,H), l = landscape.getContext('2d');
l.drawImage(backdrop.floor,0,0);
l.drawImage(backdrop.front,0,0);
const fog = l.createLinearGradient(0,0,0,H);
fog.addColorStop(0,'#06181deb');
fog.addColorStop(.25,'#0b1e2bcb');
fog.addColorStop(.47,'#091e1cf0');
fog.addColorStop(1,'#071c19f3');
box(l,0,0,W,H,0,fog);
l.drawImage(crest,674,28,66,66);
text(l,'จุดหมายเมื่อคลิกขวา',1005,61,49,'#fff3cd');
decoration(l,618,61,-1);
decoration(l,1302,61,1);
const cols=[351,960,1569], rw=580, rh=238;
const strips=[];
for(const [key,pc,y] of [['bridge',100,490],['square',150,748]]) {
  const s = shots[key], z=.805*pc/100;
  const pic=await scenery(s,rw,rh,z,(s.origin.x+s.marker.x)/2,s.origin.y-(pc===100?36:43));
  strips.push({pic,s,y,pc});
}
function trim(g,x,y) {
  box(g,x-5,y-5,rw+10,rh+10,15,'#130f0b');
  const metal = g.createLinearGradient(0,y,0,y+rh);
  for (const [offset,tint] of [[0,'#f9d68c'],[.35,'#9e6c28'],[.8,'#d4a962'],[1,'#ffe3a0']]) metal.addColorStop(offset,tint);
  box(g,x-3,y-3,rw+6,rh+6,13,metal);
  box(g,x-1,y-1,rw+2,rh+2,11,'#402a16');
}
for(const [j,x] of cols.entries()) {
  const a=l.createRadialGradient(x,254,5,x,254,217);
  a.addColorStop(0,ink+'1c');
  a.addColorStop(1,ink+'00');
  box(l,x-230,80,460,450,0,a);
  if(j<2) {
    const d=l.createLinearGradient(0,110,0,450);
    d.addColorStop(0,'#ffe2a000'); d.addColorStop(.65,'#ffe2a058'); d.addColorStop(1,'#ffe2a000');
    box(l,x+304,110,1.5,340,0,d);
  }
  const tx=x-126;
  l.save();l.translate(tx,438);l.rotate(Math.PI/4);
  box(l,-16,-16,32,32,4,'#102932');
  l.strokeStyle=ink;l.lineWidth=1.6;l.stroke();l.restore();
  text(l,String(j+1),tx,438,21,ink);
  text(l,names[j],x+22,438,30,'#fff4d6');
  text(l,stages[j].toFixed(2)+' วิ',x,136,23,'#caedff',false);
  for (const {y} of strips) trim(l,x-rw/2,y);
}
c.drawImage(landscape,0,0);
for(const [j,x] of cols.entries()) {
  const t = stages[j];
  c.save();
  c.translate(x,281);
  c.scale(3.36,3.36);
  paintWalkMarker(c,t,{x:0,y:0,result:'direct'});
  c.restore();
  for(const {pic,s,y,pc} of strips) {
    c.save();
    c.translate(x-rw/2,y);
    c.beginPath();c.roundRect(0,0,rw,rh,10);c.clip();
    paintScene(c,pic,s,t,{still:true});
    box(c,rw-91,12,78,33,15,'#081915b8');
    text(c,pc+'%',rw-52,29,18,'#fff4d7');
    c.restore();
  }
}
text(c,'หนึ่งครั้งใช้เวลา  0.42  วินาที     ·     วงในจางก่อนวงนอก',960,1035,25,'#efdaaa',false);
finish(sheet,'V96-overview');

if (process.argv.includes('--motion')) {
  const w=1280, h=720, fps=60;
  const video=createCanvas(w,h);
  const v=video.getContext('2d');
  const plate=createCanvas(w,h), surface=plate.getContext('2d');
  const zoom=2.15;
  const plaza=await scenery(shots.square,w,h,zoom,3860,1335);
  paintScene(surface,plaza,shots.square,-1,{still:true});
  const shadow=surface.createRadialGradient(.54*w,.54*h,15,.54*w,.54*h,790);
  shadow.addColorStop(0,'#07163036');
  shadow.addColorStop(1,'#101f38ae');
  box(surface,0,0,w,h,0,shadow);
  function label(title,width) {
    box(v,28,25,width,48,15,'#102f2beb');
    v.lineWidth=1.5; v.strokeStyle='#dfbf7f';v.stroke();
    text(v,title,28+width/2,49,22,'#fff1ce');
  }
  function sequence(t) {
    v.drawImage(plate,0,0);
    for(const [start,x,y] of presses) {
      v.save();v.translate(w*x,h*y);v.scale(zoom,zoom);
      paintWalkMarker(v,t-start,{x:0,y:0,result:'direct'});
      v.restore();
    }
    const j=presses.findIndex(([start])=>start>t);
    const [a,x,y]=presses.at(j===-1?-1:j-1);
    const [b,u,r]=presses[j]??[3,.53,.52];
    const d=Math.max(0,Math.min(1,(t-a)/(b-a)));
    const f=d*d*(3-2*d);
    v.save();
    if(!j) v.translate(u*w,r*h);
    else v.translate(w*(x+(u-x)*f),h*(y+(r-y)*f));
    v.scale(.56,.56);
    mouse(v);
    v.restore();
    label('คลิกต่อเนื่อง   ·   1×',218);
  }
  const landscapes={};
  for (const [kind,scale] of [['bridge',1.84],['square',1.84]]) {
    const sample=shots[kind], {origin,marker}=sample;
    landscapes[kind]=await scenery(sample,w,h,scale,(origin.x+marker.x)/2,origin.y-66);
  }
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x720',
    '-framerate',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','15',
    '-pix_fmt','yuv420p','-movflags','+faststart',out+'V96-motion.mp4'],{stdio:['pipe','inherit','inherit']});
  const closed=once(ff,'close');
  async function send() {
    const data=Buffer.from(v.getImageData(0,0,w,h).data.buffer);
    if(!ff.stdin.write(data)) await once(ff.stdin,'drain');
  }
  for(let i=0;i<fps*3;i++) {
    sequence(i/fps);
    await send();
  }
  for(let i=0;i<fps*2;i++) {
    v.save();
    v.translate(w/2,h/2);
    v.scale(1.85,1.85);
    v.drawImage(plate,-w*.55,-h*.50);
    v.scale(zoom,zoom);
    paintWalkMarker(v,(i-8)/(4*fps),{x:0,y:0,result:'direct'});
    v.restore();
    label('ภาพช้า   ·   0.25×',215);
    await send();
  }
  for(const key of ['bridge','square']) {
    const sample=shots[key], scene=landscapes[key];
    for(let i=0;i<105;i++) {
      const t=(i-12)/fps;
      paintScene(v,scene,sample,t);
      if (i<18) {
        v.save();
        const approach=Math.max(0,1-i/10)**2;
        v.translate(scene.sx(sample.click.x)+approach*112,scene.sy(sample.click.y)+approach*74);
        v.globalAlpha=Math.min(1,(18-i)/6);
        mouse(v);
        v.restore();
      }
      label((key==='bridge'?'ทุ่งใบอ่อน':'ลานหมู่บ้าน')+'   ·   1×',218);
      await send();
    }
  }
  ff.stdin.end();
  if((await closed)[0]!==0) throw Error('Video export failed');
}
for (const [w,h,key,pc] of [[1920,1080,'bridge',100],[1366,768,'bank',150],[1366,768,'square',100]]) {
  const s=shots[key], field=await scenery(s,w,h,.805*pc/100,s.origin.x,s.origin.y);
  const full=createCanvas(w,h);
  paintScene(full.getContext('2d'),field,s,.31,{still:true});
  finish(full,'V96-'+key+'-'+pc);
}
console.log('Exported V96 static art'+(process.argv.includes('--motion')?' and video':''));
