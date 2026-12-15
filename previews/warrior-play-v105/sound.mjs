// V105. Short glass overtones for the blades, low brass and bell partials for the seals.
import {sample as old} from '../warrior-play-v104/sound.mjs';
const tones={maelstrom:[659,988,1318],royalcut:[110,220,554,1108],tempo:[494,659,830,988],
  sunseal:[147,294,587,880],muster:[165,247,370,494],oath:[294,440,587,740,880,1175],
  doubleedge:[988,1318],poise:[659,880],chain:[659,831,988],wall:[370,554],laststand:[196,294,392],return:[587,880,1175]};
const cache=new Map(),rate=44100;
export function sample(id,kind){
  if(!tones[id])return old(id,kind);
  const key=id+':'+kind;
  if(cache.has(key))return cache.get(key);
  const notes=tones[id],proc=kind==='proc',hit=kind==='step'||kind==='impact',heavy=['royalcut','sunseal'].includes(id);
  const chant=['oath','tempo'].includes(id);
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
        if(id==='maelstrom'||id==='royalcut')v+=env(.015,.044,.098)*((noise-mid)*.23+.13*sin(912*t-600*t*t));
        if(id==='muster')v+=env(.018,.106,.158)*(.28*sin(76*t+173*t*t)+.62*lo);
      }
      if(id==='sunseal'||id==='oath')v+=env(.11,.043,.32)*(.17*sin(147*t)+.095*sin(741*t));
      if(id==='royalcut')v+=env(.083,.012,.18)*(.32*mid+.143*sin(1552*t-405*t*t));
      for(const [n,hz] of notes.entries()){
        const u=id==='muster'?.044*(notes.length-1-n):chant?.08*n:proc?.043*n:.007*n;
        const attack=env(u,chant?.035:.008,chant?.31:heavy?.239:.115);
        v+=(proc?.107:.144)*attack*(sin((t-u)*hz)+.23*sin((t-u)*hz*2.014));
      }
    }
    out[i]=.72*Math.tanh(v)*(id==='maelstrom'?.68:1)*Math.min(1,(length-t)/.034);
  }
  cache.set(key,out);return out;
}
export function cue(id,a,part,when,pan=0){
  const data=sample(id,part),buf=a.createBuffer(1,data.length,rate);
  buf.copyToChannel(data,0);
  const source=a.createBufferSource(),node=a.createStereoPanner();
  node.pan.value=.19*pan;source.buffer=buf;source.connect(node);node.connect(a.destination);source.start(when);return node;
}
