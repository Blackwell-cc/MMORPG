// คัดจาก previews/warrior-play-v103/sound.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
// Short original sampled envelopes. Each cue is reproducible and bounded even for a full crowd.
const tones={guard:[293.66,440,880],rally:[98,147,196],storm:[370,554,740],quake:[73,110,220],valor:[392,493.88,587,784],
  heart:[164,330],edge:[1480,740],steadfast:[185,370],hunt:[587,880,1175],breather:[523,659,784],
  block:[440,1318],counter:[990,660],pace:[659,988],riposte:[740,1110],drill:[294]};
const rate=44100,cache=new Map();
export function sample(id,part='proc'){
  const tag=id+'-'+part;
  if(cache.has(tag))return cache.get(tag);
  const note=tones[id],attack=part==='impact'||part==='step',proc=part==='proc';
  const low=id==='quake'||id==='rally',whoosh=part==='drive'||id==='pace'||id==='storm';
  const length=attack?(low?1.01:id==='valor'?1.18:.53):proc?.62:.32;
  const out=new Float32Array(Math.ceil(rate*length));
  let seed=417,sub=0,mid=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate,k=t/length;
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const white=seed/2147483648-1;
    sub+=(white-sub)*.031;mid+=(white-mid)*.27;
    const sin=f=>Math.sin(f*6.2831853);
    const env=(delay,a,d)=>t<delay?0:Math.min(1,(t-delay)/a)*Math.exp((delay-t)/d);
    let v=0;
    if(whoosh||part==='brace'){
      const sw=Math.sin(k*Math.PI)**(whoosh?2:1);
      v+=sw*((mid-sub)*(whoosh?.45:.16)+.074*sin((whoosh?518-209*k:note[0]*.71+47*k)*t));
    }
    if(attack||proc){
      if(attack||id==='block')v+=env(0,.003,low?.165:.073)*(.35*sin(51*t+4*(1-Math.exp(-33*t)))+.45*mid+.14*white);
      if(id==='quake'){
        v+=env(.038,.012,.23)*(.43*sin(39*t+2.2*(1-Math.exp(-32*t)))+.78*sub);
        for(const d of [.108,.171,.226,.353,.423,.61])v+=env(d,.004,.057)*(.24*mid+.14*white);
      }else if(id==='rally'){
        const f=91*t+4*Math.sin(t*2.53)+.06*Math.sin(157*t);
        v+=env(0,.051,.35)*(.37*sin(f)+.15*sin(f*2)+.13*sin(f*3)+mid*.43);
      }else if(id==='edge')v+=.34*(white-sub)*(env(0,.001,.048)+env(.083,.003,.026));
      for(let n=0;n<note.length;n++){
        const delay=(id==='valor'?.106:proc?.055:.006)*n;
        const frequency=note[n],u=t-delay;
        v+=(proc?.12:low?.086:.14)*env(delay,id==='valor'?.047:.005,proc?.109:low?.219:id==='valor'?.34:.124)
          *sin(frequency*u+.23*Math.sin(14*u));
      }
    }
    out[i]=.72*Math.tanh(v)*Math.min(1,(length-t)/.032);
  }
  cache.set(tag,out);return out;
}
export function cue(id,a,part,when,pan=0){
  const data=sample(id,part),buf=a.createBuffer(1,data.length,rate);
  buf.copyToChannel(data,0);
  const source=a.createBufferSource(),node=a.createStereoPanner();
  node.pan.value=.19*pan;source.buffer=buf;source.connect(node);node.connect(a.destination);source.start(when);return node;
}
