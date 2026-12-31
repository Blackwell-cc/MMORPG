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
const thunderstone=[
 rest(0),
 [160,[-9,17,-5,8],[6,-14,-9,-22,-19],[-9,23,5,17],[1,28,14],[-4,0,0,0]],
 [330,[-26,6,-12,-6],[-3,33,65,38,-14],[10,-44,-15,-25],[24,-33,-19],[2,10,31,-12]],
 [435,[-22,4,-10,-5],[-6,32,59,33,35],[6,-39,-24,-22],[24,-28,-13],[5,28,38,-14]],
 [505,[13,26,9,5],[1,-7,-16,-3,96],[9,-14,14,1],[5,-14,1],[15,64,7,-5]],
 [560,[43,42,18,10],[17,-61,-119,-39,108],[12,-48,17,20],[30,-1,17],[24,69,0,0]],
 [615,[46,39,19,8],[18,-62,-121,-42,112],[13,-53,12,24],[65,2,25],[21,69,0,0]],
 [740,[36,31,12,3],[12,-50,-105,-32,104],[7,-43,10,15],[54,-5,13],[5,69,0,0]],
 [900,[6,13,0,-2],[1,-12,-24,-4,82],[-8,2,-6,-5],[-10,7,-6],[-7,42,14,9]],
 [1030,[-4,4,-2,1],[0,5,4,3,-2],[0,4,6,1],[0,9,-3],[-4,0,0,0]],
 rest(1170)
]
export const casts=[null,{release:380,keys:frostfire},{release:560,keys:thunderstone}]
// Shape-preserving cubic interpolation keeps fast changes of direction
// continuous without overshooting a planted foot or the grip angle.
export function sample(id,ms){
 const keys=casts[id].keys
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
 return {body:channel(1),grip:channel(2),palm:channel(3),focus:channel(4),follow:channel(5)}
}
