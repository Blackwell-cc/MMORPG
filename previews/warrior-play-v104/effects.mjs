import {TAU,ease,clamp,halo,jewel,brush} from '../warrior-play-v99f/ink.mjs';
import {paintCast} from '../warrior-play-v99f/cast.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {arc,plate,polar,frac,line,white,gold,teal,crescent} from '../warrior-play-v103/ornaments.mjs';
import {pose,shieldIds,moves} from './moves.mjs';
import {hues,flame,ice,decay,stroke,streak,petal,gems,sparks,wings,sun} from './motifs.mjs';

// Only sample the current weapon, and cut the history before the next wind-up.
export function paintTrail(id,c,t,{bits,dy},calm){
  if(shieldIds.has(id)||id==='honed'||id==='pierce')return;
  const {wind,impact}=moves[id],color=hues[id];
  const beat=id==='gale'&&t>.392?.491:impact,begin=beat===impact?wind:.397;
  if(t<begin||t>beat+.29)return;
  const stop=Math.min(t,beat+.057),start=Math.max(begin,stop-.173);
  c.save();c.globalAlpha*=decay(t,beat+.068,beat+.29)*(calm?.54:.96);
  const pts=[];
  for(let i=0;i<=14;i++){
    const r=pose(id,start+(stop-start)*i/14,dy);
    pts.push(socket(r,bits).tip);
  }
  stroke(c,pts,55,color);brush(c,pts.map(([x,y])=>[x*.91,y*.925]),11,white);c.restore();
}
export function paintEdge(id,c,t,{rig,bits},calm){
  const {wind,durationS:end,impact}=moves[id],color=hues[id];
  const k=ease(t/wind)*decay(t,end-.238,end);
  if(!k)return;
  const f=ease((t-wind)/(impact-wind));
  c.save();c.globalAlpha*=k;
  if(shieldIds.has(id)){
    const sh=shieldSocket(rig,bits);
    c.translate(sh.center.x,sh.center.y);c.rotate(sh.angle);
    c.scale(sh.rx/sh.ry,1);
    halo(c,0,0,146,color,.58);
    for(let i=0;i<4;i++){
      const a=i*TAU/4+(calm?0:t*5);
      arc(c,sh.ry+12,a,a+1.21,8,color);arc(c,sh.ry+14,a,a+1.14,3,white);
      jewel(c,...polar(a,sh.ry+12),16,white,a);
    }
    jewel(c,0,0,16+f*28,white,.13);
  }else{
    const {tip:[x,y],root:[a,b]}=socket(rig,bits);
    const u=id==='honed'?f:1,h=calm?28:id==='honed'?65:41;
    streak(c,a,b,x-a,y-b,32,color);
    halo(c,x,y,109,color,.55);
    jewel(c,a+u*(x-a),b+u*(y-b),h,white,t*.96);
  }
  c.restore();
}
function area(c,age,spec,hue,warm,calm){
  const {shape,range:r,arc:span,width}=spec;
  if(shape==='self'||shape==='guard')return;
  c.save();c.globalAlpha*=warm*decay(age,.08,.54);
  if(shape==='fan'||shape==='point'){
    const a=(span??1.93)/2;
    for(let i=0;i<8;i++){
      const b=-a+i*a/4;arc(c,r,b,b+a*.217,2.2,hue);jewel(c,...polar(b,r),6,white,b);
    }
    for(const j of [-1,1])streak(c,0,0,...polar(j*a,r),3.5,hue);
  }else if(shape==='line'){
    for(const j of [-1,1]){
      streak(c,0,j*width,r,0,4,hue);
      for(let i=1;i<5;i++){
        const x=r*i/5,y=width*j;
        line(c,[[x-9,y-4*j],[x,y],[x-9,y+4*j]],2,white);
      }
    }
  }else{
    c.scale(1,.68);arc(c,r,0,TAU,2,hue);
    gems(c,r,12,calm?0:age*.5,hue,.77);
  }
  c.restore();
}
function frontFan(c,t,r,arcSize,hue,hand,calm){
  if(t<-.094||t>.523)return;
  const k=ease((t+.094)/.22),end=-arcSize/2+arcSize*k;
  const radius=r*(.67+.33*ease((t+.086)/.153));
  c.save();c.scale(1,hand);
  c.globalAlpha*=decay(t,.081,.523)*(calm?.63:1);
  const g=c.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,hue+'00');g.addColorStop(.6,hue+'17');g.addColorStop(.98,hue+'61');g.addColorStop(1,white);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,radius,-arcSize/2,end);c.closePath();c.fillStyle=g;c.fill();
  crescent(c,radius,-arcSize/2,end+arcSize/2,28,hue,.17);
  crescent(c,radius*.84,-arcSize*.44,arcSize*k*.88,8,white,.31);
  for(let i=0;i<(calm?5:16);i++){
    const a=-arcSize/2+(end+arcSize/2)*frac(i*.39);
    const [x,y]=polar(a,radius*(.58+.46*frac(i*.64)));
    jewel(c,x,y,3+4*frac(i*.76),white,a);
  }
  c.restore();
}
export function paintFloor(id,c,t,{cast,contact},calm){
  const spec=moves[id],hue=hues[id],u=t-spec.impact;
  if(t<0||t>=spec.lightS)return;
  paintCast(c,t,{x:cast.x,y:cast.y,contactS:spec.beats?.at(-1)??spec.impact},calm);
  c.save();c.translate(cast.x,cast.y);
  const facing=Math.atan2(cast.dy,cast.dx),warm=ease(t/spec.wind);
  if(u>=0){
    if(id==='dawn'||id==='safeguard')wings(c,0,-82,u,id==='dawn'?.94:1.12,hue,calm);
    if(id==='safeguard'){
      c.save();c.translate(0,-159);sun(c,u,63,gold,calm);c.restore();
    }
    if(id==='honed'){
      const k=ease(u/.29);
      c.save();c.globalAlpha*=decay(u,.319,.75);
      for(const dir of [-1,1]){
        c.save();c.scale(dir,1);
        for(let i=0;i<(calm?2:4);i++){
          const r=115-i*23;
          const pts=Array.from({length:14},(_,j)=>{
            const z=j/13;
            return [28+r*Math.sin(z*2.83)*k,-13-z*(205-24*i)*k-17*Math.sin(z*TAU)];
          });
          stroke(c,pts,13-i*2,i%2?gold:flame);jewel(c,...pts.at(-1),13,white,.13);
        }
        c.restore();
      }
      c.restore();
    }
  }
  if(!['command','safeguard','honed'].includes(id))c.rotate(facing);
  area(c,u,spec,hue,warm,calm);
  const r=spec.range;
  if(spec.shape==='fan'){
    frontFan(c,u,r,spec.arc,hue,cast.face,calm);
    if(id==='gale')frontFan(c,t-spec.beats[1],r,spec.arc,'#ffcd61',-cast.face,calm);
    if(id==='cross'&&cast.from){
      c.save();c.globalAlpha*=decay(u,.04,.52);
      const travel=Math.hypot(cast.from.x-cast.x,cast.from.y-cast.y);
      for(let i=-1;i<=1;i++)streak(c,-travel-45,24*i,travel+40,-8*i,12,hue);
      c.restore();
    }
  }else if(id==='command'&&u>=0){
    c.save();c.scale(1,.68);c.globalAlpha*=decay(u,.39,.83);
    const radius=r*(1-.83*ease(u/.45));
    arc(c,radius,0,TAU,5,ice);arc(c,radius-11,0,TAU,2,white);
    gems(c,radius,10,calm?0:u*1.4,ice);
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);
      const k=radius;
      line(c,[[k+34,-12],[k+9,0],[k+34,12]],4,white);
      streak(c,k,0,(r-k)*.85,0,10,ice);
    }
    c.restore();
  }else if(id==='safeguard'&&u>=0){
    c.save();c.scale(1,.68);c.globalAlpha*=decay(u,.368,.938);
    const size=r*ease(u/.61);
    arc(c,size,0,TAU,4,hue);gems(c,size,12,calm?0:-u*.86,hue,.92);
    c.restore();
  }else if(id==='honed'&&u>=0)petal(c,0,0,u,hue,calm);
  if(cast.charged&&u>=0){
    c.save();c.globalAlpha*=decay(u,.131,.58);
    for(const d of [-1,1])crescent(c,137,-1.7+d*.29,3.42,10,white);
    c.restore();
  }
  c.restore();
}
function impactStar(c,t,x,y,hue,n,calm){
  c.save();c.translate(x,y);sparks(c,t,n*1.4,15,hue,calm);
  c.globalAlpha*=decay(t,.056,.39);
  halo(c,0,0,n*1.9,hue,.74);jewel(c,0,0,n,white,.27);
  jewel(c,0,0,n*.74,hue,1.14);jewel(c,0,0,n*.56,white,1.14);
  c.restore();
}
function bolt(c,t,x,y,color,calm){
  c.save();c.translate(x,y);
  const h=calm?158:302;
  c.globalAlpha*=decay(t,.134,.61);
  const g=c.createLinearGradient(0,-h,0,0);
  g.addColorStop(0,color+'00');g.addColorStop(1,color+'8c');
  c.fillStyle=g;c.fillRect(-24,-h,48,h);
  streak(c,0,-h,0,h+27,17,color);
  for(let i=1;i<=3;i++){
    const u=ease(t/.21),y=-h*(.62-.126*i)*(1-u);
    line(c,[[-i*12,y-30],[0,y],[i*12,y-30]],4,white);
  }
  c.restore();
}
export function paintRelease(id,c,t,{point,points,dx,dy,cast},calm){
  if(t<0||t>1.02)return;
  const hue=hues[id],p=points[0]??point;
  if(id==='rampart')return;
  if(id==='safeguard'||id==='honed'||id==='command')return;
  c.save();c.globalAlpha*=decay(t,.076,.448);
  if(id==='pierce'){
    const d=moves.pierce.range;
    const x=cast?.x??point.x,y=(cast?.y??point.y)-33;
    const tx=x+dx*d,ty=y+dy*d;
    for(let i=-1;i<=1;i++){
      const a=point.x-dy*i*21,b=point.y+dx*i*21;
      streak(c,a,b,tx-a,ty-b,i?6:29,i?white:hue,.05*i);
    }
    c.save();c.translate(tx,ty);c.rotate(Math.atan2(dy,dx));
    plate(c,[[0,0],[-61,-16],[-37,0],[-61,16 ]],hue,2,white);
    c.restore();
  }else if(id==='gale'||id==='cross'){
    for(const v of points){
      const sign=cast?.nextBeat===2?-1:1;
      streak(c,v.x-51*sign,v.y-62,102*sign,119,10,hue);
      if(sign<0)streak(c,v.x-51,v.y-62,102,119,7,white);
    }
  }else if(id==='finish'){
    const dir=cast?.face??1;
    streak(c,p.x-135*dir,p.y-219,201*dir,293,40,hue);
    streak(c,p.x-77*dir,p.y-241,121*dir,313,7,white);
  }else if(id==='verdict'||id==='dawn'){
    streak(c,point.x,point.y,p.x-point.x,p.y-point.y,27,hue);
  }
  c.restore();
  if(id==='finish'||id==='verdict'){
    bolt(c,t,p.x,p.y,hue,calm);
    c.save();c.translate(p.x,p.y);sun(c,t,id==='finish'?108:142,hue,calm);
    sparks(c,t,192,27,hue,calm);c.restore();
  }
  for(const v of points)impactStar(c,t,v.x,v.y,hue,id==='pierce'?39:31,calm);
  if(!points.length)impactStar(c,t,point.x,point.y,hue,34,calm);
}
