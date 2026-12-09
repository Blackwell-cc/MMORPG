const NOISE_SETS={
  step:['bandpass',660,280,.055,.074,1.5],
  slamLand:['bandpass',1230,175,.135,.24,.88],
  warriorHurt:['bandpass',1620,370,.100,.12,1.15],
  basic:['highpass',970,420,.112,.093,.7],
  basicHit:['bandpass',2390,530,.145,.084,1.1],
  guardBreak:['bandpass',3740,680,.180,.169,1.05],
  sweep:['bandpass',510,2370,.158,.20,.78],
  sweepHit:['bandpass',1840,355,.128,.149,1.0],
  thrust:['highpass',1370,670,.163,.106,.65],
  thrustHit:['bandpass',2850,460,.133,.112,1.1],
  dash:['bandpass',850,2580,.102,.139,.76],
};
const TONE_SETS={
  levelUp:[
    ['sine',196,196,.12,1.12],['triangle',392,392,.068,.51],
    ['triangle',494,494,.071,.54,.084],['triangle',587,587,.066,.64,.17],
    ['sine',784,784,.119,1.21,.27],['sine',988,988,.053,1.05,.29],
    ['sine',1175,1175,.048,1.02,.31],['sine',1568,1568,.036,.88,.41],
    ['sine',1976,1976,.022,.77,.52],
  ],
  xp:[['sine',659,659,.084,.21],['sine',988,988,.064,.31,.072]],
  softDrop:[['sine',340,125,.102,.086],['sine',580,770,.04,.07,.018]],
  goldDrop:[['triangle',392,392,.058,.46],['sine',784,784,.094,.69],['sine',1175,1175,.073,.78,.065],['sine',1568,1568,.041,.95,.14],['sine',2350,2350,.023,.64,.23]],
  collect:[['sine',480,810,.072,.085],['sine',1175,1175,.066,.24,.044]],
  collectGold:[['sine',587,587,.09,.42],['triangle',880,880,.057,.52,.069],['sine',1175,1175,.073,.68,.136],['sine',1760,1760,.043,.86,.204]],
  step:[['sine',108,61,.075,.068]],
  slamWind:[['triangle',116,185,.048,.28],['sine',280,338,.032,.15,.38]],
  slamLand:[['sine',139,45,.191,.239],['triangle',252,99,.053,.094]],
  warriorHurt:[['sine',153,61,.14,.122],['triangle',494,284,.040,.057,.016]],
  basic:[['triangle',580,393,.024,.058]],
  basicHit:[['sine',227,83,.167,.087],['triangle',735,425,.041,.049]],
  guardBreak:[['triangle',194,62,.14,.135],['sine',1230,779,.08,.17,.012],['sine',1788,1532,.051,.19,.031]],
  charge:[['sine',154,335,.074,.230],['triangle',233,499,.024,.131,.089]],
  sweep:[['triangle',126,73,.097,.17]],
  sweepHit:[['sine',158,48,.169,.138]],
  thrust:[['triangle',316,158,.082,.099]],
  thrustHit:[['sine',197,65,.151,.123]],
  dash:[['sine',148,80,.047,.10]],
  death:[['sine',371,66,.155,.163],['triangle',540,350,.044,.059]],
  critical:[['sine',880,840,.074,.102,.010],['sine',1320,1230,.048,.125,.037]],
};
const noiseBuffers=new WeakMap();

function getWarriorNoise(audio){
  let buffer=noiseBuffers.get(audio);
  if(buffer)return buffer;
  buffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
  const wave=buffer.getChannelData(0);
  let seed=412139;
  for(let i=0;i<wave.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    wave[i]=seed/2147483648-1;
  }
  noiseBuffers.set(audio,buffer);
  return buffer;
}

function warriorEnvelope(audio,start,peak,duration,attack){
  const gain=audio.createGain();
  gain.gain.setValueAtTime(.0001,start);
  gain.gain.linearRampToValueAtTime(peak,start+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
  gain.connect(audio.destination);
  return gain;
}

export function playWarriorSound(audio,kind,index=0,critical=false){
  const t=audio.currentTime;
  const pitch=1+index*(kind==='step'?.15:.075);
  const noise=NOISE_SETS[kind];
  if(noise){
    const [type,from,to,gain,duration,q]=noise;
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter();
    source.buffer=getWarriorNoise(audio);
    filter.type=type;
    filter.Q.value=q;
    filter.frequency.setValueAtTime(from*pitch,t);
    filter.frequency.exponentialRampToValueAtTime(to*pitch,t+duration);
    source.connect(filter).connect(warriorEnvelope(audio,t,gain,duration,kind==='sweep'?.032:.009));
    source.start(t,.05+index*.19,duration);
  }
  const tones=critical?[...TONE_SETS[kind],...TONE_SETS.critical]:TONE_SETS[kind];
  for(const [type,from,to,gain,duration,delay=0] of tones){
    const start=t+delay;
    const source=audio.createOscillator();
    source.type=type;
    source.frequency.setValueAtTime(from*pitch,start);
    source.frequency.exponentialRampToValueAtTime(to*pitch,start+duration);
    source.connect(warriorEnvelope(audio,start,gain,duration,kind==='charge'?.078:.009));
    source.start(start);
    source.stop(start+duration);
  }
}
