/** Visual motion only. Timings come from the accepted G6.191 profiles. */
export const STATES = ['idle', 'move', 'attack', 'hurt', 'break', 'defeat'];
export const MOTION = [
  {native:-1,lift:15,echo:[],recovery:500,gait:620},
  {native:-1,lift:0,echo:[],recovery:750,gait:900},
  {native:-1,lift:20,echo:[],recovery:750,gait:1120},
  {native:-1,lift:0,echo:[650],recovery:700,gait:980},
  {native:-1,lift:0,echo:[],recovery:800,gait:1180},
  {native:-1,lift:8,echo:[700],recovery:900,gait:940},
];
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const ramp=(t,a,b)=>smooth((t-a)/(b-a));
const pulse=(t,peak,before,after)=>ramp(t,peak-before,peak)*(1-ramp(t,peak,peak+after));

export function contacts(spec,index){
  return [spec.windup,...MOTION[index].echo.map(ms=>spec.windup+ms)];
}
export function duration(spec,index,state){
  if(state==='attack')return spec.period;
  if(state==='move')return MOTION[index].gait;
  if(state==='hurt')return 240;
  if(state==='break')return spec.profiles[0].stunMs;
  if(state==='defeat')return 900;
  return 1800;
}
export function phase(spec,index,state,time){
  if(state!=='attack')return state;
  const hits=contacts(spec,index),last=hits.at(-1);
  if(time<hits[0])return 'windup';
  for(const [i,hit] of hits.entries())if(time>=hit&&time<hit+115)return 'contact '+(i+1);
  if(time<last)return 'between';
  if(time<last+MOTION[index].recovery)return 'recovery';
  return 'idle';
}
function beats(spec,index,t){
  const hits=contacts(spec,index),first=hits[0],last=hits.at(-1);
  return {
    prep:ramp(t,0,first-125)*(1-ramp(t,first-125,first)),
    a:pulse(t,first,125,200),
    next:hits.length>1?ramp(t,first+130,last-125)*(1-ramp(t,last-125,last)):0,
    b:hits.length>1?pulse(t,last,125,220):0,
    settle:ramp(t,first-100,first)*(1-ramp(t,last+100,last+MOTION[index].recovery)),
  };
}
export function pose(spec,index,state,time){
  const info=MOTION[index];
  const p={x:0,y:-info.lift,sx:1,sy:1,angle:0,alpha:1,controls:[]};
  const move=(x,y,rx,ry,dx,dy)=>p.controls.push({x,y,rx,ry,dx,dy});
  const cycle=2*Math.PI*time/info.gait,wave=Math.sin(cycle),alt=Math.cos(cycle);
  const breathe=Math.sin(2*Math.PI*time/1800);
  const floats=index===0||index===2||index===3;
  if(state==='idle'){
    if(floats)p.y-=3.5*breathe;
    else p.sy=1+.014*breathe;
    if(index===0)move(.48,.74,.38,.32,.012*breathe,.022*breathe);
    if(index===1){move(.16,.65,.30,.38,.014*breathe,-.018*breathe);move(.80,.75,.32,.30,-.012*breathe,.018*breathe);}
    if(index===2){p.angle=.025*breathe;move(.48,.48,.30,.30,0,-.009*breathe);}
    if(index===3){move(.49,.30,.55,.40,.035*breathe,-.02*breathe);move(.43,.75,.47,.33,-.045*breathe,0);}
    if(index===4){move(.18,.50,.26,.40,.015*breathe,-.012*breathe);move(.85,.66,.27,.38,-.01*breathe,.015*breathe);}
    if(index===5){move(.15,.38,.35,.38,-.018*breathe,-.018*breathe);move(.83,.34,.33,.35,.018*breathe,.012*breathe);}
    return p;
  }
  if(state==='move'){
    p.y-=floats?4*wave:2.5*Math.abs(wave);
    p.angle=(floats?.035:.025)*wave;
    if(index===0){move(.52,.72,.42,.36,.025*wave,.018*alt);p.y-=3*alt;}
    if(index===1){
      move(.08,.84,.26,.31,.075*wave,-.065*Math.max(0,alt));
      move(.30,.86,.25,.31,-.055*wave,-.045*Math.max(0,-alt));
      move(.74,.86,.27,.30,.065*wave,-.065*Math.max(0,-alt));
      move(.96,.72,.22,.32,-.055*wave,-.035*Math.max(0,alt));
      move(.60,.13,.4,.33,.024*wave,-.018*alt);
    }
    if(index===2){p.angle=.12*wave;move(.50,.48,.4,.4,.012*alt,.016*wave);}
    if(index===3){
      move(.47,.24,.55,.46,.08*wave,-.023*alt);
      move(.38,.58,.46,.35,-.065*wave,.022*alt);
      move(.35,.88,.50,.23,.042*wave,0);
    }
    if(index===4){
      move(.35,.94,.25,.30,.064*wave,-.054*Math.max(0,alt));
      move(.65,.93,.25,.32,-.061*wave,-.055*Math.max(0,-alt));
      move(.12,.63,.28,.43,-.048*wave,.025*alt);
      move(.84,.62,.31,.40,.045*wave,-.023*alt);
    }
    if(index===5){
      move(.08,.88,.23,.31,.050*wave,-.045*Math.max(0,alt));
      move(.33,.83,.23,.31,-.050*wave,-.045*Math.max(0,-alt));
      move(.86,.91,.27,.32,-.053*wave,-.046*Math.max(0,alt));
      move(.63,.80,.22,.31,.046*wave,-.04*Math.max(0,-alt));
      move(.14,.30,.36,.35,-.033*wave,.028*alt);
      move(.83,.27,.36,.36,.032*wave,-.027*alt);
    }
    return p;
  }
  if(state==='attack'){
    const {prep,a,next,b,settle}=beats(spec,index,time);
    // Every contact is an explicit beat; no follow-through tracks the player.
    if(index===0){
      p.x=12*prep-92*settle;p.y-=14*a;p.angle=.13*prep-.14*a;
      p.sx=1+.065*a;p.sy=1-.058*prep;
      move(.44,.32,.36,.30,.025*prep,-.075*prep);
      move(.48,.80,.41,.29,.045*prep,.115*prep);
      move(.35,.73,.41,.29,-.035*a,-.038*a);
    }
    if(index===1){
      p.x=6*prep-24*settle;p.angle=.055*prep-.045*a;
      move(.10,.61,.31,.39,.065*prep,-.13*prep);
      move(.07,.88,.29,.30,-.10*a,.025*a);
      move(.75,.63,.30,.35,-.035*prep,-.145*prep);
      move(.75,.91,.30,.30,-.10*a,-.035*a);
      move(.43,.72,.40,.34,-.038*a,.015*a);
    }
    if(index===2){
      p.x=7*prep-9*a;p.angle=.055*prep-.06*a;p.sx=1+.045*a;p.sy=1+.045*a;
      move(.52,.47,.40,.40,-.012*a,.012*prep);
    }
    if(index===3){
      p.x=5*prep-18*a+13*b;
      move(.48,.23,.55,.42,.09*prep-.115*a-.055*next+.105*b,-.035*prep);
      move(.42,.60,.55,.39,-.065*prep+.075*a+.05*next-.095*b,.02*a);
      move(.10,.39,.28,.30,-.08*a+.04*b,-.035*prep);
      move(.86,.52,.30,.35,.045*a-.085*b,-.02*next);
    }
    if(index===4){
      p.x=8*prep-25*settle;p.angle=.025*prep-.055*a;
      // The guard arm raises early and the jade blade follows the strike.
      move(.81,.47,.30,.38,-.045*prep,-.13*prep);
      move(.82,.77,.29,.39,-.065*prep,-.145*prep);
      move(.12,.50,.28,.39,.075*prep,-.11*prep);
      move(.07,.90,.27,.35,-.11*a,-.055*a-.06*prep);
      move(.49,.27,.36,.32,.014*prep,.025*a);
    }
    if(index===5){
      p.x=8*prep-27*settle-10*b;p.y-=5*prep+5*b;p.angle=.035*prep-.045*a+.03*b;
      move(.15,.31,.34,.35,.08*prep,-.12*prep);
      move(.05,.47,.30,.31,-.12*a,.065*a);
      move(.84,.28,.32,.35,-.045*prep+.07*next,-.10*prep-.10*next);
      move(.96,.45,.28,.31,-.115*b,.07*b);
      move(.49,.44,.38,.40,-.012*a,.035*b);
    }
    return p;
  }
  if(state==='hurt'||state==='break'){
    const hit=state==='hurt'?pulse(time,65,65,175):ramp(time,0,100)*(1-.22*ramp(time,125,duration(spec,index,state)));
    p.x=10*hit;p.angle=.08*hit;p.sy=1-.075*hit;
    if(floats)p.y+=9*hit;
    move(.50,.22,.55,.42,.04*hit,.065*hit);
    move(.14,.67,.35,.38,.025*hit,.045*hit);
    move(.82,.64,.34,.38,-.035*hit,.045*hit);
    return p;
  }
  const fall=ramp(time,0,570);
  p.angle=.24*fall;p.sy=1-.43*fall;p.sx=1+.08*fall;
  p.y+=info.lift*fall;p.x=9*fall;p.alpha=1-ramp(time,520,900);
  move(.48,.23,.65,.46,.055*fall,.12*fall);
  return p;
}

export function vertex(u,v,p){
  let x=u,y=v;
  for(const c of p.controls){
    const d=((u-c.x)/c.rx)**2+((v-c.y)/c.ry)**2;
    const w=Math.exp(-2.4*d);
    x+=c.dx*w;y+=c.dy*w;
  }
  return [x,y];
}

/** Detached fragments retain their shape. Each orbits its actual center. */
export function fragmentPose(spec,index,state,t,u,v){
  const wave=Math.sin(2*Math.PI*t/1800+u*5+v*3);
  const center=index===2?[.53,.49]:[.48,.49];
  const dx=u-center[0],dy=v-center[1];
  let angle=.045*wave,radial=.04*wave;
  if(state==='move'){angle=.1*Math.sin(2*Math.PI*t/MOTION[index].gait);radial=.035*wave;}
  if(state==='attack'){
    const {prep,a,next,b}=beats(spec,index,t);
    angle=(index===2?.21:.12)*prep-.08*a+.10*next-.14*b;
    radial=-.30*prep+.11*a-.10*next+.12*b;
  }
  if(state==='hurt'||state==='break'){const k=ramp(t,0,90);angle=.13*k;radial=.10*k;}
  if(state==='defeat'){const k=ramp(t,0,570);angle=.25*k;radial=.50*k;}
  const co=Math.cos(angle),si=Math.sin(angle);
  return {x:(dx*co-dy*si)*(1+radial)-dx,y:(dx*si+dy*co)*(1+radial)-dy,angle};
}
