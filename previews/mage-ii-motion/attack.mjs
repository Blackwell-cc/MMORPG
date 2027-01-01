// Local pose offsets from the breathing stance. Time in milliseconds.
// body: hip travel, drop, trunk lean, head pitch (world space)
// grip: shoulder travel, upper arm, forearm, wrist, staff rotation
// palm: shoulder travel, upper arm, forearm, wrist
// focus: offset from its floating socket and roll
// follow: cloth drag, forward step, foot lift, boot pitch
const rest=ms=>[ms,[0,0,0,0],[0,0,0,0,0],[0,0,0,0],[0,0,0],[0,0,0,0]]
const frostfire=[
 rest(0),
 [125,[-14,9,-7,4],[-4,16,23,-10,-15],[4,-16,-16,-12],[8,-14,-10],[-3,0,0,0]],
 [255,[-21,-1,-10,-5],[-6,32,38,-20,-31],[5,-30,-25,-18],[17,-45,-17],[5,10,14,-9]],
 [296,[-12,5,-5,-5],[8,-2,1,3,62],[2,-23,-23,-13],[18,-45,-14],[7,23,10,-7]],
 [320,[1,9,1,-4],[21,-27,-60,16,82],[6,-23,-24,-9],[15,-33,-8],[10,32,6,-5]],
 [380,[25,16,12,4],[49,-114,-186,48,108],[16,-29,-37,-12],[14,-24,7],[16,38,0,0]],
 [430,[27,19,14,6],[50,-108,-182,54,118],[19,-31,-40,-10],[14,-21,11],[18,38,0,0]],
 [535,[21,14,9,2],[44,-99,-193,45,102],[14,-25,-30,-9],[12,-23,1],[7,38,0,0]],
 [670,[2,8,1,-3],[8,-45,-73,13,86],[0,-6,-5,-3],[5,-18,-7],[-6,16,12,9]],
 [735,[-3,3,-1,-2],[0,0,18,3,63],[0,0,4,0],[0,2,0],[-5,2,3,3]],
 [790,[-4,2,-2,-1],[0,1,7,-3,-4],[0,1,6,2],[0,5,3],[-4,0,0,0]],
 rest(910)
]
// The last grip channel only rotates the staff when borrowed in the dressing room.
// Chamber the near fist, turn the shoulder through the punch, then unfurl
// the right gauntlet. The far palm stays raised under the floating rune.
const thunderstone=[
 // The forearm channel holds the raised guard. The rig projects the reach
 // across the chest when entering or leaving it, without sweeping down.
 [0,[0,0,0,0],[0,0,-178,0,0],[0,0,0,0],[0,0,0],[0,0,0,0]],
 [135,[-6,6,-3,2],[-4,1,-183,-9,-10],[2,-5,-6,-4],[0,-5,-2],[-2,0,0,0]],
 [275,[-17,11,-7,6],[-10,4,-180,-14,-17],[7,-14,-8,-6],[0,-9,-4],[3,5,5,-4]],
 [345,[-18,12,-7,5],[-12,6,-177,-16,-17],[8,-17,-10,-7],[0,-11,-5],[4,10,9,-6]],
 [402,[1,14,2,0],[13,-47,-194,-12,-16],[6,-32,-14,-8],[0,-8,-3],[9,32,4,-3]],
 [440,[20,16,9,2],[43,-95,-180,1,-21],[3,-49,-18,-10],[1,-5,1],[16,45,0,0]],
 [470,[27,17,12,3],[57,-114,-166,7,-21],[2,-58,-22,-12],[2,-3,3],[18,48,0,0]],
 [510,[31,19,14,5],[58,-112,-165,8,-21],[1,-61,-22,-12],[3,-2,4],[19,48,0,0]],
 [620,[25,14,10,2],[52,-107,-171,5,-18],[2,-54,-20,-10],[2,-5,3],[7,48,0,0]],
 [731,[9,9,3,-1],[20,-49,-194,-9,-8],[4,-24,-11,-5],[0,-6,0],[-5,27,13,7]],
 [838,[-2,4,-2,0],[-10,5,-178,-14,-3],[1,-6,-7,-3],[0,1,-2],[-3,3,2,0]],
 [905,[-3,2,-2,0],[-8,4,-177,-10,0],[1,-2,-2,0],[0,4,-1],[0,0,0,0]],
 [1040,[0,0,0,0],[0,0,-178,0,0],[0,0,0,0],[0,0,0],[0,0,0,0]]
]
export const casts=[null,{release:380,keys:frostfire},{release:470,keys:thunderstone}]
// Shape-preserving cubic interpolation keeps fast changes of direction
// continuous without overshooting a planted foot or the grip angle.
// Equipped class I spells keep the established left-hand casting motion.
const spellGesture=[
 rest(0),
 [135,[-6,6,-3,2],[6,-9,10,-6,-10],[-8,23,-31,-54],[-11,-5,-6],[-2,0,0,0]],
 [290,[-17,11,-7,6],[11,-23,29,-13,-17],[-20,8,-71,-140],[-34,-23,-16],[3,5,5,-4]],
 [365,[-18,12,-7,5],[11,-23,34,-15,-17],[-22,6,-73,-145],[-38,-35,-19],[4,10,9,-6]],
 [410,[0,13,1,0],[1,-8,25,-6,-16],[2,23,-38,-87],[-25,-48,-12],[9,32,4,-3]],
 [470,[27,17,12,3],[-2,-19,13,-7,-21],[17,-36,35,-23],[11,-77,4],[18,48,0,0]],
 [510,[31,19,14,5],[-3,-20,13,-8,-21],[18,-33,40,0],[14,-75,10],[19,48,0,0]],
 [620,[25,14,10,2],[-2,-16,12,-6,-18],[15,-29,34,-9],[9,-52,6],[7,48,0,0]],
 [770,[6,9,2,-1],[2,-3,6,0,-8],[9,-2,14,9],[14,-15,1],[-5,27,13,7]],
 [910,[-3,3,-1,0],[1,-3,-3,-2,-1],[-2,7,-5,6],[3,7,-3],[-3,0,0,0]],
 rest(1040)
]
export function sample(id,ms,spell=false){
 const keys=id===2&&spell?spellGesture:casts[id].keys
 if(ms<=0||ms>=keys.at(-1)[0])return null
 const k=keys.findIndex(row=>row[0]>=ms)-1
 const h=keys[k+1][0]-keys[k][0],t=(ms-keys[k][0])/h
 function channel(i){
  return keys[k][i].map((a,j)=>{
   const secant=n=>(keys[n+1][i][j]-keys[n][i][j])/(keys[n+1][0]-keys[n][0])
   function tangent(n){
    if(!n||n===keys.length-1)return 0
    const u=secant(n-1),v=secant(n)
    return u*v<=0?0:2*u*v/(u+v)
   }
   return a+(keys[k+1][i][j]-a)*t*t*(3-2*t)+h*t*(1-t)*((1-t)*tangent(k)-t*tangent(k+1))
  })
 }
 const pose={body:channel(1),grip:channel(2),palm:channel(3),focus:channel(4),follow:channel(5)}
 if(id===2&&!spell){
  const u=Math.max(0,Math.min(1,(ms-423)/47,(748-ms)/115))
  pose.spread=u*u*(3-2*u)
  const v=Math.min(1,ms/155,(keys.at(-1)[0]-ms)/160)
  pose.guard=v*v*(3-2*v)
 }
 return pose
}
