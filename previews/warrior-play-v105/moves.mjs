// Timing studies in V99g rig units. V53 "seal" is aliased to keep the trace.seal rotation channel free.
import * as prior from '../warrior-play-v104/moves.mjs';
import {REST,solve,track} from '../warrior-rig-v99/skeleton.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {classes} from '../warrior-skill-planner/catalog.mjs';

export const inherited={master:['gale','pierce','finish','cross','honed'],royal:['rampart','verdict','dawn','command','safeguard']};
export const jobs={},library={};
for(const j of classes.filter(j=>j.tier===3&&inherited[j.id])){
  const originals=j.skills.map(s=>({...s,source:s.id,id:s.id==='seal'?'sunseal':s.id}));
  const older=inherited[j.id].map(id=>({...prior.library[id],source:id,inherited:true}));
  const skills=[...originals.slice(0,3),...older,...originals.slice(3)];
  jobs[j.id]={...j,skills,combo:j.combo.map(k=>k==='seal'?'sunseal':k)};
  skills.forEach((s,i)=>library[s.id]={...s,job:j.id,key:i<8?String(i+1):null});
}
export const {melee,fan}=prior;
const spec=(wind,hit,end,tail,shape,range,shake,lift=52)=>({
  wind,impact:hit,durationS:end,lightS:tail,shape,range,shake,lift,timesMs:[0,wind,hit,end].map(t=>Math.round(1000*t))
});
export const moves={
  ...prior.moves,
  maelstrom:{...spec(.145,.258,.968,1.31,'fan',fan,2.45,84),beats:[.258,.463,.688],arc:2.58},
  royalcut:spec(.342,.515,1.076,1.55,'point',fan,6.4,115),
  tempo:spec(.188,.377,.797,1.19,'self',0,0,99),
  sunseal:spec(.212,.378,.854,1.245,'ring',fan,4.6,76),
  muster:spec(.314,.533,1.073,1.51,'ring',prior.moves.command.range,2.3,108),
  oath:spec(.294,.561,1.21,1.93,'ward',prior.moves.safeguard.range,0,134)
};
export const shieldIds=new Set([...prior.shieldIds,'sunseal','muster','oath']);
export const span={...prior.span,tempo:prior.span.honed,stand:3,rest:8};
export const kit=(id)=>library[id].job;
const rear=[-76,-26,6],plant=[82,-23,0],push=[-88,-34,18],step=[96,-23,0];
const frame=(x,y,lean,arm,off,yaw=0,near=rear,far=plant)=>({x,y,lean,nod:-lean*.61,arm,off,yaw,near,far});

const prep=frame(-17,-114,1,[49,-108,-6],[45,-67,-17],-20);
const peak=frame(-14,-145,-9,[-82,-28,-161],[84,-47,-16],-11,rear,[69,-43,-16]);
const arc=frame(10,-134,9,[-54,-19,-91],[111,-40,-10],34);
const hit=frame(38,-115,22,[-1,-13,-15],[129,-19,-6],59,push,step);
const land=frame(31,-96,22,[40,-14,25],[98,-29,-7],42,push,step);
const brace=frame(-3,-121,10,[64,-53,11],[64,-68,-14],15);
const hold=frame(-15,-117,6,[154,-36,135],[64,-116,-19],-12);
const mark=frame(-2,-146,-7,[140,-27,131],[-67,-16,-13],-30);
const slam=frame(27,-89,26,[146,-15,112],[15,-4,-18],-39,push,step);
const shelter=frame(-6,-119,9,[120,-42,105],[13,-31,-21],-19);
const cross=frame(-16,-102,4,[126,-129,-11],[37,-107,-19],-15);
const raise=frame(-8,-151,-9,[-86,-14,-89],[51,-59,-16],22,[-65,-30,5],[76,-29,-5]);
const tracks={
  maelstrom:[[.071,prep],[.145,peak],[.258,{...hit,x:24}],[.299,{...land,y:-113}],
    [.375,{...arc,x:-3,arm:[-61,-31,-125]}],[.463,{...hit,arm:[-15,-6,-22],lean:14}],[.515,land],
    [.59,{...peak,x:5,far:step}],[.688,hit],[.752,{...land,x:39,y:-87}],[.852,brace]],
  royalcut:[[.12,cross],[.27,peak],[.342,{...peak,y:-157,x:-21,arm:[-98,-23,-188]}],
    [.431,{...arc,y:-143}],[.515,hit],[.575,{...land,x:41,y:-82,arm:[51,-9,39]}],[.718,land],[.912,brace]],
  tempo:[[.081,prep],[.188,cross],[.29,arc],[.377,raise],[.493,{...raise,y:-146}],[.654,prep]],
  sunseal:[[.085,shelter],[.212,{...hold,x:-24,y:-140}],[.301,{...mark,x:0,y:-133,off:[-25,-12,-16]}],
    [.378,slam],[.446,{...slam,y:-84}],[.562,{...slam,y:-95,x:16}],[.692,shelter]],
  muster:[[.125,hold],[.314,mark],[.43,{...mark,off:[-17,-5,-21],x:9}],[.533,cross],
    [.677,{...cross,x:-21,y:-115}],[.784,shelter],[.939,brace]],
  oath:[[.148,prep],[.294,{...cross,y:-99}],[.411,shelter],[.561,{...mark,y:-158,off:[-79,-8,-11]}],
    [.799,mark],[.934,{...mark,off:[-31,-11,-12]}],[1.067,shelter]]
};
for(const [id,keys] of Object.entries(tracks)){
  keys.unshift([0,REST]);if(keys.at(-1)[0]<moves[id].durationS)keys.push([moves[id].durationS,REST]);
}
export function pose(id,t,dy=0){
  if(!tracks[id])return prior.pose(id,t,dy);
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
  if(library[id].inherited)return prior.targets(id,c,mobs);
  const {shape,range,arc}=moves[id];
  if(['guard','self','ward'].includes(shape))return [];
  return [...mobs].filter(m=>{
    if(m.hp<=0||m.mode==='dead')return false;
    const x=m.x-c.x,y=m.y-c.y,s=x*c.dx+y*c.dy,d=Math.hypot(x,y);
    if(shape==='ring')return Math.hypot(x,y/.68)<=range;
    return d<=range&&s>=Math.cos((arc??1.93)/2)*d;
  }).sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));
}
export function group(id,list){
  if(moves[id].shape!=='point'||!list.length)return list;
  const p=list[0];
  return list.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)<=melee*.64);
}
