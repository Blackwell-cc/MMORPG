import { MAP, clamp, smooth } from './sim.mjs';
import { ellipse } from './effects.mjs';

// Local storyboard. The landing point and times are arranged to show the poses.
export const SLAM_STUDY={
  start:.36,launch:1.14,land:1.61,dodge:1.29,recover:2.30,
  spawn:{x:670,y:397},landing:{x:578,y:416},radius:116,
  hero:{x:528,y:432},
};

export function slimeSlamPose(time,scene=SLAM_STUDY){
  const {start,launch,land,recover,spawn,landing}=scene;
  if(time<start)return {...spawn,z:0,sx:1,sy:1,rock:0,phase:'idle'};
  if(time<launch){
    const progress=clamp((time-start)/(launch-start),0,1);
    const dip=smooth(progress/.82);
    const kick=smooth((progress-.86)/.14);
    return {...spawn,z:0,sx:1+.31*dip-.37*kick,sy:1-.41*dip+.62*kick,
      rock:-.14*dip,phase:'windup'};
  }
  if(time<land){
    const u=(time-launch)/(land-launch);
    const arc=4*u*(1-u);
    return {x:spawn.x+(landing.x-spawn.x)*u,y:spawn.y+(landing.y-spawn.y)*u,z:130*arc,
      sx:.94-.07*arc,sy:1.21-.16*arc,rock:.18*(1-2*u),phase:'air'};
  }
  const age=time-land;
  const squash=1-smooth(age/.21);
  const rebound=.09*Math.sin(smooth((age-.12)/.25)*Math.PI);
  return {...landing,z:0,sx:1+.42*squash-rebound,sy:1-.53*squash+rebound,rock:0,
    phase:time<recover?'recover':'idle'};
}

export function paintSlamWarning(ctx,time,scene,calm){
  if(time<scene.start||time>=scene.land)return;
  const {x,y}=scene.landing,r=scene.radius;
  const t=(time-scene.start)/(scene.land-scene.start);
  const appear=.68+.32*smooth(t/.12);
  const final=smooth((t-.65)/.35);
  ctx.save();
  ctx.translate(x,y);ctx.scale(1,MAP.depth);
  ctx.globalAlpha=appear;
  const base=ctx.createRadialGradient(0,0,r*.10,0,0,r);
  base.addColorStop(0,'#a33b3e42');
  base.addColorStop(.78,'#d6534957');
  base.addColorStop(1,'#fc795c9c');
  ellipse(ctx,0,0,r,r,base);
  ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);
  ctx.lineWidth=9;ctx.strokeStyle='#572c35';ctx.stroke();
  ctx.lineWidth=4+final;ctx.strokeStyle='#ff876e';ctx.stroke();

  // Fixed rim indicates reach. The inner rim shows time until impact.
  ctx.beginPath();ctx.arc(0,0,r-10,0,Math.PI*2);
  ctx.lineWidth=3.2;ctx.strokeStyle='#b44946';ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r-10,-Math.PI/2,Math.PI*(2*t-.5));
  ctx.lineCap='round';ctx.lineWidth=4.2;
  ctx.strokeStyle=calm?'#ffc99c':'#ffdfac';ctx.stroke();

  ctx.strokeStyle='#ffb38a';ctx.lineWidth=2.2;
  for(let i=0;i<8;i++){
    ctx.save();ctx.rotate(i*Math.PI/4);
    ctx.beginPath();ctx.moveTo(r-22,-6);ctx.lineTo(r-30,0);ctx.lineTo(r-22,6);ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function paintSlamSlime(ctx,slime,pose){
  ctx.save();ctx.translate(pose.x,pose.y-pose.z);
  ctx.rotate(pose.rock);ctx.scale(pose.sx,pose.sy);
  ctx.drawImage(slime,-50,-91,100,100);
  ctx.restore();
}

export function paintSlamImpact(ctx,time,scene,calm){
  const age=time-scene.land;
  if(age<0||age>.62)return;
  const u=age/.62,spread=1-(1-u)**3;
  const {x,y}=scene.landing;
  ctx.save();ctx.globalAlpha=(1-u)**1.2*(calm?.64:1);
  if(age<.18){
    ctx.save();ctx.globalAlpha*=1-smooth(age/.18);
    ellipse(ctx,x,y,scene.radius,scene.radius*MAP.depth,'#ffc294',3.2);
    ctx.restore();
  }
  if(u<.44){
    const front=24+scene.radius*.84*smooth(u/.44);
    ellipse(ctx,x,y,front,front*MAP.depth,'#fff0c3',4.2*(1-u/.44)+.4);
  }
  const wake=28+scene.radius*.77*spread;
  ellipse(ctx,x,y,wake,wake*MAP.depth,'#ffb578',3*(1-u)+.8);
  for(let i=0;i<(calm?7:16);i++){
    const angle=i*2.3998,d=13+(39+i%5*14)*spread;
    const fx=x+Math.cos(angle)*d,fy=y+Math.sin(angle)*d*MAP.depth;
    const lift=(17+i%4*8)*Math.sin(Math.PI*u);
    const size=(2.5+i%4*1.3)*(1-.57*u);
    if(i%4===0&&!calm)
      ellipse(ctx,fx,fy-lift*.5,10+18*u,6+8*u,'#e2a97347');
    ctx.save();ctx.translate(fx,fy-lift);ctx.rotate(angle+u*2.6);
    ctx.fillStyle=i%4===0?'#fff1bf':'#eab275';
    ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(-size*.2,-size*.6);
    ctx.lineTo(size,-size*.3);ctx.lineTo(size*.4,size*.5);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function paintSlamDash(ctx,player,dash,time,calm){
  const age=time-dash.time;
  if(age<0||age>=.29)return;
  const dx=player.x-dash.x,dy=player.y-dash.y;
  const distance=Math.hypot(dx,dy);
  if(distance<.5)return;
  ctx.save();
  ctx.translate(dash.x,dash.y-20);ctx.rotate(Math.atan2(dy,dx));
  ctx.globalAlpha=(1-smooth(age/.29))*(calm?.54:.92);
  const trail=ctx.createLinearGradient(0,0,distance,0);
  trail.addColorStop(0,'#71b8d300');trail.addColorStop(.59,'#a9e8ef92');trail.addColorStop(1,'#e9ffff');
  for(const [height,lead] of [[-11,.80],[0,.97],[10,.71]]){
    ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(distance*.10,height+1);
    ctx.quadraticCurveTo(distance*.57,height-3,distance*lead,height);
    ctx.quadraticCurveTo(distance*.54,height+3,distance*.10,height+1);
    ctx.fill();
  }
  ctx.restore();
}
