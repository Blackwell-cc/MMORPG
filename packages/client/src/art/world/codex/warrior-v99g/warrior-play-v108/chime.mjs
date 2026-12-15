// คัดจาก previews/warrior-play-v108/chime.mjs @ 757c1a6 (Codex V108 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v108.mjs · ห้ามแก้มือ
import {cue} from '../warrior-play-v103/sound.mjs';
// A rising open fifth, soft low bell and a short bright answer on buff application.
const rate=44100,length=1.22;
let cached;
export function shimmer(){
  if(cached)return cached;
  const data=new Float32Array(Math.ceil(length*rate));
  for(let i=0;i<data.length;i++){
    const t=i/rate;
    let v=0;
    for(const [dt,hz,level,tail] of [[0,146.83,.19,.24],[0,293.66,.15,.4],[.048,440,.135,.45],[.128,587.33,.12,.48],[.208,880,.085,.32],[.294,1174.66,.056,.23]]){
      const u=t-dt;if(u<0)continue;
      const a=2*Math.PI*hz*u;
      v+=level*Math.min(1,u/.009)*Math.exp(-u/tail)*(Math.sin(a)+.26*Math.sin(a*2.007)+.12*Math.sin(a*3.03));
    }
    data[i]=Math.tanh(v)*Math.min(1,(length-t)/.065);
  }
  cached=data;return data;
}
export function chime(a,kind,when,pan=0){
  if(kind==='brace'||kind==='drive')return cue('guard',a,kind,when,pan);
  const sample=shimmer(),buffer=a.createBuffer(1,sample.length,rate);
  buffer.copyToChannel(sample,0);
  const source=a.createBufferSource(),bus=a.createStereoPanner();
  source.buffer=buffer;bus.pan.value=.09*pan;source.connect(bus);bus.connect(a.destination);
  source.start(when);return bus;
}
