// คัดจาก previews/warrior-play-v102/sound.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
// Original offline synthesis. All pitches and envelopes are local to the visual cues.
const rate=44100, TAU=Math.PI*2;
const ramp=t=>Math.max(0,Math.min(t,1));
const decay=(t,attack,tail)=>ramp(t/attack)*Math.exp(-t/tail);
const chirp=(t,hz,drop,fall)=>Math.sin(TAU*(hz*t+drop*fall*(1-Math.exp(-t/fall))));
const cache=new Map();
export function samples(kind){
  if(cache.has(kind))return cache.get(kind);
  const secs={brace:.473,drive:.29,impact:.96,step:.86}[kind];
  const out=new Float32Array(Math.ceil(secs*rate));
  let seed=102,low=0,band=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const white=seed/2147483648-1;
    low+=(white-low)*.036;
    band+=(white-band)*.31;
    const mid=band-low,high=white-band;
    let v=0;
    if(kind==='brace'){
      const e=ramp(t/.31)*Math.exp(-Math.max(0,t-.31)/.049);
      v=e*(.13*chirp(t,318,-247,.29)+.16*mid+.067*chirp(t,992,-342,.29));
      v+=.08*decay(t,.012,.13)*chirp(t,1480,28,.053);
    }else if(kind==='drive'){
      const e=ramp(t/.109)*Math.exp(-Math.max(0,t-.109)/.036);
      v=e*(.61*mid+.19*high+.12*chirp(t,91,624,.065));
    }else{
      const hit=kind==='impact';
      // Fast transient, low body, slower second pulse and receding grit.
      v=decay(t,.004,.144)*(.42*chirp(t,46,165,.033)+.72*low);
      v+=decay(t,.001,.044)*(.48*high+.35*mid);
      if(t>.047){
        const s=t-.047;
        v+=decay(s,.013,.169)*(.215*chirp(s,35,78,.047)+.42*low);
      }
      if(hit){
        v+=decay(t,.002,.098)*(.112*chirp(t,727,153,.026)+.062*Math.sin(t*TAU*1379));
        v+=decay(t,.009,.227)*.043*Math.sin(t*TAU*1109);
      }
      for(const start of [.077,.149,.191,.287,.398,.521]){
        if(t>start)v+=decay(t-start,.002,.036)*(.154*mid+.076*high)*(1-start);
      }
      if(!hit)v*=.67;
    }
    out[i]=.91*Math.tanh(1.2*v)*ramp((secs-t)/.024);
  }
  cache.set(kind,out);return out;
}
export function cleaveSound(a,kind,when,pan=0){
  const wave=samples(kind),buffer=a.createBuffer(1,wave.length,rate);
  buffer.copyToChannel(wave,0);
  const s=a.createBufferSource(),bus=a.createStereoPanner();
  bus.pan.value=.21*pan;s.buffer=buffer;s.connect(bus);bus.connect(a.destination);
  s.start(when);return bus;
}
