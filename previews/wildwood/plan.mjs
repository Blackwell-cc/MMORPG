import {root as shared,read} from "../six-fields/common.mjs";
import {root,width,height,id} from "./roads.mjs";
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941);
const rect=(dx,dy,w,h)=>({shape:"rect",dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)});
const round=r=>({shape:"circle",dx:0,dy:0,r:X(r)});
const point=(x,y)=>({x:X(x),y:Y(y)});
const mark=(id,name,x,y)=>({id,name,...point(x,y)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...point(x,y),radius:60,arrive:point(u,v),to});
export function plan(){
 const library=read(shared+"props/catalog.json"),local=read(root+"props.json");
 const layout={id,width,height,spawn:{...point(683,540),clearRadius:180},paintedInGround:false,
   links:[gate("sun-arch","ซากนครสุริยศิลา",1455,480,1405,485,"sun-ruins-01"),
     gate("high-pass","ช่องเขาคบไฟคู่",640,82,640,128),
     gate("ivy","เสาศิลาเถาวัลย์",880,847,855,808)],
   landmarks:[mark("heart","ลานพฤกษา",683,540),mark("spring","ตาน้ำใต้รากไม้",274,306),
     mark("relics","เสาสุริยัน",1294,299),mark("log","ขอนไม้เห็ดแดง",338,767),
     mark("stag","กวางผู้พิทักษ์",1257,761)],defs:{},props:[]};
 const sprites={};
 let state=10537;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function add(key,x,y,h,colliders=[],o={}){
   const {file,cell,anchor}=local[key]??library[key];
   const name=(o.prefix??"")+key+"-"+h,H=Y(h),W=H*cell[0]/cell[1];
   if(!sprites[name]){
     sprites[name]={id:name,file:local[key]?file:"../six-fields/"+file,cell,
       anchor:anchor??[Math.round(cell[0]*(o.ax??.5)),Math.round(cell[1]*(o.ay??.9))],
       worldHeight:H,worldWidth:W,...(o.canopyAlpha ? {canopyAlpha:o.canopyAlpha} : {}),layer:o.flat?"deck":"depth",
       shadow:o.flat||o.rim||o.noShadow?null:[Math.round(W*.36),Math.round(W*.08)]};
     layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...point(x,y),...(o.flip?{flip:true}:{})});
 }
 // Only block the root bases. The canopy is a depth sprite and fades over the player.
 add("elder",682,478,350,[rect(0,-14,118,70),rect(0,3,208,39),rect(0,10,265,18)],{ay:.89,canopyAlpha:.28,label:"ต้นพฤกษาบรรพกาล"});
 add("spring",279,239,185,[rect(0,-17,149,94),rect(0,-9,198,59),rect(0,18,112,37)],{ay:.78,label:"ตาน้ำใต้รากไม้"});
 add("guardian",1253,704,208,[rect(0,-14,185,54),rect(48,-34,61,56)],{ay:.878,label:"กวางผู้พิทักษ์"});
 add("log",337,724,125,[rect(0,-16,180,43),rect(55,-4,62,38)],{ay:.87,label:"ขอนไม้เห็ดแดง"});
 for(const [x,y,h] of [[1152,275,48],[1205,236,83],[1246,277,53],[1325,227,113],[1398,257,75],[1386,438,36]]){
   add("column",x,y,h,[round(Math.max(6,h*.15))],{ay:.946,label:"เสาสุริยัน",flip:x%2===0});
 }
 // Same arch dimensions in world units as its partner in Sun Ruins.
 add("roots",1539,499,101,[rect(-37,-4,34,18),rect(37,-4,34,18)],{ay:.95,flip:true,label:"ซุ้มรากไม้"});
 for(const x of [614,669])add("brazier",x,78,34,[round(7)],{label:"คบไฟช่องเขา"});
 for(const x of [838,915])add("column",x,892,68,[round(11)],{ay:.946,label:"เสาศิลาเถาวัลย์",flip:x>880});
 const trees={
   plum:[[390,157],[157,364],[782,732]],
   fir:[[117,129],[226,476],[391,388],[492,192],[609,633],[537,784],[202,851],[934,725],[1100,860],[1086,552],[1047,216],[1241,415],[1467,343],[1478,162],[1437,652],[1575,762],[1103,136],[108,745],[479,815],[756,853],[1027,334],[228,572],[1544,422]],
   "silver-birch":[[110,453],[289,598],[582,769],[908,311],[932,169],[1329,375],[1156,124],[420,865],[1504,721],[506,412],[426,231],[1310,880],[747,647]],
   elm:[[79,319],[1602,309],[967,868],[84,836],[1615,564],[374,609],[1018,726],[1410,109]]
 };
 for(const [k,list] of Object.entries(trees))for(const [x,y] of list){
   const h=k==="plum"?61:pick(k==="fir"?[52,63,75]:[47,59,64]);
   add(k==="fir"&&x%2===0?"spruce":k,x,y,h,[round(k==="plum"?7:5)],{flip:rnd()<.5,label:k==="plum"?"ต้นเหมย":"โคนไม้"});
 }
 for(const [x,y] of [[206,477],[280,219],[354,160],[487,194],[572,641],[646,672],[986,690],[1084,304],[1281,393],[1430,189],[1590,636],[1032,603],[158,609],[407,729],[1398,716],[962,395],[1285,230],[301,579],[776,308],[947,539],[1493,751]]){
   const h=pick([14,19,23]);add("rock",x,y,h,[rect(0,-h*.2,h*1.2,h*.55)],{flip:rnd()<.5,label:"หิน"});
 }
 for(const [x,y] of [[164,613],[1003,408],[1045,596],[698,806],[900,752],[1431,714],[827,154],[1157,311],[342,677]]){
   add("mushroom-stump",x,y,27,[round(6)],{label:"ตอไม้",flip:rnd()<.5});
 }
 for(const [x,y] of [[1192,270],[1293,269],[1340,244],[1363,441],[855,883],[929,873]]){
   for(let j=0;j<3;j++)add("slate",x+(j-1)*10,y-(j-1)*5,12,[],{flat:true,flip:rnd()<.5,label:"หินปูทาง"});
 }
 // Per-piece collision at the bases of the outer tree line. Leave the three approaches clear.
 for(let side=0;side<4;side++){
   const horizontal=side<2,max=horizontal?1672:941;
   const u=[640,880,-200,480][side];
   for(let j=0;j<=max;j+=25){
     if(Math.abs(j-u)<(side===1?86:57))continue;
     const inset=pick([22,26,31]);
     const x=horizontal?j:side===2?inset:1672-inset;
     const y=horizontal?(side===0?inset+13:941-inset+24):j;
     const k=pick(["spruce","fir","spruce","elm","bush"]);
     add(k,x,y,pick([60,72,83]),[horizontal?rect(0,-15,26,36):rect(side===2?-11:11,0,41,26)],
       {prefix:"rim"+side+"-",flip:horizontal&&rnd()<.5,rim:true,label:"แนวป่า"});
     const dx=horizontal?0:side===2?-30:30,dy=horizontal?side===0?-25:42:0;
     add(pick(["fir","elm","spruce"]),x+dx+10,y+dy+7,86,[],{flip:rnd()<.5,rim:true});
     add(pick(["bush","fern","bracken","moss","rock"]),x-dx*.7,y-dy*.72,36,[],{flat:true,flip:rnd()<.5});
   }
 }
 for(const x of [505,573,718,772])add("rock",x,60,60,[rect(0,-13,68,41)],{label:"ผาหิน",flip:x>640});
 for(let i=0;i<1080;i++){
   const x=rnd()*1570+50,y=rnd()*818+62;
   if(layout.links.some(g=>Math.hypot(g.x-X(x),g.y-Y(y))<300))continue;
   const k=pick(["moss","daisy","fern","blossoms","bracken","buttercups","daisy","moss"]);
   add(k,x,y,pick([9,11,14,17]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
 }
 for(const [x,y,r] of trees.plum.map(([x,y])=>[x,y,49])){
   for(let j=0;j<11;j++){
     const u=rnd()*Math.PI*2,d=rnd()*r;
     add("blossoms",x+Math.cos(u)*d,y+Math.sin(u)*d*.31,pick([6,9,12]),[],{flat:true,flip:rnd()<.5});
   }
 }
 return {layout,sprites};
}
