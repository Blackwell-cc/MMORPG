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
 const layout={id,width,height,spawn:{...pt(1505,451),clearRadius:135},paintedInGround:false,
 links:[gate("thunder-east","ที่ราบอัสนีบาต",1612,451,1505,451,"thunder-plateau-01"),
 gate("north-trail","ทางเหนือ",416,35,416,105),gate("west-trail","ทางตะวันตก",35,451,112,451),gate("south-trail","ทางใต้",1162,910,1162,835)],
 landmarks:[mark("brazier","แท่นอัคคีโบราณ",515,522),mark("temple","ซากวิหารไฟ",775,250),mark("cliff","ผาหมื่นไอร้อน",1090,565),
 mark("spring","บ่อน้ำพุร้อน",415,704),mark("lava","บ่อลาวา",235,239),mark("crystal","ผลึกเพลิง",713,743)],defs:{},props:[]};
 const sprites={};let seed=7301;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 const add=(key,x,y,h,colliders=[],o={})=>{
   const item=art[key],H=Y(h),W=Math.round(H*item.cell[0]/item.cell[1]),name=(o.prefix??"")+key+"-"+h;
   if(!sprites[name]){
    sprites[name]={id:name,file:item.file,cell:item.cell,anchor:[Math.round(item.cell[0]*(o.ax??.5)),Math.round(item.cell[1]*(o.ay??.98))],worldHeight:H,worldWidth:W,
      ...(o.canopyAlpha?{canopyAlpha:o.canopyAlpha}:{}),layer:o.flat?"deck":"depth",shadow:o.flat||o.noShadow?null:[Math.round(W*.38),Math.round(W*.08)]};
    layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...pt(x,y),...(o.flip?{flip:true}:{})});
 };
 const contours=read(root+"cliffs.json");
 function ledge(key,x,y,h,flip=false){
   const boxes=contours[key].map(([u,v,w,d])=>rect(u*h*(flip?-1:1),v*h,w*h,d*h));
   add(key,x,y,h,boxes,{flat:true,flip,ay:1,prefix:flip?"back-":"",label:"ผาหินร้อน"});
 }
 // Landmarks match the approved V3 composition. Keep the paths around each footprint.
 add("brazier",515,468,205,[rect(0,-31,141,59)],{noShadow:true,canopyAlpha:.36,label:"แท่นอัคคีโบราณ"});
 add("temple",780,211,195,[rect(-142,-16,47,32),rect(-69,-16,38,33),rect(59,-17,38,34),rect(137,-16,46,33)],{noShadow:true,canopyAlpha:.32,label:"ซากวิหารไฟ"});
 ledge("cliff",952,591,347);
 add("spring",254,733,208,[rect(0,-50,164,86),rect(-75,-65,37,77),rect(72,-41,40,62)],{noShadow:true,canopyAlpha:.4,label:"บ่อน้ำพุร้อน"});
 for(const [x,y,h] of [[191,232,99],[155,773,82]])add("lava",x,y,h,[rect(0,-h*.30,h*1.33,h*.58)],{flat:true,label:"บ่อลาวา"});
 for(const [x,y,h] of [[500,115,50],[1068,216,75],[970,577,60],[687,704,69],[122,427,56],[623,865,47],[142,130,55]])add("ember-crystal",x,y,h,[circle(h*.18)],{label:"ผลึกเพลิง"});
 for(const [x,y,h] of [[301,130,102],[1042,174,105],[241,865,110],[843,940,112],[397,233,83]])add("tree-warm",x,y,h,[circle(h*.13)],{canopyAlpha:.3,label:"ไม้ยืนต้นไหม้"});
 for(const [x,y,h] of [[352,307,62],[713,371,65],[689,675,75],[1077,678,68],[1302,328,72],[1398,168,66],[1506,257,60],[1253,831,74],[1473,812,61],[1229,699,55],[1543,589,58],[749,902,46]]){
   ledge(x<1130?"ridge-warm":"ridge",x,y,h);
 }
 for(const [x,y,h] of [[1363,115,52],[1498,120,42],[1556,685,48],[960,759,44],[323,412,38],[695,532,42],[1340,552,46],[1244,878,51],[532,865,56],[1480,385,29]])ledge(x<1130?"shelf-warm":"shelf",x,y,h);
 add("coil",986,749,60,[circle(14)],{label:"ชิ้นส่วนโลหะโบราณ"});
 // Individual short outcrops make the western volcanic shoulder denser without blocking the paths.
 for(const [x,y,h] of [[62,129,82],[70,326,62],[74,570,73],[48,689,68],[67,837,103],[300,70,54],[607,44,66],[1097,54,59],[1335,66,53],[1550,78,52],[1489,910,61],[385,928,62],[1063,919,68],[840,848,37],[1520,336,35],[1342,688,38]]) {
   ledge(x<1130?"ridge-warm":"ridge",x,y,h);
 }
 for(const [x,y,h] of [[92,259,29],[122,292,36],[256,91,37],[592,96,36],[371,823,42],[170,575,32],[401,849,29],[1107,151,31],[111,823,26],[560,535,25],[1057,619,24]]) {
   add("ember-crystal",x,y,h,[circle(6)],{label:"ผลึกเพลิง"});
 }
 for(const [x,y] of [[55,160],[148,285],[78,360],[250,270],[387,288],[521,428],[639,438],[712,609],[922,230],[1165,178],[1328,225],[1482,209],[1525,589],[1210,693],[1048,803],[736,866],[378,810],[178,807],[195,584]]) {
   for(let n=0;n<16;n++){
     const u=x+rnd()*119-60,v=y+rnd()*64-32;
     add(pick(["rock","flowers","grass","grass"])+(u<1130?"-warm":""),u,v,pick([14,20,25,31]),[],{flat:true,prefix:"detail-",flip:rnd()<.5});
   }
 }
 // Same paired flags as Thunder Plateau, beside the horizontal trail at the far east.
 for(const y of [405,500])add("flag",1547,y,60,[circle(7)],{ax:.34,label:"ด่านธงอัสนี"});
 // Open trail corridors on every border. No visual gate or barricade in the future directions.
 for(let side=0;side<4;side++){
   const horizontal=side<2,limit=horizontal?1672:941;
   for(let j=0;j<limit;j+=34){
     const exit=horizontal?(side===0?416:1162):451;
     if(Math.abs(j-exit)<95)continue;
     const x=horizontal?j:side===2?12:1660,y=horizontal?(side===0?24:950):j;
     const warm=x<1120;const key=pick(["shelf","rock","ridge","rock","grass"])+(warm?"-warm":"");
     add(key,x,y,pick([33,45,55,67]),[horizontal?rect(0,-11,35,27):rect(0,-12,29,36)],{prefix:"rim"+side+"-",noShadow:true,label:"ขอบผาหิน"});
   }
 }
 for(let i=0;i<900;i++){
   const x=25+rnd()*1622,y=25+rnd()*895;
   const key=pick(["flowers","grass","grass","rock"])+(x<1100?"-warm":"");
   add(key,x,y,pick([7,10,13,17,22]),[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 }
 for(const [x,y] of [[99,270],[315,362],[561,480],[656,759],[899,171],[1198,314],[1240,582],[1490,750],[1372,151],[1096,791]]){
   for(let n=0;n<23;n++){
     const u=x+rnd()*80-40,v=y+rnd()*60-30;
     add(pick(["flowers","grass"])+(u<1100?"-warm":""),u,v,pick([11,15,20]),[],{flat:true,prefix:"detail-"});
   }
 }
 return {layout,sprites};
}

