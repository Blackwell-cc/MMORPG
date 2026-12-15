// Synthesized on demand. Two timbres share a tuning, not a sample or a playback clock.
const tones={gale:[587,880],pierce:[659,988],finish:[110,165,220,880],cross:[440,659],honed:[440,554,659,880],
  dawn:[392,587,784],command:[196,392,494],rampart:[147,220,587],verdict:[98,147,392,784],
  safeguard:[392,494,587,784,988],rhythm:[440,660,880],pursuit:[587,880],flow:[932],
  anchor:[147,294],guardlight:[523,784],protect:[392,587],release:[659],absorb:[392,523],block:[196,587,880],drill:[294]};
const cache=new Map(),rate=44100;
export function sample(id,kind){
  const key=id+':'+kind;
  if(cache.has(key))return cache.get(key);
  const notes=tones[id],proc=kind==='proc',hit=kind==='step'||kind==='impact',heavy=['finish','verdict','rampart','block'].includes(id);
  const chant=['honed','safeguard'].includes(id);
  const length=hit?(chant?1.23:heavy?.98:.67):proc?.52:kind==='brace'?.176:.244;
  const out=new Float32Array(Math.ceil(rate*length));
  let seed=0x3ea1,lo=0,mid=0;
  const sin=x=>Math.sin(x*Math.PI*2);
  for(let i=0;i<out.length;i++){
    const t=i/rate,k=t/length;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    lo+=(noise-lo)*.029;mid+=(noise-mid)*.24;
    const env=(delay,rise,fall)=>t<delay?0:Math.min((t-delay)/rise,1)*Math.exp((delay-t)/fall);
    let v=0;
    if(!hit&&!proc){
      const up=kind==='brace';
      v=Math.sin(k*Math.PI)**2*((mid-lo)*(up?.21:.59)+.102*sin(t*(notes[0]*(up?.32:.87)+(up?98:-133)*k)));
    }else{
      if(heavy)v+=env(0,.002,.16)*(.48*sin(56*t+2.8*(1-Math.exp(-38*t)))+lo*.74+mid*.42);
      if(!proc&&!chant){
        v+=env(0,.002,.066)*(.4*mid+.19*noise+.29*sin(86*t+1.36*(1-Math.exp(-63*t))));
        if(id==='pierce'||id==='cross'||id==='gale')v+=env(.015,.044,.098)*((noise-mid)*.23+.13*sin(912*t-600*t*t));
        if(id==='command')v+=env(.018,.106,.158)*(.28*sin(76*t+173*t*t)+.62*lo);
      }
      for(const [n,hz] of notes.entries()){
        const u=chant?.08*n:proc?.043*n:.007*n;
        const attack=env(u,chant?.035:.008,chant?.31:heavy?.239:.115);
        v+=(proc?.107:.144)*attack*(sin((t-u)*hz)+.23*sin((t-u)*hz*2.014));
      }
    }
    out[i]=.72*Math.tanh(v)*(id==='flow'?.48:1)*Math.min(1,(length-t)/.034);
  }
  cache.set(key,out);return out;
}
export function cue(id,a,part,when,pan=0){
  const data=sample(id,part),buf=a.createBuffer(1,data.length,rate);
  buf.copyToChannel(data,0);
  const source=a.createBufferSource(),node=a.createStereoPanner();
  node.pan.value=.19*pan;source.buffer=buf;source.connect(node);node.connect(a.destination);source.start(when);return node;
}
