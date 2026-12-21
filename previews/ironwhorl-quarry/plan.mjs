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
 const layout={id,width,height,spawn:{...point(836,143),clearRadius:115},paintedInGround:false,
   links:[gate("camp-road","ค่ายกระโจม",836,70,836,143,"caravan-camp-01"),
     gate("storm-road","ที่ราบอัสนีบาต",98,430,169,430,"thunder-plateau-01")],
   landmarks:[mark("spiral","ลานเกลียวเหล็ก",616,580),mark("crane","ปั้นจั่นเหมือง",815,479),
     mark("forge","โรงตีเหล็ก",1315,229),mark("swords","สุสานดาบ",287,675),
     mark("fossil","ลานซากดึกดำบรรพ์",1194,415),mark("vein","สายแร่เสาเหล็ก",1100,709)],defs:{},props:[]};
 const sprites={};
 let state=10537;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function add(key,x,y,h,colliders=[],o={}){
   const {file,cell,anchor}=local[key]??library[key];
   const name=(o.prefix??"")+key+"-"+h,H=Y(h),W=H*cell[0]/cell[1];
   if(!sprites[name]){
     sprites[name]={id:name,file:local[key]?file:"../six-fields/"+file,cell,
       anchor:anchor??[Math.round(cell[0]*(o.ax??.5)),Math.round(cell[1]*(o.ay??.9))],
       worldHeight:H,worldWidth:W,...(o.canopyAlpha ? {canopyAlpha:o.canopyAlpha} : {}),layer:o.water?"water":o.flat?"deck":"depth",
       shadow:o.flat||o.rim||o.noShadow?null:[Math.round(W*.36),Math.round(W*.08)]};
     layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...point(x,y),...(o.flip?{flip:true}:{})});
 }

 const contours=read(root+"cliffs.json");
 function ledge(key,x,y,h,flip=false){
   const boxes=contours[key].map(([u,v,w,d])=>rect(u*h*(flip?-1:1),v*h,w*h,d*h));
   add(key,x,y,h,boxes,{flat:true,flip,ay:1,label:"แนวผา",prefix:flip?"back-":""});
 }

 for(const [x,y,h,back] of [[439,439,114,0],[466,488,96,1],[523,534,84,1],[615,540,83,0],[703,486,90,0],
   [1030,390,100,0],[1096,329,77,0],[864,256,96,1],[528,124,88,0],[1043,215,95,0],
   [982,590,81,1],[1545,371,77,0],[650,839,91,1],[216,551,90,0],[1252,158,90,0]]){
   ledge("ridge",x,y,h,!!back);
 }
 for(const [x,y,h] of [[281,136,72],[155,265,55],[468,230,51],[528,617,51],[378,411,71],
    [991,568,70],[565,757,67],[1490,797,58],[105,583,51],[1166,102,64],[320,886,51],[311,63,70]]){
   ledge("shelf",x,y,h);
 }
 add("banner",794,91,72,[round(6)],{ax:.79});
 add("banner",878,91,72,[round(6)],{ax:.79,flip:true});
 add("wagon",962,101,63,[rect(0,-6,56,19)],{label:"เกวียนค่าย"});
 for(const y of [385,475])add("flag",102,y,52,[round(6)],{ax:.34});
 for(const [x,y,h] of [[44,320,88],[64,213,81],[114,186,55],[36,559,73]])add("crystal",x,y,h,[round(h*.18)]);
 add("spiral",580,455,228,[rect(0,-26,193,79),rect(0,-88,146,56)],{label:"เกลียวเหล็ก",canopyAlpha:.33});
 add("crane",768,427,196,[rect(17,-9,92,48)],{label:"ปั้นจั่นเหมือง",canopyAlpha:.3});
 add("forge",1438,180,171,[rect(0,-24,192,65)],{label:"โรงตีเหล็ก",canopyAlpha:.33});
 add("anvil",1346,204,43,[round(13)],{label:"ทั่งตีเหล็ก"});
 add("cart",1450,270,39,[],{label:"รถแร่",ay:.843,noShadow:true});
 add("swords",157,790,170,[rect(0,-6,112,42)],{canopyAlpha:.32});
 add("swords",462,841,92,[rect(0,-5,58,24)],{flip:true});
 add("cog",343,851,119,[rect(0,-8,182,42)],{label:"เฟืองโบราณ",canopyAlpha:.32});
 for(const [x,y,h] of [[1094,858,89],[1163,806,113],[1234,759,122],[1325,709,124],[1381,671,94],[1493,637,157],[1568,606,109]]){
   add("columns",x,y,h,[rect(0,-11,h*.82,h*.35)],{canopyAlpha:.35,label:"เสาแร่เหล็ก"});
 }
 for(const [x,y,h] of [[1287,859,56],[1439,758,50],[1385,447,47],[1258,336,40]])add("ribs",x,y,h,[rect(0,-6,h*1.65,h*.38)],{noShadow:true});
 for(const [x,y,h] of [[1064,618,66],[1545,850,81],[417,473,55]])add("shell",x,y,h,[round(h*.34)]);
 for(const [x,y] of [[739,518],[680,164],[611,640],[1183,569],[998,423],[940,777],[1424,210]])add("shield",x,y,38,[round(14)]);
 for(const [x,y,h] of [[188,349,34],[280,319,38],[424,505,39],[1541,466,46],[522,583,23],[381,622,30],[1244,657,37],[837,241,32],[709,98,33],[83,674,39],[746,761,27],[908,589,42],[191,150,22],[1420,491,37],[705,826,38],[796,412,31],[1093,108,27],[1122,388,28],[1154,191,27],[932,481,33]])add("rock",x,y,h,[round(h*.32)],{flip:rnd()<.5});
 for(let side=0;side<4;side++){
   const horizontal=side<2;
   for(let j=0;j<=(horizontal?1672:941);j+=35){
     if((side===0&&Math.abs(j-836)<105)||(side===2&&Math.abs(j-430)<85))continue;
     const x=horizontal?j:side===2?10:1662,y=horizontal?(side===0?29:950):j;
     const low=side===0&&Math.abs(j-836)<260||side===1&&Math.abs(j-836)<92||!horizontal&&Math.abs(j-435)<56;
     add(low?"rock":pick(["shelf","rock","rock","flowers","ridge","rock"]),x,y,low?27:pick([33,48,57,71]),[horizontal?rect(0,-13,36,30):rect(0,-11,30,36)],{prefix:"rim"+side+"-",rim:true,label:"ขอบเหมือง"});
     add(pick(["flowers","rock"]),x+9,y+rnd()*23,pick([14,20,25]),[],{flat:true});
   }
 }
 const scatter=(x,y,sz)=>add(pick(["flowers","flowers","rock"]),x,y,sz,[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 for(const [cx,cy] of [[250,209],[87,125],[671,85],[1098,145],[1501,224],[1257,411],[1232,497],[1161,648],[1328,698],[1601,716],[1282,820],[1106,810],[370,499],[305,411],[574,560],[717,612],[411,790],[962,331],[449,155],[215,472]]){
   for(let i=0;i<15;i++)scatter(cx+rnd()*116-58,cy+rnd()*47-19,pick([8,12,16,20]));
 }
 for(let j=0;j<640;j++)scatter(rnd()*1672,25+rnd()*900,pick([5,8,10,12]));
 return {layout,sprites};
}
