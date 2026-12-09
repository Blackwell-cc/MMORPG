import { clamp, smooth, offsetPoint, sweepReach, MAP, GUARD } from './sim.mjs';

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

function rimPoint(e,r,start,end,u,curve=0,lift=0){
  return offsetPoint(e.x,e.y-curve*Math.sin(Math.PI*u)-lift*(1-u),start+(end-start)*u,r);
}

export function zonePath(ctx,e){
  const start=e.angle-e.degrees*Math.PI/360,end=e.angle+e.degrees*Math.PI/360;
  ctx.beginPath();ctx.moveTo(e.x,e.y);
  for(let i=0;i<=48;i++)ctx.lineTo(...rimPoint(e,e.radius,start,end,i/48));
  ctx.closePath();
}

export function thrustZonePath(ctx,zone){
  const {x,y,angle,length,halfWidth}=zone;
  const start=[x,y],end=offsetPoint(x,y,angle,length),side=angle+Math.PI/2;
  const corners=[
    offsetPoint(...start,side,-halfWidth),offsetPoint(...end,side,-halfWidth),
    offsetPoint(...end,side,halfWidth),offsetPoint(...start,side,halfWidth),
  ];
  ctx.beginPath();
  ctx.moveTo(...corners[0]);
  for(const corner of corners.slice(1))ctx.lineTo(...corner);
  ctx.closePath();
}

function glow(ctx,x,y,r,color,strength){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color);light.addColorStop(1,color+'00');
  ctx.save();ctx.globalAlpha*=strength;ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore();
}

function arcLayer(ctx,e,geometry,color,width){
  const {r,start,end,u0,u1,curve,lift}=geometry;
  const steps=49;
  ctx.strokeStyle=color;
  ctx.lineCap='round';
  for(let i=0;i<steps;i++){
    const p=i/steps,q=(i+1)/steps;
    ctx.lineWidth=.30+width*(Math.sin(Math.PI*p)**.72);
    ctx.beginPath();
    ctx.moveTo(...rimPoint(e,r,start,end,u0+(u1-u0)*p,curve,lift));
    ctx.lineTo(...rimPoint(e,r,start,end,u0+(u1-u0)*q,curve,lift));
    ctx.stroke();
  }
}

function drawSlash(ctx,e,t,calm){
  if(e.kind!=='sweep')return;
  const age=t-e.time,life=.405;
  if(age<0||age>=life)return;
  const u=age/life,fade=1-smooth((u-.16)/.84);
  const h=e.degrees*Math.PI/360;
  const start=e.angle-h*e.facing,end=e.angle+h*e.facing;
  const firstLead=.65,curve=43,lift=33;
  // The high end is the wake of the cut. Let it fan out behind the descending head.
  const rear=.49*(1-smooth(age/.073))+Math.max(0,(u-.21)*1.04);
  const lead=firstLead+(1-firstLead)*smooth(age/.102);
  const r=sweepReach(e.radius,age);
  const join=1-smooth(age/.084);
  const [x,y]=rimPoint(e,sweepReach(e.radius,0),start,end,firstLead,curve,lift);
  const wave={x:e.x+(e.bladeTip[0]-x)*join,y:e.y+(e.bladeTip[1]-y)*join};

  ctx.save();ctx.globalAlpha=fade*(calm?.67:1);
  // The head starts at the sword tip and fans outward, with a warmer afterglow behind it.
  const crest={r,start,end,u0:rear,u1:lead,curve,lift};
  const head={...crest,u0:Math.max(rear,lead-.23)};
  const focus=rimPoint(wave,r,start,end,lead-.035,curve,lift);
  const gleam=1-smooth((age-.08)/.105);
  if(!calm)glow(ctx,...focus,62,'#ffbf62',.44*gleam);
  for(const [color,width]of [['#73402c',27],['#c87938',23],['#ffba54',16],['#fff0ac',6]])
    arcLayer(ctx,wave,crest,color,width*(.56+.44*fade));
  if(head.u1>head.u0&&gleam>0)
    arcLayer(ctx,wave,head,'#fffaf2',4.8*gleam);
  const upper={...crest,r:r*.92,curve:55,u0:Math.min(lead,rear+.055),u1:Math.max(rear,lead-.045)};
  const ground={...crest,r:r*.98,curve:7,lift:0,u0:rear,u1:lead*.94};
  if(upper.u1>upper.u0){
    arcLayer(ctx,wave,upper,'#e7a15c',6.4*fade);
    arcLayer(ctx,wave,upper,'#fff2c6',2.5*fade);
  }
  if(ground.u1>ground.u0){
    ctx.save();ctx.globalAlpha*=smooth((age-.022)/.07);
    arcLayer(ctx,wave,ground,'#ffcc8577',3*fade);
    arcLayer(ctx,wave,{...ground,r:r*.80,curve:4},'#9fe3d19e',2.1*fade);
    ctx.restore();
  }
  for(let i=0;i<(calm?6:16);i++){
    const f=rear+(lead-rear)*(i/17);
    const [x,y]=rimPoint(wave,r+9+u*32+i%4*4,start,end,f,curve,lift);
    spark(ctx,x+Math.sin(i*43)*14,y+Math.cos(i*29)*10,2.0+i%4*1.3,i%3?'#ffdc9d':'#eeffff');
  }
  ctx.restore();
}

export function drawFxFrame(ctx,sheet,frame,w,h,anchorX,anchorY,sx,sy=sx,columns=4){
  ctx.drawImage(sheet,frame%columns*w,Math.floor(frame/columns)*h,w,h,-anchorX*sx,-anchorY*sy,w*sx,h*sy);
}

function drawThrust(ctx,e,t,calm,sheet){
  const age=t-e.time;
  if(age<0||age>=.365||e.distance<=0)return;
  const [tipX,tipY]=e.bladeTip;
  const aimX=Math.cos(e.angle),aimY=Math.sin(e.angle)*MAP.depth;
  const angle=Math.atan2(aimY,aimX);
  const travel=e.distance*Math.hypot(aimX,aimY);
  const fade=1-smooth((age-.161)/.204);
  const head=travel,origin=Math.max(-14,head-317);
  const release=smooth((age-.181)/.135);
  const tail=origin+(head-origin)*.68*release,span=head-tail;
  const width=(calm?9:14)*(1-.52*release);
  ctx.save();
  ctx.translate(tipX,tipY);
  ctx.rotate(angle);
  ctx.globalAlpha=fade*(calm?.64:1);

  // The ribbon grows from the blade path. Its brightest tip always rides the actual sword.
  const wash=ctx.createLinearGradient(tail,0,head,0);
  wash.addColorStop(0,'#e4923b00');
  wash.addColorStop(.38,'#d8813b68');
  wash.addColorStop(.82,'#ffbe63af');
  wash.addColorStop(1,'#ffe9a3');
  polygon(ctx,[[tail,0],[head-span*.52,-width*.92],[head-span*.16,-width],[head+3,0],
    [head-span*.15,width*.92],[head-span*.55,width*.50]],wash);

  if(!calm)glow(ctx,head-8,0,38,'#ffa834',.48*(1-release));
  const core=ctx.createLinearGradient(tail,0,head,0);
  core.addColorStop(0,'#fff2b500');
  core.addColorStop(.27,'#ffbe61bc');
  core.addColorStop(.69,'#fff1b4');
  core.addColorStop(1,'#ffffff');
  polygon(ctx,[[tail,0],[head-span*.38,-width*.42],[head-span*.10,-width*.59],
    [head+4,0],[head-span*.13,width*.41],[head-span*.43,width*.23]],core);
  polygon(ctx,[[tail+span*.20,.6],[head-span*.19,-2.1],[head+3,0],[head-span*.15,2]],core);

  for(const [from,to,side] of [[.12,.84,-1],[.29,.94,1],[.44,.72,-1]]){
    const start=tail+span*from,end=tail+span*to,track=end-start;
    const gap=width*(1.34+(from===.44?.66:0)+age*.75)*side;
    const edge=ctx.createLinearGradient(start,0,end,0);
    edge.addColorStop(0,'#ffac5700');
    edge.addColorStop(.56,'#ffce7bd9');
    edge.addColorStop(1,'#fff5cbdd');
    polygon(ctx,[[start,gap*.41],[end-track*.28,gap],[end,gap*.69],[end-track*.25,gap*.72]],edge);
  }
  for(let i=0;i<(calm?4:11);i++){
    const x=tail+span*(.24+i*.056);
    const y=(i%2?1:-1)*(9+i%3*5+age*(24+i*4));
    polygon(ctx,[[x-8,y+.4],[x,y-1.4],[x+4,y],[x,y+1.1]],i%3?'#ffc976':'#fff9dc');
  }
  ctx.translate(head,0);
  ctx.globalAlpha*=calm?.51:.80;
  drawFxFrame(ctx,sheet,Math.min(14,1+Math.floor(age*38)),196,76,109,42,.89,.82);
  ctx.restore();
}

export function paintThrustReady(ctx,blade,progress,calm){
  const amount=smooth((progress-.64)/.36);
  if(amount===0)return;
  const [x,y]=blade.tip;
  ctx.save();
  ctx.globalAlpha=amount*(calm?.42:.76);
  if(!calm)glow(ctx,x,y,15,'#ffd997',.40);
  spark(ctx,x,y,3+3*amount,'#fff4d8');
  ctx.restore();
}

export function paintCharge(ctx,blade,progress,t,calm){
  const g=smooth(progress);
  const [x,y]=blade.tip;
  ctx.save();ctx.globalAlpha=.30+.70*g;
  if(!calm)glow(ctx,x,y,21+g*14,'#ffd481',.61*g);
  ctx.strokeStyle='#ffcd82';ctx.lineWidth=1.8;ctx.beginPath();
  ctx.moveTo(blade.root[0],blade.root[1]);ctx.lineTo(x,y);ctx.stroke();
  spark(ctx,x,y,3+8*g,'#fff5cf');
  for(let n=0;n<(calm?4:8);n++){
    const a=n*Math.PI*.25+t*11;
    const r=(1-g)*33+5+n%3*4;
    spark(ctx,x+Math.cos(a)*r,y+Math.sin(a)*r*.68,2.2+n%3,'#ffdea0');
  }
  ctx.restore();
}

export function paintBlade(ctx,samples,t,wide,calm,combo=0){
  const finishing=combo===2&&!wide;
  const life=wide?.082:.069;
  for(let i=1;i<samples.length;i++){
    const before=samples[i-1],after=samples[i];
    const alpha=clamp(1-(t-before.time)/life,0,1);
    const distance=Math.hypot(after.tip[0]-before.tip[0],after.tip[1]-before.tip[1]);
    if(alpha<=0||distance<.8)continue;
    const inner=sample=>[
      sample.root[0]+(sample.tip[0]-sample.root[0])*.36,
      sample.root[1]+(sample.tip[1]-sample.root[1])*.36,
    ];
    ctx.save();ctx.globalAlpha=alpha*(calm?.42:.82);
    const grad=ctx.createLinearGradient(...after.root,...after.tip);
    grad.addColorStop(0,'#ae753500');
    grad.addColorStop(.54,wide?'#d98547bc':finishing?'#f6bc616d':'#c4edfb68');
    grad.addColorStop(.81,wide?'#ffcf7f':finishing?'#ffe4a9':'#edfaffdd');
    grad.addColorStop(1,wide?'#fffcef':'#ffffff');
    polygon(ctx,[inner(before),before.tip,after.tip,inner(after)],grad);
    ctx.strokeStyle=wide||finishing?'#fff9df':'#f4fcff';ctx.lineWidth=wide?2.45:finishing?3.2:2.75;
    ctx.beginPath();ctx.moveTo(...before.tip);
    if(wide){
      ctx.lineTo(...after.tip);
    }else{
      const [x,y]=after.tip,[px,py]=before.tip;
      const facing=Math.sign(x-after.root[0]);
      const bowX=Math.min(11,Math.abs(y-py)*.19)*facing;
      const bowY=Math.min(7,Math.abs(x-px)*.14);
      ctx.quadraticCurveTo((px+x)/2+bowX,(py+y)/2-bowY,x,y);
    }
    ctx.stroke();
    ctx.restore();
  }
  const last=samples.at(-1);
  if(last&&t-last.time<.023){
    ctx.save();ctx.globalAlpha=.76;
    spark(ctx,last.tip[0],last.tip[1],wide||finishing?6.5:4.2,wide||finishing?'#fff5d3':'#f1fbff');
    ctx.restore();
  }
}

export function paintBasicGlint(ctx,samples,t,finishing,calm){
  const last=samples.at(-1);
  if(!last||calm)return;
  const [x,y]=last.tip;
  const previous=samples.findLast(sample=>Math.hypot(x-sample.tip[0],y-sample.tip[1])>9);
  if(!previous)return;
  const [px,py]=previous.tip;
  const angle=Math.atan2(y-py,x-px);
  const alpha=1-smooth((t-previous.time)/.074);
  const span=finishing?22:16;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.globalAlpha=alpha*.86;
  polygon(ctx,[[-span,4],[-8,1],[4,2],[-7,4]],finishing?'#ffdf95':'#c8edff');
  polygon(ctx,[[-span-7,-5],[-10,-8],[-3,-7],[-11,-6]],'#fff9e8');
  ctx.restore();
}

export function paintBladeEdge(ctx,blade,wide,calm){
  const [rx,ry]=blade.root,[x,y]=blade.tip;
  const dx=x-rx,dy=y-ry;
  if(!calm)glow(ctx,x,y,wide?24:14,wide?'#ffce80':'#dffdff',wide?.41:.31);
  ctx.save();
  ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(rx+dx*.41,ry+dy*.41);
  ctx.lineTo(x,y);
  if(wide){
    ctx.strokeStyle='#ffe39f';ctx.lineWidth=3.2;ctx.stroke();
  }else{
    const sheen=ctx.createLinearGradient(rx,ry,x,y);
    sheen.addColorStop(.34,'#f3fcff00');
    sheen.addColorStop(.67,'#f3fcffe6');
    sheen.addColorStop(1,'#ffffff');
    ctx.strokeStyle=calm?'#c9f1ff54':'#c9f1ff86';ctx.lineWidth=5.5;ctx.stroke();
    ctx.strokeStyle=sheen;ctx.lineWidth=3.1;ctx.stroke();
  }
  ctx.restore();
}

function hitFacet(ctx,x,y,angle,length,width,body,edge){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  polygon(ctx,[[-length*.56,width*.26],[-length*.19,-width*.52],[length*.60,-width*.19],
    [length*.27,width*.47]],body);
  polygon(ctx,[[-length*.19,-width*.52],[length*.60,-width*.19],[length*.07,width*.09]],edge);
  ctx.restore();
}

function drawHitCrest(ctx,e,age,calm){
  const u=age/.23;
  if(u>=1)return;
  const y=e.y-27,spread=1-(1-u)**3;
  const screenAngle=Math.atan2(Math.sin(e.angle)*MAP.depth,Math.cos(e.angle));
  ctx.save();
  ctx.globalAlpha=(1-u)**1.3*(calm?.63:.93);
  ctx.translate(e.x,y);
  ctx.rotate(screenAngle);
  const x=7+spread*25;
  ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(x-23,-25-spread*7);
  ctx.quadraticCurveTo(x+12,0,x-24,25+spread*7);
  ctx.strokeStyle=e.exposed?'#ffc26d':'#b5f3fa';
  ctx.lineWidth=calm?2.3:3.9;ctx.stroke();
  ctx.strokeStyle='#fff7de';ctx.lineWidth=1.3;ctx.stroke();
  ctx.restore();

  ctx.save();ctx.globalAlpha=(1-u)**1.45*(calm?.58:.88);
  for(let i=0;i<(calm?2:5);i++){
    const angle=screenAngle+[-1.23,-.65,.35,1.08,1.68][i];
    const d=13+spread*(30+i%3*10);
    hitFacet(ctx,e.x+Math.cos(angle)*d,y+Math.sin(angle)*d*.78,angle,
      (12+i%3*3)*(1-u*.5),5+i%2*3,i%3===0?'#ffd58a':'#8bdef1','#fffcea');
  }
  ctx.restore();
}

function drawGuardBreak(ctx,e,age,calm){
  const u=age/.63;
  if(u>=1)return;
  const x=e.x,y=e.y-24,spread=1-(1-u)**2.8;
  const fade=1-smooth((u-.19)/.81);
  ctx.save();
  ctx.globalAlpha=fade*(calm?.67:1);
  if(!calm)glow(ctx,x,y,83,'#ffd38e',.65*(1-u));
  ellipse(ctx,x,e.y,23+spread*79,10+spread*29,'#a3f1ee',2.6*fade+.3);
  if(u<.59){
    const crest=18+spread*48;
    ellipse(ctx,x,y+1,crest,crest*.73,'#fff0b3',2.4*(1-u));
  }
  const count=calm?6:13;
  for(let i=0;i<count;i++){
    const angle=i*Math.PI*2/count+e.angle*.23;
    const d=(22+spread*(40+i%4*15))*(calm?.83:1);
    const size=(13+i%4*4)*(1-u*.6);
    hitFacet(ctx,x+Math.cos(angle)*d,y+Math.sin(angle)*d*.69+u*u*25,
      angle+u*(i%2?1:-1)*2.1,size,size*.51,i%4===0?'#f9c875':'#83d9e8','#fff9db');
  }
  ctx.restore();
}

export function paintBrokenMark(ctx,x,y,time,id,calm){
  ctx.save();
  ctx.globalAlpha=.93;
  ellipse(ctx,x,y+3,31,10,'#edbc7d',1.55);
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3+(calm?-.65:time*3.7+id);
    const fx=x+Math.cos(angle)*27,fy=y-61+Math.sin(angle)*6;
    spark(ctx,fx,fy,8.1,'#4c3836');
    spark(ctx,fx,fy,6.1,'#ffe495');
  }
  ctx.restore();
}

function drawHit(ctx,e,t,calm,sheet) {
  const age=t-e.time,u=age/.34;
  if(age<0)return;
  if(e.broke)drawGuardBreak(ctx,e,age,calm);
  if(u>=1)return;
  drawHitCrest(ctx,e,age,calm);
  const y=e.y-29,wide=e.kind==='sweep',thrust=e.kind==='thrust';
  const power=e.critical?1.45:thrust?1.05:wide?1.28:1;
  ctx.save();ctx.globalAlpha=(1-u)**1.55;
  if(!calm)glow(ctx,e.x,y,thrust?32*power:wide?43:29,'#ffce87',.43);
  if(thrust||wide){
    ctx.save();
    ctx.globalAlpha=calm?.62:.95;
    ctx.translate(e.x,y);
    ctx.rotate(Math.atan2(Math.sin(e.angle)*MAP.depth,Math.cos(e.angle)));
    drawFxFrame(ctx,sheet,Math.floor(u*16),136,80,44,44,wide?1.35:1.14);
    ctx.restore();
  }
  if(u<.28&&!thrust){
    const r=(wide?22:e.critical?29:17)*(1-u);
    spark(ctx,e.x,y,r,e.critical?'#ffca71':'#fff7e0');
    spark(ctx,e.x,y,r*.66,'#ffffff');
    if(e.critical&&!calm){
      ellipse(ctx,e.x,y,12+u*58,9+u*38,'#ffd58e',2*(1-u/.28));
    }
  }
  const sparks=thrust?7:e.critical?16:wide?14:9;
  for(let i=0;i<(calm?Math.min(5,sparks):sparks);i++){
    const angle=e.angle+Math.sin(i*29)*(thrust?.69:1.43);
    const reach=(20+(i%6)*12)*power;
    const d=5+smooth(u)*reach;
    const x=e.x+Math.cos(angle)*d,py=y+Math.sin(angle)*d*.76+u*u*21;
    const long=(1-u)*(6+i%3*3),ax=Math.cos(angle)*long,ay=Math.sin(angle)*long*.70;
    polygon(ctx,[[x+ax,py+ay],[x-ay*.23,py+ax*.23],[x-ax,py-ay],
      [x+ay*.23,py-ax*.23]],i%5?'#ffe0a3':'#fff9de');
  }
  ctx.restore();
}

// Clip the real slime into four pieces in its 80 by 80 draw space, including the leaf and face.
const slimeCuts=[
  {center:[44,34],points:[[0,0],[80,0],[80,40],[57,44],[48,40],[40,49],[30,44],[0,49]]},
  {center:[20,57],points:[[0,49],[30,44],[40,49],[35,56],[40,65],[29,80],[0,80]]},
  {center:[57,56],points:[[40,49],[48,40],[57,44],[80,40],[80,70],[55,66],[40,65],[35,56]]},
  {center:[43,71],points:[[40,65],[55,66],[80,70],[80,80],[29,80]]},
];

function drawDeath(ctx,e,t,calm,slime){
  const age=t-e.time,u=age/.51;
  if(age<0||u>=1)return;
  const y=e.y-21,burst=1-(1-u)**4;
  const ring=12+59*burst;
  ctx.save();
  ctx.globalAlpha=(1-smooth(u/.60))*(calm?.58:1);
  if(!calm)glow(ctx,e.x,y,67,'#79e4ef',.55*(1-u));
  ellipse(ctx,e.x,e.y,ring,ring*.41,'#bdfff5',3.4*(1-u)+.5);
  ctx.restore();

  const throwDistance=(calm?1.55:2.40)*burst;
  const pieceOpacity=1-smooth((u-.32)/.68);
  for(const cut of slimeCuts){
    const [cx,cy]=cut.center;
    const lift=(cy<48?17:8)*Math.sin(Math.PI*u);
    const size=1-.40*smooth(u);
    ctx.save();
    ctx.globalAlpha=pieceOpacity;
    ctx.translate(e.x+e.facing*((cx-40)*1.20+(cx-40)*throwDistance),e.y+(cy-73)*.60+(cy-54)*throwDistance*.59-lift);
    ctx.scale(e.facing,1);
    ctx.rotate((cx-40)*.058*u);
    ctx.scale(size,size*(.60+.40*smooth(age/.10)));
    ctx.beginPath();
    ctx.moveTo(cut.points[0][0]-cx,cut.points[0][1]-cy);
    for(const [x,y] of cut.points.slice(1))ctx.lineTo(x-cx,y-cy);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(slime,-cx,-cy,80,80);
    ctx.restore();
  }

  ctx.save();ctx.globalAlpha=(1-u)**1.32;
  if(u<.23)spark(ctx,e.x,y,(calm?15:28)*(1-smooth(u/.23)),'#dcfff7');
  const colors=['#70dbe2','#cdfff0','#4fb1c2','#f5fab6'];
  for(let i=0;i<(calm?8:17);i++){
    const angle=i*2.3998;
    const travel=(20+i%6*10)*burst*(calm?.72:1);
    const x=e.x+Math.cos(angle)*travel,py=y+Math.sin(angle)*travel*.67-23*Math.sin(u*Math.PI);
    const size=(2+i%4)*(.35+.65*(1-u));
    polygon(ctx,[[x-size,py+size*.6],[x-size*.35,py-size],[x+size,py-size*.28],[x+size*.45,py+size*.81]],colors[i%4]);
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

export function paintSparks(ctx,effects,t,calm,{slime,thrustFx,hitFx}){
  for(const e of effects){
    if(e.type==='slash'&&e.kind==='thrust')drawThrust(ctx,e,t,calm,thrustFx);
    if(e.type==='slash'&&e.kind==='sweep')drawSlash(ctx,e,t,calm);
    if(e.type==='hit')drawHit(ctx,e,t,calm,hitFx);
    if(e.type==='death')drawDeath(ctx,e,t,calm,slime);
    if(e.type==='start'&&e.kind==='dash')drawDash(ctx,e,t,calm);
  }
}

export function paintNumbers(ctx,effects,t,calm,mobs){
  const occupied=mobs.filter(([,view])=>view.visible).map(([,view])=>({
    x:view.x,top:view.y-91,bottom:view.y-64,width:79,
  }));
  for(const e of effects){
    if(e.type!=='hit')continue;
    const age=t-e.time,u=age/(e.broke?.91:.75);
    if(u<0||u>=1)continue;
    const highlighted=e.kind!=='basic'||e.exposed;
    const caption=e.broke?'BREAK!':e.critical?'CRITICAL!':e.exposed?'+'+Math.round(GUARD.vulnerability*100)+'%':'';
    const x=clamp(e.x+18,53,MAP.width-53);
    const width=e.broke?126:e.critical?96:e.exposed?65:48;
    const height=e.broke?68:caption?51:31;
    let y=e.y-96-39*smooth(u);
    occupied.sort((first,second)=>second.top-first.top);
    for(const other of occupied){
      if(Math.abs(x-other.x)<(width+other.width)*.47&&y>=other.top&&y-height<=other.bottom)
        y=other.top-5;
    }
    y=Math.max(height+3,y);
    occupied.push({x,width,top:y-height,bottom:y});
    const pop=calm?1:1-.26*(1-smooth(age/.044))+.24*Math.sin(Math.PI*smooth(age/.17));
    const size=e.broke?36:e.critical?45:highlighted?35:32;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(pop,pop);
    ctx.globalAlpha=1-smooth((u-.42)/.58);
    ctx.textAlign='center';ctx.lineJoin='round';
    if(!calm)ctx.transform(1,0,-.11,1,0,0);
    ctx.strokeStyle='#302438';
    if(caption){
      ctx.font='700 '+(e.broke?41:e.critical?23:20)+'px "Warrior Combat",sans-serif';
      ctx.lineWidth=e.broke?7:4.7;
      ctx.fillStyle=e.broke?'#ffe293':'#fff1bf';
      const captionY=e.broke?-33:-32;
      ctx.strokeText(caption,0,captionY);ctx.fillText(caption,0,captionY);
    }
    ctx.font='700 '+size+'px "Warrior Combat",sans-serif';
    const ink=ctx.createLinearGradient(0,-size*.70,0,1);
    ink.addColorStop(0,'#fff9e4');
    ink.addColorStop(.55,e.critical?'#ffde8c':highlighted?'#fff0bf':'#fff9ee');
    ink.addColorStop(1,e.critical?'#ffa758':highlighted?'#ffc67b':'#e4f8ff');
    ctx.fillStyle=ink;
    ctx.lineWidth=e.critical?6.3:5.0;
    ctx.strokeText(String(e.damage),0,0);
    ctx.fillText(String(e.damage),0,0);
    if(e.broke&&e.critical){
      ctx.font='700 16px "Warrior Combat",sans-serif';
      ctx.lineWidth=3.5;ctx.fillStyle='#fff0b7';
      ctx.strokeText('CRIT',43,-5);ctx.fillText('CRIT',43,-5);
    }
    ctx.restore();
  }
}
