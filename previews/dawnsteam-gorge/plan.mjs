import {read} from '../six-fields/common.mjs';
import {root,width,height,id} from './roads.mjs';
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941),pt=(x,y)=>({x:X(x),y:Y(y)});
const rect=(dx,dy,w,h)=>({shape:'rect',dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)}),circle=(r,dx=0,dy=0)=>({shape:'circle',dx:X(dx),dy:Y(dy),r:X(r)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export const bossReserve={id:'dawnsteam-hidden-basin',...pt(1350,209),radiusX:X(135),radiusY:Y(67),status:'reserved',access:{entry:pt(1168,440),choke:pt(1168,380),exit:pt(1198,292),clearWidth:X(26),blockedTest:{...pt(1168,380),width:X(44),height:Y(30)}}};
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
 // The concealed basin is enclosed by touching rock footprints. The only opening is the cleft to the southwest.
 for(const x of [1245,1450])add('cliff',x,132,117,[rect(0,-37,210,55)],{prefix:'basin-top-',noShadow:true,canopyAlpha:.40,label:'ผาแอ่งบอส'});
 for(const y of [174,260,351])add('spire',1568,y,114,[rect(0,-45,78,108)],{prefix:'basin-right-',noShadow:true,canopyAlpha:.38,label:'ผาแอ่งบอส',flip:y===260});
 for(const x of [1338,1510])add('cliff',x,363,117,[rect(0,-29,210,58)],{prefix:'basin-bottom-',noShadow:true,canopyAlpha:.32,label:'ผาแอ่งบอส'});
 for(const y of [180,275])add('spire',1138,y,114,[rect(0,-48,86,110)],{prefix:'basin-left-',noShadow:true,canopyAlpha:.35,label:'ผาแอ่งบอส'});
 add('spire',1106,440,177,[rect(0,-89,97,174)],{prefix:'secret-left-',ax:.72,noShadow:true,canopyAlpha:.30,label:'ผาช่องเขาลับ'});
 add('spire',1227,454,170,[rect(0,-77,92,154)],{prefix:'secret-right-',ax:.72,noShadow:true,canopyAlpha:.30,label:'ผาช่องเขาลับ',flip:true});
 // Natural obstacles frame the tucked-away spring and several open hunting glades.
 for(const [x,y,h] of [[150,600,90],[268,610,67],[560,705,74],[772,640,77],[971,484,64],[715,391,72],[426,363,55],[146,380,68],[1394,560,67],[1425,823,57],[1032,802,65]])add('spire',x,y,h,[rect(0,-h*.32,h*.69,h*.41)],{noShadow:true,canopyAlpha:.33,label:'สันหินแยกทาง'});
 for(const [x,y,h] of [[626,776,47],[448,555,42],[365,745,35],[967,323,48],[769,289,39],[1497,599,48],[1192,786,36]])add('crag',x,y,h,[rect(0,-h*.22,h*1.5,h*.38)],{flat:true,noShadow:true,label:'หินแร่กร่อน'});
 for(const x of [590,690])add('brazier',x,899,34,[circle(8)],{ay:.90,label:'คบไฟคู่ทางป่าพฤกษาบรรพกาล'});
 const boss=(x,y,p=0)=>((x-1350)/(135+p))**2+((y-209)/(67+p))**2<1;
 const protectedSites=[[313,218,176],[838,138,86],[304,466,80],[927,185,65],[191,629,64],[1287,724,67],[1350,235,275],[1168,380,115],[640,900,100],[1640,408,95],[35,330,95]];
 const occupied=[];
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
 for(let i=0;i<1040;i++){const x=18+rnd()*1636,y=18+rnd()*905;if(boss(x,y,12)||Math.hypot(x-1168,y-380)<70)continue;const k=x>1400?pick(['rock','crystal']):pick(['oats','grass','flowers','rock']);add(k,x,y,pick([4,6,8,10]),[],{prefix:'detail-',flat:true,flip:rnd()<.5})}
 return {layout,sprites};
}

