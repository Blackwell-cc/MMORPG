// Crouch low, open both blades like jaws, thrust together and recoil.
const biteKeys=[
 [0,rest],
 [106,{x:-10,y:-116,lean:8,nod:-2,arm:[143,120,152],off:[34,16,30]}],
 [194,{x:-12,y:-103,lean:11,nod:-8,arm:[169,163,206],off:[30,-42,-55],far:[86,-24,0]}],
 [274,{x:35,y:-116,lean:22,nod:-16,arm:[16,-30,-34],off:[34,4,29],far:[86,-24,0],near:[-58,-29,8]}],
 [365,{x:43,y:-114,lean:21,nod:-17,arm:[29,1,11],off:[4,-31,-10],far:[86,-24,0],near:[-58,-29,8]}],
 [446,{x:26,y:-120,lean:11,nod:-9,arm:[48,11,28],off:[13,-12,19],far:[86,-24,0]}],
 [535,{x:5,y:-132,lean:5,nod:-4,arm:[103,68,53],off:[50,35,90]}],
 [620,rest]
]
const turnKeys=[[0,{x:0,y:0}],[178,{x:-18,y:-12}],[280,{x:41,y:-46}],[380,{x:24,y:-38}],[620,{x:0,y:0}]]
function bitePose(ms){
 const idle=motionAt(0,0,'idle')
 if(ms<=0||ms>=620)return idle
 const r=keyedStrike(ms,idle,biteKeys,turnKeys)
 r.blade={right:r.right.hand.a+50,left:r.left.hand.a+117}
 for(const side of ['left','right']){
   const b=r[side]
   b.hand.a=(r.blade[side]-64)*.72+(b.elbow.a-(side==='left'?58:104))*.28
 }
 r.fold=.15*r.cape;r.breeze=.26*r.cape;r.cape*=.55;r.shoulderTravel=r.twist
 return r
}

let venomCoat
function fangPose(ms,i){
 if(!i)return bitePose(ms)
 const idle=motionAt(0,0,'idle')
 const [at,end]=({1:[360,610],2:[395,645],3:[480,710],7:[650,970]})[i]
 if(ms>=end)return idle
 // Shadow stomp, chain cast, coat crossed daggers, raise and crush the eclipse.
 const [arm,off,strike,other]=({
   1:[[142,164,195],[15,-60,-85],[29,74,96],[71,96,122]],
   2:[[168,132,139],[70,54,62],[-12,-34,-29],[23,8,5]],
   3:[[52,-24,-35],[104,157,160],[121,155,173],[28,-42,-62]],
   7:[[206,249,266],[-46,-101,-112],[17,49,86],[58,118,124]]
 })[i]
 const lift=i===1?32:i===7?48:9,travel=i===3?0:24
 const open={x:-12,y:-124,lean:-7,nod:-8,arm,off,far:[51,-12,3]}
 const snap={x:travel,y:i===3?-125:-97,lean:i===3?1:21,nod:5,arm:strike,off:other,near:[-50,-12,4]}
 const r=keyedStrike(ms,idle,[[0,rest],[at*.45,open],[at*.72,open],[at,snap],[at+64,snap],[end,rest]],
  [[0,{x:0,y:0}],[at*.58,{x:-10,y:-lift}],[at,{x:travel,y:0}],[end,{x:0,y:0}]])
 r.blade={right:r.right.hand.a+58,left:r.left.hand.a+103}
 r.fold=.15*r.cape;r.breeze=.35*r.cape;r.cape*=.55;r.shoulderTravel=r.twist
 return r
}
