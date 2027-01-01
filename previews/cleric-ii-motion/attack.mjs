// Local rehearsal clocks only, in milliseconds. Zeroes at both ends blend back
// into the live idle (including breathing) rather than resetting its phase.
// t | pelvis x,y,tilt,nod | grip x,y,roll | book x,y,roll | step,lift | trail,lantern
const bishop=[
 [0,   0,0,0,0,        0,0,0,       0,0,0,    0,0,0,0],
 [105,-9,6,-5,-3,     -8,-24,-11,  10,-8,5,  -2,4,-3,0],
 [210,-15,1,-8,-4,    -8,-64,-14,  15,-18,9,  7,17,-6,0],
 [260,-4,4,-3,-2,     21,-52,7,    10,-17,5, 27,10,-3,0],
 [305,12,9,7,0,       90,-10,58,   -4,-11,-5,42,0,6,0],
 [350,23,13,15,4,    172,23,90,    -14,-3,-9, 46,0,13,0],
 [405,24,14,16,5,    176,30,95,   -15,2,-11, 46,0,20,0],
 [483,20,11,12,4,    158,24,89,   -10,2,-7, 46,0,16,0],
 [590,11,7,6,1,       112,20,79,      2,-3,0, 38,7,8,0],
 [642,6,5,2,-1,       46,-1,29,    4,-4,3, 27,12,4,0],
 [706,1,3,0,-2,       11,-9,16,     5,-5,4, 12,11,2,0],
 [805,-2,1,-1,-1,     -6,-6,-5,     2,-1,1,  0,0,-3,0],
 [900,0,0,0,0,         0,0,0,       0,0,0,   0,0,0,0]
]
const apostate=[
 [0,    0,0,0,0,       0,0,0,       0,0,0,      0,0,0,0],
 [104,-10,7,-6,3,     17,-11,1,   -31,0,-8, -4,0,4,0],
 [187,-17,13,-10,7,   18,-20,-5,  -48,7,-12, -8,7,8,4],
 [250,-10,15,-5,5,    11,-14,-8,  -26,-6,-12,  5,18,5,-4],
 [292,  7,9,6,0,     -14,-7,-18,   15,-21,-2,  31,7,6,-10],
 [330, 19,7,12,0,    -25,-4,-25,   66,-53,6,   38,0,14,-16],
 [372, 21,10,14,3,   -28,-7,-27,   75,-54,11,  38,0,21,-21],
 [455, 18,13,12,6,   -23,-8,-23,   67,-49,8,   38,0,24,-23],
 [562, 11,11,7,5,    -10,-10,-12,  46,-33,3,   34,4,12,-15],
 [707, -1,4,0,1,       5,-7,0,     -5,-9,-5,    4,8,-2,-6],
 [802, -2,1,-1,0,      3,-2,1,     -4,-1,-2,    0,0,-3,2],
 [880,0,0,0,0,         0,0,0,       0,0,0,      0,0,0,0]
]
export const attacks=[
 {name:'ชี้คทาปีกขาว',keys:bishop,load:210,release:350,follow:483},
 {name:'ผลักคัมภีร์ต้องสาป',keys:apostate,load:187,release:330,follow:455}
]
export const period=1150
// Non-uniform shape-preserving tangents keep planted feet and grip extremes stationary.
function slope(a,b,c,i){
 if(!a||!c)return 0
 const u=(b[i]-a[i])/(b[0]-a[0]),v=(c[i]-b[i])/(c[0]-b[0])
 return u*v>0?2*u*v/(u+v):0
}
export function sample(id,ms){
 const {keys:k,release,follow,load}=attacks[id]
 if(!(ms>0&&ms<k.at(-1)[0]))return null
 const j=k.findIndex(q=>q[0]>=ms),a=k[j-1],b=k[j],d=b[0]-a[0],t=(ms-a[0])/d,u=1-t
 const [,x,y,tilt,nod,gx,gy,roll,bx,by,pitch,step,lift,trail,sway]=a.map((v,i)=>
  (1+2*t)*u*u*v+(1+2*u)*t*t*b[i]+d*t*u*(u*slope(k[j-2],a,b,i)-t*slope(a,b,k[j+1],i)))
 const phase=ms<load?'เตรียม':ms<release?'ส่งแรง':ms<follow?'ปล่อย':'คืนท่า'
 return {ms,x,y,tilt,nod,gx,gy,roll,bx,by,pitch,step,lift,trail,sway,phase}
}
