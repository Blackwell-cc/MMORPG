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
 const layout={id,width,height,spawn:{...point(807,508),clearRadius:180},paintedInGround:false,
   links:[gate("meadow-towers","ทุ่งใบอ่อน",1331,861,1331,798,"meadow-01"),
     gate("ridge","ช่องเขาเหนือ",842,86,842,134),gate("trail","ทางเกวียนตะวันตก",94,444,148,444),
     gate("beacons","ทางโคมตะวันออก",1591,445,1534,454)],
   landmarks:[mark("bell","ซุ้มระฆังเก่า",625,403),mark("lodge","บ้านคนเฝ้าป่า",1288,275),
     mark("pool","บ่อสนเอน",370,647),mark("stone","ศิลาวงปี",1227,643)],defs:{},props:[]};
 const sprites={};
 let state=9971;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function add(key,x,y,h,colliders=[],o={}){
   const {file,cell,anchor}=local[key]??library[key];
   const name=(o.prefix??"")+key+"-"+h,H=Y(h),W=H*cell[0]/cell[1];
   if(!sprites[name]){
     sprites[name]={id:name,file:local[key]?file:"../six-fields/"+file,cell,
       anchor:anchor??[Math.round(cell[0]/2),Math.round(cell[1]*(o.ay??.9))],
       worldHeight:H,worldWidth:W,layer:o.flat?"deck":"depth",
       shadow:o.flat||o.rim||key==="towers"?null:[Math.round(W*.36),Math.round(W*.08)]};
     layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...point(x,y),...(o.flip?{flip:true}:{})});
 }
 add("bell",625,380,155,[-82,-36,36,82].map(x=>rect(x,-4,17,23)),{ay:.825,label:"เสาซุ้มระฆัง"});
 add("pool",351,598,151,[rect(0,-2,131,41),rect(-33,-22,64,21)],{ay:.8,label:"บ่อสนเอน"});
 add("lodge",1290,247,112,[rect(-18,-13,117,45),rect(59,-2,36,24)],{ay:.865,label:"กระท่อมและรถเข็น"});
 add("stone",1227,612,87,[round(17)],{label:"ศิลาวงปี"});
 add("towers",1331,906,157,[rect(-43,-13,45,31),rect(43,-13,45,31)],{label:"หอคู่กลับทุ่งใบอ่อน"});
 for(const x of [806,878])add("brazier",x,100,40,[round(9)],{label:"คบไฟช่องเขา"});
 for(const x of [1549,1633])add("cairn",x,429,42,[round(13)],{label:"หลักหิน"});
 for(const x of [55,125])add("arrow",x,422,48,[round(7)],{flip:true,label:"ป้ายทางเกวียน"});
 add("cart",162,473,38,[rect(0,-6,40,17)],{label:"เกวียน"});
 const trees={
   fir:[[208,220],[250,355],[495,168],[493,328],[754,326],[833,256],[977,382],[1091,226],[1198,367],[1280,145],[1310,142],[1366,161],[1390,175],[1481,302],[1249,494],[976,513],[602,527],[595,553],[156,634],[280,731],[563,687],[725,553],[768,591],[722,782],[1026,824],[1194,873],[1043,603],[1396,693],[1513,393]],
   "silver-birch":[[86,135],[46,339],[233,700],[555,267],[615,120],[657,586],[717,860],[907,760],[956,136],[1116,308],[1140,319],[1454,201],[1601,578],[1315,748]],
   "gold-maple":[[612,260],[645,574],[622,813],[1600,585]],
   elm:[[184,350],[917,235],[881,475],[504,698],[1359,534],[1140,830],[280,855],[1640,189]]
 };
 for(const [k,list] of Object.entries(trees))for(const [x,y] of list){
   const h=pick(k==="fir"?[64,78,91]:[52,67,74]);
   add(k==="fir"&&x%2===0?"spruce":k,x,y,h,[round(k==="elm"?10:7)],{flip:rnd()<.5,label:"โคนไม้"});
 }
 for(const [x,y] of [[263,205],[304,241],[329,363],[304,472],[528,164],[696,555],[772,196],[909,280],[1043,490],[1228,496],[1331,368],[1517,475],[1536,645],[1097,682],[343,744],[534,717],[668,661],[1070,858],[1542,108]]){
   const h=pick([18,23,30]);add("rock",x,y,h,[rect(0,-h*.2,h*1.2,h*.55)],{flip:rnd()<.5,label:"หิน"});
 }
 for(const [x,y] of [[897,273],[1045,644],[1391,572]])add("log",x,y,27,[rect(0,-4,45,12)],{label:"ไม้ล้ม"});
 // Per-piece collision at the bases of the outer tree line. Leave all four approaches clear.
 for(let side=0;side<4;side++){
   const horizontal=side<2,max=horizontal?1672:941;
   const u=[842,1331,444,445][side];
   for(let j=0;j<=max;j+=32){
     if(Math.abs(j-u)<(side===1?91:62))continue;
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
 for(const x of [744,940])add("rock",x,82,77,[rect(0,-22,94,55)],{label:"ผาหิน",flip:x>840});
 for(let i=0;i<525;i++){
   const x=rnd()*1570+50,y=rnd()*818+62;
   if(layout.links.some(g=>Math.hypot(g.x-X(x),g.y-Y(y))<300))continue;
   const k=pick(["moss","daisy","fern","blossoms","bracken","buttercups","daisy","moss"]);
   add(k,x,y,pick([11,14,17,22]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
 }
 return {layout,sprites};
}
