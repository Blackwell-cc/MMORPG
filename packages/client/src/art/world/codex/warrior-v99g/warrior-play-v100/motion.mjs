// คัดจาก previews/warrior-play-v100/motion.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {REST,solve,track} from '../warrior-rig-v99/skeleton.mjs';
import {clamp,ease} from '../warrior-play-v99f/ink.mjs';

// Art times in seconds. V19's 360 x 100 corridor and .19 s travel are preview fixtures.
export const wind=.214,launch=.264,arrival=launch+.19,durationS=.794;
export const reach=360,halfWidth=50;
export const advance=t=>{
  const u=clamp((t-launch)/(arrival-launch));
  return u*.68+.32*ease(u);
};
const low={x:-9,y:-129,lean:7,nod:-3,arm:[104,-65,12],off:[66,-47,-7],
  near:[-68,-23,0],far:[57,-36,-9]};
const coil={x:-25,y:-116,lean:15,nod:-5,arm:[142,-98,-6],off:[34,-40,1],
  near:[-87,-23,0],far:[68,-24,0]};
const spring={x:9,y:-129,lean:22,nod:-11,arm:[76,-60,-3],off:[105,-46,-18],
  near:[-92,-40,26],far:[75,-57,-10]};
const fly={x:24,y:-133,lean:30,nod:-17,arm:[-19,-12,0],off:[152,-23,-19],
  near:[-95,-65,41],far:[78,-68,-14]};
const plant={...fly,x:32,y:-112,lean:26,nod:-14,arm:[-16,-12,-1],
  near:[-88,-49,22],far:[99,-24,0]};
const sink={...plant,x:41,y:-102,lean:29,nod:-15,arm:[-17,-15,2],near:[-79,-33,16]};
const recover={...low,x:12,y:-131,lean:12,nod:-6,arm:[35,-38,15],off:[98,-38,-6],
  near:[-71,-24,0],far:[78,-24,0]};
const keys=[[0,REST],[.093,low],[.176,coil],[wind,coil],[.247,spring],[.277,fly],
  [.39,{...fly,x:27,y:-141,near:[-95,-83,43],far:[90,-46,-14]}],
  [arrival,plant],[.513,sink],[.566,{...sink,y:-105}],[.687,recover],[durationS,REST]];
export function thrustPose(t,dy=0){
  const p=track(keys,t),open=ease((t-wind)/.063)*(1-ease((t-.536)/.157));
  // Project vertical travel onto the side-view rig, keeping shoulders and boots articulated.
  p.arm[0]+=dy*open*24;p.arm[2]+=dy*open*42;
  const rig=solve(p),yaw=57*open-14*ease(t/.16)*(1-open)*(1-ease((t-.52)/.16));
  for(const j of ['shoulder','elbow','hand']){
    rig.right[j].x+=yaw;rig.left[j].x-=yaw*1.35;
  }
  return rig;
}

// Sample terrain along the center line once. Stop on the first blocked step instead of
// sliding around obstacles and painting light or making contacts through a wall.
export function travelLimit(x,y,dx,dy,move){
  for(let d=0;d<reach;d+=4){
    const next=move(x+dx*d,y+dy*d,dx*4,dy*4);
    if(Math.hypot(next.x-x-dx*(d+4),next.y-y-dy*(d+4))>.001)return d;
  }
  return reach;
}
export function crossed(path,from,to,monsters){
  const hits=[];
  for(const m of monsters){
    if(m.hp<=0||m.mode==='dead'||path.seen.has(m.id))continue;
    const x=m.x-path.x,y=m.y-path.y,d=x*path.dx+y*path.dy;
    if(d<from-1e-6||d>to+1e-6||Math.abs(y*path.dx-x*path.dy)>halfWidth+1e-6)continue;
    hits.push({m,d});
  }
  return hits.sort((a,b)=>a.d-b.d);
}
