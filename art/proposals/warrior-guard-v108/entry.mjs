// Entry for the optional standalone client bundle. No game rules or timers.
import {wardPose,times,duration} from '../../../previews/warrior-play-v108/ward.mjs';
import {paintCast,paintEdge,paintSigil,paintShell} from '../../../previews/warrior-play-v108/aegis.mjs';
import {chime,shimmer} from '../../../previews/warrior-play-v108/chime.mjs';
import {sample} from '../../../previews/warrior-play-v103/sound.mjs';
import {shieldSocket} from '../../../previews/warrior-play-v101/motion.mjs';
import {ease} from '../../../previews/warrior-play-v99f/ink.mjs';

export {wardPose,times,duration,paintCast,paintEdge,paintSigil,paintShell,chime,shimmer};
export function warmGuard(){
  sample('guard','brace');sample('guard','drive');shimmer();
}

const [,wind,impact,durationS]=times;
// Structural match for G5.19's StrikeDef. Recovery remains at the base duration
// until server support for the optional passive is agreed by the team.
export const guardStrike={
  id:'guard',moveId:'warrior.guard',harmless:true,wind,impact,durationS,
  lightS:durationS,burstS:0,shake:0,labelS:1.53,
  pose:t=>wardPose(t),
  point(cast,bits,scale){
    const {center}=shieldSocket(wardPose(impact),bits);
    return {x:cast.x+cast.face*center.x*scale,y:cast.y+center.y*scale};
  },
  ground:paintCast,edge:paintEdge,burst(){},
  cues:[[0,'brace'],[wind,'drive'],[impact,'impact']],
  audio:chime,
  label:(t,calm)=>calm?0:159*ease((t-.18)/.32)*(1-ease((t-1.19)/.34))
};

// Draw using synchronized seconds from the owning renderer. A snapshot without
// the original start time joins the steady loop without replaying the cast.
export function paintWard(ctx,layer,now,view,calm=false){
  const {x,y,start,until,rank,hitAt}=view;
  if(![x,y,now,until,rank].every(Number.isFinite)||until<=now||rank<1)return;
  if(start!==undefined&&(!Number.isFinite(start)||start>now))return;
  const age=start===undefined?1+Math.max(0,now):now-start;
  const p={x,y,left:until-now,rank,hitAge:Number.isFinite(hitAt)&&hitAt<=now?now-hitAt:Infinity};
  if(layer==='ground')paintSigil(ctx,age,p,calm);
  else if(layer==='front')paintShell(ctx,age,p,calm);
}
