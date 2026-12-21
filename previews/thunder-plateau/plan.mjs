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
 const layout={id,width,height,spawn:{...point(835,137),clearRadius:123},paintedInGround:false,
   links:[gate("tower-pass","หอคอย",836,69,836,137,"watchtower-01")],
   landmarks:[mark("rods","เสาคู่อัสนี",202,200),mark("orb","แท่นกักสายฟ้า",440,461),
     mark("arch","ซุ้มศิลาสายฟ้า",1412,253),mark("tree","พฤกษาผ่าฟ้า",1437,763),
     mark("crystals","ทุ่งผลึกอัสนี",277,767),mark("bend","ช่องผาโค้ง",839,557)],defs:{},props:[]};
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
 ledge("mesa",834,498,318);
 ledge("ridge",460,648,122,true);
 ledge("shelf",647,683,92);
 ledge("ridge",1027,731,115);
 ledge("ridge",340,268,104);
 ledge("shelf",439,125,77);
 ledge("shelf",1130,163,59);
 for(const x of [793,879])add("post",x,89,43,[round(7)],{label:"เสาทางผ่าน"});
 for(const x of [166,240])add("rod",x,170,80,[round(12)],{label:"เสารับสายฟ้า"});
 add("orb",441,415,112,[rect(0,-9,77,34)],{label:"แท่นกักสายฟ้า",canopyAlpha:.33});
 add("coil",321,386,41,[round(12)]);
 add("tree",1430,705,160,[rect(-7,-4,66,25)],{label:"พฤกษาผ่าฟ้า",canopyAlpha:.32});
 for(const [x,y,h] of [[1410,563,24],[1438,542,32],[1464,585,19],[1442,572,13]])add("shard",x,y,h,[],{noShadow:true});
 add("wall",1318,398,156,[rect(-73,-41,53,27),rect(-19,-28,59,30),rect(32,-14,55,31),rect(78,-1,49,31)],{noShadow:true,label:"กำแพงโบราณ",canopyAlpha:.38});
 add("arch",1408,206,133,[round(11),rect(-73,-20,25,24),rect(70,4,28,24)],{noShadow:true,label:"ซุ้มศิลาสายฟ้า",canopyAlpha:.26});
 add("coil",1503,252,39,[round(11)],{flip:true});
 add("vane",489,793,75,[round(12)]);
 for(const [x,y,h] of [[192,741,108],[134,620,64],[288,743,50],[658,839,65],[711,815,44],[1029,844,42],[1230,216,43],[342,369,37],[928,329,35],[1104,83,42],[588,698,33],[776,638,54],[1403,434,36],[225,320,46],[104,764,47],[389,109,54],[1250,726,41],[803,203,42]]){
   add("crystal",x,y,h,[round(h*.17)],{label:"ผลึกอัสนี"});
 }
 for(const [x,y] of [[138,439],[349,160],[723,411],[1138,518],[1544,435],[1058,611],[789,863]]){
   add("flag",x,y,52,[round(6)],{ax:.34});
 }
 for(const [x,y] of [[275,132],[132,296],[451,261],[687,110],[1099,140],[1232,300],[1570,226],[1261,563],[1042,612],[331,534],[444,615],[1164,757],[987,802],[637,748],[231,805],[193,494],[1280,811],[900,90],[1414,632]]){
   add("rock",x,y,pick([21,26,33]),[round(8)],{flip:rnd()<.5});
 }
 for(let side=0;side<4;side++){
   const horizontal=side<2;
   for(let j=0;j<=(horizontal?1672:941);j+=35){
     if(side===0&&Math.abs(j-836)<105)continue;
     const x=horizontal?j:side===2?10:1662,y=horizontal?(side===0?29:950):j;
     const low=side===0&&Math.abs(j-836)<260||side===1&&Math.abs(j-836)<92||!horizontal&&Math.abs(j-435)<56;
     add(low?"rock":pick(["shelf","rock","rock","grass","ridge","rock"]),x,y,low?27:pick([33,48,57,71]),[horizontal?rect(0,-13,36,30):rect(0,-11,30,36)],{prefix:"rim"+side+"-",rim:true,label:"ขอบที่ราบ"});
     add(pick(["flowers","grass"]),x+9,y+rnd()*23,pick([14,20,25]),[],{flat:true});
   }
 }
 const scatter=(x,y,sz)=>add(pick(["flowers","grass","flowers","rock","rock"]),x,y,sz,[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 for(const [cx,cy] of [[250,209],[87,125],[671,85],[1098,145],[1501,224],[1257,411],[1232,497],[1161,648],[1328,698],[1601,716],[1282,820],[1106,810],[370,499],[305,411],[574,560],[717,612],[411,790],[962,331],[449,155],[215,472]]){
   for(let i=0;i<15;i++)scatter(cx+rnd()*116-58,cy+rnd()*47-19,pick([8,12,16,20]));
 }
 for(let j=0;j<410;j++)scatter(rnd()*1672,25+rnd()*900,pick([5,8,10,12]));
 for(let j=0;j<153;j++){
   const x=65+rnd()*660;
   add("grass",x,696+x*.16+rnd()*63-26,pick([15,18,24,27]),[],{flat:true,prefix:"detail-"});
 }
 return {layout,sprites};
}
