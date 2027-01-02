import {RAD,solve,track} from '../../../../../../../previews/warrior-rig-v99/skeleton.mjs'
import {pose} from './rig.mjs'

// Milliseconds in the proposed basic attack. The far hand owns the blade.
// The heel rises on the catch, the lead foot plants before the pull.
export const duration=860
const rows=[
 // ms   hip x,y   lean gaze   main upper,fore   lantern upper,fore  feet (near and far)
 [0,     0,-151,   0, 0,    53,-17,    116,108,  -57,-22,0,  51,-24,0],
 [85,  -11,-141,  -4,-1,    55,-36,    102, 80,  -57,-22,0,  51,-24,0],
 [185, -22,-134, -12,-4,    34,-74,     80, 54,  -57,-22,0,  62,-36,-9],
 [228, -17,-139, -10,-3,    20,-65,     86, 58,  -57,-22,0,  77,-48,-14],
 [278,  13,-138,   5, 3,    13,-34,    116,102,  -57,-22,0, 107,-36,-8],
 [318,  39,-127,  17, 7,    23,  6,    140,147,  -54,-29,10,118,-24,0],
 [360,  51,-120,  23, 9,    24,  6,    155,162,  -49,-38,25,118,-24,0],
 [413,  54,-116,  25,10,    31,-25,    163,154,  -47,-42,32,118,-24,0],
 [485,  43,-117,  21, 8,    35,-40,    151,141,  -48,-40,29,118,-24,0],
 [565,  30,-126,  14, 5,    47,-32,    121, 99,  -53,-31,14,118,-24,0],
 [664,  10,-142,   4, 2,    21,-46,    102, 84,  -57,-22,0,  93,-42,-6],
 [756,  -4,-147,  -2,-1,    40,-36,    111,104,  -57,-22,0,  55,-26,0],
 [810,  -1,-149,  -1, 0,    52,-21,    119,112,  -57,-22,0,  51,-24,0],
 [860,   0,-151,   0, 0,    53,-17,    116,108,  -57,-22,0,  51,-24,0]
]
// Store absolute arm angles in independent channels, avoiding elbow wrap.
const body=rows.map(([ms,x,y,lean,gaze,a,b,u,v,nx,ny,na,fx,fy,fa])=>
 [ms,{x,y,lean,nod:gaze,off:[a,b,0],arm:[u,v,0],near:[nx,ny,na],far:[fx,fy,fa]}])
// Elevation from vertical, depth yaw, axial roll, cape lift, lantern lag, bell lag.
const arcs=[
 [0,1,0,0,0,0,0],[82,-7,0,0,5,10,6],
 [185,-28,-12,14,14,25,16],[231,-22,-22,34,11,8,26],
 [269,13,-40,66,-5,-13,21],[310,62,-48,113,-22,-27,38],
 [337,74,-31,120,-34,-35,49],[377,79,0,119,-41,-24,40],
 [433,86,34,123,-39,-4,27],[486,88,52,127,-26,22,-14],
 [536,87,40,108,-16,30,-30],[593,78,7,59,-7,2,-24],
 [676,40,9,27,5,-17,12],[775,-4,1,0,3,5,16],[860,1,0,0,0,0,0]
].map(([time,a,yaw,roll,cape,lantern,bell])=>[time,{arm:[a,yaw,roll],off:[cape,lantern,bell]}])

// Orthogonal axes of the rigid scythe in 3D, projected to the canvas.
// S goes up the shaft, B extends from the socket toward the cutting tip.
function axes([pitch,yaw,roll]){
 const [p,y,r]=[pitch*RAD,yaw*RAD,roll*RAD]
 const sx=Math.sin(p)*Math.cos(y),sy=-Math.cos(p)
 const bx=-Math.cos(p)*Math.cos(y)*Math.cos(r)-Math.sin(y)*Math.sin(r)
 const by=-Math.sin(p)*Math.cos(r)
 return {sx,sy,bx,by,angle:Math.atan2(sx,-sy)/RAD}
}
export function sweep(kit,ms){
 if(ms<=0||ms>=duration)return pose('necro',kit,0,0,0,0)
 return swinging(track(body,ms),track(arcs,ms),ms<277||ms>721)
}
export function swinging(p,a,behind){
 const axis=axes(a.arm)
 const [cape,sway,bell]=a.off
 const [u,v]=p.arm,[i,j]=p.off
 const r=solve({...p,nod:p.nod-p.lean,arm:[u-p.lean,v-u,sway*.4-p.lean],off:[i-p.lean,j-i,axis.angle-p.lean]})
 const origin=r.left.hand
 const point=(up,out)=>({x:origin.x+axis.sx*up+axis.bx*out,y:origin.y+axis.sy*up+axis.by*out})
 r.shadowX=p.x*.63;r.cape=cape;r.fold=0;r.blink=0;r.grip=0
 r.swing={...axis,sway,bell,point,behind}
 return r
}
export function catchPose(){return [track(body,485),track(arcs,485)]}
export const edge=[[205,268],[240,242],[270,204],[288,145],[288,99],[279,64],[263,37]]
export function edgeAt(kit,ms){
 const r=sweep(kit,ms)
 return r.swing?edge.map(v=>r.swing.point(...v)):[]
}
export {track}
