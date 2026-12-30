import { at,solve,RAD } from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import {poseFor} from "./stage.js";

// 60 fps authoring frames. Pelvis offset and drop, torso pitch, gaze,
// forward foot, shoulder turn, near upper / fore / blade, far equivalents,
// delayed cloth swing, turn of the near axe. Positions are V99g art units.
export const duration=96;
const wolf=[
 [0,0,0,8,3,0,0,141.2,128,14,45.2,31,-14,0,0],
 [5,-7,6,2,0,0,-3,151,143,22,25,-9,-42,-5,0],
 [10,-13,3,-5,-5,12,-9,166,151,33,-25,-56,-98,-9,0],
 [12,-6,2,1,-1,23,-10,170,154,33,-20,-60,-91,-4,0],
 [15,18,13,18,7,26,-16,159,164,18,8,-12,-5,17,0],
 [16,19,14,19,8,26,-16,158,164,17,9,-10,-3,20,0],
 [20,23,19,22,11,26,-14,174,178,35,29,21,14,24,0],
 [25,7,9,7,1,26,1,186,205,52,47,36,9,6,0],
 [30,-9,1,-9,-5,26,5,202,236,66,86,58,0,-12,0],
 [32,-4,2,-5,-3,26,10,204,243,69,103,68,-6,-13,0],
 [34,9,8,8,2,30,22,246,290,91,131,120,8,0,0],
 [35,16,12,12,3,32,31,307,329,112,140,139,5,1,0],
 [37,33,24,24,10,36,56,381,355,179,176,170,18,20,0],
 [39,34,25,25,11,36,56,382,356,180,176,170,18,25,0],
 [44,36,29,27,13,36,49,397,382,193,176,170,18,31,0],
 [50,29,23,23,10,36,35,406,394,187,176,170,18,18,0],
 [55,21,18,17,7,36,24,437,407,178,126,67,-12,7,1],
 [63,4,9,7,2,14,7,484,469,176,50,32,-12,-6,0],
 [73,0,0,8,3,0,0,501.2,488,194,45.2,31,-14,0,0],
];
// The blade turns through the overhead arc, then rolls back in depth.
// Angles 180..204 above use the same unwrapped axis as 0..24 below.
const lion=[
 [0,0,0,0,0,0,0,126,100,34,68,19,-7,0,0],
 [7,-7,6,-3,-1,0,-5,142,120,19,57,6,-15,-4,0],
 [14,-15,9,-9,-5,8,-12,167,169,-47,45,-2,-18,-8,0],
 [21,-21,11,-15,-7,28,-18,190,216,-108,31,-10,-19,-11,0],
 [26,-17,6,-13,-6,47,-14,202,232,-130,30,-8,-18,-8,0],
 [29,-7,9,-6,-3,55,0,206,240,-133,37,-3,-12,-4,0],
 [32,10,18,7,1,56,20,234,273,-107,76,2,-3,8,0],
 [34,29,28,18,7,56,42,315,323,-74,77,-7,11,19,0],
 [35,38,34,23,10,56,54,345,348,-50,69,-7,14,25,0],
 [37,48,42,24,10,56,62,382,356,6,63,-14,23,32,0],
 [40,48,42,24,10,56,62,382,356,6,63,-14,23,32,0],
 [45,50,44,26,12,56,58,399,385,32,63,-14,26,38,0],
 [51,45,40,28,14,56,49,413,393,39,63,-14,21,23,0],
 [58,31,32,21,9,56,34,432,408,41,63,-14,12,8,0],
 [67,5,14,4,1,24,8,473,444,40,75,29,-2,-9,0],
 [74,-2,3,-2,-1,0,-2,490,464,31,64,15,-9,-6,0],
 [82,0,0,0,0,0,0,486,460,34,68,19,-7,0,0],
];
function sample(keys,f){
 let i=0;
 while(i<keys.length-2&&f>keys[i+1][0])i++;
 const a=keys[i],b=keys[i+1],span=b[0]-a[0],u=Math.max(0,Math.min(1,(f-a[0])/span));
 function tangent(k,j){
   if(!k||k===keys.length-1)return 0;
   const prev=keys[k-1],v=keys[k],next=keys[k+1];
   const l=(v[j]-prev[j])/(v[0]-prev[0]),r=(next[j]-v[j])/(next[0]-v[0]);
   return l*r<=0?0:2*l*r/(l+r);
 }
 return a.map((v,j)=>v+(b[j]-v)*u*u*(3-2*u)+span*u*(1-u)*((1-u)*tangent(i,j)-u*tangent(i+1,j)));
}
export function strike(id,f){
 const w=id===1,rest=poseFor(id);
 if(f<=0||f>=(w?73:82))return rest;
 const [,x,drop,lean,gaze,stride,turn,upper,fore,blade,other,bend,off,trail,roll]=sample(w?wolf:lion,f);
 const step=w?Math.min(26,stride):stride;
 const near=rest.near.ankle,far=rest.far.ankle;
 const lift=Math.sin(Math.PI*Math.min(1,step/(w?26:56)))*(w?10:14);
 // Keep each planted ankle inside the two-bone reach at full extension.
 const dy=(dx)=>Math.sqrt(Math.max(0,134*134-dx*dx));
 const y=Math.max(rest.root.y+drop,near.y-dy(near.x-x+29),far.y-lift+1-dy(far.x+step-x-30));
 const r=solve({x,y,lean,nod:gaze-lean,near:[near.x,near.y,0],far:[far.x+step,far.y-lift,-lift*.48]});
 if(w){
   const outside=solve({x:-x-1,y:y+1,far:[-near.x,near.y,0]}).far;
   for(const k of ["hip","knee"])r.near[k]={x:-outside[k].x,y:outside[k].y,a:180-outside[k].a};
   for(const j of [r.chest,r.neck,r.head,r.right.shoulder,r.left.shoulder])j.y-=10;
   r.right.shoulder.x-=22;r.right.shoulder.y+=13;
   r.left.shoulder.x++;r.left.shoulder.y+=5;
 }
 function arm(j,dx,a,b,c){
   const shoulder={x:j.x+dx,y:j.y,a};
   const elbow=at(shoulder,50,0,b-a);
   return {shoulder,elbow,hand:at(elbow,47,0,c-b)};
 }
 r.right=arm(r.right.shoulder,turn,upper,fore,blade);
 r.left=arm(r.left.shoulder,-turn*.84,other,bend,off);
 if(w&&f>=34){
   r.right.hand.a-=180;
 }
 const offTurn=w?Math.cos(Math.PI*Math.min(1,Math.max(0,(f-28)/7),Math.max(0,(57-f)/6))):1;
 r.attack={trail,turn,offTurn,roll:w&&f>=34?Math.max(0,Math.min(1,(63-f)/8)):roll,raised:upper>193&&upper<390};
 return r;
}
