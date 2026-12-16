// Hollowwood. Authored trail centre lines in world pixels. All placement is deterministic.
export const width=7680,height=4320;
export const roads=[
 [[7400,2160],[6750,2160],[5980,2180],[5270,2280],[4660,2150],[3860,2160],[3310,2100],[2780,2320],[2060,2440],[1370,2390]],
 [[3860,2160],[3500,2660],[3380,2980],[3550,3470],[3520,3830],[3520,4210]],
 [[1370,2390],[850,2130],[590,1710],[820,1170],[1210,1040],[1720,995],[2230,650],[2680,580],[3210,890],[3620,1210],[3780,1630],[3860,2160]],
 [[1370,2390],[840,2710],[530,3230],[860,3600],[1680,3710],[2140,3520],[2770,3230],[3180,3260],[3550,3470]],
 [[3860,2160],[4430,1830],[4760,1520],[4560,990],[4920,540],[5610,420],[6240,490],[6610,760],[6600,1280],[6270,1680],[5690,1880],[5270,2280]]
];
export function curve(pts){
 const line=[];
 for(let i=0;i<pts.length-1;i++){
  const a=pts[Math.max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[Math.min(pts.length-1,i+2)];
  const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/14);
  for(let j=0;j<n;j++){
   const t=j/n;
   line.push(b.map((v,k)=>v+.5*t*((c[k]-a[k])+t*((2*a[k]-5*v+4*c[k]-d[k])+t*(3*(v-c[k])+d[k]-a[k])))));
  }
 }
 return [...line,pts.at(-1)];
}
export const paths=roads.map(curve);
export const links=[
 {id:"meadow-hollow",label:"ทุ่งใบอ่อน",x:7400,y:2160,radius:56,arrive:{x:7170,y:2160},to:"meadow-01"},
 {id:"moss-pass",label:"บันไดป่า",x:3520,y:3850,radius:56,arrive:{x:3520,y:3630},to:null}
];
export const landmarks=[
 ["fork","ลานกลางป่า",3860,2160],["rings","ตอไม้ยักษ์",2510,2020],
 ["pool","บ่อน้ำตก",1600,960],["caps","ดงเห็ดแดง",1280,3470],["white","ดงเบิร์ช",5380,1190]
].map(([id,name,x,y])=>({id,name,x,y}));
const rect=(dx,dy,w,h)=>({shape:"rect",dx,dy,w,h});
const round=(dx,dy,r)=>({shape:"circle",dx,dy,r});
export function layout(base){
 const sprites={},props=[],defs={};
 function add(id,label,s,colliders=s.colliders??[]){
  const {cell,anchor,worldWidth,worldHeight,shadow,layer,file}=s;
  sprites[id]={id,file,cell,anchor,worldWidth,worldHeight,shadow,layer};
  defs[id]={id,label,colliders,height:worldHeight};
 }
 for(const id of ["oak","spruce","elm","birch","copper","cliff","rock","bush","fern","daisy","iris","log","stump"]){
  const s=base.sprites[id]; add(id,id,{...s,file:"../v64/"+s.file});
 }
 function local(id,label,size,y,colliders,layer="depth"){
  add(id,label,{cell:[627,627],anchor:[313,y],worldWidth:size,worldHeight:size,
   layer,file:id+".webp",shadow:layer==="depth"?[size*.4,size*.075]:null},colliders);
 }
 local("rings","ตอไม้ยักษ์",825,488,[rect(0,-148,475,244),round(-245,-89,71),round(245,-89,71)]);
 local("pool","บ่อน้ำตก",888,520,[rect(0,-211,653,373),rect(0,-76,463,198),round(-324,-158,83),round(324,-162,86)]);
 local("caps","ดงเห็ดแดง",665,443,[rect(0,-88,510,138),round(-221,-118,65)]);
 local("pass","ช่องหินมอส",891,510,[rect(-276,-140,284,427),rect(276,-140,284,427)],"deck");
 add("hollow","โพรงไม้คู่",{cell:[887,887],anchor:[624,765],worldWidth:619,worldHeight:619,
  layer:"depth",file:"../v64/gates/west.webp",shadow:[251,49]},[rect(-133,-94,176,166),rect(25,-130,195,87)]);
 function put(id,x,y,flip=false){props.push({id,x:Math.round(x),y:Math.round(y),...(flip?{flip}:{} )})}
 put("hollow",7440,2087,true);put("pass",3520,4180);put("rings",2500,1910);put("pool",1550,802);put("caps",1250,3350);
 // Continuous woodland banks; no gaps through the north and west edges.
 function bank(id,w,h,x,y){
  const s=base.sprites.fern;
  add(id,"แนวป่า",{...s,file:"../v64/fern.png"},[rect(0,0,w,h)]);
  put(id,x,y);
 }
 bank("rimN",width,316,width/2,158);bank("rimW",366,height,183,height/2);
 bank("rimSW",3310,324,1655,4158);bank("rimSE",3940,324,5710,4158);
 bank("rimNE",316,1820,7522,910);bank("rimE",162,720,7599,2180);bank("rimSE2",354,1810,7503,3415);
 bank("sill",470,136,3520,4252);
 let seed=10103;
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const big=["oak","elm","spruce","oak","spruce","cliff","oak","elm"];
 const accents=["fern","daisy","bush","daisy","iris","rock","iris","daisy"];
 const keep=[[7440,2000,495],[3510,4130,535],[2500,1690,465],[1570,705,512],[1230,3180,347],[3860,2160,375],[5410,1190,210]];
 function far(x,y,pad){
  if(keep.some(([u,v,r])=>Math.hypot(x-u,y-v)<r+pad*.35))return false;
  return paths.every(line=>line.every(([u,v])=>(x-u)**2+(y-v)**2>pad**2));
 }
 const place=(id,x,y,pad=205)=>{if(far(x,y,pad))put(id,x,y,rnd()<.5)};
 for(let layer=0;layer<3;layer++){
  for(let x=0;x<=width+100;x+=108+rnd()*76){
   place(pick(big),x,57+layer*139+rnd()*105,143);
   place(pick(big),x,height+146-layer*111-rnd()*92,138);
  }
  for(let y=190;y<=height+180;y+=124+rnd()*58){
   place(pick(big),layer*141+rnd()*94,y,163);
   place(pick(big),width-42-layer*130-rnd()*118,y,153);
  }
 }
 const groves=[[1220,1550],[1670,1970],[2090,1230],[3250,1630],[2830,1030],[4020,765],[4150,1480],[5240,885],[5680,1030],[6070,1250],[5840,1560],[6830,1820],[2680,410],[1400,1440],[2850,2600],[6130,3660],[3220,3900],[6970,4100],[5590,4130],[6700,3630],[6470,2490],[3940,890],[4580,3170],[4710,850],[394,1150],[530,2080],[7310,3270],[4790,2810],[5490,3280],[6490,3540],[4310,3490],[2240,2920],[1740,2650],[2890,3090],[3820,3820],[6770,2850]];
 for(const [x,y] of groves){
  let count=0;
  for(let i=0;i<40 && count<6;i++){
   const u=x+670*(rnd()-.5),v=y+546*(rnd()-.5);
   if(!far(u,v,218)||props.some(p=>Math.hypot(p.x-u,p.y-v)<170))continue;
   put(x>5000&&x<6200&&y<1700?"birch":pick([...big,"birch","rock"]),u,v,rnd()<.5);count++;
  }
 }
 place("copper",4280,1690);place("copper",5360,2910);
 for(let i=0;i<594;i++){
  const x=width*rnd(),y=height*rnd();if(!far(x,y,120))continue;
  const id=pick(accents);put(id,x,y,rnd()<.5);
  if(i%4===0)place("daisy",x+65,y+23,113);
 }
 return {map:{id:"hollowwood-01",width,height,spawn:{x:3860,y:2160,clearRadius:175},defs,props,landmarks,links,paintedInGround:false},sprites};
}
