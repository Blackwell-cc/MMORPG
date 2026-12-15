import assert from 'node:assert/strict';
import {wardPose,duration,makeWard,mitigate,times} from './ward.mjs';
import {solve} from '../warrior-rig-v99/skeleton.mjs';
import {shimmer} from './chime.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';

const close=(a,b)=>assert(Math.abs(a-b)<1e-6);
for(const pace of [0,10,14,18,22,26]){
  for(const t of [0,duration(pace)]){
    const rig=wardPose(t,pace),rest=solve();
    for(const part of ['right','left'])for(const k of ['x','y','a'])close(rest[part].hand[k],rig[part].hand[k]);
  }
  for(let t=0;t<=duration(pace);t+=1/120){
    const rig=wardPose(t,pace);
    for(const side of ['left','right']){
      const {shoulder,elbow,hand}=rig[side];
      close(Math.hypot(shoulder.x-elbow.x,shoulder.y-elbow.y),50);
      close(Math.hypot(hand.x-elbow.x,hand.y-elbow.y),47);
    }
    for(let bits=0;bits<16;bits++){
      const {center}=shieldSocket(rig,bits);
      close(Math.hypot(center.x-rig.left.hand.x,center.y-rig.left.hand.y),bits&8?36:22);
    }
  }
}
for(let i=1;i<=5;i++){
  const w=makeWard(13,0,i,5+5*i,i===5?10:8);
  assert.equal(w.until,13+w.duration);
  assert.equal(mitigate(100,w),Math.round(10000/w.def));
}
assert.equal(times[2],.432);
const wave=shimmer();assert.equal(wave.length,53802);
assert(wave.some(n=>Math.abs(n)>.1)&&wave.every(n=>Math.abs(n)<1));
console.log('PASS cast endpoints, arm lengths at 120 Hz, 16 gear sets, rank curves and audio');
