import {readFileSync} from "node:fs";
// G9.42. Survey of the owner's selected 1672 × 941 painting.
// All XY pairs in this file are in source pixels, converted once at the boundary.
export const width=5136, height=2889, id="windmill-bluff-01";
const X=x=>Math.round(x*width/1672), Y=y=>Math.round(y*height/941);
export const at=(x,y)=>({x:X(x),y:Y(y)});
const defs={},props=[];
export const canopies=[], covers=[];
function solid(label,x,y,w,h){
  const id="mill-"+props.length;
  props.push({id,...at(x,y)});
  const shape=h?{shape:"rect",w:X(w),h:Y(h)}:{shape:"circle",r:X(w)};
  defs[id]={id,label,height:Y(h||w*2),colliders:[{...shape,dx:0,dy:0}]};
}
function box(label,l,t,r,b){solid(label,(l+r)/2,(t+b)/2,r-l,b-t)}
// Keep ledges at the perimeter. The far side of each ring stays sealed when disabled.
for(const edge of [
 [0,0,1672,60],[0,54,116,166],[0,145,48,411],[0,380,80,422],[0,415,108,450],
 [0,437,38,510],[0,496,107,526],[0,510,65,843],[0,814,125,895],[0,853,1672,941],
 [220,835,324,867],[443,833,539,860],[1111,823,1282,858],[1278,770,1438,869],
 [1391,719,1535,854],[1494,678,1672,865],[1552,628,1672,695],[1601,578,1672,655],
 [1549,512,1672,555],[1603,491,1672,595],[1625,58,1672,506],[1582,400,1662,443],
 [1556,53,1646,140],[1280,54,1468,94],[546,55,749,112],[672,105,793,161],
 [788,57,876,155],[872,53,982,160],[978,58,1074,108],[363,58,544,96]
])box("ขอบป่าและผา",...edge);
for (const [x,y,r,top,half] of [
 [227,258,7,151,45],[391,407,11,296,67],[444,178,11,44,70],
 [628,446,6,364,41],[725,356,8,278,42],[1116,254,8,160,42],
 [1310,419,7,365,33],[1396,174,9,56,80],[1484,299,10,185,90],
 [186,712,12,575,92],[285,597,6,527,36],[357,654,6,605,32],
 [659,783,8,684,50],[739,652,10,539,72],[1262,654,10,530,96]
]){
  solid("ต้นไม้",x,y,r);
  canopies.push([X(x),Y(y),X(half),Y(y-top)]);
}
for(const o of [
 ["ป้ายค่าย",190,449,5],["กองหิน",147,451,14],["เสาสะพาน",782,166,25,20],["เสาสะพาน",877,166,26,20],
 ["ฐานกังหัน",996,463,115,38],["ฐานหอ",996,430,83,33],["กระสอบ",939,483,32,13],
 ["ฟ่อนข้าว",885,472,16],["ฟ่อนข้าว",1077,507,21],["ฟ่อนข้าว",1205,484,15],
 ["รถขนข้าว",1110,470,66,23],["ตอไม้",360,765,19],["โขดหิน",150,351,16],
 ["โขดหิน",451,561,16],["โขดหิน",844,779,14],["โขดหิน",1189,698,14],["โขดหิน",658,185,10]
])solid(...o);
// Foreground silhouettes sort at the mill foundation, not at the blade tips.
for(const [depth,pts] of [
 [483,[[935,483],[951,397],[919,427],[892,401],[971,343],[898,280],[928,244],[986,319],[998,287],[1010,319],[1069,246],[1098,278],[1020,340],[1095,399],[1068,429],[1040,399],[1056,481]]],
 [479,[[1075,465],[1095,441],[1127,434],[1144,446],[1138,478],[1089,478]]],
 [458,[[165,413],[210,402],[214,418],[195,421],[194,457],[187,457],[186,421]]]
])covers.push({feet:Y(depth),outline:pts.map(([x,y])=>[X(x),Y(y)])});
const gate=(id,label,x,y,u,v,to)=>({id,label,...at(x,y),radius:68,arrive:at(u,v),to});
export const layout={id,width,height,spawn:{...at(786,478),clearRadius:126},
 defs,props,paintedInGround:true,
 links:[
   gate("camp-pass","ค่ายกระโจม",96,474,189,476,"caravan-camp-01"),
   gate("amber-bridge","ป่ารากอำพัน",831,193,801,284,"amber-root-01")
 ],
 landmarks:[
  ["mill","กังหันลม",996,508],["orchard","ลานต้นเมเปิล",525,280],
  ["barley","ทุ่งรวงทอง",1346,293],["stump","ลานตอไม้",516,697],
  ["ridge","ลานผาแดง",1020,670]
 ].map(([id,name,x,y])=>({id,name,...at(x,y)}))
};

// Bring the original layered V103 forest into the paired test room without changing its source.
export const forestDir="art/final/amber-root-v103/";
const original=name=>JSON.parse(readFileSync(forestDir+name+".json","utf8"));
const meta=original("manifest"), forestDefs=original("prop-defs");
const south={id:"mill-bridge",label:"กังหันกลางผา",x:3800,y:3840,radius:68,
 arrive:{x:3800,y:3580},to:id};
export const bridge={id:"south-bridge",file:"south-bridge.png",cell:[887,1774],anchor:[443,214],
 worldWidth:616,worldHeight:1232,layer:"deck",shadow:null,
 colliders:[{shape:"rect",dx:0,dy:212,w:390,h:388}]};
const forestProps=original("amber-root-01.layout").filter(p=>!(p.y>=3900 && Math.abs(p.x-south.x)<198));
forestProps.push({id:bridge.id,x:south.x,y:3917});
export const forest={...original("map"),spawn:{...south.arrive,clearRadius:112},
 defs:{...forestDefs,[bridge.id]:{id:bridge.id,label:"ปลายสะพานแขวน",height:bridge.worldHeight,colliders:bridge.colliders}},
 props:forestProps,links:[south],landmarks:meta.landmarks.filter(l=>l.id!=="return")};
export const forestManifest={id:forest.id,width:forest.width,height:forest.height,tiles:meta.tiles,
 sprites:{...meta.sprites,[bridge.id]:bridge},shadow:meta.shadow,
 minimap:{file:"../v71/map/"+forest.id+".webp"}};
