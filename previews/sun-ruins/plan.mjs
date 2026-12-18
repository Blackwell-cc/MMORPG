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
 const layout={id,width,height,spawn:{...point(715,480),clearRadius:180},paintedInGround:false,
   links:[gate("plum-arch","เนินเหมยชายสน",1477,464,1412,469,"plum-ridge-01"),
     gate("mountain","ช่องเขาคบไฟคู่",575,78,575,137),
     gate("wildwood","ซุ้มรากไม้ตะวันตก",216,480,271,480),
     gate("caravan","ด่านธงสุริยัน",985,862,955,800)],
   landmarks:[mark("plaza","ลานสุริยัน",715,480),mark("mask","เศียรผู้พิทักษ์",298,322),
     mark("portico","วิหารเถาวัลย์",1240,261),mark("fountain","บ่อบัวโบราณ",327,782),
     mark("stag","กวางปีกศิลา",1215,746)],defs:{},props:[]};
 const sprites={};
 let state=10537;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function add(key,x,y,h,colliders=[],o={}){
   const {file,cell,anchor}=local[key]??library[key];
   const name=(o.prefix??"")+key+"-"+h,H=Y(h),W=H*cell[0]/cell[1];
   if(!sprites[name]){
     sprites[name]={id:name,file:local[key]?file:"../six-fields/"+file,cell,
       anchor:anchor??[Math.round(cell[0]*(o.ax??.5)),Math.round(cell[1]*(o.ay??.9))],
       worldHeight:H,worldWidth:W,layer:o.flat?"deck":"depth",
       shadow:o.flat||o.rim||o.noShadow?null:[Math.round(W*.36),Math.round(W*.08)]};
     layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...point(x,y),...(o.flip?{flip:true}:{})});
 }
 // The gold pavement is a separate, completely walkable ground decal.
 add("mosaic",715,480,152,[],{ay:.5,flat:true,label:"โมเสกสุริยัน"});
 add("sun",715,404,226,[rect(-86,-13,105,39),rect(82,-13,101,39)],{ax:.515,ay:.933,label:"ฐานซุ้มสุริยัน",noShadow:true});
 add("mask",267,268,187,[rect(7,-15,116,54),rect(47,-3,66,45)],{ay:.866,label:"เศียรศิลา"});
 add("pillar",379,277,108,[round(16)],{ax:.26,ay:.935,label:"เสาเอียง"});
 add("stag",1215,702,174,[rect(0,-12,127,40)],{ay:.924,label:"ฐานกวางปีก"});
 add("fountain",327,721,150,[rect(0,-9,142,68),rect(0,-8,163,40)],{ay:.79,label:"บ่อบัว"});
 add("lintel",1241,240,151,[rect(-45,-8,35,25),rect(45,-8,35,25)],{ay:.945,label:"เสาวิหาร",noShadow:true});
 for(const [x,y,h] of [[476,438,53],[543,571,39],[920,556,57],[984,431,49],[1136,686,40],[1321,693,48],[648,764,41],[1122,231,37],[392,287,27]]){
   add("drum",x,y,h,[rect(0,-5,h*.99,h*.4)],{label:"ซากเสา",flip:x%2===0});
 }
 add("arch",1572,453,109,[rect(-42,-4,41,26),rect(42,-2,40,20)],{flip:true,label:"ซุ้มศิลากลับเนินเหมย"});
 add("roots",116,505,143,[rect(-53,-6,49,25),rect(53,-6,49,25)],{ay:.95,label:"ซุ้มรากไม้"});
 for(const x of [536,609])add("brazier",x,91,40,[round(9)],{label:"คบไฟช่องเขา"});
 for(const x of [920,1044])add("banner",x,885,76,[round(8)],{ax:.42,label:"ธงสุริยัน",flip:x>985});
 add("cart",1095,847,50,[rect(0,-9,57,24)],{label:"เกวียน"});
 const trees={
   plum:[[1480,394],[1437,572]],
   fir:[[353,397],[422,172],[713,108],[963,231],[1083,319],[1367,409],[1218,468],[1550,645],[1373,694],[976,576],[761,702],[551,735],[368,581],[194,693],[1611,558],[1583,212]],
   "silver-birch":[[608,264],[785,139],[1049,108],[1408,255],[1007,373],[470,645],[834,722],[1235,884]],
   elm:[[89,334],[1525,724],[759,841],[87,700]]
 };
 for(const [k,list] of Object.entries(trees))for(const [x,y] of list){
   const h=k==="plum"?103:pick(k==="fir"?[70,82,95]:[61,72,84]);
   add(k==="fir"&&x%2===0?"spruce":k,x,y,h,[round(k==="plum"?10:7)],{flip:rnd()<.5,label:k==="plum"?"ต้นเหมย":"โคนไม้"});
 }
 for(const [x,y] of [[440,439],[205,281],[329,142],[422,269],[881,181],[868,435],[588,605],[883,564],[1122,441],[1069,682],[1326,710],[1353,245],[1583,641],[1513,599],[1410,154],[214,736],[1019,751]]){
   const h=pick([18,25,32]);add("rock",x,y,h,[rect(0,-h*.2,h*1.2,h*.55)],{flip:rnd()<.5,label:"หิน"});
 }
 for(const [x,y] of [[554,156],[369,300],[1057,229],[1238,270],[1204,735],[684,765],[536,590],[1450,452],[708,366]]){
   for(let j=0;j<4;j++)add("slate",x+(j-2)*13,y-(j-2)*6,14,[],{flat:true,flip:rnd()<.5,label:"หินปูทาง"});
 }
 // Per-piece collision at the bases of the outer tree line. Leave all four approaches clear.
 for(let side=0;side<4;side++){
   const horizontal=side<2,max=horizontal?1672:941;
   const u=[575,985,496,464][side];
   for(let j=0;j<=max;j+=32){
     if(Math.abs(j-u)<(side===1?103:65))continue;
     const inset=pick([25,34,40]);
     const x=horizontal?j:side===2?inset:1672-inset;
     const y=horizontal?(side===0?inset+13:941-inset+34):j;
     const k=pick(["spruce","fir","spruce","elm","bush"]);
     add(k,x,y,pick([80,93,106]),[horizontal?rect(0,-15,33,42):rect(side===2?-11:11,0,47,33)],
       {prefix:"rim"+side+"-",flip:horizontal&&rnd()<.5,rim:true,label:"แนวป่า"});
     const dx=horizontal?0:side===2?-30:30,dy=horizontal?side===0?-25:42:0;
     add(pick(["fir","elm","spruce"]),x+dx+10,y+dy+7,108,[],{flip:rnd()<.5,rim:true});
     add(pick(["bush","fern","bracken","moss","rock"]),x-dx*.7,y-dy*.72,36,[],{flat:true,flip:rnd()<.5});
   }
 }
 for(const x of [418,698,1179,113])add("rock",x,82,77,[rect(0,-22,94,55)],{label:"ผาหิน",flip:x>575});
 for(let i=0;i<560;i++){
   const x=rnd()*1570+50,y=rnd()*818+62;
   if(layout.links.some(g=>Math.hypot(g.x-X(x),g.y-Y(y))<300))continue;
   const k=pick(["moss","daisy","fern","blossoms","bracken","buttercups","daisy","moss"]);
   add(k,x,y,pick([11,14,17,22]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
 }
 for(const [x,y,r] of trees.plum.map(([x,y])=>[x,y,49])){
   for(let j=0;j<17;j++){
     const u=rnd()*Math.PI*2,d=rnd()*r;
     add("blossoms",x+Math.cos(u)*d,y+Math.sin(u)*d*.31,pick([6,9,12]),[],{flat:true,flip:rnd()<.5});
   }
 }
 return {layout,sprites};
}
