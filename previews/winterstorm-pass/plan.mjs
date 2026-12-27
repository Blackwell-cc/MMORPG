import {read} from '../six-fields/common.mjs';
import {root,width,height,id} from './roads.mjs';
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941);
const pt=(x,y)=>({x:X(x),y:Y(y)}), rect=(dx,dy,w,h)=>({shape:'rect',dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)}),circle=(r,dx=0,dy=0)=>({shape:'circle',dx:X(dx),dy:Y(dy),r:X(r)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export const bossReserve={id:'winterstorm-boss-reserve',...pt(380,744),radiusX:X(170),radiusY:Y(105),status:'reserved'};
export function plan(){
 const art=read(root+'props.json');
 const layout={id,width,height,spawn:{...pt(945,823),clearRadius:155},paintedInGround:false,links:[gate('shadow-south','ศาลาม่านเงา',945,910,945,823,'shadowveil-pavilion-01'),gate('north-trail','ทางภูเขาน้ำแข็ง',850,34,850,110),gate('east-trail','ทางตะวันออก',1637,495,1555,495)],landmarks:[mark('naga','อนุสรณ์พญานาคเหมันต์',310,305),mark('conductors','เสาคู่สายฟ้า',1155,405),mark('ice-pond','แอ่งน้ำแข็ง',1475,535),mark('windbreak','ที่พักต้านลม',1310,752),mark('ridge','ผาหนาว',700,585),mark('boss-reserve','ลานพายุเหมันต์',380,744)],defs:{},props:[]};
 const sprites={},trees=[];let seed=10833;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
 const add=(key,x,y,h,colliders=[],o={})=>{
  const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??'')+key+'-'+h;
  if(!sprites[name]){sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,layer:o.flat?'deck':'depth',shadow:o.flat||o.noShadow?null:[Math.round(W*.40),Math.round(W*.075)],...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{})};layout.defs[name]={id:name,height:H,colliders,label:o.label??key}}
  layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 // Six landmark families are independent depth/ground sprites with explicit footprints.
 add('naga',310,282,198,[rect(0,-25,162,44)],{canopyAlpha:.36,noShadow:true,label:'อนุสรณ์พญานาคเหมันต์'});
 for(const x of [1055,1245])add('conductor',x,352,143,[circle(18,0,-8)],{canopyAlpha:.4,noShadow:true,label:'เสารับสายฟ้า'});
 add('ice-pond',1482,482,120,[rect(0,-43,130,72)],{noShadow:true,flat:true,label:'แอ่งน้ำแข็ง'});
 for(const [x,y,h] of [[1240,646,100],[1448,690,117]])add('windbreak',x,y,h,[rect(0,-25,h*1.15,h*.46)],{noShadow:true,label:'ที่พักต้านลม'});
 // Split the ridge into compact separate groups, preserving walk-around gaps.
 for(const [x,y,h,flip] of [[565,489,159,false],[689,584,106,true],[562,349,61,true],[960,320,61,false],[1055,450,52,true],[1278,422,52,false]]){
  add('snow-ridge',x,y,h,[rect(-h*.40,-h*.30,h*.55,h*.40),rect(h*.18,-h*.16,h*.58,h*.27)],{flip,prefix:flip?'back-':'',flat:true,noShadow:true,label:'แนวผาหินเหมันต์'});
 }
 for(const [x,y,flip] of [[877,891,false],[1013,891,true]])add('waystone',x,y,78,[circle(13,0,-6)],{flip,prefix:flip?'back-':'',label:'เสาผลึกทางศาลาม่านเงา'});
 // An alpine skyline reads as higher and colder toward the north. The rocky shelves stay at the boundary.
 for(const [x,y,h,flip] of [[104,58,91,false],[436,45,84,true],[711,45,98,false],[1087,44,85,true],[1385,53,109,false],[1600,57,98,true]])add("snow-ridge",x,y,h,[rect(-h*.40,-h*.30,h*.55,h*.40),rect(h*.18,-h*.16,h*.58,h*.27)],{flip,flat:true,noShadow:true,prefix:flip?"back-":"",label:"ไหล่ผาหิมะ"});
 // Small clusters, with generous space around the boss reserve and all entry paths.
 const reserve=(x,y,pad=0)=>((x-380)/(170+pad))**2+((y-744)/(105+pad))**2<1;
 const guard=[[310,282,133],[1055,352,98],[1245,352,98],[1482,482,110],[1240,646,84],[1448,690,90],[565,489,110],[689,584,76],[945,860,85]];
 const open=(x,y,pad=20)=>!reserve(x,y,pad)&&!guard.some(([u,v,r])=>Math.hypot(x-u,y-v)<r+pad);
 const tree=(key,x,y,h,flip=false)=>{add(key,x,y,h,[circle(Math.max(7,h*.11))],{flip,canopyAlpha:.29,ay:.94,label:'ป่าสนและเหมยชายหิมะ'});trees.push([x,y,h])};
 for(const [x,y,h] of [[155,612,114],[659,798,122],[1128,817,107],[1554,737,89]])tree('plum',x,y,h,rnd()<.5);
 const groups=[[114,96,95,64,10],[350,63,94,51,9],[550,100,91,60,10],[1090,76,120,59,13],[1450,94,122,66,11],[1580,240,86,90,9],[1570,350,60,50,6],[1600,634,63,98,10],[1545,835,100,63,13],[1255,850,103,48,11],[1030,805,75,45,7],[714,898,72,38,8],[518,887,70,51,8],[190,878,76,52,9],[71,743,50,100,11],[77,477,65,80,10],[145,291,73,81,8],[505,242,65,56,7],[690,290,65,61,7],[945,253,55,50,6],[1390,260,71,51,8],[1085,570,55,50,6],[1160,737,55,50,7],[787,628,65,58,7],[490,545,51,58,6],[280,485,50,45,5],[635,686,60,42,7],[419,153,60,49,6],[725,207,46,61,7],[1375,360,61,34,6],[1110,480,55,35,5],[1455,583,76,50,7],[815,555,46,54,5]];
 for(const [cx,cy,rx,ry,n] of groups)for(let j=0;j<n;j++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd()),x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d,h=pick([43,55,68,81,97]);
  if(x<17||x>1655||y<17||y>939||!open(x,y,19)||trees.some(([u,v,k])=>Math.hypot(x-u,y-v)<Math.max(22,(k+h)*.21)))continue;
  tree(y>520?pick(['fir-shadow','pine-shadow','fir','pine']):pick(['fir','fir','pine']),x,y,h,rnd()<.5);
 }
 for(const [x,y,h] of [[128,180,48],[690,159,59],[987,128,46],[1421,152,47],[1530,316,59],[1165,425,43],[828,482,40],[1155,603,47],[1540,553,49],[1476,828,52],[1109,892,44],[713,853,43],[540,899,48],[137,806,43],[202,524,44],[440,298,53],[725,345,39],[560,225,39],[1300,532,33],[592,633,41],[575,688,29],[165,695,35],[422,868,34]])if(open(x,y,9))add(y>520?'mesa-shadow':'mesa',x,y,h,[rect(0,-8,h*.65,h*.42)],{noShadow:true,label:'กลุ่มหินเตี้ย'});
 for(const [x,y,h] of [[312,167,28],[433,293,34],[912,205,45],[1040,405,34],[1294,373,38],[1540,185,47],[1436,522,30],[593,540,36],[650,688,32],[1105,668,35],[1190,810,27],[195,830,25]])if(open(x,y,0))add(y>520?'crystal-shadow':'crystal',x,y,h,[circle(8)],{label:'ผลึกหิมะ'});
 // Continuous rocky perimeter; leave only the planned natural openings. West remains a wall of terrain.
 for(let side=0;side<4;side++){
  const horizontal=side<2,limit=horizontal?1672:941,exit=side===0?850:side===1?945:side===3?495:-1000;
  for(let j=0;j<=limit;j+=42){if(Math.abs(j-exit)<110)continue;const x=horizontal?j:side===2?8:1664,y=horizontal?side===0?23:950:j,key=y>520?pick(['mesa-shadow','rock-shadow','ridge']):pick(['mesa','rock','ridge']);add(key,x,y,pick([37,48,58,70]),[horizontal?rect(0,-12,45,34):rect(0,-12,34,45)],{prefix:'rim'+side+'-',noShadow:true,label:'ขอบภูเขา'})}
 }
 // Floor materials already contain micro detail, add just sparse ground-level accents.
 for(let i=0;i<510;i++){const x=21+rnd()*1630,y=20+rnd()*900,key=pick(['flowers','grass','rock'])+(y>520?'-shadow':'');add(key,x,y,pick([7,10,14,17]),[],{flat:true,prefix:'detail-',flip:rnd()<.5})}
 return {layout,sprites};
}
