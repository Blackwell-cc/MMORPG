import {read} from '../six-fields/common.mjs';
import {root,width,height,id} from './roads.mjs';
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941),pt=(x,y)=>({x:X(x),y:Y(y)});
const rect=(dx,dy,w,h)=>({shape:'rect',dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)}),circle=(r,dx=0,dy=0)=>({shape:'circle',dx:X(dx),dy:Y(dy),r:X(r)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export const bossReserve={id:'jadecrag-boss-reserve',...pt(1280,647),radiusX:X(144),radiusY:Y(66),status:'reserved'};
export function plan(){
 const art=read(root+'props.json'),sprites={};let seed=32106;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
 const layout={id,width,height,spawn:{...pt(120,455),clearRadius:175},paintedInGround:false,links:[gate('bell-pines-west','หุบสนระฆังเก่า',35,455,120,455,'bell-pines-01'),gate('north-trail','ทางเหนือ',840,30,832,118),gate('east-trail','ทางตะวันออก',1638,323,1555,285),gate('south-trail','ทางใต้',1254,910,1250,833)],landmarks:[mark('jadecrag','ผาศิลาหยก',1125,452),mark('hamlet','หมู่บ้านชายผา',400,323),mark('spring','ตาน้ำหยก',282,810),mark('ridge','สันหินสลับ',598,654),mark('boss-reserve','ลานศิลาหยก',1280,647)],defs:{},props:[]};
 const add=(key,x,y,h,colliders=[],o={})=>{
  const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??'')+key+'-'+h;
  if(!sprites[name]){sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,layer:o.flat?'deck':'depth',shadow:o.flat||o.noShadow?null:[Math.round(W*.39),Math.round(W*.075)],...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{})};layout.defs[name]={id:name,height:H,colliders,label:o.label??key}}
  layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 // Main objects and explicit footprints leave walkable apron and detours around both sides.
 add('jadecrag',1125,413,291,[rect(0,-40,285,72),rect(-89,-112,133,88),rect(88,-104,120,92),rect(5,-163,106,75)],{canopyAlpha:.35,noShadow:true,label:'ผาศิลาหยก'});
 add('hamlet',390,278,149,[rect(-77,-21,80,34),rect(72,-19,80,34),rect(0,-80,101,64)],{canopyAlpha:.35,noShadow:true,label:'หมู่บ้านชายผา'});
 add('spring',282,766,129,[rect(-35,-52,105,78),rect(56,-32,57,48),rect(4,-17,106,27)],{flat:true,noShadow:true,label:'ตาน้ำหยก'});
 add('ridge',584,550,134,[rect(0,-35,200,67),rect(-55,-80,99,47)],{noShadow:true,canopyAlpha:.35,label:'สันหินสลับ'});
 // Floor is a separate flat sprite. Peripheral stones have colliders; the boss ellipse remains clear.
 add('arena',1280,752,209,[circle(14,-157,-142),circle(15,153,-138),circle(15,-185,-103),circle(15,185,-103),circle(13,-153,-39),circle(13,154,-39)],{flat:true,noShadow:true,label:'ลานศิลาหยก'});
 for(const [x,y,h] of [[220,655,39],[112,309,36],[1435,550,43],[1435,335,32],[897,277,43],[772,737,38],[1090,864,39],[1501,816,40]])add('jade',x,y,h,[circle(h*.18,0,-4)],{noShadow:true,label:'แร่หยก'});
 // Actual Bell Pines lantern family. Gate is on the horizontal trail; posts are perpendicular.
 for(const y of [408,502])add('cairn',66,y,39,[circle(12)],{ay:.90,label:'หลักหินทางหุบสนระฆังเก่า'});
 const boss=(x,y,p=0)=>((x-1280)/(144+p))**2+((y-647)/(66+p))**2<1;
 const protectedSites=[[1125,334,195],[390,225,140],[282,710,106],[584,500,163],[1280,647,226],[66,455,100],[840,35,96],[1640,323,90],[1250,920,95]];
 const occupied=[];
 const open=(x,y,r)=>!boss(x,y,r+18)&&!protectedSites.some(([u,v,k])=>Math.hypot(x-u,y-v)<k+r)&&!occupied.some(([u,v,k])=>Math.hypot(x-u,y-v)<(r+k)*.86);
 const centers=[[91,123],[204,52],[477,67],[644,76],[725,155],[967,55],[1210,60],[1390,97],[1545,85],[1570,189],[1466,260],[1630,439],[1577,524],[1564,752],[1453,877],[1080,877],[910,883],[682,891],[510,879],[342,887],[160,876],[56,778],[62,584],[84,251],[261,389],[410,417],[784,319],[889,368],[933,564],[934,668],[764,805],[462,747],[526,685],[1040,537],[1477,502],[1510,694],[684,679],[292,510],[767,455],[566,352],[149,566],[413,585]];
 for(const [cx,cy] of centers)for(let i=0;i<7;i++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd()),x=cx+Math.cos(a)*d*(49+rnd()*40),y=cy+Math.sin(a)*d*(36+rnd()*24),h=pick([16,23,30,37,47]);
  if(x<18||x>1653||y<18||y>930||!open(x,y,h*.43))continue;
  const k=pick(['ridge','mesa','rock','rock','jade',y<155?'snow-ridge':'rock']);
  const hit=k==='ridge'?rect(0,-h*.23,h*1.3,h*.45):k==='jade'?circle(Math.max(5,h*.14)):rect(0,-h*.13,h*.53,h*.33);
  add(k,x,y,h,[hit],{prefix:'scatter-',flat:k==='snow-ridge',noShadow:true,label:'หินและแร่หยก'});occupied.push([x,y,h*.52]);
 }
 for(const [cx,cy] of [[88,124],[435,70],[672,144],[957,80],[1477,155],[1592,390],[1551,820],[1032,887],[667,852],[205,845],[82,714],[161,328],[442,479],[842,597],[1010,832],[451,799],[764,321]])for(let j=0;j<7;j++){
  const x=cx+rnd()*93-46,y=cy+rnd()*67-33,h=pick([37,46,59,73]);if(x<18||x>1653||y<18||y>930||!open(x,y,h*.40))continue;
  add(pick(['fir','fir','pine']),x,y,h,[circle(Math.max(5,h*.11))],{prefix:'scatter-',flip:rnd()<.5,canopyAlpha:.3,ay:.94,label:'สนชายผา'});occupied.push([x,y,h*.4]);
 }
 // Rocky rim with four real open paths (three reserved). Bounds remain authoritative.
 for(let side=0;side<4;side++){
  const horizontal=side<2,limit=horizontal?1672:941,exit=[840,1254,455,323][side];
  for(let j=0;j<=limit;j+=30){if(Math.abs(j-exit)<89)continue;const x=horizontal?j:side===2?8:1664,y=horizontal?side===0?20:951:j,k=pick(side===0?['snow-ridge','snow-ridge','mesa','rock','fir']:['ridge','mesa','rock','fir','pine']);add(k,x,y,pick([32,43,54,65]),[horizontal?rect(0,-12,34,32):rect(0,-12,32,34)],{prefix:'rim'+side+'-',noShadow:true,flat:k==='snow-ridge',label:'ขอบหุบเขา'})}
 }
 // Small walk-through surface accents are independent from colliding objects.
 for(let i=0;i<630;i++){const x=18+rnd()*1636,y=18+rnd()*905;if(boss(x,y,10))continue;add(pick(['grass','flowers','rock','crystal']),x,y,pick([3,5,7,9]),[],{prefix:'detail-',flat:true,flip:rnd()<.5})}
 return {layout,sprites};
}
