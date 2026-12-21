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
 const layout={id,width,height,spawn:{...point(169,519),clearRadius:115},paintedInGround:false,
 links:[gate("seabed-lamps","สุสานเรือวิญญาณ",98,519,169,519,"spirit-wreck-01")],
 landmarks:[mark("bell","ระฆังคลื่นเหมันต์",1115,464),mark("cistern","ถังพักน้ำเก่า",1380,240),
   mark("pan","ลานเก็บเกลือ",553,708),mark("ice","แอ่งผลึกบาง",1244,681),
   mark("anchor","สมอทะเลแห้ง",433,332),mark("coral","ลานปะการังเย็น",848,794)],defs:{},props:[]};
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



 for(const [x,y,h,b] of [[432,431,70,0],[605,497,65,0],[761,417,83,1],[677,321,64,0],[1292,565,75,0],
   [1440,717,60,0],[1540,591,76,1],[1080,720,63,0],[865,787,59,1],[594,854,75,1],[410,306,57,1],
   [838,148,66,0],[1193,179,55,1],[1361,98,58,0],[344,670,59,1],[618,203,70,0]])ledge("ridge",x,y,h,!!b);
 for(const [x,y,h] of [[232,309,63],[399,436,49],[540,369,66],[721,580,64],[880,592,51],[625,609,62],
   [1100,565,42],[1320,516,46],[1437,334,57],[1005,197,63],[701,751,54],[193,699,63],[1455,831,59],[1573,114,55],[342,102,60]])ledge("mesa",x,y,h);
 for(const y of [474,562])add("lamp",108,y,70,[round(8)],{ax:.52});
 add("bell",1177,424,207,[rect(-90,-15,97,36),rect(116,-37,76,33)],{label:"ระฆังคลื่นเหมันต์",ay:.95,canopyAlpha:.27,noShadow:true});
 add("cistern",1400,177,130,[rect(0,-22,126,47)],{label:"ถังพักน้ำเก่า",canopyAlpha:.3});
 add("pan",553,708,121,[],{flat:true,noShadow:true,label:"ลานเก็บเกลือ",ay:.5});
 for(const [x,y,h] of [[1277,656,154],[1220,708,87],[1340,621,79],[1169,592,53],[1131,744,55]]){
  add("ice",x,y,h,[],{flat:true,noShadow:true,ay:.5,label:"น้ำแข็งบาง"});
 }
 add("anchor",398,289,93,[rect(0,-10,65,29)],{label:"สมอทะเลแห้ง"});
 add("cart",412,638,54,[rect(0,-4,44,18)],{label:"รถเข็นเกลือ"});
 add("cart",586,769,49,[rect(0,-4,40,17)],{flip:true});
 add("rake",628,639,51,[round(9)]);add("rake",476,677,54,[round(10)]);
 for(const [x,y,h] of [[654,725,42],[682,704,35],[1353,213,37],[1465,190,29],[1064,460,32],[1176,473,28],[436,291,27],[1035,290,32]])add("jars",x,y,h,[round(h*.22)]);
 for(const [x,y,h] of [[659,364,73],[790,276,59],[847,351,62],[1108,483,34],[1306,465,60],[1570,562,66],
  [169,666,35],[970,826,56],[1438,790,73],[1422,246,41],[1191,94,59],[506,204,61],[1001,631,51],[1269,822,41],[571,849,47]])add("crystal",x,y,h,[round(h*.16)],{canopyAlpha:.5,label:"ผลึกน้ำแข็ง"});
 for(const [x,y,h] of [[141,231,50],[442,207,35],[806,180,29]])add("bones",x,y,h,[rect(0,-3,h*.9,h*.28)],{noShadow:true});
 for(const [x,y,h] of [[353,388,37],[293,752,51],[710,809,42],[875,801,46],[1373,582,39],[1553,307,49],[1150,100,35]])add("reeds",x,y,h,[round(h*.14)],{noShadow:true});
 for(let side=0;side<4;side++){
  const horizontal=side<2;
  for(let j=0;j<=(horizontal?1672:941);j+=41){
   if(side===2&&Math.abs(j-519)<102)continue;
   const x=horizontal?j:side===2?10:1662,y=horizontal?(side===0?18:950):j;
   add(pick(["mesa","ridge","rock"]),x,y,pick([39,58,71,85]),[horizontal?rect(0,-16,43,36):rect(0,-12,34,43)],{flip:rnd()<.5,prefix:"rim"+side+"-",rim:true,label:"ขอบแอ่ง"});
   add(pick(["grass","flowers","shell"]),x+9,y+rnd()*20,pick([16,20,26]),[],{flat:true});
  }
 }
 const scatter=(x,y,sz)=>add(pick(["flowers","flowers","grass","coral","shell","rock"]),x,y,sz,[],{flat:true,prefix:"detail-",flip:rnd()<.5});
 for(const[cx,cy]of [[251,109],[287,289],[457,282],[649,323],[831,341],[991,227],[1206,159],[1488,178],[1438,372],[1365,488],[1316,561],[1057,738],[1468,812],[805,787],[656,779],[471,637],[295,743],[581,364],[402,431],[683,516],[936,565],[1018,646],[1100,472],[963,92]]){
  for(let i=0;i<16;i++)scatter(cx+rnd()*120-60,cy+rnd()*48-18,pick([9,13,17,23]));
 }
 for(let i=0;i<380;i++)scatter(rnd()*1672,20+rnd()*900,pick([4,6,8,11]));
 return {layout,sprites};
}
