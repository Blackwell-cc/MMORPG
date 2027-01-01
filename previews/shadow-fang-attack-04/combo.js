// All timings below are for the unlit pose review, in milliseconds.
// Absolute arm, forearm and weapon bearings in the right-facing coordinate system.
const combo=(()=>{
 const guard=118,beats=[205,365,595],end=940,loop=1250
 const rest={arm:[119,104,64],off:[67,58,64]}
 const front=[89,-24,0],step=[135,-24,0],back=[-57,-22,0],toe=[-57,-36,19]
 // The leading foot takes two short steps. The trailing heel rises on the push.
 const frames=[
   [0,rest,0,0],
   [54,{x:-10,y:-136,lean:6,nod:-2,far:[66,-38,-7],arm:[136,122,99],off:[54,5,32]},-5,4],
   [guard,{x:-9,y:-118,lean:14,nod:-6,far:front,arm:[158,124,141],off:[59,-58,-23]},-12,9],
   [153,{x:1,y:-114,lean:17,nod:-9,far:front,arm:[164,132,153],off:[55,-49,-21]},-9,0],
   // Left jab. The rear elbow stays cocked until the first arm retracts.
   [beats[0],{x:43,y:-121,lean:22,nod:-14,near:toe,far:front,arm:[161,136,165],off:[-1,-12,-5]},-9,-36],
   [227,{x:46,y:-119,lean:23,nod:-16,near:toe,far:front,arm:[154,128,155],off:[0,-9,-3]},-6,-41],
   [267,{x:21,y:-116,lean:17,nod:-13,near:back,far:front,arm:[100,26,116],off:[52,-38,12]},7,-18],
   // Right hook rises through the target while the other hand clears behind.
   [305,{x:18,y:-117,lean:21,nod:-12,near:[-60,-28,8],far:front,arm:[56,9,40],off:[137,16,38]},27,-5],
   [beats[1],{x:56,y:-122,lean:18,nod:-12,far:front,near:toe,arm:[12,-14,-9],off:[159,131,155]},61,-30],
   [403,{x:39,y:-137,lean:9,nod:-11,far:front,near:[-51,-41,26],arm:[8,-29,-45],off:[164,135,161]},52,-42],
   // Separate the blades and compress before closing the jaws.
   [457,{x:10,y:-124,lean:8,nod:-5,far:front,near:[-49,-25,4],arm:[25,-29,-34],off:[128,48,62]},24,-11],
   [511,{x:12,y:-124,lean:13,nod:-5,far:[106,-50,-11],near:[-49,-22,0],arm:[30,-5,-9],off:[64,19,36]},12,5],
   [552,{x:39,y:-118,lean:14,nod:-8,far:[129,-36,-6],near:[-49,-32,13],arm:[-6,-28,-24],off:[52,23,38]},28,-14],
   [beats[2],{x:73,y:-112,lean:26,nod:-16,far:step,near:[-49,-43,31],arm:[-2,-14,19],off:[42,1,-17]},46,-45],
   [623,{x:75,y:-111,lean:27,nod:-17,far:step,near:[-49,-43,31],arm:[1,-10,22],off:[39,0,-21]},45,-51],
   [669,{x:65,y:-115,lean:20,nod:-10,far:step,near:[-49,-39,24],arm:[21,-10,26],off:[45,-7,-24]},37,-36],
   [742,{x:30,y:-119,lean:14,nod:-7,far:step,near:[-57,-22,0],arm:[94,38,99],off:[39,-50,8]},6,-3],
   [838,{x:-2,y:-132,lean:6,nod:-2,far:[81,-47,-8],arm:[139,115,111],off:[55,-3,38]},-8,14],
   [end,rest,0,0]
 ]
 const keys=frames.map(([t,p])=>[t,p]),twist=frames.map(([t,,x,y])=>[t,{x,y}])
 function sample(ms){
   if(ms<=0||ms>=end)return {...motionAt(Math.max(0,ms-end),0,'idle'),dry:true}
   const p=track(keys,ms),q=track(twist,ms),r=solve(p)
   for(const key of ['right','left']){
     const near=key==='right',[u,v,a]=near?p.arm:p.off
     const socket=near?at(r.chest,-49+q.x,-85+.16*q.x):at(r.chest,49-.68*q.x,-82+.11*q.x)
     r[key]=armPose(socket,u,v,(a-64)*.72+(v-(near?104:58))*.28)
   }
   r.blade={right:p.arm[2],left:p.off[2]}
   r.dry=true;r.grip=0;r.cape=q.y*.38;r.fold=q.y*.21;r.breeze=q.y*.11;r.blink=0
   r.shadowX=p.x*.7
   r.tucked=ms>=313&&ms<=464
   r.shoulderTravel=q.x
   return r
 }
 function tip(r,key){
   const h=r[key].hand
   return at({...h,a:r.blade?.[key]??64+h.a},105,0)
 }
 return {guard,beats,end,loop,sample,tip}
})()
