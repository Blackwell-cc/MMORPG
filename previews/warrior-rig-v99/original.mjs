import { REST } from './skeleton.mjs';
const breathe=ms=>({y:REST.y-1.35*(1-Math.cos(ms*Math.PI*2/3700))});
// Eight distance phases, boots alternate near/far. Upper body stays locked to root.
const stride=[
  [-90,-94,42],[-68,-84,36],[-105,-72,53],[-85,-84,39],
  [19,-22,0],[-34,-22,0],[46,-60,-2],[80,-50,-21]
];
const cycle=148*1.23/220*1000;
function walk(ms){
  const n=Math.floor(ms/cycle*8+1e-8)%8;
  const foot=(k,side)=>[stride[k][0]+side*17,stride[k][1]-(side>0?2:0),stride[k][2]];
  return {y:-147,near:foot(n,-1),far:foot((n+4)%8,1)};
}
export const original={
  idle:{label:'ยืน',duration:3700,pose:breathe},
  walk:{label:'เดิน',duration:cycle*4,pose:walk}
};
