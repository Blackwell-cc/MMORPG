// Class II cast clocks, in milliseconds. Zeroes at both ends blend back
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
// Apostate uses the Cleric I staff sweep. The two grip columns are joint angles
// for the upper arm and forearm, with the lantern trailing the wrist.
const apostate=[
 [0,    0,0,0,0,     131,213,-2,    0,0,0,      0,0,0,0],
 [100, -4,5,-2,4,    123,230,0,    -5,-3,-4,   -2,0,3,4],
 [220,-12,3,-6,2,    151,259,-26, -15,-7,-9,   -5,6,5,-19],
 [260, -7,2,-2,1,    139,271,-23, -18,-6,-6,    5,14,4,-18],
 [300,  6,5,7,3,      88,295,5,   -21,-1,-1,   23,8,7,6],
 [330, 14,10,13,5,    56,321,53,  -23,3,5,     36,2,12,35],
 [360, 18,11,16,5,    39,342,89,  -24,5,8,     40,0,16,42],
 [395, 19,12,17,6,    31,349,93,  -23,5,10,    40,0,21,40],
 [450, 16,10,14,5,    40,337,90,  -21,4,9,     40,0,24,21],
 [515, 13,7,11,4,     43,337,86,  -18,2,6,     39,0,19,-9],
 [590,  9,4,8,3,      68,313,71,  -14,0,3,     33,6,12,-19],
 [675,  1,2,2,1,     110,262,11,   -9,-4,0,    12,9,3,-27],
 [780, -5,5,-2,3,    134,229,-9,   -3,-2,-3,    0,0,-4,3],
 [860, -2,2,-1,1,    135,217,-4,   -1,-1,-1,    0,0,-2,7],
 [960,  0,0,0,0,     131,213,-2,    0,0,0,      0,0,0,0]
]
export const attacks=[
 {name:'ชี้คทาปีกขาว',keys:bishop,load:210,release:350,follow:483},
 {name:'สะบัดคทาต้องสาป',keys:apostate,load:220,release:360,follow:515}
]
export const period=1150
// Non-uniform shape-preserving tangents keep planted feet and grip extremes stationary.
function slope(a,b,c,i){
 if(!a||!c)return 0
 const u=(b[i]-a[i])/(b[0]-a[0]),v=(c[i]-b[i])/(c[0]-b[0])
 return u*v>0?2*u*v/(u+v):0
}
// Use the same grip, book and ankle solver as the normal staff strike.
// 350 is always the release frame, scaled by the server's spell clock.
const prayer={
 sunrise:[bishop[0],
  [130,-5,2,-4,5,     20,-19,12,  -12,-15,-7,0,0,-4,0],
  [265,-9,-4,-6,-4,  -11,-66,-14,  8,-26,8, 4,0,-8,0],
  [350,-7,-7,-5,-8,  -25,-88,-18, 22,-37,12,6,0,-7,0],
  [510,-6,-6,-2,-6,  -21,-80,-13, 20,-28,11,6,0,-4,0],
  [730, 2,3,2,2,     12,-4,9,    1,-4,1,  2,0,3,0],bishop.at(-1)],
 river:[bishop[0],
  [150,-10,7,-6,3,    5,6,-21,  14,-9,7, 4,8,-8,0],
  [265,-5,2,-2,-1,   22,-40,20, 9,-18,9,27,9,-2,0],
  [350,14,2,9,-4,   142,-20,67,-12,-8,-7,37,0,11,0],
  [475,18,-2,10,-4, 132,-42,49,-12,-5,-3,37,0,14,0],
  [640,5,0,2,-2,     36,-29,18,  4,-6,3, 18,9,5,0],bishop.at(-1)],
 chime:[bishop[0],bishop[1],
  [235,-12,-6,-7,-6,-6,-82,-19, 13,-21,9,12,18,-6,0],
  [350,12,13,11,5,  122,20,82,-10,-11,-6,28,0,14,0],
  [512,7,4,4,1,     105,-12,56,-4,-9,-5,28,0,11,0],bishop[9],bishop.at(-1)],
 cathedral:[bishop[0],
  [122,-13,5,-8,3,   -17,-15,-16,10,-17,9,5,6,-6,0],
  [263,-15,-8,-9,-8, -14,-94,-25,21,-28,14,16,22,-9,0],
  [315,-3,-3,-2,-3,   5,-65,-6,  7,-15,3,29,14,-3,0],
  [350,11,16,12,7,   38,1,9,   -9,1,-9,41,0,16,0],
  [496,13,13,11,5,   40,2,10,  -9,1,-9,41,0,20,0],
  [690,4,3,4,1,      25,-5,8,  2,-4,3,21,10,5,0],bishop.at(-1)]
};
export function sample(id,ms,skill){
 const {release,follow,load}=attacks[id]
 const k=id===0 && Object.hasOwn(prayer,skill)?prayer[skill]:attacks[id].keys
 if(!(ms>0&&ms<k.at(-1)[0]))return null
 const j=k.findIndex(q=>q[0]>=ms),a=k[j-1],b=k[j],d=b[0]-a[0],t=(ms-a[0])/d,u=1-t
 const [,x,y,tilt,nod,gx,gy,roll,bx,by,pitch,step,lift,trail,sway]=a.map((v,i)=>
  (1+2*t)*u*u*v+(1+2*u)*t*t*b[i]+d*t*u*(u*slope(k[j-2],a,b,i)-t*slope(a,b,k[j+1],i)))
 const phase=ms<load?'เตรียม':ms<release?'ส่งแรง':ms<follow?'ปล่อย':'คืนท่า'
 const fade=Math.min(1,ms/100,(k.at(-1)[0]-ms)/150)
 return {blend:fade*fade*(3-2*fade),ms,x,y,tilt,nod,gx,gy,roll,bx,by,pitch,step,lift,trail,sway,phase}
}
