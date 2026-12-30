
// Ground anchors are recorded in world coordinates. The two diagonal pairs
// alternate stance and swing, each step advances by distance, not frame count.
let footprints;
function stridePose(b,t){
 const unit=125*kit.heightPctOfWarrior/100/1214;
 const weight=1-s(t-b.stepAt,30,225);
 const period=96,cycle=b.stride/period;
 if(!weight||!footprints||footprints.last>t){
  footprints={pairs:[],last:t};
  if(!weight)return;
 }
 footprints.last=t;
 const feet=[];
 for(let n=0;n<2;n++){
  const phase=(cycle+n*.5)%1;
  let f=footprints.pairs[n];
  if(!f)f=footprints.pairs[n]={x:b.x,y:b.y};
  const lift=phase<.45;
  if(lift&&!f.up){
   f.start={x:f.x,y:f.y};
   f.land={x:b.x+b.dx*period*(.45-phase+.275),y:b.y+b.dy*period*(.45-phase+.275)};
   f.begin=phase;
  }
  if(lift){
   const u=s(phase,f.begin,.45);
   f.x=f.start.x+(f.land.x-f.start.x)*u;
   f.y=f.start.y+(f.land.y-f.start.y)*u;
  }else if(f.up){
   Object.assign(f,f.land);f.down=t;
  }
  f.up=lift;
  const h=lift?sin(PI*phase/.45)*34:0;
  feet.push({x:(f.x-b.x)*weight/unit,y:(f.y-b.y-h)*weight/unit});
  for(const k of [-1,1]){
   const near=(k>0)===(n===0),x=b.x+unit*(8+k*(near?490:300))+feet[n].x*unit;
   const y=f.y-unit*(near?0:45);
   oval(x,y,16-h*.22,4,'#1c120e55');
   const age=(t-f.down)/220;
   if(age>=0&&age<1&&!calm)alpha((1-age)*weight,()=>{
    circle(x,y,7+age*22,'#ffdf94aa',2,3+age*6);
    for(let j=0;j<3;j++)maple(x+(j-1)*age*29,y-15*sin(age*PI),4,age*T+j,palette[j]);
   });
  }
 }
 return {feet,roll:sin(cycle*T)*weight,bob:cos((cycle-.45)*T*2)*weight,lean:b.dx*weight};
}

// Bake the diffuse ground light once per footprint. All distances here are
// world units, including the obstacle-clipped end of the dash.
let glowTile;
function footprint(i,length){
 const m=moves[i],key=i===3?i+':'+length:i;
 if(glowTile?.key===key)return glowTile;
 const tile=document.createElement('canvas');
 const left=i===3?-length-40:i===2?-600:-420,top=i===3?-120:-420;
 tile.width=i===3?length+80:i===2?700:840;
 tile.height=i===3?240:840;
 const g=tile.getContext('2d');
 g.translate(-left,-top);g.lineJoin='round';g.lineCap='round';
 let shape=areas[i];
 if(i===2||i===3){
  shape=new Path2D();
  if(i===3)shape.roundRect(-length,-m.width/2,length,m.width,Math.min(26,length/2));
  else for(const deg of m.anglesDeg){
   const band=new Path2D();
   band.roundRect(-m.length/2,-m.width/2,m.length,m.width,22);
   shape.addPath(band,new DOMMatrix().translate(-m.centerDistance,0).rotate(deg));
  }
 }
 // Soften the boundary without darkening the terrain inside.
 const halo=(blur,width,color)=>{
  g.filter='blur('+blur+'px)';g.strokeStyle=color;g.lineWidth=width;g.stroke(shape);
 };
 g.filter='blur(6px)';g.fillStyle='#ff99432d';g.fill(shape);
 halo(10,17,'#fc742842');halo(4,7,'#ffb45888');halo(1.35,2.6,'#fff0bcca');
 g.filter='none';
 return glowTile={key,tile,left,top};
}
function traceV3(i,age,d,cast){
 const m=moves[i],u=clamp(age*1000/m.windupMs);
 const tail=i===3?m.dashMs/1000:0;
 if(d>tail+.21)return;
 const {tile,left,top}=footprint(i,cast.length);
 const opacity=(.7+.3*u)*(1-s(d,tail,tail+.21));
 alpha(opacity,()=>c.drawImage(tile,left,top));
 if(i===3){
  const len=cast.length;
  const charge=len*u,front=-(cast.traveled||0);
  alpha(opacity,()=>scope(()=>{
   c.lineCap='round';c.lineJoin='round';
   const start=-charge;
   if(front-start>1){
    const glow=grad(start,0,front,0,'#fff2acba','#ffc04f61','#ff983c12');
    for(const [width,a] of [[49,.16],[23,.26],[6,.66]]){
     alpha(a,()=>line(front,0,start,0,glow,width));
    }
   }
   // The end marker stays visible from frame one. The charge fills to it.
   flare(-len,0,42,'#ffb331',.25+.28*u);
   circle(-len,0,16-5*u,'#ffefbcbb',2);
   for(let x=38;x<len-18;x+=55){
    const bright=x<=charge&&x>=-front;
    const path=new Path2D();
    path.moveTo(-x+8,-10);path.quadraticCurveTo(-x-12,0,-x+8,10);
    stroke(path,bright?'#ffedafcf':'#ffce8766',bright?4:3);
   }
   if(d<0){
    flare(start,0,40,'#ffcb62',.6);
    const tip=new Path2D();
    tip.moveTo(start+13,-14);tip.quadraticCurveTo(start-10,0,start+13,14);
    stroke(tip,'#fff5cce0',4);
   }
  }));
 }
 if(i===7&&d<0)scope(()=>{
  c.shadowBlur=8;c.shadowColor='#5effdf';c.lineCap='round';
  circle(0,0,m.innerRadius-9,'#9effe2b8',3);
  for(const k of [1,-1]){
   const r=m.innerRadius+(m.outerRadius-m.innerRadius)*u;
   line(k*m.innerRadius,0,k*r,0,'#ffdf9488',3);gem(k*r,0,8,'#fff9d9');
  }
 });
}
function chargeAura(cast,b,age,d){
 if(d>=0||!fx)return;
 const u=clamp(age*1000/moves[3].windupMs);
 const pull=s(u,0,.8);
 scope(()=>{
  c.translate(b.x,b.y-145);
  flare(0,0,82+58*u,'#ffa52e',.16+.4*pull);
  if(calm)return;
  for(let j=0;j<22;j++){
   const progress=(age*1.65+rnd(j))%1;
   const a=j*2.4+u*.55,dist=18+190*(1-progress)**2;
   alpha(pull*sin(progress*PI),()=>{
    const x=cos(a)*dist,y=sin(a)*dist*.7;
    line(x,y,x*1.28,y*1.28,'#ffdf9090',3);
    maple(x,y,4+rnd(j+31)*7,a+age*3,palette[j%5]);
   });
  }
 });
}
function rushImpact(cast,d){
 const seconds=moves[3].dashMs/1000,len=cast.length;
 const x=-(cast.traveled||0);
 alpha(1-s(d,seconds,seconds+.36),()=>scope(()=>{
  c.lineCap='round';
  const tail=min(0,x+245);
  const beam=grad(x,0,tail+1,0,'#fff2bcdb','#ffad4399','#ff781000');
  for(let j=-2;j<=2;j++){
   const y=j*25;
   line(x,y,tail,y,beam,j?5:12);
   if(!calm)flare(x,y,38,'#ffac31',.32);
  }
 }));
 if(cast.traveled===len){
  ring(-len,0,d-seconds,124,'#ffca62');debris(-len,0,d-seconds,127,28);
 }
}
function slashLight(m,d){
 const u=out(d/.16);
 alpha(1-s(d,.08,.5),()=>scope(()=>{
  c.translate(-m.centerDistance,0);c.lineCap='round';
  for(const a of m.anglesDeg)scope(()=>{
   c.rotate(a*PI/180);
   const x=-m.length/2,end=x+m.length*u;
   const beam=grad(x,0,end+1,0,'#ff8e3910','#ffac5dcb','#fff6ddd9','#ffad489b','#ff973216');
   for(const [width,a] of [[m.width*.74,.18],[34,.44],[11,.9],[4,1]])alpha(a,()=>line(x,0,end,0,beam,width));
  });
 }));
}
function impactV3(i,t,d){
 const m=moves[i];
 if(!m)return contact(i,t,d,0);
 if(i===5){
  scope(()=>{c.translate(-230,60);c.scale(m.radius/96,m.radius/96);c.translate(230,-60);contact(i,t,d,0)});
  return;
 }
 if(d<0||d>1.4)return;
 if(i===3)return rushImpact(state.cast,d);

 if(i===1){
  const a=m.angleDeg*PI/360;
  alpha(1-s(d,.09,.4),()=>{
   const end=PI-a+2*a*out(d/.13);
   for(const r of [m.reach,m.reach-38])softArc(0,0,r,PI-a,end,r===m.reach?32:9);
  });
  debris(-m.reach*.75,0,d,95,22);
 }else if(i===2){
  slashLight(m,d);
  debris(-m.centerDistance,0,d,170,28);flare(-m.centerDistance,0,111,'#ff9d2d',.68*(1-s(d,0,.45)));
 }else if(i===7){
  const spread=m.sectorDeg*PI/360;
  alpha(1-s(d,.12,.86),()=>{
   for(const a of [0,PI]){
    for(let j=0;j<27;j++){
     const angle=a+spread*(j/14-1),r=m.innerRadius+10+rnd(j+17)*(m.outerRadius-m.innerRadius-20);
     const x=r*cos(angle),y=r*sin(angle),height=(90+165*rnd(j+103))*out(d/.19);
     const beam=grad(x,y,x,y-height-1,'#fff9b4','#ff9725aa','#fb2f0700');
     path('M'+(x-13)+' '+y+'l13 '+(-height)+'l13 '+height+'Z',beam,null,0);
     flare(x,y,44,'#ff790c',.45);gem(x,y-height*.72,7,'#fff9c8');
    }
    softArc(0,0,m.outerRadius,a-spread,a+spread,23);
    softArc(0,0,m.innerRadius+12,a-spread,a+spread,12);
   }
   ring(0,0,d,m.outerRadius+75,'#ffdb68');flare(0,-150,171,'#ff9e26',.46);
  });
  for(const k of [-1,1])debris(k*227,0,d,211,40);
 }
}

// Shared combat painters are driven only by confirmed damage, never by
// button presses or by overlap with a client-side warning.
let painters;
function recoil(p,now){
 const e=state.events.findLast(e=>e.kind==='hurt'&&e.target===p.id);
 if(!e||now-e.t>=205)return;
 const age=now-e.t,bend=sin(PI*age/205),dx=cos(e.angle);
 const nudge=bend*(calm?2:p.walk?5:10);
 c.translate(dx*nudge,sin(e.angle)*nudge);c.rotate(dx*bend*(calm?.045:.145));
 if(!calm)c.filter=age<38?'brightness(1.56)':'sepia('+(.48*bend)+') saturate(1.6) hue-rotate(329deg)';
}
function queenRecoil(now){
 const e=state.events.findLast(e=>e.kind==='crit'||e.kind==='hit');
 if(!e||now-e.t>=158)return {x:0,y:0};
 const u=(now-e.t)/158;
 const kick=(calm?1:e.from?2:e.kind==='crit'?10:6)*sin(u*PI)*(1-u);
 return {x:kick*cos(e.angle),y:kick*sin(e.angle)};
}
function drawHits(now){
 for(const e of state.events){
  const age=(now-e.t)/1000;
  if(age<0)continue;
  if(e.kind==='hurt'&&age<.78){
   scope(()=>{
    c.translate(e.x,e.y);
    if(e.target)c.scale(.74,.74);
    painters.paintWarriorHurt(c,{time:0,angle:e.angle,amount:e.amount,x:0,y:-64,
     contactX:-cos(e.angle)*10,contactY:-60-sin(e.angle)*9},age,art['blunt-hit'],calm);
   });
  }else if((e.kind==='hit'||e.kind==='crit')&&age<.34){
   scope(()=>{
    c.translate(e.x-62*cos(e.angle),e.y-130-42*sin(e.angle));
    const k=e.from ? .72 : e.broke ? 1.55 : 1.24;
    c.scale(k,k);
    if(!calm&&!e.from)flare(0,0,e.kind==='crit'?69:48,'#ffd077',.62*(1-s(age,.03,.19)));
    painters.paintSparks(c,[{type:'hit',kind:e.sweep?'sweep':'basic',time:0,
     angle:e.angle,critical:e.kind==='crit',exposed:e.exposed,broke:false,x:0,y:29}],
     age,calm||!!e.from,{hitFx:art['hit-spark']});
   });
  }
 }
}

function softArc(x,y,r,start,end,width){
 const curve=new Path2D();
 curve.arc(x,y,r-width*.5,start,end);
 scope(()=>{
  c.lineCap='round';c.shadowColor='#ff9b30aa';c.shadowBlur=9;
  stroke(curve,'#ff92274d',width*1.24);stroke(curve,'#ffae4f88',width*.72);
  stroke(curve,'#fff3b5cd',max(2,width*.23));
 });
}
