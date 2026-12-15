// คัดจาก previews/warrior-play-v101/sound.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
// Original Web Audio one-shots. The calling room owns mute, current time and gesture unlock.
const cache=new WeakMap();
function noise(a){
  if(!cache.has(a)){
    const b=a.createBuffer(1,a.sampleRate,a.sampleRate),v=b.getChannelData(0);
    let seed=101;
    for(let i=0;i<v.length;i++){
      seed=(1664525*seed+1013904223)>>>0;v[i]=seed/2147483648-1;
    }
    cache.set(a,b);
  }
  return cache.get(a);
}
export function bashSound(a,kind,when,pan=0){
  const bus=a.createGain(),stereo=a.createStereoPanner();
  stereo.pan.value=pan*.25;bus.connect(stereo);stereo.connect(a.destination);
  function layer(type,offset,duration,f0,f1,gain,rise=.004){
    const t=when+offset,env=a.createGain(),air=type==='noise';
    const node=air?a.createBufferSource():a.createOscillator();
    const filter=air?a.createBiquadFilter():node;
    if(air){
      node.buffer=noise(a);filter.type='bandpass';filter.Q.value=.92;node.connect(filter);
    }else node.type=type;
    filter.frequency.setValueAtTime(f0,t);
    filter.frequency.exponentialRampToValueAtTime(f1,t+duration*.68);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(gain,t+rise);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    filter.connect(env);env.connect(bus);node.start(t);node.stop(t+duration+.008);
  }
  if(kind==='brace'){
    layer('noise',0,.118,2200,760,.13);
    layer('triangle',.018,.138,295,120,.066);
    layer('sine',.014,.244,169,369,.091,.135);
    layer('sine',.034,.212,990,1109,.024,.084);
    layer('sine',.088,.185,1480,1661,.022,.073);
  }else if(kind==='drive'){
    layer('noise',0,.171,780,4150,.21,.058);
    layer('sine',0,.133,192,78,.084,.035);
  }else if(kind==='impact'){
    // One transient per cast regardless of the number of nearby targets.
    layer('noise',0,.112,5950,1100,.324,.001);
    layer('triangle',0,.12,650,142,.118,.002);
    layer('sine',.002,.34,178,41,.356,.006);
    layer('noise',.011,.284,982,170,.36,.008);
    layer('sine',.033,.43,101,45,.194,.012);
    for(const [i,hz] of [731,1126,1561,2364,3190].entries()){
      layer('sine',.003*i,.572-.054*i,hz*1.022,hz,.074/(1+.44*i),.003);
    }
    layer('noise',.089,.31,3900,380,.079,.016);
    layer('sine',.119,.381,1462,1453,.016,.019);
  }else if(kind==='step'){
    layer('noise',0,.14,530,207,.14);
    layer('sine',.006,.18,153,73,.094);
  }
  return bus;
}
