import { smooth, MAP, sweepReach } from './sim.mjs';

const SWEEP_CRACKS = [
  { width: 2.6, points: [[-.68,.15],[-.63,.26],[-.72,.36],[-.60,.49],[-.62,.59],[-.73,.67],[-.65,.78],[-.73,.90]] },
  { width: 1.1, points: [[-.72,.36],[-.86,.46],[-.88,.56],[-.98,.62]] },
  { width: 1.4, points: [[-.62,.59],[-.49,.65],[-.46,.75],[-.33,.84]] },
  { width: 3.9, points: [[-.08,.13],[.08,.23],[.01,.33],[.15,.44],[.04,.55],[.11,.67],[-.01,.78],[.05,.93],[-.05,.99]] },
  { width: 1.7, points: [[.01,.33],[-.19,.41],[-.23,.54],[-.37,.62]] },
  { width: 1.3, points: [[.11,.67],[.25,.73],[.22,.84],[.36,.90]] },
  { width: 3.0, points: [[.58,.18],[.54,.31],[.68,.38],[.56,.49],[.69,.56],[.63,.67],[.78,.76],[.75,.85],[.87,.94]] },
  { width: 1.4, points: [[.69,.56],[.84,.62],[.91,.71],[.98,.75]] },
];

const THRUST_CRACKS = [
  { width: 4.2, points: [[0,0],[-7,.10],[6,.19],[-9,.28],[-3,.38],[9,.48],[-5,.57],[1,.64],[-9,.74],[7,.83],[2,.91],[0,1]] },
  { width: 2.3, points: [[6,.19],[19,.24],[16,.32],[30,.37],[33,.43]] },
  { width: 2.0, points: [[-9,.28],[-24,.33],[-20,.39],[-32,.46],[-37,.54]] },
  { width: 2.3, points: [[9,.48],[26,.55],[17,.62],[34,.68],[36,.76]] },
  { width: 1.5, points: [[-9,.74],[-20,.79],[-18,.84],[-30,.91]] },
  { width: 1.2, points: [[7,.83],[19,.88],[17,.94],[26,.99]] },
];

function drawForgeSeal(ctx,x,y,angle,power,opacity,calm){
  if(opacity<=.01)return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(1,MAP.depth);
  ctx.rotate(angle);
  ctx.scale(.81+power*.19,.81+power*.19);
  ctx.globalAlpha=opacity*(calm?.66:1);
  const fill=ctx.createRadialGradient(0,0,14,0,0,82);
  fill.addColorStop(0,'#572c28a0');
  fill.addColorStop(.69,'#d8823c45');
  fill.addColorStop(1,'#d8823c00');
  ctx.fillStyle=fill;
  ctx.beginPath();ctx.arc(0,0,82,0,Math.PI*2);ctx.fill();

  // Broad, beveled notches and the shield at the front give Warrior its own emblem.
  ctx.beginPath();
  for(let i=0;i<8;i++){
    const edge=i*Math.PI/4;
    ctx.moveTo(Math.cos(edge-.29)*69,Math.sin(edge-.29)*69);
    ctx.arc(0,0,69,edge-.29,edge+.29);
    ctx.lineTo(Math.cos(edge+.34)*64,Math.sin(edge+.34)*64);
    ctx.moveTo(Math.cos(edge+.35)*59,Math.sin(edge+.35)*59);
    ctx.lineTo(Math.cos(edge+.435)*56,Math.sin(edge+.435)*56);
    ctx.lineTo(Math.cos(edge+.52)*59,Math.sin(edge+.52)*59);
  }
  ctx.lineJoin='bevel';
  ctx.lineWidth=5;ctx.strokeStyle='#4d2c26';ctx.stroke();
  ctx.lineWidth=2.5;ctx.strokeStyle='#f6ac65';ctx.stroke();
  ctx.lineWidth=.85;ctx.strokeStyle='#ffe7bd';ctx.stroke();

  ctx.setLineDash([9,6,3,6]);
  ctx.beginPath();ctx.arc(0,0,46,0,Math.PI*2);
  ctx.lineWidth=1.6;ctx.strokeStyle='#efaa6c';ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(59,-10);ctx.lineTo(74,-10);ctx.lineTo(84,0);
  ctx.lineTo(74,10);ctx.lineTo(59,10);ctx.lineTo(55,0);ctx.closePath();
  ctx.fillStyle='#754631';ctx.fill();
  ctx.lineWidth=1.8;ctx.strokeStyle='#ffce87';ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(64,0);ctx.lineTo(77,0);
  ctx.moveTo(67,-4);ctx.lineTo(67,4);
  ctx.lineWidth=1.65;ctx.strokeStyle='#fff0c7';ctx.stroke();

  if(!calm&&power>.45){
    ctx.globalAlpha*=.25*power;
    ctx.beginPath();ctx.arc(0,0,75+power*18,-.95,.95);
    ctx.lineWidth=2.1;ctx.strokeStyle='#ffc282';ctx.stroke();
  }
  ctx.restore();
}

function crackPoints(points,progress,project){
  if(progress<=points[0][1])return [];
  const path=[project(...points[0])];
  for(let i=1;i<points.length;i++){
    const [across,along]=points[i];
    if(along>=progress){
      const [lastAcross,lastAlong]=points[i-1];
      const mix=(progress-lastAlong)/(along-lastAlong);
      path.push(project(lastAcross+(across-lastAcross)*mix,progress));
      break;
    }
    path.push(project(across,along));
  }
  return path;
}

function fillCrack(ctx,path,normals,width,color){
  ctx.fillStyle=color;
  ctx.beginPath();
  for(let i=0;i<path.length;i++){
    const [x,y]=path[i],[nx,ny]=normals[i];
    if(i===0)ctx.moveTo(x+nx*width,y+ny*width);
    else ctx.lineTo(x+nx*width,y+ny*width);
  }
  for(let i=path.length-1;i>=0;i--){
    const [x,y]=path[i],[nx,ny]=normals[i];
    ctx.lineTo(x-nx*width,y-ny*width);
  }
  ctx.closePath();ctx.fill();
}

function drawCrackedGround(ctx,cracks,project,progress,u,calm){
  const heat=1-smooth((u-.26)/.52);
  ctx.save();
  ctx.globalAlpha=(1-smooth((u-.51)/.49))*(calm?.66:1);
  for(const {width,points} of cracks){
    const path=crackPoints(points,progress,project);
    if(path.length<2)continue;
    const normals=path.map((_,i)=>{
      const [x0,y0]=path[Math.max(i-1,0)],[x1,y1]=path[Math.min(i+1,path.length-1)];
      const dx=x1-x0,dy=y1-y0;
      const taper=i===0||i===path.length-1?.12:[.49,1,.59,.86,.37][i%5];
      const scale=taper/Math.max(.01,Math.hypot(dx,dy));
      return [-dy*scale,dx*scale];
    });
    fillCrack(ctx,path,normals,(width+6)*.5,'#281c22ea');
    fillCrack(ctx,path,normals,(width+2)*.5,'#814331');
    if(heat>0){
      if(!calm)fillCrack(ctx,path,normals,(width+12)*.5,'rgba(239,105,52,'+(.16*heat)+')');
      fillCrack(ctx,path,normals,width*.62,'rgba(240,101,42,'+(.96*heat)+')');
      fillCrack(ctx,path,normals,width*.19+.20,'rgba(255,209,134,'+(.98*heat)+')');
    }
  }
  ctx.restore();
}

function drawForgeCinders(ctx,e,project,progress,age,calm){
  const cos=Math.cos(e.angle),sin=Math.sin(e.angle);
  ctx.save();
  ctx.translate(e.x,e.y);
  const count=calm?4:13;
  for(let i=0;i<count;i++){
    const along=.20+i*.052;
    if(along>=progress)continue;
    const lift=(age-along*.14)/(.31+i%4*.031);
    if(lift<=0||lift>=1)continue;
    const across=[-.59,.12,.54,-.28,.32][i%5];
    const [localX,localY]=project(across,along);
    const x=localX*cos-localY*sin;
    const y=(localX*sin+localY*cos)*MAP.depth;
    const drift=(i%2?1:-1)*lift*(7+i%3*6);
    const top=y-lift*(27+i%5*9);
    ctx.globalAlpha=(1-lift)*(calm?.50:.83);
    if(i%4===1&&!calm){
      const radius=9+16*lift;
      const haze=ctx.createRadialGradient(x+drift,top,0,x+drift,top,radius);
      haze.addColorStop(0,'#e3a16f77');
      haze.addColorStop(.54,'#a16e5750');
      haze.addColorStop(1,'#85634f00');
      ctx.fillStyle=haze;
      ctx.fillRect(x+drift-radius,top-radius,radius*2,radius*2);
    }
    const size=1.4+(i%3)*.73;
    ctx.fillStyle=i%3?'#ffad68':'#ffdfaa';
    ctx.beginPath();
    ctx.moveTo(x+drift-size,top+size*.6);
    ctx.lineTo(x+drift-.5,top-size*1.7);
    ctx.lineTo(x+drift+size,top-.3);
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function drawForgeScorch(ctx,e,age,calm){
  const u=age/.70;
  if(u<0||u>=1)return;
  const sweep=e.kind==='sweep';
  const span=sweep?e.radius:e.length;
  if(span<=0)return;
  const progress=(sweep?sweepReach(e.radius,age):e.distance)/span;
  const spread=sweep?e.degrees*Math.PI/360:0;
  const project=sweep?
    (across,along)=>[Math.cos(spread*across)*span*along,Math.sin(spread*across)*span*along]:
    (across,along)=>[span*along,across];
  const emberPoint=sweep?project:(across,along)=>project(across*41,along);

  ctx.save();
  ctx.translate(e.x,e.y);
  ctx.scale(1,MAP.depth);
  ctx.rotate(e.angle);
  drawCrackedGround(ctx,sweep?SWEEP_CRACKS:THRUST_CRACKS,project,progress,u,calm);
  ctx.restore();

  drawForgeCinders(ctx,e,emberPoint,progress,age,calm);
  const opacity=(1-smooth(age/.37))*.9;
  drawForgeSeal(ctx,e.x,e.y,e.angle,1,opacity,calm);
}

export function paintWarriorGround(ctx,effects,action,player,time,calm){
  for(const e of effects){
    if(e.type==='slash'&&(e.kind==='sweep'||e.kind==='thrust'))
      drawForgeScorch(ctx,e,time-e.time,calm);
  }
  if(action&&!action.contacted&&(action.kind==='sweep'||action.kind==='thrust')){
    const power=smooth(action.t/action.spec.contact);
    drawForgeSeal(ctx,player.x,player.y,action.angle,power,.39+.61*power,calm);
  }
}
