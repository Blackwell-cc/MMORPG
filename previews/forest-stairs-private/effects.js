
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
function traceV2(i,age,d,edgeOnly){
 const m=moves[i],p=areas[i],u=clamp(age*1000/m.windupMs);
 if(d>=0)return;
 if(edgeOnly){
  stroke(p,'#fff5bba6',1.65);
  return;
 }
 // One translucent wash. Bright moving dashes progress toward contact.
 alpha(.12+.10*u,()=>{c.fillStyle='#ffa25a';c.fill(p)});
 stroke(p,'#cb5526bb',5);stroke(p,'#ffe7a9',2.4);
 scope(()=>{
  c.setLineDash([10+u*22,12-8*u]);c.lineDashOffset=-age*48;
  stroke(p,'#fffde8',2.6);
 });
 if(i===7){
  circle(0,0,m.innerRadius-7,'#83ffec',3);
  for(const k of [1,-1]){
   const r=m.innerRadius+(m.outerRadius-m.innerRadius)*u;
   line(k*m.innerRadius,0,k*r,0,'#ffdf94',3);gem(k*r,0,9,'#fff9d9');
  }
 }
}
function impactV2(i,t,d){
 const m=moves[i];
 if(!m)return contact(i,t,d,0);
 if(i===5){
  scope(()=>{c.translate(-230,60);c.scale(m.radius/96,m.radius/96);c.translate(230,-60);contact(i,t,d,0)});
  return;
 }
 if(d<0||d>1.4)return;
 if(i===3){
  const v=clamp(d*1000/m.dashMs),x=-m.reach*v;
  alpha(1-s(d,.52,.93),()=>{
   for(let j=-2;j<=2;j++)line(x,j*26,min(0,x+252),j*26, j?'#ffd977b0':'#fff8df',j?4:8);
   flare(x,0,76,'#ff9916',.44);
  });
  ring(-m.reach,0,d-m.dashMs/1000,124,'#ffca62');debris(-m.reach,0,d-m.dashMs/1000,127,28);
  return;
 }
 alpha(.42*(1-s(d,.02,.2)),()=>{c.fillStyle='#ffbc55';c.fill(areas[i])});
 if(i===1){
  const a=m.angleDeg*PI/360;
  alpha(1-s(d,.09,.4),()=>{
   const end=PI-a+2*a*out(d/.13);
   for(const r of [m.reach,m.reach-38])arc(0,0,r,PI-a,end,r===m.reach?32:9);
  });
  debris(-m.reach*.75,0,d,95,22);
 }else if(i===2){
  for(const deg of m.anglesDeg)stripe(-m.centerDistance,0,m.length,PI+deg*PI/180,d);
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
    arc(0,0,m.outerRadius,a-spread,a+spread,23);
    arc(0,0,m.innerRadius+12,a-spread,a+spread,12);
   }
   ring(0,0,d,m.outerRadius+75,'#ffdb68');flare(0,-150,171,'#ff9e26',.46);
  });
  for(const k of [-1,1])debris(k*227,0,d,211,40);
 }
}
