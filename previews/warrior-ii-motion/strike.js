import { at,solve,RAD } from "../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import {poseFor} from "./stage.js";

// 60 fps authoring frames. Pelvis offset and drop, torso pitch, gaze,
// forward foot, shoulder turn, near upper / fore / blade, far equivalents,
// delayed cloth swing, turn of the near axe. Positions are V99g art units.
export const duration=180;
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
 // Reload with both shoulders open. Bring both edges through together.
 [56,18,13,14,6,26,20,450,425,179,120,62,-5,5,0],
 [63,2,7,4,1,26,1,509,503,201,42,25,-18,-5,0],
 [69,-8,6,-7,-4,26,-4,544,562,231,8,-28,-47,-12,0],
 [74,-10,2,-12,-6,26,-4,561,588,247,-22,-58,-79,-16,0],
 [77,-6,0,-9,-5,26,-1,572,603,251,-27,-62,-87,-14,0],
 [80,13,7,5,1,26,2,622,658,268,-24,-49,-76,2,0],
 [82,31,20,18,8,26,4,699,707,321,-6,-20,-36,20,0],
 [84,47,34,17,7,26,-6,757,737,375,-7,-30,9,34,0],
 [88,47,34,17,7,26,-6,757,737,375,-7,-30,9,34,0],
 [92,50,38,20,10,26,-6,760,739,373,2,-15,12,39,0],
 [97,46,36,20,10,26,-5,761,740,371,6,-10,11,27,0],
 [104,30,26,16,7,26,0,774,746,361,22,9,2,12,0],
 [111,10,12,11,5,19,3,831,806,352,44,29,-8,1,0],
 [120,-2,3,6,1,0,-1,867,855,373,41,29,-15,-6,0],
 [128,0,0,8,3,0,0,861.2,848,374,45.2,31,-14,0,0],
];
// Greatsword: diagonal cut, low-to-high return, overhead finisher.
// Each recoil leads into the following load rather than a reset to idle.
const lion=[
 [0,0,0,0,0,0,0,126,100,34,68,19,-7,0,0],
 [8,-9,8,-4,-2,0,-8,148,127,10,52,4,-16,-4,0],
 [16,-17,13,-11,-4,15,-12,175,190,-72,25,-10,-20,-9,0],
 [21,-12,11,-9,-4,38,-11,193,218,-103,25,-15,-17,-9,0],
 [24,2,14,1,1,52,6,223,264,-94,51,-6,-9,2,0],
 [27,28,28,15,6,56,39,332,334,-44,73,-3,10,20,0],
 [29,36,32,17,6,56,46,392,373,13,69,-13,17,26,0],
 [31,36,32,17,6,56,46,392,373,13,69,-13,17,26,0],
 [37,45,42,27,12,56,45,415,395,35,75,-5,21,35,0],
 [44,36,37,21,10,56,24,440,405,38,64,4,11,22,0],
 // Sink behind the shield, bring the edge across at waist height and lift.
 [53,10,31,9,3,56,-2,485,437,30,44,-8,-6,1,0],
 [59,3,34,5,0,56,-9,502,457,24,38,-22,-22,-6,0],
 [63,13,39,12,5,56,7,475,430,21,54,-12,-13,-1,0],
 [66,29,35,17,7,56,36,425,389,16,81,6,13,7,0],
 [68,39,24,13,3,56,60,389,351,-9,86,-3,19,19,0],
 [70,39,24,13,3,56,60,389,351,-9,86,-3,19,19,0],
 [76,29,15,7,-4,56,54,367,331,-58,89,2,23,25,0],
 [84,22,12,2,-5,56,52,366,327,-68,76,-5,17,14,0],
 // Keep the sword high while shifting back to the rear foot.
 [89,10,12,-4,-5,56,32,341,296,-78,68,-12,7,5,0],
 [94,5,10,-9,-5,56,5,261,257,-111,57,-13,3,-2,0],
 [100,0,9,-13,-6,56,-8,223,245,-134,32,-18,-14,-13,0],
 [108,-4,12,-15,-6,56,-10,226,245,-149,29,-14,-19,-15,0],
 [111,-2,9,-11,-4,56,-4,230,248,-152,31,-11,-14,-11,0],
 [115,13,12,0,0,56,16,257,273,-131,49,-7,-4,2,0],
 [118,35,32,16,6,56,46,324,334,-69,75,-6,11,17,0],
 [120,55,50,29,14,56,62,394,375,28,73,-22,24,36,0],
 [125,55,50,29,14,56,62,394,375,28,73,-22,24,36,0],
 [131,54,53,32,15,56,57,416,397,41,79,-19,27,42,0],
 [138,51,50,29,12,56,47,421,395,41,76,-14,23,28,0],
 [147,30,34,17,8,56,26,444,411,40,74,7,10,12,0],
 [156,2,11,2,1,18,5,479,443,36,70,24,-1,-5,0],
 [162,-3,3,-2,-1,0,-2,490,465,32,63,14,-11,-5,0],
 [168,0,0,0,0,0,0,486,460,34,68,19,-7,0,0],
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
// A walking character must still strike from the approved planted stance.
const guard=[poseFor(1),poseFor(2)];
export function strike(id,f){
 const w=id===1,rest=guard[id-1];
 if(f<=0||f>=(w?128:168))return rest;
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
   r.right.hand.a-=f>=80?360:180;
 }
 const offTurn=w?Math.cos(Math.PI*Math.min(1,Math.max(0,(f-28)/7),Math.max(0,(57-f)/6))):1;
 const grip=w&&f>=80?Math.max(0,Math.min(1,(116-f)/9)):
   w&&f>=34?Math.max(0,Math.min(1,(63-f)/8)):roll;
 const angle=upper%360;
 r.attack={trail,turn,offTurn,roll:grip,raised:angle>193||angle<30};
 return r;
}
