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
// Pull the far wrist across the chest, lead with the elbow, then open
// the palm on the firing line. The rune stays above the line of fire.
const thunderstone=[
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
export const casts=[null,{release:380,keys:frostfire},{release:470,keys:thunderstone}]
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
