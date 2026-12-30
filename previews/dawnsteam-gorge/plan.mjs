import {read} from '../six-fields/common.mjs';
import {root,width,height,id} from './roads.mjs';
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941),pt=(x,y)=>({x:X(x),y:Y(y)});
const rect=(dx,dy,w,h)=>({shape:'rect',dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)}),circle=(r,dx=0,dy=0)=>({shape:'circle',dx:X(dx),dy:Y(dy),r:X(r)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export const bossReserve={id:'dawnsteam-hidden-basin',...pt(1350,209),radiusX:X(135),radiusY:Y(67),status:'reserved',access:{entry:pt(1168,440),choke:pt(1168,380),exit:pt(1198,292),clearWidth:X(20),blockedTest:{...pt(1168,380),width:X(44),height:Y(30)}}};
export function plan(){
 const art=read(root+'props.json'),sprites={};let seed=32101;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
 const layout={id,width,height,spawn:{...pt(640,847),clearRadius:175},paintedInGround:false,links:[gate('wildwood-south','ป่าพฤกษาบรรพกาล',640,912,640,847,'wildwood-01'),gate('cloudwing-east','สันเขาวิหคเมฆา',1637,408,1553,408,'cloudwing-ridge-01'),gate('west-trail','ทางตะวันตก',35,330,120,330)],landmarks:[mark('falls','น้ำตกแร่อรุณ',345,363),mark('shelter','เรือนพักริมธาร',838,224),mark('warm-pool','บ่อน้ำแร่อุ่น',308,528),mark('hidden-pool','บ่อน้ำซ่อนตัว',245,690),mark('hidden-basin','แอ่งบอสลับ',1350,209)],defs:{},props:[]};
 const add=(key,x,y,h,colliders=[],o={})=>{
  const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??'')+key+'-'+h;
  if(!sprites[name]){sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,layer:o.flat?'deck':'depth',shadow:o.flat||o.noShadow?null:[Math.round(W*.39),Math.round(W*.075)],...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{})};layout.defs[name]={id:name,height:H,colliders,label:o.label??key}}
  layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 add('falls',313,328,281,[rect(-36,-60,270,96),rect(65,-37,184,64),rect(-86,-135,119,88)],{noShadow:true,canopyAlpha:.36,label:'น้ำตกแร่อรุณ'});
 add('shelter',838,177,87,[rect(0,-24,104,47)],{canopyAlpha:.35,noShadow:true,label:'เรือนพักริมธาร'});
 // Water and thermal rocks occupy the floor. The ripples and steam are painted at runtime.
 for(const [x,y,h,name] of [[304,491,64,'บ่อน้ำแร่อุ่น'],[927,202,50,'บ่อแร่ริมเรือนพัก'],[191,654,48,'บ่อน้ำซ่อนตัว'],[1287,752,48,'บ่อน้ำชายผา']])add('pool',x,y,h,[rect(0,-h*.41,h*1.48,h*.72)],{flat:true,noShadow:true,label:name,prefix:name==='บ่อน้ำซ่อนตัว'?'hidden-':''});
 for(const [x,y,h] of [[608,111,27],[670,353,29],[820,533,34],[986,570,25],[1530,260,26],[1471,139,25],[790,707,30],[126,568,27]])add('vent',x,y,h,[circle(h*.31,0,-h*.29)],{flat:true,noShadow:true,label:'ช่องไอน้ำร้อน'});
 // The basin shares one irregular ridge system with the surrounding landscape.
 // These footprints meet at the corners. No invisible wall across the hidden entrance.
 for(const [i,x,y,h,w,key,flip] of [[0,1184,133,82,90,'cliff',false],[1,1265,131,95,96,'cliff',false],[2,1350,129,93,96,'moss-ridge',true],[3,1435,132,102,96,'cliff',true],[4,1520,132,90,96,'cliff',false]])add(key,x,y,h,[rect(0,-37,w,55)],{prefix:'basin-north-'+i+'-',noShadow:true,canopyAlpha:.40,flip,label:'ผาแอ่งบอส'});
 for(const [i,y,h,key] of [[0,174,106,'snow-wall'],[1,260,91,'spire'],[2,351,99,'snow-wall']]){
  add(key,1568,y,h,[rect(0,-45,78,108)],{prefix:'basin-right-'+i+'-',noShadow:true,canopyAlpha:.38,label:'แนวผาเหมันต์',flip:i===1});
 }
 for(const [i,x,y,h,w,key] of [[0,1279,363,82,96,'cliff'],[1,1367,363,72,96,'moss-ridge'],[2,1455,363,86,96,'cliff'],[3,1542,363,85,96,'snow-wall']])add(key,x,y,h,[rect(0,-29,w,58)],{prefix:'basin-south-'+i+'-',noShadow:true,canopyAlpha:.32,label:'ผาแอ่งบอส',flip:i%2===1});
 for(const [i,y,h] of [[0,180,100],[1,275,86]])add('spire',1138,y,h,[rect(0,-48,86,110)],{prefix:'basin-left-'+i+'-',noShadow:true,canopyAlpha:.35,label:'สันผาแอ่งบอส'});
 // Replace the two monumental spires with short, staggered rock-and-brush banks.
 // Their collision footprints are contiguous, while the central walking lane is 20–26 reference pixels.
 for(const [i,x,y,h,key] of [[0,1104,325,65,'moss-ridge'],[1,1108,383,59,'brush-rock'],[2,1103,440,63,'moss-ridge']]){
  add(key,x,y,h,[rect(0,-31,97,60)],{prefix:'secret-left-'+i+'-',noShadow:true,canopyAlpha:.36,label:'สันหินคลุมพุ่มไม้'});
 }
 for(const [i,x,y,h,key] of [[0,1227,355,62,'moss-ridge'],[1,1224,405,64,'brush-rock'],[2,1227,454,54,'moss-ridge']]){
  add(key,x,y,h,[rect(0,-26,92,53)],{prefix:'secret-right-'+i+'-',noShadow:true,canopyAlpha:.36,label:'สันหินคลุมพุ่มไม้',flip:true});
 }
 // Foliage masks the silhouette of the entrance; trunks stay to either side of the path.
 for(const [i,x,y,h,key] of [[0,1109,429,63,'fir'],[1,1136,444,31,'brush-rock'],[2,1193,452,27,'grove'],[3,1218,446,54,'pine'],[4,1138,389,26,'grove'],[5,1193,390,28,'brush-rock'],[6,1113,353,48,'pine'],[7,1225,365,49,'fir']]){
  add(key,x,y,h,[circle(5)],{prefix:'secret-foliage-'+i+'-',ay:.94,canopyAlpha:.25,label:'พุ่มไม้ชายช่องเขา',flip:i%2===1});
 }
 // Layered ranges on the skyline, around the falls and across the middle of the valley.
 // Assign collision only to their actual rock bases, leaving the walking glades and existing gates intact.
 const ridges=[
  ['moss-ridge',38,105,150,145,43],['moss-ridge',208,74,147,152,39],['spire',350,90,109,60,46],['moss-ridge',410,104,125,129,36],['moss-ridge',853,75,123,142,39],['snow-wall',1101,64,124,136,34],['snow-wall',1290,76,143,145,38],['snow-wall',1505,62,137,145,36],
  ['moss-ridge',115,128,128,126,43],['moss-ridge',265,99,119,120,37],['spire',428,121,106,65,48],
  ['moss-ridge',493,150,90,112,43],['moss-ridge',692,112,103,119,40],['moss-ridge',953,119,115,129,45],
  ['snow-wall',1093,121,101,108,40],['snow-wall',1535,88,106,126,39],['snow-wall',1630,232,81,100,40],
  ['moss-ridge',104,286,100,114,40],['moss-ridge',202,358,96,117,34],['moss-ridge',461,335,76,105,36],
  ['moss-ridge',720,338,74,103,31],['moss-ridge',868,341,71,90,32],['moss-ridge',1012,364,83,111,37],
  ['ravine',833,484,130,150,48],['moss-ridge',954,485,101,108,35],['moss-ridge',1009,445,73,86,34],
  ['ravine',648,715,122,131,44],['spring-shelf',742,704,79,94,32],['moss-ridge',896,615,75,105,32],
  ['moss-ridge',1064,574,92,111,34],['moss-ridge',1176,574,81,111,32],['moss-ridge',1266,581,80,111,30],['cliff',1422,581,82,118,37],
  ['moss-ridge',926,815,78,111,30],['moss-ridge',1032,804,77,91,31],['moss-ridge',1140,795,69,96,30],['moss-ridge',1488,812,82,98,34],
  ['snow-wall',1607,563,80,103,35],['snow-wall',1620,712,91,111,38],['snow-wall',1565,884,80,102,34],
  ['moss-ridge',135,581,83,88,34],['brush-rock',169,624,53,62,27],['brush-rock',113,738,63,71,28],['moss-ridge',270,789,62,76,28],
 ];
 for(const [i,[key,x,y,h,w,d]] of ridges.entries())add(key,x,y,h,[rect(0,-d*.47,w,d)],{prefix:'terrain-ridge-'+i+'-',noShadow:true,canopyAlpha:.29,label:'แนวหินและพืชริมธาร',flip:i%3===0});
 // Mossy flanks are planted as clustered groves rather than uniform loose props.
 const groves=[[68,310,68],[82,582,70],[82,779,64],[180,857,75],[307,849,72],[438,853,78],[778,884,79],[923,887,65],[1109,885,70],[1252,888,72],[1430,881,72],[1530,801,61],[1481,589,52],[934,416,53],[1085,504,53],[1295,541,47],[1055,787,52],[362,882,62],[531,880,66],[1064,477,53],[1090,318,48],[720,207,49],[688,370,47],[479,180,55]];
 for(const [i,[x,y,h]] of groves.entries())add('grove',x,y,h,[circle(12,-h*.17,-h*.13),circle(11,h*.19,-h*.12)],{prefix:'grove-'+i+'-',ay:.96,canopyAlpha:.25,label:'แนวสนและพุ่มไม้',flip:i%2===0});
 // Natural obstacles frame the tucked-away spring and several open hunting glades.
 for(const [x,y,h] of [[150,600,90],[268,610,67],[560,705,74],[772,640,77],[971,484,64],[715,391,72],[426,363,55],[146,380,68],[1394,560,67],[1425,823,57],[1032,802,65]])add('spire',x,y,h,[rect(0,-h*.32,h*.69,h*.41)],{noShadow:true,canopyAlpha:.33,label:'สันหินแยกทาง'});
 for(const [x,y,h] of [[626,776,47],[448,555,42],[365,745,35],[967,323,48],[769,289,39],[1497,599,48],[1192,786,36]])add('crag',x,y,h,[rect(0,-h*.22,h*1.5,h*.38)],{flat:true,noShadow:true,label:'หินแร่กร่อน'});
 for(const x of [590,690])add('brazier',x,899,34,[circle(8)],{ay:.90,label:'คบไฟคู่ทางป่าพฤกษาบรรพกาล'});
 for(const y of [369,452])add('brazier',1579,y,30,[circle(7)],{ay:.90,label:'คบไฟคู่ทางสันเขาวิหคเมฆา'});
 const boss=(x,y,p=0)=>((x-1350)/(135+p))**2+((y-209)/(67+p))**2<1;
 const protectedSites=[[313,218,176],[838,138,86],[304,466,80],[927,185,65],[191,629,64],[1287,724,67],[1350,235,275],[1168,380,115],[640,900,100],[1640,408,95],[35,330,95]];
 const occupied=[];
 for(const [,x,y,h,w,d] of ridges)occupied.push([x,y-d*.45,w*.34]);
 for(const [x,y,h] of groves)occupied.push([x,y,h*.44]);
 const open=(x,y,r)=>!boss(x,y,r+20)&&!protectedSites.some(([u,v,k])=>Math.hypot(x-u,y-v)<k+r)&&!occupied.some(([u,v,k])=>Math.hypot(x-u,y-v)<(r+k)*.86);
 const centers=[[53,91],[145,62],[350,44],[514,72],[700,79],[900,69],[1030,72],[1590,475],[1610,620],[1540,783],[1495,884],[1350,900],[1190,881],[1050,891],[918,855],[777,876],[530,873],[415,879],[283,861],[140,872],[55,800],[65,678],[79,472],[168,505],[341,570],[444,610],[493,371],[700,250],[970,373],[794,409],[950,576],[990,775],[1236,601],[1409,682],[707,749],[410,694],[549,156],[670,187]];
 for(const [cx,cy] of centers)for(let i=0;i<8;i++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd()),x=cx+Math.cos(a)*d*(60+rnd()*45),y=cy+Math.sin(a)*d*(39+rnd()*25),h=pick([18,25,34,45,55]);
  if(x<18||x>1653||y<18||y>930||!open(x,y,h*.43))continue;
  const k=x>1400?pick(['snow-ridge','crag','crystal','rock']):pick(['crag','crag','rock','rock','spire']);
  const hit=k==='crag'?rect(0,-h*.2,h*1.3,h*.37):k==='crystal'?circle(Math.max(5,h*.12)):rect(0,-h*.15,h*.55,h*.34);
  add(k,x,y,h,[hit],{prefix:'scatter-',flat:k==='snow-ridge'||k==='crag',noShadow:true,label:'หินและแร่'});occupied.push([x,y,h*.5]);
 }
 for(const [cx,cy] of [[58,815],[165,842],[320,851],[471,838],[793,856],[950,864],[1130,846],[1360,852],[1550,798],[1600,878],[68,600],[133,716],[386,804]])for(let j=0;j<8;j++){
  const x=cx+rnd()*112-56,y=cy+rnd()*84-42,h=pick([31,43,55,67]);if(x<18||x>1653||y<18||y>930||!open(x,y,h*.34))continue;
  add(pick(['fir','pine','bush']),x,y,h,[circle(Math.max(5,h*.11))],{prefix:'scatter-',flip:rnd()<.5,canopyAlpha:.3,ay:.94,label:'ไม้ชายผา'});occupied.push([x,y,h*.35]);
 }
 // Boundary props leave matching exits open, avoiding unintentional routes through the world edge.
 for(let side=0;side<4;side++){
  const horizontal=side<2,limit=horizontal?1672:941,exit=[-1000,640,330,408][side];
  for(let j=0;j<=limit;j+=31){if(Math.abs(j-exit)<98)continue;const x=horizontal?j:side===2?8:1664,y=horizontal?side===0?20:951:j,k=x>1430?pick(['snow-ridge','crag','spire']):side===1?pick(['fir','pine','bush','crag']):pick(['crag','crag','rock','spire']);add(k,x,y,pick([35,47,60,72]),[horizontal?rect(0,-12,34,32):rect(0,-12,32,34)],{prefix:'rim'+side+'-',noShadow:true,flat:k==='crag'||k==='snow-ridge',label:'ขอบหุบผา'})}
 }
 for(let i=0;i<1530;i++){const x=18+rnd()*1636,y=18+rnd()*905;if(boss(x,y,12)||Math.hypot(x-1168,y-380)<70)continue;const k=x>1440?pick(['rock','crystal','flowers']):pick(['oats','grass','grass','flowers','rock']);add(k,x,y,pick([4,6,8,10]),[],{prefix:'detail-',flat:true,flip:rnd()<.5})}
 return {layout,sprites};
}

