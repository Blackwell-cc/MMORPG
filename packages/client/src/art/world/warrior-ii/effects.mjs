import {axeMount,swordPitch} from "./rig.mjs";
import {strike} from "./strike.mjs";

// Fixed art-frame cues. Reconstruct every frame from the pose, including on
// rewind. Nothing here dispatches damage or extends the approved hit stops.
const cues=[
 [[10,15,20,true],[30,37,43,false],[77,84,92,true],[77,84,92,false]],
 [[21,29,37,false],[62,68,76,false],[110,120,131,false]]
];
const palettes=[
 {rim:"#ff3426",edge:"#ff8524",core:"#ffe492",hot:"#fffbe2",stone:"#b0522b"},
 {rim:"#2478ff",edge:"#55dcff",core:"#ffcb52",hot:"#fffde4",stone:"#54789a"}
];
const clamp=x=>Math.min(1,Math.max(0,x)),rad=Math.PI/180;
function rand(seed){
 let n=seed;
 return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296};
}
function line(c,pts,col,w,alpha=1){
 if(alpha<=0||w<=0||pts.length<2)return;
 c.save();c.globalAlpha*=alpha;c.strokeStyle=col;c.lineWidth=w;
 c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);
 c.stroke();c.restore();
}
function fill(c,pts,col,a=1){
 if(a<=0)return;
 c.save();c.globalAlpha*=a;c.fillStyle=col;
 c.beginPath();for(const p of pts)c.lineTo(p.x,p.y);
 c.closePath();c.fill();c.restore();
}
function glow(c,x,y,w,h,color,a){
 if(a<=0||w<=0||h<=0)return;
 c.save();c.translate(x,y);c.scale(w,h);c.globalAlpha*=a;
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(.32,color+"99");g.addColorStop(1,color+"00");
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function shard(c,x,y,a,length,width,col,alpha){
 const dx=Math.cos(a),dy=Math.sin(a);
 fill(c,[{x:x-dx*length*.18,y:y-dy*length*.18},{x:x-dy*width,y:y+dx*width},
   {x:x+length*dx,y:y+length*dy},{x:x+dy*width,y:y-dx*width}],col,alpha);
}
function mount(id,f,far){
 const r=strike(id,f),b=far?r.left:r.right;
 const axe=id===1?axeMount(id,b,far,r.attack):null;
 const a=rad*(axe?axe.angle:swordPitch(id,b,r.attack)),co=Math.cos(a),si=Math.sin(a);
 const point=(x,y)=>{
   if(axe){x=axe.width*(axe.offset+x*axe.size);y*=axe.size}
   return {x:b.hand.x+co*x-si*y,y:b.hand.y+si*x+co*y};
 };
 // Project the working edge in grip space. Sword coordinates are measured
 // after the 45 degree atlas correction in swordSection.
 return {tip:axe?point(170,55):point(220,1),edge:axe?
   [point(170,55),point(155,76),point(132,92),point(110,96),point(86,92),point(60,79)]:
   [point(61,20),point(162,19),point(220,1),point(162,-17),point(61,-17)]};
}
const cache=new Map();
function sample(id,frame,far){
 const key=(id*2+Number(far))*2048+frame;
 if(!cache.has(key))cache.set(key,mount(id,frame/8,far));
 return cache.get(key);
}
// The trail tip is sampled at 1/8 frame through the high angular velocities
// of the two chops. Thickness grows from the tail to the cutting edge.
function ribbon(c,id,f,start,hit,end,far,p,heavy){
 const age=f-hit,up=id===2&&hit===68;
 const endFrame=Math.floor(Math.min(f,end)*8);
 const duration=hit-start;
 const strength=clamp((f-start)*.75)*clamp(1-Math.max(0,age-1)/(heavy?12:9));
 if(!strength)return;
 const pts=[];
 // Trim the low-speed dwell rather than drawing a knot at the freeze.
 for(let n=start*8;n<=endFrame;n++){
   const v=sample(id,n,far).tip,q=pts.at(-1);
   if(!q||Math.hypot(q.x-v.x,q.y-v.y)>3)pts.push(v);
 }
 if(pts.length<2)return;
 const from=Math.floor(pts.length*clamp((age-1)/(heavy?15:11)));
 const path=pts.slice(from);
 const span=path.length-1;
 if(span<1)return;
 const verts=path.map((v,i)=>{
   const u=i/span;
   const x=v.x-32,y=v.y+192,d=Math.hypot(x,y)||1;
   return {x:v.x,y:v.y,nx:x/d,ny:y/d,t:Math.sin(u*2.14)**.88};
 });
 function strip(d1,d2,col,a,cut=0,limit=1){
   const part=verts.slice(Math.floor(cut*span),Math.ceil(limit*span)+1);
   const at=(v,d)=>({x:v.x+d*v.t*v.nx,y:v.y+d*v.t*v.ny});
   fill(c,[...part.map(v=>at(v,d1)),...part.reverse().map(v=>at(v,d2))],col,a*strength);
 }
 const width=(heavy?76:up?43:51)*clamp((f-start)/duration*1.75);
 strip(-width*1.5,17,p.rim,.16);
 strip(-width,12,p.rim,.61);
 strip(-width*.72,7,p.edge,.8,.04);
 strip(-width*.41,4,p.core,.93,.07);
 strip(-width*.18,2,p.hot,1,.1);
 strip(15,19,p.hot,.86,.22,.88);
 strip(-width*1.13,-width*1.04,p.core,.86,.34,.93);
 strip(-width*.83,-width*.78,p.hot,.65,.16,.72);
 const lead=path.at(-1);
 glow(c,lead.x,lead.y,heavy?84:58,heavy?84:58,p.edge,strength*.68);
 const r=rand(hit*711+Number(far));
 for(let k=0;k<(heavy?28:14);k++){
   const u=r(),v=verts[Math.floor(u*span)],d=(r()-.62)*width*2.4;
   const x=v.x+v.nx*d,y=v.y+v.ny*d;
   shard(c,x,y,Math.atan2(v.ny,v.nx)+(up?-1:1)*Math.PI/2,6+r()*24,1+r()*2,k%2?p.core:p.hot,strength*u);
 }
}
function edgeLight(c,edge,p,strength){
 line(c,edge,p.rim,16,.34*strength);
 line(c,edge,p.edge,9,.71*strength);
 line(c,edge,p.hot,3.4,strength);
}
function burst(c,at,dt,p,big,seed,up){
 const r=rand(seed),power=big?1.4:1,fade=clamp(1-dt/(big?18:13)),flash=clamp(1-dt/(big?8:5));
 c.save();c.translate(at.x,at.y);
 glow(c,0,0,120*power,113*power,p.rim,.64*flash);
 glow(c,0,0,76*power,68*power,p.core,.98*flash);
 for(let k=0;k<10;k++){
   const a=k*Math.PI/5+.21;
   const l=(k%5===0?99:k%2?59:35)*power;
   shard(c,0,0,a,l*flash,9*power*flash,p.hot,flash);
 }
 for(let k=0;k<(big?32:18);k++){
   const a=(r()-.5)*4.4+(up?-.45:.18),v=(4+11*r())*power,
     d=(.8+dt*.92)*v,dx=Math.cos(a),dy=Math.sin(a);
   const x=d*dx,y=d*dy+dt*dt*.25;
   if(y+at.y>14)continue;
   const w=(1.2+r()*3)*fade,l=(6+24*r())*fade*power;
   shard(c,x,y,a,l,w*1.6,p.edge,fade);
   shard(c,x,y,a,l*.84,w*.7,k%3?p.hot:p.core,fade);
 }
 c.restore();
}

// Fissures branch in floor space, so the wound stays put during recovery.
function fracture(c,at,dt,p,twin,seed,reduced){
 const r=rand(seed),fade=clamp((40-dt)/17),heat=clamp((35-dt)/23);
 const grow=1-Math.pow(1-clamp((dt+1)/7),3);
 c.save();c.translate(at.x,0);
 glow(c,0,0,205*grow,37*grow,p.rim,.7*heat);
 // Fractured slabs show a bright bevel even after the hot core dies down.
 const rays=twin?6:8;
 for(let k=0;k<rays;k++){
   const a=k*2*Math.PI/rays;
   const pt=(b,d)=>({x:Math.cos(b)*d*grow,y:Math.sin(b)*d*.23*grow});
   const size=(twin?90:142)*(.7+r()*.4),b=a+4.9/rays;
   const slab=[pt(a,size*.23),pt(a,size*.9),pt((a+b)/2,size*1.19),pt(b,size*.84),pt(b,size*.3)];
   fill(c,slab,"#0e0c17",fade);
   c.save();c.translate(0,-7*heat);
   fill(c,slab,p.stone,fade*.71);
   line(c,slab.slice(1,4),p.core,2,heat*.81);
   c.restore();
 }
 for(let k=0;k<rays;k++){
   const a=(k+r()*.44)*Math.PI*2/rays;
   const size=(twin?119:164)*(1+r()*.52)*grow;
   const dx=Math.cos(a)*size,dy=Math.sin(a)*size*(twin?.24:.21);
   let last={x:0,y:0};
   for(let j=1;j<=6;j++){
     const t=j/6,w=(twin?11:15)*(1.15-t);
     const v={x:dx*t+(r()-.5)*size*.19,y:dy*t+(r()-.5)*size*.057};
     const path=[last,v];
     line(c,path,"#0b0812",w+4,fade);
     line(c,path,p.stone,w*.65,fade);
     line(c,path,p.edge,w,.94*heat);
     line(c,path,p.hot,w*.47,heat);
     if(j===3||j===5){
       const branch=[v,{x:v.x+dx*.11-1.4*dy,y:v.y+dy*.18+dx*.04},
         {x:v.x+dx*.33-1.3*dy,y:v.y+dy*.33+dx*.05}];
       line(c,branch,"#150f17",w*.68,fade);
       line(c,branch,p.core,w*.29,heat);
     }
     last=v;
   }
 }
 const flash=clamp(1-dt/14)*(reduced?.45:1);
 glow(c,0,-9,124,55,p.core,flash);
 for(let side of [-1,1]){
   shard(c,0,-4,side===1?0:Math.PI,(twin?136:221)*grow,6,p.hot,flash);
   for(let j=0;j<6;j++){
     const a=-Math.PI/2+side*r()*1.26,h=(j===0?153:34+r()*86)*flash;
     shard(c,0,-4,a,h,11,p.edge,flash*.81);
     shard(c,0,-4,a,h*.86,4,p.hot,flash);
   }
 }
 c.restore();
}
function rubble(c,x,dt,p,seed,twin,reduced){
 const r=rand(seed+101),fade=clamp(1-dt/29);
 for(let k=0;k<(reduced?4:twin?15:24);k++){
   const vx=(r()-.53)*16,vy=(5+r()*15)*(twin?.86:1);
   const y=dt*(.67*dt-vy),w=(4+11*r())*fade;
   const px=x+vx*(dt+2),a=r()*6+dt*vx*.05;
   if(y>=0)continue;
   c.save();c.translate(px,y);c.rotate(a);
   const stone=[{x:-w,y:-w*.6},{x:w*.25,y:-w},{x:w,y:w*.33},{x:0,y:w},{x:-w,y:w*.25}];
   fill(c,stone,"#19131f",fade);
   fill(c,stone.slice(0,3),p.stone,fade);
   line(c,stone.slice(0,2),p.core,1.9,fade);
   c.restore();
 }
}

// Repaint the decal at the original world position after movement interrupts recovery.
export function lingering(c,id,age,reduced){
 for(const [,hit,,far] of cues[id-1]){
   if(hit!==(id===1?84:120))continue;
   const at=sample(id,hit*8,far).tip,seed=hit*13+Number(far);
   fracture(c,at,age,palettes[id-1],id===1,seed,reduced);
   if(age<29)rubble(c,at.x,age,palettes[id-1],seed,id===1,reduced);
 }
}
// The simulator only controls presentation. Misses retain the blade trail.
export function effects(c,id,f,mode,reduced,front,stage=null,externalGround=false){
 const p=palettes[id-1];
 c.save();c.lineCap=c.lineJoin="round";
 for(const [start,hit,end,far] of cues[id-1]){
   const dt=f-hit,heavy=hit===(id===1?84:120),seed=hit*13+Number(far);
   if(stage!==null&&hit!==cues[id-1][stage][1])continue;
   if(f<=start||dt>(heavy?40:13))continue;
   const at=sample(id,hit*8,far).tip;
   const impact=dt>=0&&(mode==="hit"||mode[hit]===true);
   if(!front){
     if(impact&&heavy&&!externalGround)fracture(c,at,dt,p,id===1,seed,reduced);
     if(f<=end+5)ribbon(c,id,f,start,hit,end,far,p,heavy);
   }else{
     if(f<=end)edgeLight(c,mount(id,f,far).edge,p,clamp(f-start)*clamp((end-f)/3));
     if(impact){
       if(heavy&&dt<29&&!externalGround)rubble(c,at.x,dt,p,seed,id===1,reduced);
       if(dt<(heavy?18:13)){
         c.save();if(reduced)c.globalAlpha*=.42;
         burst(c,at,dt,p,heavy,seed,id===2&&hit===68);
         c.restore();
       }
     }
   }
 }
 c.restore();
}
export function recoil(c,id,f){
 const dt=f-(id===1?84:120);
 if(dt>=0&&dt<10){
   const force=Math.pow(1-dt/10,2);
   c.translate(4*Math.sin(2.1*dt)*force,7*Math.cos(dt*1.81)*force);
 }
}
