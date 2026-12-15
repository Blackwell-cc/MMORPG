// คัดจาก previews/warrior-play-v99f/blade.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import {poseAt,cutIndex,socket,timing} from './poses.mjs';
import {brush,halo,jewel,ease} from './ink.mjs';

// Rig space. Time is the motion clock in seconds, including contact holds.
// Resample the same keyed pose even on a frame that spans an entire swing.
export const durationS=.16;
const honey=['#e36e26','#ffb731','#ffe28a','#fffdea'];
const sea=['#278ea4','#49dfd3','#a0fff2','#f6ffff'];
export function palette(a,bits){
  if(a.kind==='skill'||!(bits&4))return honey;
  return a.combo===2&&!a.visual?.uniformBasic?honey:sea;
}
export function wake(a,t,bits){
  const [s,h]=timing(a),index=cutIndex(a);
  const begin=s-[7,9,2,6][index],finish=h+[10,28,30,31][index];
  const ms=t*1000,tail=durationS*1000*[.54,.75,1,1][index];
  const t0=Math.max(begin,ms-tail),t1=Math.min(finish,ms);
  if(t1<=t0)return null;
  const power=ease((t1-begin)/17)*(1-ease((ms-finish)/tail));
  const samples=[];
  for(let i=0;i<=22;i++){
    samples.push(socket(poseAt(a,t0+(t1-t0)*i/22),bits));
  }
  return {samples,power};
}
function rail(samples,k){
  return samples.map(({root,tip})=>[root[0]+(tip[0]-root[0])*k,root[1]+(tip[1]-root[1])*k]);
}
export function paintRibbon(c,t,{action,bits},calm=false){
  const w=wake(action,t,bits);
  if(!w)return;
  const {samples,power}=w,idx=cutIndex(action);
  const weight=idx>=2?1.08:.89;
  const [deep,bright,light,hot]=palette(action,bits);
  const edge=rail(samples,1),core=rail(samples,.92),echo=rail(samples,.63);
  c.save();c.globalAlpha*=power*(calm ? .62:1);
  brush(c,core,79*weight,deep+'58');
  brush(c,core,56*weight,bright+'97');
  brush(c,core,30*weight,light+'dc');
  brush(c,edge,10*weight,hot);
  brush(c,core.slice(4),10*weight,hot);
  brush(c,echo.slice(2,-2),6,light);
  if(!calm){
    brush(c,rail(samples,1.12).slice(4,-3),3.7,light+'e8');
    for(let i=3;i<21;i+=5){
      const [x,y]=edge[i],r=(i%3+1)*4;
      jewel(c,x+8*Math.sin(i),y+18*Math.cos(i),r,hot,i*.37);
    }
  }
  c.restore();
}
export function paintEdge(c,t,{action,bits,rig},calm=false){
  const [s,h]=timing(action),ms=t*1000,wide=action.kind==='skill';
  const charge=wide?ease(ms/s):ease((ms-s+23)/27);
  const power=charge*(1-ease((ms-h-25)/(wide?135:88)));
  if(power<=0)return;
  const {root,tip}=socket(rig,bits),[x,y]=tip;
  const [,bright,light,hot]=palette(action,bits);
  c.save();c.globalAlpha*=power*(calm ? .6:1);
  const dx=x-root[0],dy=y-root[1],offset=bits&4 ? .115 : .088;
  const spine=[root,[root[0]+dx*.56+dy*offset,root[1]+dy*.56-dx*offset],tip];
  brush(c,spine,20,bright+'82');
  brush(c,spine,7,hot);
  if(!calm){
    halo(c,x,y,wide?66:41,bright,.52);
    if(wide&&ms<s){
      for(let i=0;i<6;i++){
        const d=(1-charge)*87+15+(i%3)*9,ang=.8+i*1.047+t*9;
        jewel(c,x+d*Math.cos(ang),y+d*Math.sin(ang),6+i,light,ang);
      }
    }
  }
  jewel(c,x,y,wide?29:19,light,.28);
  jewel(c,x,y,wide?22:13,hot,.28);
  c.restore();
}
