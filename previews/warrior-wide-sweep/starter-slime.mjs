import { clamp, smooth } from './sim.mjs';
import { ellipse } from './effects.mjs';

export const STARTER_SLIME_STUDY={
  start:.33,approachEnd:1.45,launch:1.66,land:1.78,recover:2.22,
  spawn:{x:742,y:426},near:{x:592,y:428},landing:{x:558,y:429},
  radius:54,hero:{x:511,y:430},
};

export function starterSlimePose(t,scene=STARTER_SLIME_STUDY){
  const {start,approachEnd,launch,land,recover,spawn,near,landing}=scene;
  const pose={z:0,sx:1,sy:1,rock:0};
  if(t<start)return {...spawn,...pose,phase:'idle'};
  if(t<approachEnd){
    const u=clamp((t-start)/(approachEnd-start),0,1);
    const cycle=Math.sin(u*Math.PI*6);
    const envelope=Math.sin(Math.PI*u)**.50;
    // Grounded shuffle: all size variation pivots from the base.
    return {...pose,x:spawn.x+(near.x-spawn.x)*u,y:spawn.y+(near.y-spawn.y)*u,
      sx:1+.081*cycle*envelope,sy:1-.14*cycle*envelope,
      rock:-.055*cycle*envelope,phase:'approach'};
  }
  if(t<launch){
    const dip=smooth((t-approachEnd)/(launch-approachEnd));
    return {...near,...pose,sx:1+.16*dip,sy:1-.22*dip,rock:.10*dip,phase:'windup'};
  }
  if(t<land){
    const lunge=smooth((t-launch)/(land-launch));
    return {...pose,x:near.x+(landing.x-near.x)*lunge,y:near.y+(landing.y-near.y)*lunge,
      sx:1+.26*lunge,sy:1-.12*lunge,rock:-.13*lunge,phase:'bump'};
  }
  const stretch=1-smooth((t-land)/.15),back=smooth((t-land)/(recover-land));
  return {...pose,x:landing.x+(near.x-landing.x)*back,y:landing.y,
    sx:1+.24*stretch,sy:1-.23*stretch,rock:-.11*stretch,phase:t<recover?'recover':'idle'};
}

export function paintStarterContact(ctx,t,point,calm){
  const u=(t-STARTER_SLIME_STUDY.land)/.21;
  if(!point||u<0||u>=1)return;
  const {x,y,angle}=point;
  ctx.save();
  ctx.translate(x,y-23);ctx.rotate(angle);
  ctx.globalAlpha=(1-u)**1.35*(calm?.65:.95);
  ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-4,-13-8*u);ctx.quadraticCurveTo(20+10*u,0,-4,13+8*u);
  ctx.strokeStyle='#ffe4ad';ctx.lineWidth=3.2;ctx.stroke();
  for(let i=0;i<4;i++){
    const lift=(i-1.5)*(7+13*u);
    const end=6+u*(24+i%2*8);
    ellipse(ctx,end,lift,3.5*(1-u)+.7,1.9,i%2?'#fff4dc':'#d5eaff');
  }
  ctx.restore();
}
