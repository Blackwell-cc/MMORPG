import {at} from '../warrior-rig-v99/skeleton.mjs';
import {sample as previous,actions as legacy} from '../warrior-rig-v99b/stage.mjs';
import {cycle as oldPeriod,align} from '../warrior-rig-v99b/motion.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {locomotion,profiles,scale} from './gait.mjs';
export const actions={
  ...legacy,
  walk:{label:'เดิน',duration:profiles.walk.period*5},
  jog:{label:'วิ่งเบา',duration:profiles.jog.period*3}
};
export function sample(state){
  const g=profiles[state.action];
  if(!g)return previous(state);
  return locomotion(state.action,state.ms/g.period*g.stride*scale);
}
// Align the two contacts when reviewing a step. The old stride is longer,
// so matched-phase comparison is explicitly separate from the pace in town.
function comparePose(state){
  const g=profiles[state.action];
  if(!g)return previous(state);
  const p=state.ms/g.period;
  return previous({action:'walk',ms:(1-align+p)*oldPeriod});
}
function line(c,p,q,width,col){
  c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function dot(c,p,r,fill,border,w){
  c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
  if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke()}
}
function bones(c,r){
  c.save();c.lineCap='round';c.lineJoin='round';
  const amber='#ffca64',aqua='#77fff1',paper='#fffad4',edge='#102c2a';
  function chain(nodes,col){
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],b=nodes[i];
      line(c,a,b,10,edge);line(c,a,b,5.5,col);
    }
    for(const p of nodes){
      dot(c,p,8,edge,col,2.6);dot(c,p,3.8,paper);
    }
  }
  const shoulders=at(r.chest,0,-84);
  chain([r.head,r.neck,shoulders,r.root],amber);
  chain([r.left.shoulder,shoulders,r.right.shoulder],amber);
  chain([r.far.hip,r.root,r.near.hip],amber);
  for(const [b,col] of [[r.far,amber],[r.near,aqua]]){
    chain([b.hip,b.knee,b.ankle,at(b.ankle,49,12)],col);
  }
  for(const [b,col] of [[r.left,amber],[r.right,aqua]]){
    chain([b.shoulder,b.elbow,b.hand],col);
    dot(c,b.hand,13,'#172d2c',col,3);dot(c,b.hand,6,col);
  }
  c.setLineDash([6,6]);
  line(c,r.right.hand,at(r.right.hand,143,0),3,paper);
  line(c,r.left.hand,at(r.left.hand,31,0),3,paper);
  c.setLineDash([]);dot(c,at(r.right.hand,143,0),5,edge,aqua,2);
  c.restore();
}
function title(c,name,sub,x){
  c.save();c.translate(x,0);c.textAlign='center';
  c.shadowColor='#101609';c.shadowBlur=5;
  c.fillStyle='#fff1c2';c.font='600 30px Prompt';c.fillText(name,0,652);
  c.fillStyle='#ecd9aa';c.font='500 20px Prompt';c.fillText(sub,0,687);
  c.restore();
}
export function drawScene(c,img,state){
  const r=sample(state);
  const {dir=1,bits=15,view='field',overlay=false,detail=false,heading='',caption=''}=state;
  const solo=view==='solo'||view==='field';
  const pan=view==='field'&&profiles[state.action]&&!detail;
  const z=detail?(solo?2.92:1.67):pan?1280/1400:solo?1.105:1.05;
  c.save();c.scale(c.canvas.width/1280,c.canvas.height/720);
  const ofs=pan?((dir*state.ms/actions[state.action].duration*1280)%1280+1280)%1280:0;
  c.save();c.translate(-ofs,0);
  c.drawImage(img.town,0,0,1280,720);
  if(ofs)c.drawImage(img.town,1279.5,0,1280,720);
  c.restore();
  const tint=c.createLinearGradient(0,0,0,720);
  for(const [t,col] of [[0,'#0c221e78'],[.26,'#37291824'],[.73,'#391b090e'],[1,'#051d19f8']])tint.addColorStop(t,col);
  c.fillStyle=tint;c.fillRect(0,0,1280,720);
  const shade=c.createLinearGradient(0,573,0,720);
  shade.addColorStop(0,'#0d241e00');shade.addColorStop(.56,'#0d241ecd');shade.addColorStop(1,'#0b231ee6');
  c.fillStyle=shade;c.fillRect(0,573,1280,147);
  if(view==='rig'){
    c.fillStyle='#092d29e6';c.fillRect(0,0,640,720);
    const glow=c.createRadialGradient(312,345,48,312,345,342);
    glow.addColorStop(0,'#42877870');glow.addColorStop(1,'#21584c00');
    c.fillStyle=glow;c.fillRect(0,0,640,720);
    for(let x=0;x<640;x+=40)line(c,{x,y:0},{x,y:603},1,'#d9ffeb13');
    for(let y=19;y<=600;y+=40)line(c,{x:0,y},{x:640,y},1,'#d9ffeb13');
    line(c,{x:62,y:580},{x:578,y:580},1.8,'#95e7c18a');
  }
  if(!solo){
    line(c,{x:640,y:0},{x:640,y:720},2,'#ebcf8db3');
    for(const y of [24,688]){c.save();c.translate(640,y);c.rotate(Math.PI/4);c.fillStyle='#edc376';c.fillRect(-5,-5,10,10);c.restore()}
  }
  const count=[1,2,4,8].filter(bit=>bit&bits).length;
  for(const x of solo?[640]:[320,960]){
    const left=x===320,sketch=left&&view==='rig',outfit=left&&view==='compare'?0:bits;
    const old=left&&view==='before';
    const pose=old?comparePose(state):r;
    c.save();
    if(!solo){c.beginPath();c.rect(x-320,0,640,720);c.clip()}
    c.translate(x-dir*(detail?22:13),detail?545:580);c.scale(z*dir,z);
    if(!sketch)c.drawImage(img.shadow,-171,-34,355,69);
    c.save();if(sketch)c.globalAlpha=.45;
    dress(c,img,pose,outfit);
    c.restore();
    if(sketch||overlay)bones(c,pose);
    c.restore();
    if(sketch){
      title(c,'โครงขยับ Warrior','',x);
      c.font='500 20px Prompt';c.textAlign='left';c.fillStyle='#d3e9d5';
      dot(c,{x:x-121,y:680},6,'#77fff1');c.fillText('แขนขาขวา',x-107,687);
      dot(c,{x:x+24,y:680},6,'#ffca64');c.fillText('แขนขาซ้าย',x+38,687);
    }else if(old)title(c,'ก่อนปรับ   ·   V99b',profiles[state.action]?'จับคู่จังหวะก้าว':'ท่าเดิม',x);
    else if(view==='before')title(c,'หลังปรับ   ·   V99c',profiles[state.action]?(state.action==='walk'?'เดิน  ·  ถ่ายน้ำหนัก':'วิ่งเบา  ·  ถ่ายน้ำหนัก'):'คงท่าเดิม',x);
    else if(left)title(c,'ชุดเริ่มต้น','ใช้ท่าเดียวกัน',x);
    else title(c,count===4?'ชุดหมาป่าคราม':count?'ชุดผสม':'ชุดเริ่มต้น',pan?
      (state.action==='walk'?'เดิน   ·   83 พิกเซล/วิ   (ทดลอง)':'วิ่งเบา   ·   220 พิกเซล/วิ'):'หมาป่าคราม   '+count+' / 4 ชิ้น',x);
  }
  if(heading){
    c.fillStyle='#092b24eb';c.fillRect(0,0,1280,69);
    c.fillStyle='#d7ac5e';c.fillRect(0,68,1280,2);
    c.textAlign='left';c.font='600 27px Prompt';c.fillStyle='#ffedbe';c.fillText(heading,30,45);
    c.textAlign='right';c.font='500 23px Prompt';c.fillStyle='#b7f0da';c.fillText(caption,1250,44);
  }
  c.restore();return r;
}
