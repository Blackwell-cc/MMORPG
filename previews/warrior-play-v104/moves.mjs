// Warrior II, live poses in V99g art coordinates. All times are proposal seconds.
import {REST,solve,track} from '../warrior-rig-v99/skeleton.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {WARRIOR_BASIC_COMBO,WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';
import {classes} from '../warrior-skill-planner/catalog.mjs';

export const jobs=Object.fromEntries(classes.filter(x=>x.parent==='warrior').map(x=>[x.id,x]));
export const library=Object.fromEntries(Object.values(jobs).flatMap(j=>j.skills.map((s,i)=>[s.id,{...s,job:j.id,key:i<5?String(i+1):null}])));
export const melee=WARRIOR_BASIC_COMBO[0].beats[0].reach,fan=WARRIOR_SKILL1.beats[0].reach;
const spec=(wind,hit,end,tail,shape,range,shake,lift=52)=>({
  wind,impact:hit,durationS:end,lightS:tail,shape,range,shake,lift,timesMs:[0,wind,hit,end].map(t=>Math.round(1000*t))
});
export const moves={
  gale:{...spec(.142,.245,.786,1.08,'fan',fan,2.6),beats:[.245,.491],arc:2.22},
  pierce:{...spec(.238,.343,.778,1.02,'line',fan+melee,3.7),width:melee*.31},
  finish:spec(.315,.498,1.047,1.43,'point',fan,6.1,108),
  cross:{...spec(.126,.321,.697,.97,'fan',melee,3.1),arc:2.47},
  honed:spec(.225,.432,.89,1.24,'self',0,0,89),
  dawn:{...spec(.266,.432,.928,1.29,'fan',fan,3.8),arc:WARRIOR_SKILL1.spread},
  command:spec(.275,.458,1.017,1.52,'ring',fan+melee,2.3,79),
  rampart:spec(.173,.309,.694,1.13,'guard',melee,1.9),
  verdict:spec(.272,.421,.937,1.39,'point',fan,5.3,67),
  safeguard:spec(.29,.513,1.165,1.76,'ward',fan+melee,0,102)
};
export const shieldIds=new Set(['command','rampart','verdict','safeguard']);
export const span={honed:6,rampart:4,safeguard:6,pursuit:2,command:3,flow:.096,trail:.76};
export const kit=(id)=>library[id].job;
const rear=[-76,-26,6],plant=[82,-23,0],push=[-88,-34,18],step=[96,-23,0];
const frame=(x,y,lean,arm,off,yaw=0,near=rear,far=plant)=>({x,y,lean,nod:-lean*.61,arm,off,yaw,near,far});
const draw=frame(-17,-132,-6,[38,-109,-25],[58,-73,-10],-11);
const high=frame(-15,-148,-11,[-72,-31,-157],[76,-58,-11],-7,rear,[68,-41,-15]);
const full=frame(32,-122,21,[2,-19,-12],[125,-23,-7],55,push,step);
const low=frame(27,-104,18,[44,-13,28],[105,-19,9],43,push,step);
const recoil=frame(-6,-121,8,[84,-38,14],[70,-83,-13],16);
const point=frame(44,-110,24,[-25,-3,-24],[151,-18,-9],65,[-80,-43,19],[109,-22,0]);
const fold=frame(-18,-113,4,[148,-120,-4],[17,-73,-12],-20);
const ready=frame(-16,-123,5,[144,-42,124],[70,-110,-15],-17);
const ward=frame(-5,-124,10,[126,-39,125],[14,-32,-10],-11);
const impact=frame(31,-107,23,[154,-12,125],[-24,-11,-25],-36,push,step);
const lift=frame(-6,-156,-8,[-76,-8,-84],[62,-55,5],24,[-61,-32,7],[64,-30,-6]);
const open=frame(0,-152,-10,[172,-11,175],[-28,-18,-6],-32,[-76,-31,0],[76,-30,0]);
const wardHigh=frame(-10,-146,-8,[98,-23,19],[-57,-29,6],-12);
const back=frame(4,-121,6,[-62,-38,-115],[115,-47,-7],41);
const tucks=frame(-21,-107,12,[51,-95,-17],[53,-95,-17],-15);
const tracks={
  gale:[[.092,draw],[.142,high],[.245,full],[.303,low],[.398,back],[.491,{...full,lean:11,arm:[-13,-2,-13]}],[.566,{...low,y:-122}],[.666,recoil]],
  pierce:[[.107,recoil],[.238,fold],[.343,point],[.412,{...point,x:39}],[.528,{...point,x:21,arm:[7,-38,-23]}],[.644,recoil]],
  finish:[[.119,draw],[.256,high],[.315,{...high,y:-151,arm:[-94,-32,-183]}],[.414,back],[.498,full],[.559,{...low,y:-88,x:35}],[.661,low],[.849,recoil]],
  cross:[[.126,{...draw,y:-108}],[.218,{...high,x:12,y:-123,near:[-82,-55,27],far:[96,-56,-24]}],[.321,full],[.403,low],[.526,{...recoil,x:0,near:[-66,-38,18]}]],
  honed:[[.116,draw],[.225,fold],[.34,back],[.432,lift],[.57,{...lift,y:-152}],[.748,draw]],
  dawn:[[.137,fold],[.266,high],[.369,back],[.432,{...full,arm:[-17,-14,-20]}],[.514,{...low,x:35}],[.624,low],[.793,recoil]],
  command:[[.155,ready],[.275,open],[.36,wardHigh],[.458,{...ward,x:13}],[.613,tucks],[.751,{...tucks,y:-123}],[.887,draw]],
  rampart:[[.113,tucks],[.173,ready],[.309,{...impact,y:-124}],[.378,{...ward,x:-15}],[.546,ward],[.694,ward]],
  verdict:[[.132,ward],[.272,{...ready,x:-26,y:-107,off:[93,-129,-18]}],[.421,impact],[.502,{...impact,y:-119}],[.586,{...impact,x:17,off:[-43,-24,-17]}],[.77,ward]],
  safeguard:[[.132,draw],[.29,tucks],[.413,wardHigh],[.513,open],[.743,{...open,y:-146}],[.937,wardHigh]]
};
for(const [id,keys] of Object.entries(tracks)){
  keys.unshift([0,REST]);if(keys.at(-1)[0]<moves[id].durationS)keys.push([moves[id].durationS,REST]);
}
export function pose(id,t,dy=0){
  const keys=tracks[id],p=track(keys,t);
  let i=1;while(i<keys.length-1&&t>keys[i][0])i++;
  const [l,a]=keys[i-1],[h,b]=keys[i],u=ease((t-l)/(h-l));
  const yaw=(a.yaw||0)*(1-u)+(b.yaw||0)*u;
  const spec=moves[id],aim=dy*ease(t/spec.wind)*(1-ease((t-spec.impact)/(spec.durationS-spec.impact)));
  if(spec.shape==='line'||spec.shape==='fan'||spec.shape==='point'){
    const arm=shieldIds.has(id)?p.off:p.arm;arm[0]+=aim*20;arm[2]+=aim*32;
  }
  const r=solve(p);
  for(const k of ['shoulder','elbow','hand']){
    r.right[k].x+=yaw;r.left[k].x-=yaw*1.15;
  }
  return r;
}
export function origin(id,cast,bits,scale){
  const r=pose(id,moves[id].beats?.[(cast.nextBeat||1)-1]??moves[id].impact,cast.dy);
  const {rim}=shieldSocket(r,bits);
  const [x,y]=shieldIds.has(id)?[rim.x,rim.y]:socket(r,bits).tip;
  return {x:cast.x+x*scale*cast.face,y:cast.y+y*scale};
}
export function targets(id,c,mobs){
  const {shape,range,arc,width}=moves[id];
  if(['guard','self','ward'].includes(shape))return [];
  return [...mobs].filter(m=>{
    if(m.hp<=0||m.mode==='dead')return false;
    const x=m.x-c.x,y=m.y-c.y,s=x*c.dx+y*c.dy,u=y*c.dx-x*c.dy,d=Math.hypot(x,y);
    if(id==='cross'&&c.from&&s<0&&s>=-Math.hypot(c.x-c.from.x,c.y-c.from.y)&&Math.abs(u)<melee*.47)return true;
    if(shape==='line')return s>=0&&s<=range&&Math.abs(u)<=width;
    if(shape==='ring')return Math.hypot(x,y/.68)<=range;
    return d<=range&&s>=Math.cos((arc??1.93)/2)*d;
  }).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));
}
export function group(id,list){
  if(moves[id].shape!=='point'||!list.length)return list;
  const p=list[0];
  return list.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<=melee*.64);
}
