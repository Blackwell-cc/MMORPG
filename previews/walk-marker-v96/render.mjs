import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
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
  ['คลิกบนสะพาน','วงทองบอกจุดที่เลือก'],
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
  const close = await scenery(s,164,164,2.14,m.x,m.y-2);
  const medallion = createCanvas(164,164);
  paintScene(medallion.getContext('2d'),close,s,.20,{markerOnly:true});
  insets.push(medallion);
}

function mouse(c) {
  c.beginPath(); c.moveTo(0,0); c.lineTo(6,31);c.lineTo(13,23);c.lineTo(22,34);
  c.lineTo(28,29);c.lineTo(19,18);c.lineTo(29,14);c.closePath();
  c.lineJoin='round'; c.strokeStyle='#1e221c'; c.lineWidth=4;c.stroke();
  c.fillStyle='#fff7d5';c.fill(); c.lineWidth=1.5;c.strokeStyle='#f4be62'; c.stroke();
}
const sheet=createCanvas(W,H),c=sheet.getContext('2d');
function draw(t,still=false,calm=false) {
  c.drawImage(base,0,0);
  for (let i=0;i<3;i++) {
    const s=sampleList[i], scene=scenes[i], x=left+dx*i, mid=x+panelW/2;
    c.save();
    c.translate(x+12,top+86);
    c.beginPath();c.rect(0,0,winW,winH);c.clip();
    paintScene(c,scene,s,t,{still,calm});
    if (!still && t < .10) {
      c.save();c.globalAlpha=Math.min(1,(.1-t)*10);
      c.translate(scene.sx(s.click.x),scene.sy(s.click.y));
      mouse(c);
      c.restore();
    }
    c.restore();
    box(c,x+12,top+518,winW,5,0,'#743e1f');
    box(c,x+12,top+520,winW,2,0,'#e6ac4e');
    const y = top+511;
    circle(c,mid,y+3,91,'#301a11');
    circle(c,mid,y,90,'#6a3919');circle(c,mid,y,88,'#f6bd4d');
    circle(c,mid,y-1,86,'#ffefaa');circle(c,mid,y,84,'#472914');
    c.save();c.beginPath();c.arc(mid,y,82,0,Math.PI*2);c.clip();
    c.drawImage(insets[i],mid-82,y-82);c.restore();
  }
  const note=calm ? 'ลดการเคลื่อนไหว   ·   วงอยู่กับที่แล้วค่อยจาง' : 'คลิกขวาเพื่อเดิน   ·   แสดงเฉพาะจุดหมาย  0.56  วินาที';
  text(c,note,960,1016,25,'#f9e5b6',false);
}

draw(.20,true);
finish(sheet,'V96-overview');
if (process.argv.includes('--motion')) {
  const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080',
    '-framerate','30','-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16',
    '-pix_fmt','yuv420p','-movflags','+faststart',out+'V96-motion.mp4'],{stdio:['pipe','inherit','inherit']});
  const closed=once(ff,'close');
  // The two passes show normal and reduced motion. Freeze at rest before a cut.
  for (const calm of [false,true]) for(let i=0;i<81;i++) {
    draw((i-16)/30,false,calm);
    const data=Buffer.from(c.getImageData(0,0,W,H).data.buffer);
    if(!ff.stdin.write(data)) await once(ff.stdin,'drain');
  }
  ff.stdin.end();
  if((await closed)[0]!==0) throw Error('Video export failed');
}
for (const [w,h,key,pc] of [[1920,1080,'bridge',100],[1366,768,'bank',150],[1366,768,'square',100]]) {
  const s=shots[key], field=await scenery(s,w,h,.805*pc/100,s.origin.x,s.origin.y);
  const full=createCanvas(w,h);
  paintScene(full.getContext('2d'),field,s,.20,{still:true});
  finish(full,'V96-'+key+'-'+pc);
}
console.log('Exported V96 static art'+(process.argv.includes('--motion')?' and video':''));
