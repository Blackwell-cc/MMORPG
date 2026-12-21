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
   links:[gate("wheat-road","กังหันกลางผา",836,70,836,143,"windmill-bluff-01"),
     gate("ore-road","เหมืองเกลียวเหล็ก",98,430,169,430,"ironwhorl-quarry-01")],
   landmarks:[mark("ship","เรือโคมวิญญาณ",1060,532),mark("anchor","สมอจมทราย",1320,522),
     mark("bells","ลานระฆังส่งวิญญาณ",335,200),mark("veil","สุสานผ้าขาว",333,675),
     mark("tide","แอ่งคลื่นทราย",1170,685),mark("nets","ซากเรือทอดแห",938,790)],defs:{},props:[]};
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


 for(const [x,y,h,back] of [[438,428,77,0],[511,387,53,1],[631,376,78,1],[829,259,89,0],
   [1456,767,100,0],[725,631,71,0],[493,593,65,1],[1383,167,67,1],[131,171,55,0],[1565,312,60,0],
   [286,532,61,1],[1160,610,54,0],[612,797,78,0],[761,281,37,1]]){
   ledge("ridge",x,y,h,!!back);
 }
 for(const [x,y,h] of [[383,438,46],[450,578,49],[658,351,42],[822,611,45],[898,226,52],[555,386,36],
   [1436,745,66],[1521,274,45],[1361,122,41],[1591,513,46],[564,641,32],[1102,601,30],[195,360,35]])ledge("shelf",x,y,h);
 for(const [x,y,h] of [[650,104,75],[715,99,54],[976,105,66],[1052,83,45],[45,313,80],
   [91,557,58],[1501,819,76],[1271,854,88],[1180,858,64],[1541,83,62],[300,867,63],[493,911,62]])ledge("red",x,y,h);
 for(const x of [792,880])add("wheat",x,94,77,[round(7)],{ax:.67,flip:x>836});
 for(const y of [388,479])add("lamp",109,y,70,[round(9)],{ax:.52});
 add("truck",221,412,63,[rect(0,-4,56,22)],{label:"รถแร่"});
 // The transparent rig and sails never obstruct movement. The hull steps upward at the stern.
 add("ship",1050,473,405,[rect(-176,-21,92,60),rect(-75,-35,119,73),rect(36,-56,106,65),
   rect(130,-77,86,60),rect(208,-108,75,53)],{label:"เรือโคมวิญญาณ",ay:.945,canopyAlpha:.24,noShadow:true});
 add("anchor",1334,478,88,[rect(4,-5,63,22)],{label:"สมอจมทราย"});
 for(const [x,y,h] of [[174,643,111],[249,740,102],[491,787,87]])add("stone",x,y,h,[round(h*.18)],{ax:.60,label:"เสาศิลา"});
 add("silk",151,744,93,[round(12),rect(-40,-5,37,23),rect(42,0,36,23)]);
 add("silk",382,788,80,[rect(-40,-6,33,24),rect(38,0,32,21)]);
 for(const [x,y,h] of [[306,155,116],[383,164,91]])add("bells",x,y,h,[rect(0,-5,h*.51,17)],{label:"ระฆังส่งวิญญาณ"});
 for(const [x,y,h,flip] of [[514,281,104,1],[865,755,109,0],[1457,608,102,0],[1552,390,79,1]])add("boat",x,y,h,[rect(0,-h*.18,h*.91,h*.35)],{flip:!!flip,canopyAlpha:.38});
 for(const [x,y,h] of [[345,546,68],[1362,609,59],[1308,124,63]])add("bones",x,y,h,[rect(0,-6,h*1.11,h*.24)],{noShadow:true});
 for(const [x,y,h] of [[223,210,53],[579,277,49],[789,504,53],[1252,461,46],[967,762,55],[1494,165,52]])add("urn",x,y,h,[round(11)]);
 for(const [x,y,h] of [[127,496,26],[412,271,42],[1373,413,61],[648,470,52],[682,321,50],[900,495,43],[968,731,36],[90,580,50],[1568,331,54],[1016,572,33],[417,761,42],[265,564,29]])add("coral",x,y,h,[round(h*.18)]);
 // Clusters at the waterline and in the memorial garden.
 for(const [x,y,h] of [[932,491,31],[973,483,36],[1018,478,27],[1145,469,23],[835,482,20],[882,493,24],
   [177,649,41],[122,679,29],[258,742,39],[308,783,31],[436,798,39],[517,799,31],[556,817,24],
   [1363,414,30],[426,280,33],[197,205,30],[1214,457,32],[983,775,30],[483,605,42],[1350,726,32],[1097,586,23]]){
   add("lilies",x,y,h,[],{noShadow:true});
 }
 for(const [x,y,h] of [[898,496,36],[963,488,27],[1037,476,33],[1142,473,25],[1009,486,32]])add("shell",x,y,h,[],{noShadow:true});
 for(let side=0;side<4;side++){
   const horizontal=side<2;
   for(let j=0;j<=(horizontal?1672:941);j+=43){
     if((side===0&&Math.abs(j-836)<177)||(side===2&&Math.abs(j-430)<93))continue;
     const x=horizontal?j:side===2?10:1662,y=horizontal?(side===0?19:950):j;
     add(pick(["red","red","ridge","shelf"]),x,y,pick([46,65,89,100]),[horizontal?rect(0,-18,44,40):rect(0,-13,36,46)],{flip:rnd()<.5,prefix:"rim"+side+"-",rim:true,label:"ขอบผา"});
     add(pick(["lilies","shell"]),x+7,y+rnd()*22,pick([13,21,26]),[],{flat:true});
   }
 }
 const scatter=(x,y,sz)=>add(pick(["lilies","lilies","shell","shell","coral","shelf"]),x,y,sz,[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 for(const [cx,cy] of [[170,180],[390,396],[575,216],[665,81],[1056,72],[1573,272],[1260,448],[849,492],[1036,476],[756,491],[1399,411],[677,350],[739,627],[493,587],[321,549],[1322,607],[1451,725],[1214,823],[843,750],[110,700],[172,648],[380,795],[564,785],[417,266],[229,360],[516,639],[1322,130],[761,222],[1500,605],[1100,589]]){
   for(let i=0;i<14;i++)scatter(cx+rnd()*121-60,cy+rnd()*40-16,pick([10,15,19,28]));
 }
 for(let i=0;i<345;i++)scatter(rnd()*1672,9+rnd()*920,pick([4,6,9,11]));
 return {layout,sprites};
}
