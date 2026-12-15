// คัดจาก previews/warrior-play-v102b/sound.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {samples} from '../warrior-play-v102/sound.mjs';
const rate=44100,cache=new Map();
export function quakeSamples(kind){
  if(cache.has(kind))return cache.get(kind);
  const base=samples(kind),land=kind==='impact'||kind==='step';
  const mix=new Float32Array(land?rate*1.1:base.length);mix.set(base);
  // Several short receding chips after the existing low transient, never one mix per target.
  if(land){
    let seed=103;
    for(let i=0;i<21;i++){
      const start=Math.floor((.087+i*.04)*rate),hz=127+((i*137)%623);
      let low=0;
      for(let j=0;j<rate*.12;j++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0;
        const raw=seed/2147483648-1;
        low+=(raw-low)*.23;
        const t=j/rate,env=Math.min(1,t/.002)*Math.exp(-t*39);
        mix[start+j]+=(low*.23+.054*Math.sin(6.283*t*hz))*env*(1-i/31);
      }
    }
  }
  cache.set(kind,mix);return mix;
}
export function quakeSound(a,kind,when,pan=0){
  const wave=quakeSamples(kind),buf=a.createBuffer(1,wave.length,rate);
  buf.copyToChannel(wave,0);
  const s=a.createBufferSource(),bus=a.createStereoPanner();
  bus.pan.value=.21*pan;s.buffer=buf;s.connect(bus);bus.connect(a.destination);
  s.start(when);return bus;
}
