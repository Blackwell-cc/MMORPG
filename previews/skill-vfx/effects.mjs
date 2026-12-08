import { clamp, smooth } from './sim.mjs';

const palette = {
  dash: ['#354d9b','#a0dffe','#f7ffff'],
  blade: ['#1f5c68','#79ffe3','#f5fff1'],
  ice: ['#244783','#7fcfff','#f1ffff'],
  bow: ['#5b398e','#c5a0ff','#faf3ff'],
};

function ellipse(ctx,x,y,rx,ry,color,width=0) {
  ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);
  if(width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  } else {
    ctx.fillStyle=color;ctx.fill();
  }
}

function poly(ctx,pts,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
  for(const point of pts.slice(1))ctx.lineTo(point[0],point[1]);
  ctx.closePath();ctx.fill();
}

function star(ctx,x,y,r,color) {
  poly(ctx,[[x,y-r],[x+r*.20,y-r*.22],[x+r*.68,y],[x+r*.2,y+r*.2],
    [x,y+r],[x-r*.20,y+r*.2],[x-r*.68,y],[x-r*.20,y-r*.2]],color);
}

function halo(ctx,x,y,r,color,alpha) {
  ctx.save();ctx.globalAlpha*=alpha;
  const grad=ctx.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,color);grad.addColorStop(1,color+'00');
  ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.restore();
}

function runeRing(ctx,x,y,r,time,color) {
  ellipse(ctx,x,y,r,r*.49,color,2);
  ellipse(ctx,x,y,r*.83,r*.40,color,1);
  for(let i=0;i<10;i++){
    const a=time+i*Math.PI/5;
    const px=x+Math.cos(a)*r*.92,py=y+Math.sin(a)*r*.445;
    star(ctx,px,py,i%2?2.4:4,color);
  }
  const points=[];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+time*.4;
    points.push([x+Math.cos(a)*r*.74,y+Math.sin(a)*r*.36]);
  }
  ctx.strokeStyle=color;ctx.lineWidth=1.2;
  for(const [i,j,k] of [[0,2,4],[1,3,5]]){
    ctx.beginPath();ctx.moveTo(...points[i]);ctx.lineTo(...points[j]);ctx.lineTo(...points[k]);ctx.closePath();ctx.stroke();
  }
}

function ribbon(ctx, curve, start, end, width, colors) {
  const [a,b,c,d]=curve;
  const at=t=>[0,1].map(i=>a[i]*(1-t)**3+3*b[i]*t*(1-t)**2+3*c[i]*t*t*(1-t)+d[i]*t**3);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const [layer,color] of [[1.22,colors[0]],[.91,colors[1]],[.30,colors[2]]]){
    ctx.strokeStyle=color;
    for(let j=0;j<33;j++){
      const p=j/33, q=(j+1)/33;
      const from=at(start+(end-start)*p),to=at(start+(end-start)*q);
      ctx.lineWidth=.35+Math.sin(Math.PI*p)**.8*width*layer;
      ctx.beginPath();ctx.moveTo(...from);ctx.lineTo(...to);ctx.stroke();
    }
  }
}

export function paintCharge(ctx,a,t,calm) {
  if(!a||a.released)return;
  const color=palette[a.id],g=clamp(a.time/a.warm,0,1);
  const distance=a.id==='ice'?403:a.id==='bow'?385:a.id==='blade'?174:86;
  ctx.save();
  ctx.translate(a.x,a.y);
  ctx.rotate(a.angle);
  ctx.globalAlpha=(.34+.46*g);
  ctx.setLineDash([5,8]);ctx.strokeStyle=color[1];ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(distance,0);ctx.stroke();ctx.setLineDash([]);
  poly(ctx,[[distance+8,0],[distance-7,-5],[distance-4,0],[distance-7,5]],color[2]);
  ctx.restore();
  if(a.id!=='ice'&&a.id!=='bow')return;
  ctx.save();
  ctx.globalAlpha=.25+.75*g;
  runeRing(ctx,a.x,a.y,25+g*28,t*1.8,color[1]);
  const px=a.x+a.dx*40,py=a.y-53+a.dy*15;
  if(!calm)halo(ctx,px,py,18+g*15,color[1],.52);
  star(ctx,px,py,4+g*18,color[2]);
  for(let i=0;i<6;i++){
    const theta=i*Math.PI/3+t*6;
    const r=(1-g)*22+8;
    star(ctx,px+Math.cos(theta)*r,py+Math.sin(theta)*r,2.8,color[1]);
  }
  ctx.restore();
}

function dashTrail(ctx,e,age,calm) {
  const u=clamp(age/.185,0,1),fade=1-smooth((age-.085)/.39);
  if(!fade)return;
  const span=Math.hypot(e.tx-e.x,e.ty-e.y);
  const forward=span*(1-(1-u)**2.2);
  ctx.save();ctx.translate(e.x,e.y-32);ctx.rotate(e.angle);
  ctx.globalAlpha=fade*(calm?.59:.94);
  const k=Math.max(0,forward-(125-52*u));
  if(forward>k+1){
    for(const [y,offset,wide] of [[-19,-15,6],[-6,1,13],[10,-9,8],[21,-21,4]]){
      ribbon(ctx,[[k,y+8],[k+19,y+1],[forward-16,y-7],[forward+offset,y-1]],0,1,wide,palette.dash);
    }
  }
  ctx.restore();
  dustCloud(ctx,e.x,e.y,e.angle,age+.04,calm);
}

function dustCloud(ctx,x,y,angle,age,calm) {
  const a=clamp(age/.42,0,1);
  if(a>=1)return;
  ctx.save();ctx.globalAlpha=(1-a)**2*.66;
  for(let i=0;i<(calm?4:8);i++){
    const side=Math.sin(i*19.2);
    const px=x-Math.cos(angle)*(7+i*3)*a+side*41*a;
    const py=y-Math.sin(angle)*(6+i*3)*a+Math.cos(i*3.9)*18*a;
    ellipse(ctx,px,py,4+(i%3)*3+a*12,3+a*5,'#bfd8ce');
  }
  ctx.restore();
}

function slashWave(ctx,e,age,calm) {
  const u=clamp(age/.56,0,1);
  if(u>=1)return;
  ctx.save();ctx.translate(e.x+e.dx*15,e.y-30+e.dy*15);ctx.rotate(e.angle);
  ctx.globalAlpha=(1-smooth(u))*(calm?.74:1);
  const extent=111+107*smooth(u);
  const arc=[[-5,-95],[extent*.99,-115],[extent*1.25,50],[32,94]];
  ribbon(ctx,arc,Math.max(0,u-.08),Math.min(1,.53+u*2.0),23*(.88+.12*u),palette.blade);
  ribbon(ctx,[[27,-105],[extent*1.32,-93],[extent*1.20,49],[58,86]],.04,Math.min(.94,.47+u),4.8,palette.blade);
  ctx.restore();
  ctx.save();ctx.globalAlpha=(1-u)**2;
  ellipse(ctx,e.x+e.dx*103,e.y+e.dy*103,28+u*113,12+u*47,'#8bf5c2',2);
  ctx.restore();
}

function crystal(ctx,x,y,width,height,tilt,shade) {
  const tip=x+tilt;
  poly(ctx,[[x-width,y-4],[x-width*.56,y-height*.53],[tip,y-height],[x+width*.84,y-height*.44],[x+width,y-6],[x+4,y+3]],'#244581');
  poly(ctx,[[x-width*.81,y-5],[x-width*.49,y-height*.51],[tip,y-height+3],[x+width*.08,y-height*.35],[x+4,y-1]],shade?'#74bbff':'#9fdaff');
  poly(ctx,[[tip,y-height+3],[x+width*.74,y-height*.43],[x+width*.80,y-7],[x+4,y-1],[x+width*.08,y-height*.35]],shade?'#5579db':'#65a1f0');
  poly(ctx,[[x-width*.48,y-height*.52],[tip,y-height+3],[x+width*.06,y-height*.36],[x-width*.22,y-height*.25]],'#e9fbff');
}

function iceSpikes(ctx,e,age,calm) {
  const [shade,edge,core]=palette.ice;
  for(let i=0;i<7;i++){
    const d=52+i*58,dt=age-i*.05;
    if(dt<0||dt>.98)continue;
    const x=e.x+e.dx*d,y=e.y+e.dy*d;
    const rise=smooth(dt/.125),dissolve=smooth((dt-.49)/.42);
    const height=(37+i*5+(i===6?36:0))*rise*(1-dissolve*.38);
    ctx.save();ctx.globalAlpha=(1-dissolve)*(.43+.57*rise);
    if(!calm)halo(ctx,x,y-13,51+i*3,edge,.38);
    ellipse(ctx,x,y,17+i*2,7+i,shade+'d9');
    ellipse(ctx,x,y,18+i*2,8+i,edge+'bd',1.7);
    for(let n=0;n<4;n++){
      const angle=n*1.63+i;
      ctx.strokeStyle=core+'9c';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(angle)*(17+i*2),y+Math.sin(angle)*(10+i*1.3));ctx.stroke();
    }
    crystal(ctx,x-15,y-1,9+i*.5,height*.58,-13,true);
    crystal(ctx,x+16,y+2,10+i*.7,height*.69,13,true);
    crystal(ctx,x,y,11+i*.8,height,-4,false);
    ctx.restore();
    if(dt>.11 && dt<.71){
      ctx.save();
      ctx.globalAlpha=(1-dt/.75)*.86;
      for(let n=0;n<(calm?2:5);n++){
        const k=n-2;
        const px=x+k*(dt*70+5),py=y-12-(21+n*21)*dt+75*dt*dt;
        star(ctx,px,py,2.2+(n%2)*1.9,n%2?edge:core);
      }
      ctx.restore();
    }
  }
}

function arrowTrail(ctx,a,calm) {
  const colors=palette.bow;
  ctx.save();ctx.translate(a.x,a.y-41);ctx.rotate(a.angle);
  const length=a.trail;
  if(!calm)halo(ctx,0,0,22,colors[1],.55);
  if(length>1)ribbon(ctx,[[-length,a.index===1?2:19],[-length*.68,-15],[-length*.24,5],[3,0]],0,1,a.index===1?10:7,colors);
  poly(ctx,[[-13,-5],[4,-7],[19,0],[3,7],[-13,4]],colors[0]);
  poly(ctx,[[-10,-3],[2,-5],[17,0],[1,5],[-10,3]],colors[2]);
  poly(ctx,[[1,0],[17,0],[1,5],[-10,3]],colors[1]);
  ctx.restore();
}

export function paintEffect(ctx,e,t,calm) {
  const age=t-e.started;
  if(e.kind==='dash')dashTrail(ctx,e,age,calm);
  if(e.kind==='dust')dustCloud(ctx,e.x,e.y,e.angle,age,calm);
  if(e.kind==='blade')slashWave(ctx,e,age,calm);
  if(e.kind==='ice')iceSpikes(ctx,e,age,calm);
  if(e.kind==='impact'){
    const color=palette[e.style],u=clamp(age/.39,0,1);
    if(u>=1)return;
    ctx.save();ctx.globalAlpha=(1-u)**1.45;
    if(!calm)halo(ctx,e.x,e.y-29,33,color[1],.55*(1-u));
    ellipse(ctx,e.x,e.y,14+u*33,7+u*13,color[1],2);
    for(let i=0;i<(calm?5:10);i++){
      const a=i*Math.PI*.2;
      const r=(13+i%3*5)+u*32;
      star(ctx,e.x+Math.cos(a)*r,e.y-28+Math.sin(a)*r*.64,2.2+3*(1-u),color[i%2+1]);
    }
    ctx.restore();
  }
}

export function paintArrows(ctx,list,calm) {
  for(const arrow of list)arrowTrail(ctx,arrow,calm);
}
