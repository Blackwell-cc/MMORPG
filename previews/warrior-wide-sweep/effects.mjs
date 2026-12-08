import { clamp, smooth, offsetPoint, sweepReach } from './sim.mjs';

export function ellipse(ctx,x,y,rx,ry,color,line=0){
  ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);
  if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
  else{ctx.fillStyle=color;ctx.fill();}
}

function polygon(ctx,list,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(...list[0]);
  for(const p of list.slice(1))ctx.lineTo(...p);
  ctx.closePath();ctx.fill();
}

function spark(ctx,x,y,size,color){
  polygon(ctx,[[x,y-size],[x+size*.19,y-size*.20],[x+size*.63,y],
    [x+size*.18,y+size*.19],[x,y+size],[x-size*.18,y+size*.19],
    [x-size*.63,y],[x-size*.19,y-size*.2]],color);
}

function rimPoint(e,r,start,end,u,curve=0){
  return offsetPoint(e.x,e.y-curve*Math.sin(Math.PI*u),start+(end-start)*u,r);
}

export function zonePath(ctx,e){
  const start=e.angle-e.degrees*Math.PI/360,end=e.angle+e.degrees*Math.PI/360;
  ctx.beginPath();ctx.moveTo(e.x,e.y);
  for(let i=0;i<=48;i++)ctx.lineTo(...rimPoint(e,e.radius,start,end,i/48));
  ctx.closePath();
}

function glow(ctx,x,y,r,color,strength){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  ctx.save();ctx.globalAlpha*=strength;ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}

function arcLayer(ctx,e,geometry,color,width){
  const {r,start,end,u0,u1,curve}=geometry;
  const steps=49;
  ctx.strokeStyle=color;
  ctx.lineCap='round';
  for(let i=0;i<steps;i++){
    const p=i/steps,q=(i+1)/steps;
    ctx.lineWidth=.30+width*(Math.sin(Math.PI*p)**.72);
    ctx.beginPath();
    ctx.moveTo(...rimPoint(e,r,start,end,u0+(u1-u0)*p,curve));
    ctx.lineTo(...rimPoint(e,r,start,end,u0+(u1-u0)*q,curve));
    ctx.stroke();
  }
}

function drawSlash(ctx,e,t,calm){
  const age=t-e.time,wide=e.kind==='sweep',life=wide?.48:.215;
  if(age<0||age>=life)return;
  const u=age/life,fade=1-smooth((u-.22)/.78);
  const h=e.degrees*Math.PI/360;
  const start=e.angle+h,end=e.angle-h;
  const rear=Math.max(0,(u-.2)*1.12);
  const lead=Math.min(1,(wide?.66:.73)+u*2.7);
  ctx.save();
  ctx.globalAlpha=fade*(calm?.66:1);
  if(wide){
    zonePath(ctx,e);ctx.fillStyle='#f3c27b1b';ctx.fill();
    const p=offsetPoint(e.x,e.y,e.angle,e.radius*.9);
    if(!calm)glow(ctx,p[0],p[1]-34,126,'#f0bd70',.20*fade);
  }
  const geometry={r:wide?sweepReach(e.radius,age):e.radius*.92,start,end,u0:rear,u1:lead,curve:wide?48:24};
  if(age<.15){
    const sourceBlade={...geometry,r:wide?Math.min(geometry.r*.72,112+age*100):76,curve:40,u0:.04,u1:.65+u*.28};
    ctx.save();
    ctx.globalAlpha*=(1-smooth(age/.15))*.9;
    arcLayer(ctx,e,sourceBlade,'#ba7041',wide?15:9);
    arcLayer(ctx,e,sourceBlade,'#fff1c7',wide?8:5);
    ctx.restore();
  }
  for(const [color,width]of [['#78503c',wide?22:11],['#e7a545',wide?17:8],['#ffe292',wide?11:5],['#fff9db',wide?4.4:2.1]]){
    arcLayer(ctx,e,geometry,color,width*fade);
  }
  if(wide){
    arcLayer(ctx,e,{...geometry,r:geometry.r*.89,curve:31,u0:rear*.86,u1:lead*.93},'#ffedb6',4.2*fade);
    arcLayer(ctx,e,{...geometry,r:geometry.r*.99,curve:6,u0:Math.max(.05,rear-.12),u1:lead},'#e4b783',3.2*fade);
    for(let i=0;i<(calm?7:15);i++){
      const f=clamp(lead*i/15-.01,0,1);
      const [x,y]=rimPoint(e,geometry.r+i%4*10+u*20,start,end,f,40);
      spark(ctx,x+Math.sin(i*39.2)*12,y+Math.cos(i*59.7)*11,2.1+i%4*1.4,'#ffe7b4');
    }
  }
  ctx.restore();
}

function drawHit(ctx,e,t,calm) {
  const age=t-e.time,u=clamp(age/.32,0,1);
  if(u>=1)return;
  const y=e.y-29;
  ctx.save();ctx.globalAlpha=(1-u)**1.55;
  if(!calm)glow(ctx,e.x,y,33,'#ffce87',.38);
  if(u<.48)spark(ctx,e.x,y,(e.kind==='sweep'?27:18)*(1-u),'#fff4d8');
  for(let i=0;i<(calm?5:11);i++){
    const angle=e.angle+Math.sin(i*27)*1.76;
    const dist=8+u*(31+(i%4)*13);
    const x=e.x+Math.cos(angle)*dist,py=y+Math.sin(angle)*dist*.75;
    spark(ctx,x,py,2+i%3*1.5,'#ffd18a');
  }
  ctx.restore();
}

function drawDash(ctx,e,t,calm){
  const age=t-e.time,u=clamp(age/.38,0,1);
  if(u>=1)return;
  ctx.save();ctx.globalAlpha=(1-u)**1.6*(calm?.55:.85);
  ctx.translate(e.x,e.y-34);ctx.rotate(Math.atan2(Math.sin(e.angle)*.66,Math.cos(e.angle)));
  for(let n=0;n<4;n++){
    const x=smooth(age/.15)*183,y=-19+n*12;
    polygon(ctx,[[Math.max(0,x-114+n*13),y],[x-17,y-4],[x+12,y-1],[x-18,y+3]],n%2?'#e9ffff':'#a7d9ed');
  }
  ctx.restore();
}

export function paintSparks(ctx,effects,t,calm){
  for(const e of effects){
    if(e.type==='slash')drawSlash(ctx,e,t,calm);
    if(e.type==='hit')drawHit(ctx,e,t,calm);
    if(e.type==='start'&&e.kind==='dash')drawDash(ctx,e,t,calm);
  }
}

export function paintNumbers(ctx,effects,t){
  for(const e of effects){
    if(e.type!=='hit')continue;
    const u=clamp((t-e.time)/.73,0,1);
    if(u>=1)continue;
    const y=e.y-44-57*smooth(u),x=e.x+15;
    ctx.save();ctx.globalAlpha=1-smooth((u-.38)/.62);ctx.textAlign='center';
    ctx.font=e.kind==='sweep'?'800 30px "Segoe UI",sans-serif':'700 24px "Segoe UI",sans-serif';
    ctx.lineWidth=4;ctx.strokeStyle='#202c32';ctx.fillStyle=e.kind==='sweep'?'#ffdb9b':'#eafafb';
    ctx.strokeText('−'+e.damage,x,y);ctx.fillText('−'+e.damage,x,y);
    ctx.restore();
  }
}
