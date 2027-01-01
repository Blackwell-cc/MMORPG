// Review clock only. These are visual accents, not damage or release times.
const combo = (()=>{
 const guard=185, beats=[350,535,760], end=1140, loop=end+360
 // Torso turns advance the near shoulder independently of body lean.
 // Arm triples are absolute upper, forearm and blade angles in facing-right space.
 const home={arm:[119,104,128],off:[67,58,52]}
 const plant=[93,-24,0], toe=[-57,-34,16]
 const ready={x:-7,y:-134,lean:5,nod:-6,far:plant,arm:[126,115,134],off:[39,-128,23]}
 const keys=[
   [0,home],
   [82,{x:-12,y:-138,lean:4,nod:-4,far:[69,-42,-12],arm:[124,111,139],off:[55,-4,54]}],
   [guard,ready],
   [227,{...ready,y:-136,arm:[128,118,143]}],
   // Sink on the rear leg. Drive the right blade up past the far hand.
   [279,{x:0,y:-108,lean:17,nod:-10,far:plant,arm:[103,24,78],off:[45,-57,43]}],
   [300,{x:17,y:-109,lean:19,nod:-11,far:plant,near:[-57,-24,3],arm:[80,20,58],off:[65,-20,110]}],
   [315,{x:29,y:-107,lean:22,nod:-14,far:plant,near:[-57,-26,5],arm:[55,15,39],off:[105,70,152]}],
   [beats[0],{x:42,y:-126,lean:16,nod:-14,near:toe,far:plant,arm:[22,-16,0],off:[140,105,161]}],
   [396,{x:37,y:-142,lean:9,nod:-13,near:[-46,-43,26],far:plant,arm:[-6,-39,-48],off:[157,122,168]}],
   // Pull in the first wrist as the other hand arcs out of the guard.
   [438,{x:17,y:-127,lean:11,nod:-10,near:[-39,-28,8],far:plant,arm:[41,-12,-18],off:[105,20,92]}],
   [484,{x:11,y:-113,lean:10,nod:-6,near:[-39,-22,0],far:plant,arm:[112,63,134],off:[64,-43,49]}],
   [beats[1],{x:32,y:-115,lean:19,nod:-13,near:[-39,-24,3],far:plant,arm:[158,130,166],off:[21,-22,4]}],
   [584,{x:49,y:-110,lean:22,nod:-14,near:[-39,-34,16],far:plant,arm:[170,143,192],off:[-8,-6,-13]}],
   // Split the hands vertically, advance the lead foot, cut in opposite diagonals.
   [640,{x:32,y:-133,lean:10,nod:-10,near:[-39,-27,6],far:plant,arm:[71,14,54],off:[61,48,56]}],
   [692,{x:43,y:-136,lean:11,nod:-14,near:[-39,-36,19],far:[115,-48,-10],arm:[-6,-32,-42],off:[83,40,71]}],
   [724,{x:57,y:-122,lean:16,nod:-13,near:[-39,-41,24],far:[134,-31,-6],arm:[-12,-22,-23],off:[52,27,49]}],
   [beats[2],{x:69,y:-110,lean:21,nod:-14,near:[-39,-44,27],far:[136,-24,0],arm:[5,-6,31],off:[45,-2,-30]}],
   [808,{x:73,y:-100,lean:25,nod:-14,near:[-39,-43,25],far:[136,-24,0],arm:[39,11,64],off:[7,-27,-44]}],
   [859,{x:63,y:-104,lean:21,nod:-12,near:[-39,-39,21],far:[136,-24,0],arm:[62,16,64],off:[-4,-31,-43]}],
   [905,{x:43,y:-116,lean:15,nod:-8,near:[-54,-26,5],far:[136,-24,0],arm:[81,12,95],off:[10,-43,-8]}],
   [945,{x:25,y:-121,lean:10,nod:-9,near:[-57,-22,0],far:[136,-24,0],arm:[107,78,137],off:[36,-58,18]}],
   [1045,{x:-1,y:-134,lean:5,nod:-6,far:[82,-46,-8],arm:[129,115,150],off:[53,-14,42]}],
   [end,home]
 ]
 // Drapery deliberately trails body turns. No trails, hit sprites or particles.
 const twist=[[0,0,0],[110,-6,-7],[185,-4,4],[243,-7,2],[303,22,-10],
 [350,53,-38],[396,45,-44],[452,0,-14],[535,-9,3],[584,-5,-17],[642,16,-29],
 [695,49,-6],[760,46,-35],[818,37,-51],[890,25,-25],[953,1,-6],[1040,-4,12],[1140,0,0]]
 .map(([t,x,y])=>[t,{x,y}])
 function sample(ms){
   if(ms>=end||ms<=0)return motionAt(Math.max(0,ms-end),0,'idle')
   const p=track(keys,ms),r=solve(p),q=track(twist,ms)
   const [u,v,a]=p.arm,[w,z,b]=p.off
   const turn=q.x
   r.right=armPose(at(r.chest,-49+turn,-85+.27*turn),u,v,Math.max(-106,Math.min(41,(v-104)*.79)))
   r.left=armPose(at(r.chest,49-.89*turn,-82+.17*turn),w,z,(z-58)*.65)
   r.blade={right:a,left:b}
   r.grip=0;r.cape=q.y;r.fold=.46*q.y;r.blink=0
   r.leadLeft=ms<302||ms>440
   r.crossArm=ms>=106&&ms<=274
   const settle=Math.min(1,ms/160,(274-ms)/41)
   r.ready=Math.max(0,settle)
   if(r.ready)r.left.hand.a+=(-37-r.left.hand.a)*r.ready
   // Load the ball of the trailing foot during the long final lunge.
   // Keep the rear knee clear of the ground without stretching either bone.
   if(ms>605&&ms<982){
     const w=ease(Math.min(1,(ms-605)/105,(982-ms)/110))
     const ankle=r.near.ankle
     const planted=-39-20*w
     const a=ankle.a
     r.near=leg(r.near.hip,[Math.min(ankle.x,planted),-22-42*Math.sin(a*RAD),a])
   }
   r.shadowX=r.root.x*.73
   return r
 }
 function tip(r,side){
   const h=r[side].hand
   return at({...h,a:r.blade?.[side]??h.a+bAngle(side,true)},113,0)
 }
 return {guard,beats,end,loop,sample,tip}
})()
