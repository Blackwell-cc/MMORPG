const tau = Math.PI * 2;
function line(c, points, color, width) {
  c.beginPath();
  for (const [x,y] of points) c.lineTo(x,y);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function orb(c,x,y,r,color) {
  const glow = c.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,'#fff4dc');
  glow.addColorStop(.27,color);
  glow.addColorStop(1,'transparent');
  c.fillStyle = glow;
  c.fillRect(x-r,y-r,2*r,2*r);
}
function ring(c,x,y,r,color) {
  c.beginPath();
  c.ellipse(x,y,r,r*.32,0,0,tau);
  c.strokeStyle=color;
  c.lineWidth=2;
  c.stroke();
}
function shard(c,x,y,h,color) {
  c.fillStyle=color;
  c.beginPath();
  c.moveTo(x-h*.29,y);
  c.lineTo(x+h*.15,y-h);
  c.lineTo(x+h*.24,y-6);
  c.closePath();
  c.fill();
}
function bolt(c,x,y,tx,ty,color,width) {
  const dx=tx-x,dy=ty-y;
  const points=[[x,y],[x+dx*.28+12,y+dy*.27],[x+dx*.49-16,y+dy*.48],[x+dx*.73+9,y+dy*.67],[tx,ty]];
  line(c,points,color,width+4);
  line(c,points,'#f6ffff',width);
}
export function spell(c,skill,ms,rank,start,target) {
  if (ms < 250 || ms >= 1250) return;
  const {element,step,light='#90dfbd'}=skill;
  const [sx,sy]=start,[tx,ty]=target;
  const rankTen=step===3 && rank===10;
  const rankFive=step===3 && rank>=5;
  const scale=step===2 ? 1.55 : step===1 ? 1.18 : rankTen ? 1.65 : rankFive ? 1.25 : 1;
  c.save();
  c.globalCompositeOperation='screen';
  if(ms<500){
    orb(c,sx,sy,(ms-240)/12*scale,light);
    c.restore();
    return;
  }
  const flight=Math.min(1,(ms-500)/400), hit=Math.max(0,(ms-900)/350);
  const x=sx+(tx-sx)*flight,y=sy+(ty-sy)*flight;
  if(element===undefined){
    const index=Number(skill.id.at(-1));
    const ground=skill.id.startsWith('support-1') && index>=3;
    const cx=ground ? tx : sx-25, cy=ground ? ty : sy+66;
    const tone=['#60c9f9','#8ff5c3','#f6bdff','#ac9df7','#ffe096'][index];
    c.globalAlpha=1-hit;
    ring(c,cx,cy,18+48*flight,tone);
    if(index===0) c.ellipse(cx,cy-27,28,41,0,0,tau),c.stroke();
    for(let i=0;i<7;i++){
      const a=i*tau/7+flight*tau;
      orb(c,cx+Math.cos(a)*36,cy+Math.sin(a)*14-18,9,tone);
    }
  } else if(step===3){
    const progress=(ms-500)/750;
    const impacts=element===0 && rankTen ? 1 : 6;
    for(let i=0;i<impacts;i++){
      const t=Math.min(1,Math.max(0,progress*1.8-i*.115));
      if(t===0 || t===1) continue;
      const px=impacts===1 ? tx : tx+Math.sin(i*2.4)*73*scale;
      const py=ty+Math.cos(i*2.4)*16;
      c.globalAlpha=1-t*.65;
      if(element===0) {
        const fall=Math.min(1,t*1.8);
        orb(c,px-(1-fall)*78,py-(1-fall)*150,(impacts===1 ? 62 : 31)*scale,light);
      } else if(element===1) {
        shard(c,px,py-(1-t)*130,35*scale,light);
      } else if(element===2) {
        bolt(c,px+14,py-132,px,py,light,rankTen ? 4 : 2);
      } else {
        for(let j=-1;j<=1;j++) shard(c,px+j*14,py,Math.sin(t*Math.PI)*(29+9*(1-Math.abs(j)))*scale,light);
      }
      ring(c,px,py,9+t*34*scale,light);
    }
  } else if(element===0){
    if(flight<1){
      for(let i=5+step*3;i>=0;i--) orb(c,x-i*6,y+Math.sin(i*2+ms/50)*i,Math.max(3,25*scale-i*2),light);
    } else {
      c.globalAlpha=1-hit;
      orb(c,tx,ty,29+hit*47*scale,light);
      ring(c,tx,ty+9,12+hit*85*scale,light);
      if(step===2) ring(c,tx,ty+9,8+hit*56,'#fff0ad');
    }
  } else if(element===1){
    c.globalAlpha=1-hit;
    for(let i=1;i<=Math.floor(flight*12);i++){
      const f=i/12;
      shard(c,sx+(tx-sx)*f,sy+(ty-sy)*f+12,(12+i*2)*scale,light);
    }
    if(step===2 && flight===1) ring(c,tx,ty+9,25+hit*55,light);
  } else if(element===2){
    c.globalAlpha=1-hit;
    bolt(c,sx,sy,x,y,light,scale*2);
    if(flight>.52) bolt(c,x,y,x+55,y-25,light,1.5);
    if(step>0 && flight>.74) bolt(c,x,y,x-54,y+35,light,2);
    if(step===2 && flight===1) bolt(c,tx+10,ty-135,tx,ty,light,4);
  } else if(element===3){
    c.globalAlpha=1-hit;
    for(let i=-2-step;i<=2+step;i++) {
      shard(c,tx+13*i*scale,ty+Math.abs(i)*3,Math.sin(flight*Math.PI/2)*(45-Math.abs(i)*6)*scale,light);
    }
    if(flight===1) ring(c,tx,ty+12,20+hit*72*scale,light);
  } else {
    orb(c,x,y,(18+flight*9)*scale,light);
    if(flight===1){
      c.globalAlpha=1-hit;
      orb(c,tx,ty,(25+hit*27)*scale,light);
      if(step===2) ring(c,tx,ty+10,15+hit*54,light);
    }
  }
  c.restore();
}
