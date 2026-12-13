import { clamp, smooth } from './sim.mjs';
import { drawFxFrame } from './effects.mjs';

export const HURT_STUDY={maxHp:100,damage:18};

export function warriorHpDisplay(hit,time){
  if(!hit)return {hp:HURT_STUDY.maxHp,fill:1,trail:1};
  const age=time-hit.time;
  const lost=(hit.hpBefore-hit.hpAfter)/HURT_STUDY.maxHp;
  const before=hit.hpBefore/HURT_STUDY.maxHp;
  return {
    hp:hit.hpAfter,
    fill:before-lost*smooth(age/.19),
    trail:before-lost*smooth((age-.16)/.42),
  };
}

export function paintWarriorHurt(ctx,hit,time,sheet,calm){
  const age=time-hit.time;
  if(age<0)return;
  if(age<.43){
    // Pixelfx's soft blunt impact, compressed for the starter slime's light body bump.
    const frame=Math.min(27,Math.floor(age/.43*28));
    ctx.save();
    ctx.translate(hit.contactX,hit.contactY);
    ctx.globalAlpha=(calm?.51:.92)*(1-smooth((age-.23)/.20));
    drawFxFrame(ctx,sheet,frame,128,88,64,50,.85,.85,5);
    ctx.restore();
  }

  if(age<.24){
    const u=age/.24;
    // Sharp accents radiate away from contact, while the soft dust stays level.
    ctx.save();
    ctx.globalAlpha=(1-u)*(calm?.54:.96);
    ctx.translate(hit.contactX,hit.contactY);
    ctx.rotate(hit.angle);
    ctx.lineJoin='round';
    for(const [index,angle] of [-1.04,-.53,.27,.92].entries()){
      const reach=16+18*smooth(u)+index*2;
      ctx.save();ctx.rotate(angle);ctx.translate(reach,0);
      ctx.beginPath();ctx.moveTo(-6,1.5);ctx.lineTo(8,-1);
      ctx.lineTo(-1,-2.5);ctx.closePath();
      ctx.fillStyle=index%2?'#ffd1ad':'#fff6d8';ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  const n=clamp(age/.78,0,1);
  if(n>=1)return;
  const pop=calm?1:1+.20*Math.sin(Math.PI*smooth(age/.17));
  const x=hit.x+Math.cos(hit.angle)*22*smooth(n)+2;
  const y=hit.y-93-37*smooth(n);
  ctx.save();
  ctx.globalAlpha=1-smooth((n-.55)/.45);
  ctx.translate(x,y);ctx.scale(pop,pop);
  ctx.font='700 42px "Warrior Combat",sans-serif';
  ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=6;
  ctx.strokeStyle='#302133';
  const tone=ctx.createLinearGradient(0,-29,0,2);
  tone.addColorStop(0,'#fff5df');tone.addColorStop(.48,'#ffba98');tone.addColorStop(1,'#ff7884');
  ctx.fillStyle=tone;
  ctx.strokeText('-'+hit.amount,0,0);
  ctx.fillText('-'+hit.amount,0,0);
  ctx.restore();
}
