import {at,solve,track} from '../warrior-rig-v99/skeleton.mjs'
import {armPose} from './rig.mjs'

// Times mark the three review accents, not authoritative combat events.
export const first=170, second=350, third=540, duration=800
// Absolute upper arm, forearm and blade headings, clockwise in artwork space.
// The right hand rises across the target, the left cuts level, then the
// near shoulder drops through the final stroke. Both feet use the shared IK.
const rest={off:[67,58,117],arm:[119,104,50]}
const planted=[96,-24,0]
const keys=[
 [0,rest],
 [62,{x:-12,y:-122,lean:9,nod:-4,far:[68,-39,-8],arm:[131,80,63],off:[51,18,76]}],
 [125,{x:38,y:-111,lean:19,nod:-11,far:planted,arm:[24,19,33],off:[126,106,146]}],
 [first,{x:38,y:-123,lean:16,nod:-14,far:planted,near:[-57,-28,8],arm:[17,-13,0],off:[163,135,155]}],
 [216,{x:24,y:-141,lean:8,nod:-10,far:planted,near:[-57,-29,10],arm:[12,-32,-76],off:[134,114,139]}],
 [241,{x:17,y:-139,lean:7,nod:-10,far:planted,arm:[23,-29,-64],off:[114,75,93]}],
 [285,{x:4,y:-124,lean:8,nod:-6,far:planted,arm:[86,21,-8],off:[97,-63,9]}],
 [324,{x:19,y:-123,lean:12,nod:-8,far:planted,arm:[130,96,85],off:[54,-62,16]}],
 [second,{x:31,y:-122,lean:15,nod:-10,far:planted,arm:[162,121,125],off:[16,-49,25]}],
 [385,{x:41,y:-121,lean:17,nod:-13,far:planted,near:[-57,-27,7],arm:[169,135,131],off:[-2,-23,21]}],
 [415,{x:34,y:-126,lean:14,nod:-11,far:planted,arm:[113,22,38],off:[6,-9,21]}],
 [470,{x:16,y:-141,lean:7,nod:-9,far:planted,arm:[6,-39,-62],off:[92,63,93]}],
 [495,{x:43,y:-127,lean:13,nod:-11,far:planted,near:[-57,-31,13],arm:[-7,-26,-33],off:[137,106,133]}],
 [third,{x:43,y:-114,lean:23,nod:-13,far:planted,near:[-57,-33,16],arm:[35,-17,20],off:[171,150,158]}],
 [591,{x:39,y:-103,lean:20,nod:-10,far:planted,arm:[53,12,100],off:[152,111,148]}],
 [625,{x:26,y:-107,lean:17,nod:-9,far:planted,arm:[76,17,137],off:[139,106,139]}],
 [715,{x:1,y:-136,lean:4,nod:-5,far:[77,-43,1],arm:[125,77,73],off:[78,52,85]}],
 [duration,rest]
]
// Shoulder turn and trailing cloth pitch follow the change of lead.
const twist=[
 [0,0,0],[62,-6,-7],[125,52,-23],[first,46,-35],[216,50,-28],
 [285,6,-9],[second,-6,-23],[385,-7,-31],[415,6,-26],
 [470,50,-14],[495,54,-22],[third,33,-40],[591,24,-47],
 [625,9,-34],[715,-4,3],[duration,0,0]
].map(([t,x,y])=>[t,{x,y}])

// Two cuts share the approved grips and shoulder arcs, then settle without the overhead blow.
const gustKeys=[...keys.filter(([ms])=>ms<=385),
 [440,{x:23,y:-125,lean:13,nod:-9,far:planted,arm:[145,126,97],off:[21,5,51]}],
 [530,{x:-2,y:-134,lean:3,nod:-3,far:[81,-35,0],arm:[116,92,45],off:[59,52,100]}],
 [620,rest]]
const gustTwist=[...twist.filter(([ms])=>ms<=385),[455,{x:-4,y:-15}],[620,{x:0,y:0}]]
// Blink lands with one rising blade and recovers without a second sweep.
const blinkKeys=[...keys.filter(([t])=>t<=216),
 [310,{x:12,y:-135,lean:8,nod:-6,far:planted,arm:[55,16,18],off:[85,71,110]}],
 [415,{x:-3,y:-134,lean:2,nod:-2,arm:[113,98,57],off:[65,51,116]}],[500,rest]]
const blinkTwist=[...twist.filter(([t])=>t<=216),[300,{x:22,y:-20}],[420,{x:-3,y:3}],[500,{x:0,y:0}]]
// Transfer the supporting shoulder through the center, then repeat the pair
// and follow through with the overhead cut. The original grip angles are preserved.
const repeatPair=(sequence,bridge)=>[
 ...sequence.filter(([t])=>t<=385),[440,bridge],
 ...sequence.filter(([t])=>t>=125).map(([t,p])=>[t+360,p])]
const nightKeys=repeatPair(keys,{x:-4,y:-115,lean:8,nod:-7,far:planted,arm:[92,51,45],off:[83,23,74]})
const nightTwist=repeatPair(twist,{x:11,y:-18})
export function strike(ms,idle,gust=false){
 return keyedStrike(ms,idle,gust?gustKeys:keys,gust?gustTwist:twist)
}
export function shadowStrike(ms,idle,beats,end){
 const night=beats.length===5
 const times=[0,...beats,end], poses=night?[0,170,350,530,710,900,1160]:[0,170,500]
 if(ms<=0||ms>=end)return idle
 const i=times.findIndex(t=>t>=ms)
 const u=(ms-times[i-1])/(times[i]-times[i-1])
 const frame=poses[i-1]+u*(poses[i]-poses[i-1])
 return keyedStrike(frame,idle,night?nightKeys:blinkKeys,night?nightTwist:blinkTwist)
}
function keyedStrike(ms,idle,sequence,turns){
 const end=sequence.at(-1)[0]
 if(ms<=0 || ms>=end) return idle
 const p=track(sequence,ms)
 const {x:turn,y:cloth}=track(turns,ms)
 const t=Math.min(1,ms/62,(end-ms)/85)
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

// Transfer weight between the planted feet. Opposed hands sweep around
// the torso, folding at the elbows as each blade passes through depth.
export function whirl(ms,idle,times,duration) {
 if(ms<=0 || ms>=duration)return idle
 const spacing=times[1]-times[0]
 const phase=(ms-times[0])*Math.PI/spacing
 const u=Math.min(1,ms/116,(duration-ms)/150), t=u*u*(3-2*u)
 const x=Math.cos(phase),z=Math.sin(phase),lift=Math.sin(phase*2)
 const r=solve(track([[0,rest],[1,{
   x:13*x,y:-119+6*lift,lean:9+7*x,nod:-9-7*x,
   near:[-68,-26,3],far:[80,-27,-3]
 }]],t))
 const turn=t*(28+29*x)
 r.right=armPose(at(r.chest,-49+turn,-85+turn*.45),
    119+t*(-29-72*x),104+t*(-22-90*x-16*z),t*(26-84*x))
 r.left=armPose(at(r.chest,49-1.37*turn,-82+turn*.22),
    67+t*(21+72*x),58+t*(28+86*x-19*z),t*(-22+85*x))
 r.twist=turn
 r.grip=0
 r.cape=idle.cape*(1-t)-t*(39+19*z)
 r.fold=idle.fold*(1-t)
 r.blink=idle.blink*(1-t)
 return r
}

// One complete turn per contact. Pivot on the supporting foot and recover
// in the original facing. The storm keeps its separate six-beat corkscrew.
export function doubleTurn(ms,idle,beats,end,calm){
 const span=beats[1]-beats[0]
 const u=Math.max(0,Math.min(2,(ms-beats[0])/span+.5))
 const phase=u*Math.PI*2
 const depth=Math.sin(phase), across=Math.cos(phase)
 const r=whirl(ms,idle,[beats[0],beats[0]+span/2],end)
 if(calm||u<=0||u>=2)return r
 const t=Math.min(1,u*5,(2-u)*5)
 r.reverse=across<0
 r.back=depth<-.42
 r.cape=-t*(52+21*depth)
 const shift=t*32*Math.abs(depth)
 const lift=t*(10+19*depth)
 r.right=armPose(at(r.chest,-49+shift,-85+lift),119+t*(51-28*depth),104+t*(69+16*depth),125*t)
 r.left=armPose(at(r.chest,49-shift,-82-lift),67+t*(-54+22*depth),58+t*(-65-19*depth),-121*t)
 return r
}

const venomKeys=[
 [0,rest],
 [94,{x:-9,y:-120,lean:7,nod:-5,arm:[154,178,183],off:[75,12,42]}],
 [190,{x:23,y:-117,lean:14,nod:-12,far:planted,arm:[21,-16,0],off:[134,115,162]}],
 [266,{x:28,y:-116,lean:19,nod:-11,far:planted,arm:[-10,4,-9],off:[152,132,167]}],
 [396,{x:4,y:-127,lean:7,nod:-7,arm:[72,9,16],off:[65,53,119]}],
 [600,rest]]
const venomTurns=[[0,{x:0,y:0}],[94,{x:-5,y:-4}],[204,{x:53,y:-39}],[320,{x:32,y:-26}],[600,{x:0,y:0}]]
export function levelCut(ms,idle){return keyedStrike(ms,idle,venomKeys,venomTurns)}

const chargeKeys=[
 [0,rest],[105,{y:-114,lean:8,nod:-3,arm:[97,16,-37],off:[72,125,196]}],
 [265,{y:-148,lean:1,nod:-6,arm:[142,162,142],off:[42,16,32]}],
 [500,rest]]
const chargeTurns=[[0,{x:0,y:0}],[105,{x:11,y:-16}],[265,{x:0,y:-38}],[500,{x:0,y:0}]]
export function focus(ms,idle){return keyedStrike(ms,idle,chargeKeys,chargeTurns)}

// The off hand winds up while the other releases, then they exchange roles.
export function throwPose(ms,idle,beats,end){
 const flask=beats.length===1
 const frames=[[0,rest]],turns=[[0,{x:0,y:0}]]
 for(const [i,release] of beats.entries()){
  const near=i%2===0
  const aim=flask?-28:0
  const pull=near?[146,221,176]:[115,210,169]
  const send=near?[12,aim-14,aim-7]:[11,aim-21,aim-4]
  const guard=near?[82,31,85]:[103,45,41]
  frames.push([release-(flask?143:72),{x:1,y:-124,lean:7,nod:-4,far:planted,arm:near?pull:guard,off:near?guard:pull}],
    [release,{x:26,y:-129,lean:15,nod:-9,far:planted,arm:near?send:guard,off:near?guard:send}])
  turns.push([release-75,{x:near?0:32,y:-11}],[release,{x:near?47:-6,y:-29}])
 }
 frames.push([end,rest]);turns.push([end,{x:0,y:0}])
 const r=keyedStrike(ms,idle,frames,turns)
 if(flask || beats.some((t,i)=>i%2===0 && ms>=t && ms<t+108))r.freeRight=ms>42 && ms<end-95
 r.freeLeft=beats.some((t,i)=>i%2===1 && ms>=t && ms<t+108)
 return r
}
