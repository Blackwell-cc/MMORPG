import {read} from '../six-fields/common.mjs';
import {root,width,height,id} from './roads.mjs';
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941),pt=(x,y)=>({x:X(x),y:Y(y)});
const rect=(dx,dy,w,h)=>({shape:'rect',dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)}),circle=(r,dx=0,dy=0)=>({shape:'circle',dx:X(dx),dy:Y(dy),r:X(r)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export const bossReserve={id:'whitecrown-boss-reserve',...pt(1325,735),radiusX:X(185),radiusY:Y(107),status:'reserved'};
export function plan(){
 const art=read(root+'props.json'),sprites={};let seed=32103;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)];
 const layout={id,width,height,spawn:{...pt(850,849),clearRadius:175},paintedInGround:false,links:[gate('winterstorm-south','ช่องผาพายุเหมันต์',850,912,850,849,'winterstorm-pass-01'),gate('west-trail','ทางตะวันตก',35,493,120,493),gate('east-trail','ทางตะวันออก',1637,449,1553,449)],landmarks:[mark('crown','มงกุฎธารน้ำแข็ง',1278,320),mark('falls','น้ำตกเยือกแข็ง',1450,345),mark('expedition','ค่ายนักสำรวจ',280,290),mark('tarn','แอ่งจันทร์น้ำแข็ง',494,557),mark('slabs','ลานผาผลึก',1138,553),mark('boss-reserve','ลานหิมะขาว',1325,735)],defs:{},props:[]};
 const add=(key,x,y,h,colliders=[],o={})=>{
  const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??'')+key+'-'+h;
  if(!sprites[name]){sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,layer:o.flat?'deck':'depth',shadow:o.flat||o.noShadow?null:[Math.round(W*.39),Math.round(W*.075)],...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{})};layout.defs[name]={id:name,height:H,colliders,label:o.label??key}}
  layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 // The crown and falls are independent high landmarks with a solid base.
 add('crown',1290,219,216,[rect(0,-35,286,56),rect(-87,-72,103,51),rect(93,-69,105,48)],{canopyAlpha:.35,noShadow:true,label:'มงกุฎธารน้ำแข็ง'});
 add('frozen-falls',1375,286,112,[rect(0,-28,105,49)],{noShadow:true,canopyAlpha:.38,label:'น้ำตกเยือกแข็ง'});
 add('expedition',272,247,103,[rect(-16,-39,131,55),rect(30,-14,48,24)],{noShadow:true,canopyAlpha:.36,label:'ค่ายนักสำรวจธารน้ำแข็ง'});
 add('crescent-tarn',453,527,154,[rect(-65,-65,103,88),rect(52,-35,98,50),rect(0,-17,146,28)],{flat:true,noShadow:true,label:'แอ่งจันทร์น้ำแข็ง'});
 for(const [x,y,h,flip] of [[1019,381,74,false],[1280,443,79,false],[1130,552,69,true],[585,617,70,true],[1020,705,51,false],[1431,322,37,true],[942,473,36,true]])add('ice-slab',x,y,h,[rect(0,-h*.29,h*1.20,h*.58)],{noShadow:true,flat:true,flip,prefix:flip?'back-':'',label:'ผาน้ำแข็งแตก'});
 for(const [x,y,h] of [[783,297,53],[653,538,48],[584,365,35],[1104,331,44],[1490,555,37],[397,690,39],[166,541,48],[472,782,48]])add('ice-boulders',x,y,h,[rect(0,-h*.24,h*1.4,h*.44)],{flat:true,noShadow:true,label:'กลุ่มผลึกธารน้ำแข็ง'});
 // Same waystones as Winterstorm, sized to the same character-relative height.
 for(const [x,flip] of [[802,false],[898,true]])add('waystone',x,897,55,[circle(9,0,-5)],{flip,prefix:flip?'back-':'',label:'เสาผลึกทางช่องผาพายุเหมันต์'});
 const boss=(x,y,p=0)=>((x-1325)/(185+p))**2+((y-735)/(107+p))**2<1;
 const protectedSites=[[1290,219,165],[1375,286,70],[272,247,91],[453,527,112],[1019,381,77],[1280,443,76],[1130,552,61],[585,617,63],[850,890,75],[1019,705,47]];
 const occupied=[];
 const open=(x,y,r)=>!boss(x,y,r+18)&&!protectedSites.some(([u,v,k])=>Math.hypot(x-u,y-v)<k+r)&&!occupied.some(([u,v,k])=>Math.hypot(x-u,y-v)<(r+k)*.84);
 // Natural compact clusters all across the large expedition field, keeping wide combat pockets.
 const centers=[[101,125],[290,62],[482,96],[665,61],[917,95],[1100,84],[1545,94],[1611,275],[1590,376],[1460,414],[1555,561],[1615,755],[1480,890],[1200,890],[1050,890],[700,888],[450,878],[254,890],[103,791],[81,642],[86,349],[170,315],[425,245],[627,215],[791,177],[985,242],[1055,302],[830,410],[625,421],[208,455],[380,393],[330,602],[124,634],[260,775],[603,755],[727,617],[936,598],[1056,484],[1522,529],[925,776],[1140,616],[1513,832],[548,859],[780,835],[475,340],[708,460],[960,348]];
 for(const [cx,cy] of centers)for(let i=0;i<8;i++){
  const a=rnd()*Math.PI*2,d=Math.sqrt(rnd()),x=cx+Math.cos(a)*d*(62+rnd()*40),y=cy+Math.sin(a)*d*(42+rnd()*29),h=pick([21,28,36,45,52]);
  if(x<18||x>1653||y<18||y>930||!open(x,y,h*.38))continue;
  const k=pick(['ice-boulders','ridge','mesa','rock','rock','crystal']);
  const hit=k==='ice-boulders'?rect(0,-h*.24,h*1.2,h*.41):k==='crystal'?circle(Math.max(5,h*.12)):rect(0,-h*.13,h*.52,h*.33);
  add(k,x,y,h,[hit],{prefix:'scatter-',flat:k==='ice-boulders',noShadow:true,label:'หินและผลึกน้ำแข็ง'});occupied.push([x,y,h*.44]);
 }
 // Sparse alpine pines at the lower edge and sheltered pockets, not a dense forest.
 for(const [cx,cy] of [[70,111],[420,163],[616,164],[856,243],[1455,373],[1570,520],[1530,840],[1200,866],[950,850],[590,818],[218,823],[78,729],[357,602],[618,456],[188,344],[985,721],[1110,579]])for(let j=0;j<6;j++){
  const x=cx+rnd()*104-52,y=cy+rnd()*75-37,h=pick([35,42,52,61]);if(x<18||x>1653||y<18||y>930||!open(x,y,h*.32))continue;
  add(pick(['fir','fir','pine']),x,y,h,[circle(Math.max(5,h*.11))],{prefix:'scatter-',flip:rnd()<.5,canopyAlpha:.3,ay:.94,label:'สนชายธารน้ำแข็ง'});occupied.push([x,y,h*.35]);
 }
 // High snowy cliffs around the edge; leave the three exact openings.
 for(let side=0;side<4;side++){
  const horizontal=side<2,limit=horizontal?1672:941,exit=side===0?-1000:side===1?850:side===2?493:449;
  for(let j=0;j<=limit;j+=31){if(Math.abs(j-exit)<95)continue;const x=horizontal?j:side===2?8:1664,y=horizontal?side===0?24:951:j,k=pick(['snow-ridge','ice-boulders','ridge','mesa','rock']);add(k,x,y,pick([37,46,59,71]),[horizontal?rect(0,-12,34,32):rect(0,-12,32,34)],{prefix:'rim'+side+'-',noShadow:true,flat:k==='ice-boulders'||k==='snow-ridge',label:'ขอบภูเขาน้ำแข็ง'})}
 }
 // Fine floor details include only walk-through frost accents, concentrated near clusters.
 for(let i=0;i<1050;i++){const x=18+rnd()*1636,y=18+rnd()*905,key=pick(['grass','flowers','rock','crystal']);add(key,x,y,pick([4,6,8,11]),[],{prefix:'detail-',flat:true,flip:rnd()<.5})}
 return {layout,sprites};
}
