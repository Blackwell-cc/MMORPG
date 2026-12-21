import {read} from "../six-fields/common.mjs";
import {root,width,height,id} from "./roads.mjs";
const X=x=>Math.round(width*x/1672),Y=y=>Math.round(height*y/941);
const rect=(dx,dy,w,h)=>({shape:"rect",dx:X(dx),dy:Y(dy),w:X(w),h:Y(h)});
const circle=(r,dx=0,dy=0)=>({shape:"circle",dx:X(dx),dy:Y(dy),r:X(r)});
const pt=(x,y)=>({x:X(x),y:Y(y)});
const gate=(id,label,x,y,u,v,to=null)=>({id,label,...pt(x,y),radius:60,arrive:pt(u,v),to});
const mark=(id,name,x,y)=>({id,name,...pt(x,y)});
export function plan(){
 const art=read(root+"props.json");
 const layout={id,width,height,spawn:{...pt(864,822),clearRadius:142},paintedInGround:false,
 links:[gate("frost-south","แอ่งเกลือเหมันต์",864,910,864,822,"frostglass-basin-01"),
 gate("north-trail","ทางเหนือ",945,34,945,101),gate("west-trail","ทางตะวันตก",35,449,116,449),gate("east-trail","ทางตะวันออก",1637,432,1556,432)],
 landmarks:[mark("pavilion","ศาลาม่านเงา",668,365),mark("mirror","กระจกหินดำ",1312,510),mark("ruins","ซากศาลาหิน",356,698),
 mark("plum","ซุ้มเหมยสนธยา",780,655),mark("waterfall","ธารน้ำรัตติกาล",284,355),mark("pond","บ่อน้ำเงา",1395,712)],defs:{},props:[]};
 const sprites={};let seed=8591;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const add=(key,x,y,h,colliders=[],o={})=>{
   const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??"")+key+"-"+h;
   if(!sprites[name]){
    sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,
      ...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{}),layer:o.flat?"deck":"depth",shadow:o.flat||o.noShadow?null:[Math.round(W*.38),Math.round(W*.075)]};
    layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 const contours=read(root+"cliffs.json");
 function ledge(key,x,y,h,flip=false){
   const boxes=contours[key].map(([u,v,w,d])=>rect(u*h*(flip?-1:1),v*h,w*h,d*h));
   add(key,x,y,h,boxes,{flat:true,flip,ay:1,prefix:flip?"back-":"",label:"แนวหินม่านเงา"});
 }
 // Large roofed landmarks have blocked footprints and fade if behind the player.
 add("pavilion",663,327,253,[rect(0,-34,220,77)],{noShadow:true,canopyAlpha:.29,label:"ศาลาม่านเงา"});
 add("mirror",1310,462,174,[rect(0,-50,182,69)],{noShadow:true,canopyAlpha:.36,label:"กระจกหินดำ"});
 add("ruins",356,664,165,[rect(0,-48,165,70)],{noShadow:true,canopyAlpha:.37,label:"ซากศาลาหิน"});
 add("twisted-plum",748,618,198,[circle(29,0,-9)],{canopyAlpha:.27,label:"เหมยเงาโบราณ"});
 add("twisted-plum",919,644,107,[circle(17)],{canopyAlpha:.29,flip:true,prefix:"back-",label:"เหมยสนธยา"});
 add("waterfall",245,331,155,[rect(0,-43,123,77)],{noShadow:true,label:"ธารน้ำรัตติกาล"});
 add("waterfall",1390,694,85,[rect(0,-25,77,46)],{noShadow:true,label:"บ่อน้ำเงา"});
 for(const [x,y,h] of [[316,159,81],[1096,145,85],[1085,435,105],[425,472,91],[690,735,90],[1130,587,86],[1505,237,78],[1601,361,80],[156,691,60],[539,807,69],[1019,792,66],[1276,823,52]]){
   ledge(y<690?"shadow-ledge":"ridge",x,y,h);
 }
 for(const [x,y,h] of [[392,120,56],[828,76,59],[1513,99,55],[1370,256,58],[1225,592,62],[561,436,60],[913,475,49],[523,700,58],[1491,565,63],[211,843,65],[1104,821,53],[1540,828,58],[686,900,55]]){
   ledge(y<690?"mesa-shadow":"mesa",x,y,h,true);
 }
 for(const [x,y,h] of [[529,325,37],[876,299,45],[1087,446,43],[1460,354,36],[627,693,35],[1049,603,38],[1438,653,33],[300,180,42],[1595,203,34],[218,770,27],[1224,837,33]])add(y<690?"crystal-shadow":"crystal",x,y,h,[circle(h*.15)],{label:"ผลึกม่านเงา"});
 // Reciprocal lamps from the icy basin bracket the south-bound road.
 for(const x of [810,919])add("stoneLamp",x,886,57,[circle(8)],{label:"โคมชายแอ่งเกลือ"});
 for(const [x,y] of [[510,278],[831,310],[1165,467],[1383,453],[294,618],[465,592]])add("stoneLamp",x,y,39,[circle(6)],{label:"โคมศาลา"});
 // Tree trunks carry collision, canopies fade while the player walks behind.
 const trees=[];
 const tree=(key,x,y,h,flip=false)=>{
   add(key,x,y,h,[circle(Math.max(7,h*.11))],{flip,canopyAlpha:.28,ay:.94,label:"ป่าสนและเหมย"});
   trees.push([x,y,h]);
 };
 for(const [x,y,h] of [[435,300,144],[846,285,138],[508,176,126],[731,120,117],[1398,318,116],[566,441,116],[1274,155,108],[1524,544,100],[698,806,87],[1613,626,92],[352,502,82]])tree("plum",x,y,h,rnd()<.5);
 // Clusters leave spacious fight clearings; omit path intersections later.
 const groups=[
 [115,117,100,77,10],[407,65,95,44,11],[618,49,85,42,9],[1118,60,102,51,10],[1470,63,115,47,12],
 [1581,181,60,76,10],[1613,329,55,61,7],[1527,603,95,83,10],[1601,749,65,100,12],
 [1525,866,104,50,12],[1268,880,122,57,12],[1008,891,65,42,8],[677,865,100,52,12],[474,878,115,58,12],[242,877,110,58,12],[74,756,73,100,11],
 [88,577,65,90,9],[124,411,64,46,8],[85,285,73,70,9],[319,401,65,45,8],[463,548,65,67,8],
 [954,181,54,58,8],[1083,314,71,49,8],[1508,381,58,50,8],[1190,700,64,68,8],[566,782,65,49,8],[995,723,63,51,7],
 [207,128,72,57,7],[528,83,80,55,8],[830,95,70,65,8],[1165,244,60,55,8],[1441,271,64,48,8],[1488,480,62,48,7],[91,159,55,45,7],[325,539,65,58,7],[1300,755,70,46,7],[1434,100,50,40,7],[1021,98,59,50,7],[200,720,50,49,7]
 ];
 const guarded=[[663,327,196],[1310,462,137],[356,664,121],[748,618,95],[245,331,98],[1390,694,65]];
 for(const [cx,cy,rx,ry,n] of groups)for(let j=0;j<n;j++){
   const a=rnd()*Math.PI*2,d=Math.sqrt(rnd()),x=cx+Math.cos(a)*rx*d,y=cy+Math.sin(a)*ry*d,h=pick([46,58,72,88,102]);
   if(x<17||x>1655||y<15||y>939)continue;
   if(guarded.some(([u,v,r])=>Math.hypot(x-u,y-v)<r))continue;
   if(trees.some(([u,v,k])=>Math.hypot(x-u,y-v)<Math.max(20,(k+h)*.15)))continue;
   const key=y>750?pick(["fir","fir","pine"]):pick(["fir-shadow","fir-shadow","pine-shadow","plum","plum"]);
   tree(key,x,y,h,rnd()<.5);
 }
 // Natural gaps are aligned with all four exits. No fences or blocked art.
 for(let side=0;side<4;side++){
   const horizontal=side<2,limit=horizontal?1672:941;
   const exit=horizontal?(side===0?945:864):(side===2?449:432);
   for(let j=0;j<limit;j+=42){
    if(Math.abs(j-exit)<105)continue;
    const x=horizontal?j:side===2?11:1661,y=horizontal?(side===0?24:949):j;
    const key=pick(["mesa","ridge","rock","rock"])+(y<743?"-shadow":"");
    add(key,x,y,pick([32,44,54,63]),[horizontal?rect(0,-12,43,31):rect(0,-12,31,43)],{prefix:"rim"+side+"-",noShadow:true,label:"ขอบป่า"});
   }
 }
 for(let i=0;i<1040;i++){
   const x=25+rnd()*1622,y=25+rnd()*895,key=pick(["flowers","flowers","grass","rock"])+(y<735?"-shadow":"");
   add(key,x,y,pick([6,9,13,18,20]),[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 }
 for(const [x,y] of [[160,185],[429,221],[520,352],[751,229],[1040,386],[1170,242],[1455,351],[1510,594],[1098,661],[840,674],[467,633],[344,793],[600,861]])for(let j=0;j<23;j++){
   const u=x+rnd()*92-46,v=y+rnd()*58-29;
   add(pick(["flowers","grass","rock"])+(v<735?"-shadow":""),u,v,pick([9,14,20,25]),[],{flat:true,prefix:"detail-"});
 }
 return {layout,sprites};
}

