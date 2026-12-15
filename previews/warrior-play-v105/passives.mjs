import * as old from '../warrior-play-v104/passives.mjs';
import {ice,decay,sparks,petal,streak} from '../warrior-play-v104/motifs.mjs';
import {jewel,halo,ease} from '../warrior-play-v99f/ink.mjs';
import {crest,gold,white,teal} from '../warrior-play-v103/ornaments.mjs';
export const adorn=old.adorn;
export function paintAuras(c,t,p,calm){
  old.paintAuras(c,t,p,calm);
  const s=p.state,{x,y}=s.me;
  if(s.stand>s.now()){
    halo(c,x-55,y-89,41,gold,.7);
    crest(c,x-55,y-89,19,gold);
  }
  if(s.steady)jewel(c,x-51,y-71,14,white,.35);
}
export function paintProc(c,t,p,calm){
  const {key,x,y}=p.event;
  if(key==='wall'){petal(c,x,y,t,teal,calm);return}
  if(!['return','poise','doubleedge','spark','chain','laststand'].includes(key))return old.paintProc(c,t,p,calm);
  if(t<0||t>.74)return;
  const color=key==='return'||key==='poise'?ice:gold;
  c.save();c.translate(x,y-(key==='spark'||key==='doubleedge'?33:64));c.globalAlpha*=decay(t,.15,.65);
  if(key==='laststand'||key==='return')crest(c,-53,-19-33*ease(t/.33),21,color);
  else if(key==='spark'||key==='doubleedge')streak(c,-39,-27,78,54,9,gold);
  sparks(c,t,114,13,color,calm);c.restore();
}
