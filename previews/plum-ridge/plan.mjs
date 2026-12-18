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
 const layout={id,width,height,spawn:{...point(917,496),clearRadius:180},paintedInGround:false,
   links:[gate("pine-trail","หุบสนระฆังเก่า",1529,444,1466,444,"bell-pines-01"),
     gate("root-arch","ป่าโพรงไม้",1075,858,1075,759,"hollowwood-01"),
     gate("summit","ช่องเขาเหนือ",853,85,853,136),gate("ruins","ซุ้มศิลาตะวันตก",174,464,215,474)],
   landmarks:[mark("wish","เหมยพันปี",571,519),mark("well","บ่อน้ำอธิษฐาน",695,507),
     mark("hamlet","บ้านคนตัดไม้",1187,274),mark("spring","บ่อน้ำชายสน",235,755),
     mark("herbs","ลานตากสมุนไพร",1308,697)],defs:{},props:[]};
 const sprites={};
 let state=10111;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function add(key,x,y,h,colliders=[],o={}){
   const {file,cell,anchor}=local[key]??library[key];
   const name=(o.prefix??"")+key+"-"+h,H=Y(h),W=H*cell[0]/cell[1];
   if(!sprites[name]){
     sprites[name]={id:name,file:local[key]?file:"../six-fields/"+file,cell,
       anchor:anchor??[Math.round(cell[0]*(o.ax??.5)),Math.round(cell[1]*(o.ay??.9))],
       worldHeight:H,worldWidth:W,layer:o.flat?"deck":"depth",
       shadow:o.flat||o.rim||key==="towers"?null:[Math.round(W*.36),Math.round(W*.08)]};
     layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...point(x,y),...(o.flip?{flip:true}:{})});
 }
 add("wish",577,477,222,[rect(-6,-4,72,24),rect(21,-9,26,19)],{ax:.64,ay:.91,label:"เหมยพันปี"});
 add("well",695,487,72,[rect(-6,-9,52,29),round(14)],{label:"บ่อน้ำอธิษฐาน"});
 add("pool",229,711,97,[rect(0,-3,125,42),rect(-20,-29,76,17)],{ay:.78,label:"บ่อน้ำชายสน"});
 add("dryer",1301,664,76,[rect(0,-4,93,19)],{label:"ราวตากสมุนไพร"});
 add("house",1187,242,111,[rect(-2,-14,100,41)],{label:"กระท่อมใหญ่"});
 add("house",1310,277,86,[rect(2,-12,77,33)],{flip:true,label:"กระท่อมเล็ก"});
 add("logs",1101,264,33,[rect(0,-6,53,18)],{label:"กองฟืน"});
 add("cart",1257,299,41,[rect(0,-6,43,17)],{label:"เกวียนบ้านคนตัดไม้"});
 add("roots",1075,881,118,[rect(-42,-5,40,23),rect(42,-5,40,23)],{ay:.94,label:"ซุ้มรากไม้"});
 add("arch",97,450,109,[rect(-42,-4,41,26),rect(42,-2,40,20)],{label:"ประตูซากศิลา"});
 for(const x of [815,891])add("brazier",x,102,40,[round(9)],{label:"คบไฟช่องเขา"});
 for(const x of [1494,1554])add("arrow",x,415,48,[round(7)],{label:"ป้ายทางเกวียน"});
 add("cart",1585,424,38,[rect(0,-6,40,17)],{label:"เกวียน"});
 const trees={
   plum:[[245,222],[824,244],[1046,380],[1630,329],[1110,568],[1381,650],[499,714],[110,572]],
   fir:[[185,289],[348,174],[411,313],[604,209],[752,351],[930,216],[980,312],[1128,398],[1299,165],[1370,168],[1480,362],[1421,363],[1196,501],[1493,556],[1621,552],[380,565],[300,629],[584,634],[712,719],[901,694]],
   "silver-birch":[[466,257],[506,265],[448,243],[579,115],[1006,296],[1034,297],[1481,196],[1373,409],[804,692],[671,856],[1584,797]],
   elm:[[819,345],[1136,210],[395,395],[576,813],[1551,761],[206,857]]
 };
 for(const [k,list] of Object.entries(trees))for(const [x,y] of list){
   const h=k==="plum"?pick([82,92,103]):pick(k==="fir"?[64,78,91]:[52,67,74]);
   add(k==="fir"&&x%2===0?"spruce":k,x,y,h,[round(k==="plum"?10:7)],{flip:rnd()<.5,label:k==="plum"?"ต้นเหมย":"โคนไม้"});
 }
 for(const [x,y] of [[304,347],[336,307],[272,461],[643,225],[794,372],[836,412],[119,677],[576,616],[863,723],[1006,516],[1291,403],[1543,322],[1425,268],[1480,752],[1537,163],[699,139],[976,146]]){
   const h=pick([18,23,30]);add("rock",x,y,h,[rect(0,-h*.2,h*1.2,h*.55)],{flip:rnd()<.5,label:"หิน"});
 }
 // Per-piece collision at the bases of the outer tree line. Leave all four approaches clear.
 for(let side=0;side<4;side++){
   const horizontal=side<2,max=horizontal?1672:941;
   const u=[853,1075,456,444][side];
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
 for(const x of [747,961])add("rock",x,82,77,[rect(0,-22,94,55)],{label:"ผาหิน",flip:x>840});
 for(let i=0;i<575;i++){
   const x=rnd()*1570+50,y=rnd()*818+62;
   if(layout.links.some(g=>Math.hypot(g.x-X(x),g.y-Y(y))<300))continue;
   const k=pick(["moss","daisy","fern","blossoms","bracken","buttercups","daisy","moss"]);
   add(k,x,y,pick([11,14,17,22]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
 }
 for(const [x,y,r] of [[553,479,103],...trees.plum.map(([x,y])=>[x,y,49])]){
   for(let j=0;j<17;j++){
     const u=rnd()*Math.PI*2,d=rnd()*r;
     add("blossoms",x+Math.cos(u)*d,y+Math.sin(u)*d*.31,pick([6,9,12]),[],{flat:true,flip:rnd()<.5});
   }
 }
 return {layout,sprites};
}
