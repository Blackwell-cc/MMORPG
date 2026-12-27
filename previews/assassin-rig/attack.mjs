import {at,solve,track} from '../warrior-rig-v99/skeleton.mjs'
import {armPose} from './rig.mjs'

// The two accents are review poses only. There are no combat events in this viewer.
export const first=150, second=330, duration=600
// Arms: absolute upper arm, forearm and blade headings, clockwise in artwork space.
// The far arm chops down as the near elbow chambers, then the near blade sweeps up.
// Use the same monotone interpolation as the Warrior leg and torso tracks.
const rest={off:[67,58,117],arm:[119,104,50]}
const keys=[
 [0,rest],
 [85,{x:-14,y:-132,lean:6,nod:-4,far:[71,-43,-9],off:[1,-55,-68],arm:[154,122,83]}],
 [first,{x:27,y:-123,lean:15,nod:-10,far:[97,-24,0],off:[9,-14,1],arm:[169,136,112]}],
 [174,{x:33,y:-120,lean:16,nod:-10,far:[97,-24,0],off:[15,-6,14],arm:[166,133,117]}],
 [233,{x:24,y:-113,lean:12,nod:-7,far:[97,-24,0],off:[69,31,69],arm:[133,83,92]}],
 [275,{x:26,y:-112,lean:14,nod:-11,far:[97,-24,0],off:[102,58,108],arm:[73,36,43]}],
 [second,{x:49,y:-121,lean:18,nod:-16,near:[-57,-29,10],far:[97,-24,0],off:[147,115,142],arm:[15,-6,-4]}],
 [355,{x:51,y:-123,lean:18,nod:-17,near:[-57,-29,10],far:[97,-24,0],off:[163,138,157],arm:[8,-17,-16]}],
 [405,{x:30,y:-136,lean:11,nod:-13,near:[-57,-27,7],far:[97,-24,0],off:[143,116,139],arm:[9,-37,-52]}],
 [485,{x:4,y:-131,lean:4,nod:-6,far:[72,-39,2],off:[84,45,90],arm:[85,8,2]}],
 [555,{x:-3,y:-149,lean:0,nod:1,off:[64,54,111],arm:[122,96,47]}],
 [duration,rest]
]
// Project shoulder rotation in profile. The cape follows the lunge a beat later.
const twist=[
 [0,{}],[85,{x:-4,y:-5}],[first,{x:-6,y:-23}],[216,{x:1,y:-32}],
 [275,{x:30,y:-22}],[second,{x:45,y:-30}],[370,{x:46,y:-38}],
 [405,{x:52,y:-28}],[485,{x:12,y:1}],[555,{x:0,y:4}],[duration,{}]
].map(([t,{x=0,y=0}])=>[t,{x,y}])

export function strike(ms,idle){
 if(ms<=0 || ms>=duration) return idle
 const p=track(keys,ms)
 const {x:turn,y:cloth}=track(twist,ms)
 const t=Math.min(1,ms/85,(duration-ms)/115)
 const settle=1-t*t*(3-2*t)
 const r=solve(p)
 // Carry the breath through entry and exit without changing the planted feet.
 const lift=(idle.chest.y-idle.root.y)*settle
 r.chest.y+=lift
 r.neck=at(r.chest,0,-119,p.nod+idle.neck.a*settle)
 r.head=at(r.neck,0,-87)
 const [upper,fore,edge]=p.arm
 const [back,lower,tip]=p.off
 const breath=idle.right.hand.a*settle
 r.right=armPose(at(r.chest,-49+turn,-85+.42*turn),upper+breath,fore,edge-50+breath)
 r.left=armPose(at(r.chest,49-1.37*turn,-82+.22*turn),back,lower,tip-117-breath)
 r.twist=turn
 r.grip=0
 r.cape=cloth+idle.cape*settle
 r.fold=idle.fold*settle
 r.blink=idle.blink*settle
 return r
}
