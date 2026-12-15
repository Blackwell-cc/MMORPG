// คัดจาก previews/warrior-play-v100/sound.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
// Original synthesized cues. Reuse the game's unlocked Web Audio context and F7 state.
const noise=new WeakMap();
function air(a){
  if(noise.has(a))return noise.get(a);
  const buf=a.createBuffer(1,a.sampleRate,a.sampleRate),v=buf.getChannelData(0);
  let seed=1303;
  for(let i=0;i<v.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;v[i]=seed/2147483648-1;
  }
  noise.set(a,buf);return buf;
}
export function sound(a,kind,at,pan=0,index=0){
  const bus=a.createGain(),p=a.createStereoPanner();
  p.pan.value=pan*.46;bus.connect(p);p.connect(a.destination);
  const note=(type,delay,length,low,high,vol,attack=.006)=>{
    const t=at+delay,env=a.createGain();
    const isAir=type==='air',s=isAir?a.createBufferSource():a.createOscillator();
    const f=isAir?a.createBiquadFilter():s;
    if(isAir){s.buffer=air(a);f.type='bandpass';f.Q.value=.87;s.connect(f)}
    else s.type=type;
    f.frequency.setValueAtTime(low,t);
    f.frequency.exponentialRampToValueAtTime(high,t+length*.8);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+attack);
    env.gain.exponentialRampToValueAtTime(.0001,t+length);
    f.connect(env);env.connect(bus);s.start(t);s.stop(t+length+.01);
  };
  if(kind==='charge'){
    note('sine',0,.32,145,520,.112,.18);
    note('air',0,.31,370,4300,.22,.191);
    for(const [i,hz] of [740,1109,1480].entries())
      note('sine',.045*i,.31,hz,hz*1.018,.037,.014);
  }else if(kind==='release'){
    note('sine',0,.34,188,39,.30);
    note('triangle',0,.165,570,76,.095);
    note('air',0,.28,6300,520,.56,.02);
    note('air',.025,.47,1660,115,.39,.08);
    note('sine',.018,.45,2217,1480,.035);
    note('sine',.088,.38,1480,1110,.023);
  }else if(kind==='contact'){
    const f=[1109,1480,1661,2217][index%4];
    note('air',0,.10,7500,1300,.22,.002);
    note('sine',0,.132,220,74,.105);
    note('sine',.005,.265,f,f*.97,.031);
    note('sine',.007,.178,f*1.51,f*1.49,.014);
  }else if(kind==='land'){
    note('air',0,.34,970,226,.19);
    note('sine',0,.252,116,46,.13);
    note('sine',.025,.48,1109,1109,.019);
    note('sine',.082,.52,1480,1480,.014);
  }
  return bus;
}
