// คัดจาก previews/warrior-play-v99f/cast.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import {ease,TAU,fill,halo,jewel} from './ink.mjs';

// Shared skill layer. t starts at cast acceptance, in seconds. Independent of
// the target angle and the kind of ground or projectile effect being cast.
export const durationS=.49; // release tail after the first beat
export function sealAngle(t,calm=false){
  return calm?0:t*2.8+.92*ease(t/.31);
}
export function paintCast(c,t,{x,y,contactS},calm=false){
  if(t<0||t>=contactS+durationS)return;
  const u=t-contactS,spin=sealAngle(t,calm);
  const power=ease(t/Math.min(.104,contactS))*(1-ease((u-.105)/(durationS-.105)));
  const burst=calm?0:ease((u+.045)/.065)*(1-ease((u-.02)/.22));
  const radius=.82+.18*ease(t/.14)+burst*.085;
  c.save();c.translate(x,y);c.scale(radius,.53*radius);
  c.globalAlpha*=power*(calm ? .66 : 1);
  c.lineJoin='round';c.lineCap='round';
  const stroke=(color,w)=>{c.strokeStyle=color;c.lineWidth=w;c.stroke()};
  const circle=(r,col,w)=>{c.beginPath();c.arc(0,0,r,0,TAU);stroke(col,w)};
  const rim=(r,a,b)=>{c.moveTo(r*Math.cos(a),r*Math.sin(a));c.arc(0,0,r,a,b)};
  const base=c.createRadialGradient(0,0,10,0,0,110);
  base.addColorStop(0,'#12333115');base.addColorStop(.72,'#16413673');
  base.addColorStop(.86,'#6a451d85');base.addColorStop(1,'#a7702500');
  c.fillStyle=base;c.beginPath();c.arc(0,0,110,0,TAU);c.fill();
  halo(c,0,0,115,'#ffd350',.16+.27*burst);
  circle(90,'#663822b8',7);circle(90,'#ffba53',3);circle(90,'#fff6c7',1.65);
  circle(71,'#fee4a1',1.65);circle(67,'#7be2c9',1.45);
  // Inner compass rotates against the outer band.
  c.save();c.rotate(-spin*.68);
  c.beginPath();
  for(let i=0;i<8;i++){
    const a=i*TAU/8;c.moveTo(Math.cos(a)*65,Math.sin(a)*65);
    c.lineTo(Math.cos(a+TAU*3/8)*65,Math.sin(a+TAU*3/8)*65);
  }
  stroke('#ffe796b9',1.45);
  circle(39,'#fff3be',2);
  c.restore();
  c.rotate(spin);
  for(let i=0;i<8;i++){
    const major=i%2===0;
    c.beginPath();rim(97,.115,.665);rim(81,.17,.615);
    stroke('#934a28',4.8);stroke('#ffcb70',2.8);stroke('#fffbd8',1.3);
    c.beginPath();
    for(let j=0;j<5;j++){
      const a=.19+j*.10,r=75-(j===2?2:0);
      c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*80,Math.sin(a)*80);
    }
    stroke('#ffe49c',1.65);
    const tip=major?111:102;
    fill(c,[[69,0],[89,-10],[tip,0],[89,10]],'#60361f');
    stroke('#ffeaa4',2.6);
    fill(c,[[78,0],[89,-5.5],[tip-5,0],[89,5.5]],major?'#64ead5':'#ffc055');
    if(major){
      halo(c,94,0,25,'#ffcc4a',.46);
      jewel(c,94,0,i===0?16:10,'#fffdea',0);
    }
    c.rotate(TAU/8);
  }
  if(!calm){
    c.globalCompositeOperation='lighter';
    for(let i=0;i<3;i++){
      c.rotate(TAU/3);c.beginPath();rim(102,.04,.63);stroke('#ffbf5577',4);
      halo(c,102,4,28,'#ffb22a',.45);
    }
  }
  c.restore();
}
