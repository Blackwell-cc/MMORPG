// Reuse the playable Assassin's normal attack and its three timing marks.
// Only the grip, neutral pose, layer order and cloth follow-through are class-specific.
const combo=(()=>{
 const guard=62,beats=[first,second,third],end=duration,loop=end+300
 function reference(ms){
   return strike(ms,motionAt(Math.max(0,ms-end),0,'idle'))
 }
 function sample(ms){
   const r=reference(ms)
   r.dry=true
   if(ms<=0||ms>=end)return r
   const settle=1-ease(Math.min(1,ms/guard,(end-ms)/85))
   // The longer offhand clears the floor as it passes behind the rear leg.
   const arc=(center,half)=>Math.max(0,1-((ms-center)/half)**2)**2
   const lift=21*arc(93,32)+23*arc(670,56)
   r.blade={right:r.right.hand.a+50+14*settle,left:r.left.hand.a+117-53*settle+lift}
   for(const side of ['left','right']){
     const b=r[side]
     b.hand.a=(r.blade[side]-64)*.72+(b.elbow.a-(side==='left'?58:104))*.28
   }
   r.tucked=ms>72&&ms<271||ms>456&&ms<714
   r.shoulderTravel=r.twist
   r.fold=.21*r.cape;r.breeze=.11*r.cape;r.cape*=.38
   r.shadowX=r.root.x*.7
   return r
 }
 function tip(r,key){
   return at({...r[key].hand,a:r.blade?.[key]??64+r[key].hand.a},105,0)
 }
 return {guard,beats,end,loop,sample,reference,tip}
})()
