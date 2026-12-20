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
 const layout={id,width,height,spawn:{...point(1001,475),clearRadius:160},paintedInGround:false,
   links:[gate("pollen-lanterns","ทุ่งกระดิ่งเกสร",756,66,756,137,"pollen-bells-01"),
          gate("tower-stones","หอคอย",1526,490,1458,490,"watchtower-01")],
   landmarks:[mark("harp","พิณจันทร์",580,474),mark("boat","เรือริมแอ่ง",636,745),
     mark("spring","บ่อผลึก",1360,699),mark("ruins","ซุ้มศิลาจันทร์",1225,231),
     mark("ford","หาดน้ำตื้น",817,328)],defs:{},props:[]};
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
 const lake=read(root+"lake.json");
 local.water={file:"props/water.webp",cell:[2700,2430]};
 local.pool={file:"props/pool.webp",cell:[800,400]};
 add("water",0,0,810,lake.boxes.map(b=>rect(...b)),{water:true,flat:true,ax:0,ay:0,label:"เขตน้ำลึก"});
 for(const [x,y,rx] of lake.pools)add("pool",x,y,Math.round(80*rx/77),[],{flat:true,water:true,ay:.5,label:"น้ำตื้น"});
 add("harp",577,437,182,[rect(-9,-7,108,29)],{ay:.91,ax:.45,canopyAlpha:.22,label:"พิณจันทร์"});
 add("arch",1219,190,103,[rect(0,-7,86,22)],{canopyAlpha:.27,label:"ซุ้มศิลาจันทร์"});
 add("boat",571,751,63,[rect(0,-8,50,18)],{ay:.71,label:"เรือไม้"});
 for(const [x,y] of [[703,59],[809,59]])add("lantern",x,y,38,[round(6)],{label:"โคมชายทุ่ง"});
 for(const y of [441,560])add("post",1588,y,44,[round(7)],{label:"เสาหินหลังคาแดง"});
 for(const [x,y,h] of [[900,202,135],[1134,95,93],[906,588,122],[936,855,78],[449,428,61],[1386,395,61]])
   add("bloom",x,y,h,[round(10)],{canopyAlpha:.22,label:"ต้นเหมยจันทร์",flip:x%3===1});
 for(const [x,y,h] of [[994,171,115],[1280,103,124],[1107,381,109],[1503,289,116],[1492,613,114],[1159,775,98],[1021,571,119],[47,849,123],[914,867,79],[1649,169,86]])
   add("pine",x,y,h,[round(11)],{ax:.65,canopyAlpha:.24,label:"สนรัตติกาล",flip:x%2===1});
 for(const [x,y,h] of [[1350,659,55],[1292,709,48],[1392,792,61],[1469,680,32],[1241,763,38]])
   add("crystal",x,y,h,[round(8)],{label:"ผลึกแสง"});
 for(const [x,y] of [[396,444],[710,461],[1082,119],[1414,138],[1131,407],[996,239],[1020,604],[880,860],[451,787],[1508,661],[1247,808],[1447,327]])
   add("lamp",x,y,34,[round(4)],{label:"โคมหิน"});
 for(const [x,y,h] of [[214,176,55],[140,421,59],[224,611,62],[129,527,33],[337,682,29],[596,702,29],[484,132,22],[709,296,29],[176,241,26],[64,398,25],[302,111,34],[93,470,21],[391,639,29],[279,683,39]])
   add("lily",x,y,h,[],{ay:.65,flat:true,label:"บัวจันทร์"});
 // Break up the waterline without blocking approaches to the shallows.
 for(const [x,y] of lake.bank){
   if((x>748&&y>266&&y<389)||(x>482&&y>707)||(x>417&&y>367&&y<463))continue;
   const key=pick(["rock","rock","reeds","iris"]);
   add(key,x+12*rnd()-6,y+12*rnd(),pick([12,17,22,27]),[],{prefix:"bank-",flat:true,flip:rnd()<.5});
 }
 for(const [x,y,rx,ry] of lake.pools)for(let j=0;j<28;j++){
   const angle=j*Math.PI/14;
   if(Math.abs(Math.cos(angle))>.8||Math.abs(Math.sin(angle))>.97)continue;
   add("rock",x+Math.cos(angle)*rx,y+Math.sin(angle)*ry+4,pick([9,14,17]),[],{prefix:"pool-",flat:true});
 }
 const rocks=[[78,242],[177,131],[258,94],[374,72],[477,62],[592,66],[576,138],[538,163],[613,204],[707,238],[758,261],[703,391],[650,401],[391,413],[319,439],[291,501],[346,538],[462,576],[560,603],[677,626],[724,643],[757,669],[369,767],[264,746],[127,683],[64,604],[341,846],[868,801],[1109,759],[1280,563],[951,678],[1315,366],[1393,284],[1576,356],[1480,856],[714,889],[1383,617],[1282,674],[1218,731],[1431,741],[1350,801],[1223,789]];
 for(const [x,y] of rocks){
   add("rock",x,y,pick([26,35,46]),[round(8)],{flip:rnd()<.5,label:"หินริมน้ำ"});
   add("iris",x+23,y+5,pick([17,22,30]),[],{flat:true});
 }
 for(let side=0;side<4;side++){
   const horizontal=side<2;
   for(let j=0;j<=(horizontal?1672:941);j+=28){
     if(Math.abs(j-[756,-200,-200,490][side])<85)continue;
     const x=horizontal?j:side===2?16:1660,y=horizontal?(side===0?28:948):j;
     add(pick(["reeds","reeds","rock","iris"]),x,y,pick([42,61,78]),[horizontal?rect(0,-13,30,32):rect(0,-5,36,32)],{prefix:"rim"+side+"-",rim:true,label:"ขอบแอ่ง"});
     add(pick(["reeds","iris"]),x+15,y+rnd()*23,pick([25,34,48]),[],{flat:true});
   }
 }
 for(const [cx,cy] of [[115,209],[161,699],[762,243],[461,434],[391,421],[892,602],[1445,622],[1291,787],[1461,331],[1250,259],[1041,415],[1120,150],[472,781],[351,897],[839,817],[1005,270],[1285,558],[1451,848],[618,554]]){
   for(let j=0;j<26;j++){
     const dx=rnd()*158-79;
     add(pick(["iris","iris","reeds","iris","daisy"]),cx+dx,cy-rnd()*32-dx*.15,pick([10,14,18,26]),[],{flat:true,prefix:"detail-"});
   }
 }
 for(let j=0;j<630;j++){
   add(pick(["rock","iris","reeds","iris","daisy"]),rnd()*1650,25+rnd()*892,pick([7,9,12,15]),[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 }
 return {layout,sprites};
}
