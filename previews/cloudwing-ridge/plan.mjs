import {read} from '../six-fields/common.mjs';
import {root,width,height,id} from './roads.mjs';
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941),pt=(x,y)=>({x:X(x),y:Y(y)});
const rect=(dx,dy,w,h)=>({shape:'rect',dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)}),circle=(r,dx=0,dy=0)=>({shape:'circle',dx:X(dx),dy:Y(dy),r:X(r)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export const bossReserve={id:'cloudwing-boss-reserve',...pt(1237,548),radiusX:X(190),radiusY:Y(102),status:'reserved'};
export function plan(){
 const art=read(root+'props.json'),sprites={};let seed=32102;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
 const layout={id,width,height,spawn:{...pt(842,847),clearRadius:175},paintedInGround:false,links:[gate('pines-south','หุบสนระฆังเก่า',842,912,842,847,'bell-pines-01'),gate('glacier-east','ธารน้ำแข็งมงกุฎขาว',1637,493,1553,493,'whitecrown-glacier-01'),gate('west-trail','ทางตะวันตก',35,408,120,408)],landmarks:[mark('bird','ผาวิหคโบราณ',420,329),mark('signal','หอสังเกตลม',1330,303),mark('feathers','กลุ่มผาขนนก',240,674),mark('ridge','สันเขาพายุ',736,458),mark('boss-reserve','ลานเมฆา',1237,548)],defs:{},props:[]};
 const add=(key,x,y,h,colliders=[],o={})=>{
  const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??'')+key+'-'+h;
  if(!sprites[name]){sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,layer:o.flat?'deck':'depth',shadow:o.flat||o.noShadow?null:[Math.round(W*.39),Math.round(W*.075)],...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{})};layout.defs[name]={id:name,height:H,colliders,label:o.label??key}}
  layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 // Bird statue and mountain flank: three-dimensional silhouettes use a separate depth layer.
 add('bird',420,296,276,[rect(0,-37,356,63),rect(-102,-105,125,86),rect(95,-103,134,80),rect(0,-164,125,95)],{canopyAlpha:.36,noShadow:true,label:'ผาวิหคโบราณ'});
 add('signal',1330,258,167,[rect(-39,-31,65,60),rect(39,-15,65,45)],{noShadow:true,canopyAlpha:.35,label:'หอสังเกตลม'});
 add('feathers',243,622,159,[rect(0,-33,200,57),rect(-26,-89,115,60)],{noShadow:true,canopyAlpha:.35,label:'กลุ่มผาขนนก'});
 add('crag',738,418,90,[rect(0,-25,155,51)],{flat:true,noShadow:true,label:'สันเขาพายุ'});
 for(const [x,y,h] of [[538,743,65],[980,350,54],[1160,198,55],[670,705,52],[1454,735,58],[1100,793,43],[909,128,45]])add('crag',x,y,h,[rect(0,-h*.23,h*1.4,h*.45)],{flat:true,noShadow:true,label:'ผาหินกร่อน'});
 for(const [x,y] of [[677,236],[682,302],[730,526],[460,620],[768,758],[1163,293],[1460,365],[965,785],[166,483]])add('pennant',x,y,53,[circle(6,-20,0)],{ax:.20,canopyAlpha:.45,noShadow:true,label:'ธงชี้กระแสลม'});
 for(const [x,y] of [[309,364],[582,350],[1041,725],[155,677],[1030,183]])add('tablets',x,y,38,[rect(0,-8,45,16)],{flat:true,noShadow:true,label:'หลักศิลาโบราณ'});
 // Reuse the actual Bell Pines gate family; the east connection is an open ice pass.
 for(const [x,flip] of [[792,false],[892,true]])add('cairn',x,899,30,[circle(9)],{ay:.90,flip,label:'หลักหินทางหุบสนระฆังเก่า'});
 const boss=(x,y,p=0)=>((x-1237)/(190+p))**2+((y-548)/(102+p))**2<1;
 for(let i=0;i<17;i++){
   const a=i*Math.PI*2/17;if([1,7,8,15].includes(i))continue;const x=1237+235*Math.cos(a),y=548+145*Math.sin(a),h=pick([22,30,39]);
   add('crag',x,y,h,[rect(0,-h*.18,h*1.3,h*.30)],{noShadow:true,flat:true,label:'โขดหินขอบลานเมฆา'});
 }
 const protectedSites=[[420,225,204],[1330,221,110],[243,558,130],[738,387,100],[1237,548,218],[842,898,95],[1640,493,95],[35,408,95]];
 const occupied=[];
 const open=(x,y,r)=>!boss(x,y,r+20)&&!protectedSites.some(([u,v,k])=>Math.hypot(x-u,y-v)<k+r)&&!occupied.some(([u,v,k])=>Math.hypot(x-u,y-v)<(r+k)*.86);
 const centers=[[51,98],[146,63],[330,44],[565,65],[715,90],[855,77],[1050,76],[1207,94],[1410,82],[1561,90],[1530,215],[1600,278],[1530,398],[1615,625],[1555,761],[1460,846],[1368,869],[1180,874],[1050,883],[930,840],[744,874],[600,871],[473,876],[327,874],[166,876],[53,757],[69,621],[102,460],[193,422],[430,454],[500,493],[710,572],[842,338],[991,375],[823,695],[968,560],[987,817],[589,159],[682,143],[1100,129],[1490,188]];
 for(const [cx,cy] of centers)for(let i=0;i<9;i++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd()),x=cx+Math.cos(a)*d*(62+rnd()*45),y=cy+Math.sin(a)*d*(40+rnd()*28),h=pick([19,26,35,44,57]);
  if(x<18||x>1653||y<18||y>930||!open(x,y,h*.46))continue;
  const k=x>1395?pick(['snow-ridge','ice-boulders','crystal','crag']):pick(['crag','crag','rock','rock','feathers']);
  const hit=k==='crag'||k==='ice-boulders'?rect(0,-h*.24,h*1.25,h*.45):k==='crystal'?circle(Math.max(5,h*.12)):rect(0,-h*.15,h*.53,h*.33);
  add(k,x,y,h,[hit],{prefix:'scatter-',flat:k==='snow-ridge'||k==='crag'||k==='ice-boulders',noShadow:true,label:'หินสันเขา'});occupied.push([x,y,h*.53]);
 }
 // Pine belt across the south and a few sheltered upper pockets.
 for(const [cx,cy] of [[72,815],[180,835],[340,856],[470,829],[635,867],[740,824],[950,823],[1050,873],[1190,847],[1370,875],[1500,827],[1600,797],[75,290],[250,125],[590,130]])for(let j=0;j<7;j++){
  const x=cx+rnd()*114-57,y=cy+rnd()*82-41,h=pick([32,45,55,68]);if(x<18||x>1653||y<18||y>930||!open(x,y,h*.34))continue;
  add(pick(['fir','fir','pine']),x,y,h,[circle(Math.max(5,h*.11))],{prefix:'scatter-',flip:rnd()<.5,canopyAlpha:.3,ay:.94,label:'สนชายสันเขา'});occupied.push([x,y,h*.35]);
 }
 for(let side=0;side<4;side++){
  const horizontal=side<2,limit=horizontal?1672:941,exit=[-1000,842,408,493][side];
  for(let j=0;j<=limit;j+=30){if(Math.abs(j-exit)<99)continue;const x=horizontal?j:side===2?8:1664,y=horizontal?side===0?22:951:j,k=x>1395?pick(['snow-ridge','ice-boulders','crag']):side===1?pick(['fir','pine','crag','rock']):pick(['crag','crag','rock','feathers']);add(k,x,y,pick([38,51,63,75]),[horizontal?rect(0,-12,34,32):rect(0,-12,32,34)],{prefix:'rim'+side+'-',noShadow:true,flat:k==='crag'||k==='ice-boulders'||k==='snow-ridge',label:'แนวสันเขา'})}
 }
 for(let i=0;i<1100;i++){const x=18+rnd()*1636,y=18+rnd()*905;if(boss(x,y,12))continue;const k=x>1395?pick(['rock','crystal']):pick(['oats','oats','grass','flowers','rock']);add(k,x,y,pick([4,6,8,10]),[],{prefix:'detail-',flat:true,flip:rnd()<.5})}
 return {layout,sprites};
}
