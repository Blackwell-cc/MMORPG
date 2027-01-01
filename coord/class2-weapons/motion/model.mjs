// Geometry only. Attack contact times are read from the accepted combat proposal.
export const STATES = ['idle', 'move', 'attack', 'hurt', 'break', 'defeat'];
export const MOTION = [
  { native: -1, lift: 20, echo: [], recovery: 500, gait: 640 },
  { native: 1, lift: 0, echo: [], recovery: 750, gait: 780 },
  { native: 1, lift: 0, echo: [480], recovery: 650, gait: 680 },
  { native: 1, lift: 18, echo: [], recovery: 600, gait: 920 },
  { native: 1, lift: 0, echo: [700], recovery: 900, gait: 1120 },
  { native: 1, lift: 0, echo: [600], recovery: 950, gait: 760 },
];

const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x*x*(3-2*x); };
const ramp = (t,a,b) => smooth((t-a)/(b-a));
const pulse = (t, peak, before, after) => ramp(t,peak-before,peak)*(1-ramp(t,peak,peak+after));

export function contacts(spec,index) {
  return [spec.windup, ...MOTION[index].echo.map(ms=>spec.windup+ms)];
}

export function duration(spec,index,state) {
  if(state==='attack') return spec.period;
  if(state==='move') return MOTION[index].gait;
  if(state==='hurt') return 205;
  if(state==='break') return spec.profiles[0].stunMs;
  if(state==='defeat') return 760;
  return 1800;
}

export function phase(spec,index,state,time) {
  if(state!=='attack') return state;
  const hits=contacts(spec,index), last=hits.at(-1);
  if(time<hits[0]) return 'windup';
  for(const hit of hits) if(time>=hit&&time<hit+115) return `contact ${hits.indexOf(hit)+1}`;
  if(time<last) return 'between';
  if(time<last+MOTION[index].recovery) return 'recovery';
  return 'idle';
}

// Controls move different regions of the approved neutral painting in normalized coordinates.
// Smooth falloff keeps joints attached; the mesh is not a sequence of whole-image transforms.
export function pose(spec,index,state,time) {
  const info=MOTION[index], pose={ x:0, y:-info.lift, sx:1, sy:1, angle:0, alpha:1, controls:[] };
  const move=(x,y,rx,ry,dx,dy)=>pose.controls.push({x,y,rx,ry,dx,dy});
  const wave=Math.sin(2*Math.PI*time/info.gait), alt=Math.cos(2*Math.PI*time/info.gait);
  const idle=Math.sin(2*Math.PI*time/1800);
  const grounded=index!==0&&index!==3;

  if(state==='idle') {
    pose.sy=1+.014*idle;
    if(!grounded) pose.y-=4*idle;
    if(index===0) { move(.78,.08,.40,.32,.025*idle,-.018*idle); move(.12,.72,.26,.26,0,.018*idle); }
    if(index===1) move(.82,.55,.35,.36,.008*idle,-.012*idle);
    if(index===2) {move(.15,.14,.42,.30,.018*idle,-.025*idle);move(.86,.66,.25,.38,.012*idle,0);}
    if(index===3) {move(.30,.84,.46,.40,.035*idle,0);move(.65,.49,.45,.38,-.016*idle,0);}
    if(index===4) {move(.16,.58,.29,.38,0,.016*idle);move(.84,.65,.29,.40,0,-.016*idle);}
    if(index===5) {move(.18,.23,.38,.42,-.018*idle,-.016*idle);move(.85,.22,.28,.33,.012*idle,0);}
    return pose;
  }

  if(state==='move') {
    pose.y-=grounded?2.2*Math.abs(wave):3.5*wave;
    pose.angle=(grounded?.022:.045)*wave;
    pose.sy=1+.018*alt;
    if(index===0) {move(.78,.12,.42,.35,.035*wave,-.05*wave);move(.15,.75,.35,.35,-.045*wave,.03*alt);move(.72,.83,.35,.30,.035*wave,.02*alt);}
    if(index===1) {move(.12,.87,.21,.30,.06*wave,-.045*Math.max(0,alt));move(.39,.91,.22,.30,-.055*wave,-.048*Math.max(0,-alt));move(.78,.88,.24,.30,.055*wave,-.044*Math.max(0,-alt));move(.94,.82,.20,.30,-.05*wave,-.04*Math.max(0,alt));}
    if(index===2) {move(.54,.94,.22,.36,.060*wave,-.045*Math.max(0,alt));move(.72,.94,.22,.36,-.057*wave,-.045*Math.max(0,-alt));move(.20,.74,.32,.45,-.047*wave,.018*alt);move(.90,.73,.27,.40,.044*wave,-.02*alt);move(.16,.13,.4,.3,.035*wave,-.03*alt);}
    if(index===3) {move(.20,.85,.55,.42,.09*wave,.02*alt);move(.65,.50,.55,.39,-.06*wave,0);move(.82,.15,.35,.32,.028*wave,-.025*alt);}
    if(index===4) {move(.40,.94,.24,.34,.055*wave,-.035*Math.max(0,alt));move(.65,.94,.25,.34,-.055*wave,-.035*Math.max(0,-alt));move(.16,.67,.32,.43,-.05*wave,.024*alt);move(.84,.72,.31,.42,.05*wave,-.024*alt);}
    if(index===5) {move(.37,.90,.23,.34,.055*wave,-.04*Math.max(0,alt));move(.80,.91,.25,.34,-.055*wave,-.04*Math.max(0,-alt));move(.67,.91,.20,.29,.05*wave,-.025*Math.max(0,alt));move(.19,.27,.37,.43,-.028*wave,-.025*alt);move(.10,.77,.30,.35,.04*wave,0);}
    return pose;
  }

  if(state==='attack') {
    const hits=contacts(spec,index),first=hits[0],last=hits.at(-1);
    const a=pulse(time,first,125,170), b=hits.length===2?pulse(time,last,125,210):0;
    const prep=ramp(time,0,first-130)*(1-ramp(time,first-130,first));
    const secondPrep=hits.length===2?ramp(time,first+125,last-125)*(1-ramp(time,last-125,last)):0;
    const forward=ramp(time,first-115,first)*(1-ramp(time,last+100,last+info.recovery));
    const hit=Math.max(a,b);
    pose.x=info.native*(forward*[55,18,30,13,9,52][index]-prep*[8,4,7,5,3,12][index]);
    if(index===0) {pose.y-=12*forward;pose.angle=-.14*prep+.18*a;pose.sx=1+.09*a;pose.sy=1-.07*prep;move(.72,.16,.44,.40,.06*a,-.055*prep);move(.18,.70,.35,.38,-.09*a,-.02*prep);move(.70,.81,.30,.32,-.045*a,.035*prep);}
    if(index===1) {pose.sy=1+.04*prep-.055*a;pose.angle=-.075*prep+.045*a;move(.76,.41,.33,.33,-.025*prep,-.08*prep);move(.88,.67,.30,.28,.075*a,.053*prep);move(.24,.87,.28,.30,-.025*a,.02*prep);}
    if(index===2) {pose.angle=-.07*prep+.045*a+.04*b;pose.sy=1-.06*prep;move(.22,.67,.34,.46,-.075*prep+.14*a,-.09*prep);move(.86,.68,.32,.44,-.04*secondPrep+.105*b,-.10*secondPrep+.025*b);move(.14,.17,.42,.34,-.045*hit,-.05*prep);move(.69,.89,.30,.31,.04*a+.05*b,-.025*hit);}
    if(index===3) {pose.y-=5*prep;pose.sx=1+.035*a;move(.35,.75,.54,.44,-.065*prep-.06*a,.045*prep);move(.72,.17,.43,.39,-.075*prep+.115*a,-.035*a);move(.63,.48,.5,.42,.04*prep+.035*a,-.025*prep);}
    if(index===4) {pose.sy=1+.035*prep-.045*a-.035*b;pose.angle=-.04*prep+.06*a-.04*secondPrep+.04*b;move(.16,.66,.35,.47,.015*prep+.12*a,-.13*prep+.05*a);move(.84,.68,.34,.45,-.025*secondPrep+.09*b,-.15*secondPrep+.055*b);move(.54,.23,.36,.34,0,-.035*prep-.035*secondPrep);}
    if(index===5) {pose.y-=17*forward+7*a;pose.angle=-.10*prep+.10*a+.055*b;pose.sx=1+.055*a;pose.sy=1-.035*prep;move(.20,.27,.42,.45,-.08*prep-.045*a,-.065*prep-.075*a);move(.43,.22,.40,.36,.025*prep,-.05*prep);move(.85,.18,.31,.36,-.055*prep+.075*a,.035*a);move(.77,.85,.32,.37,.08*a+.10*b,-.065*prep-.07*b);move(.38,.86,.24,.32,-.045*a,.045*prep);}
    return pose;
  }

  if(state==='hurt'||state==='break') {
    const k=state==='hurt'?pulse(time,62,62,143):ramp(time,0,90)*(1-.25*ramp(time,120,duration(spec,index,state)));
    pose.x=-info.native*8*k;pose.angle=-info.native*.075*k;pose.sy=1-.075*k;
    if(!grounded) pose.y+=9*k;
    move(.50,.20,.55,.43,-info.native*.035*k,.055*k);
    move(.25,.65,.4,.4,.025*k,.035*k);move(.78,.65,.4,.4,-.025*k,.035*k);
    return pose;
  }

  const fall=ramp(time,0,520);
  pose.angle=-info.native*(grounded?.20:.28)*fall;pose.sy=1-.40*fall;pose.sx=1+.10*fall;
  pose.y+=info.lift*fall;pose.x=-info.native*7*fall;pose.alpha=1-ramp(time,420,760);
  move(.50,.20,.65,.5,-info.native*.045*fall,.12*fall);
  return pose;
}

export function vertex(u,v,p) {
  let x=u,y=v;
  for(const c of p.controls){
    const d=((u-c.x)/c.rx)**2+((v-c.y)/c.ry)**2;
    const w=Math.exp(-2.4*d);
    x+=c.dx*w;y+=c.dy*w;
  }
  return [x,y];
}
