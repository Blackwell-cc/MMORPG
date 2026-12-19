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
 const layout={id,width,height,spawn:{...point(873,452),clearRadius:180},paintedInGround:false,
   links:[gate("stair-return","บันไดป่า",1510,430,1430,448,"forest-stairs-01"),
     gate("wind-pennants","เนินรวงลม",805,73,761,137),
     gate("mill-lights","แอ่งกังหันน้ำ",756,879,716,808)],
   landmarks:[mark("bells","กระดิ่งเกสร",392,575),mark("mist","ม่านหมอก",159,373),
     mark("silk","ลานรวงทอง",1004,202),mark("field","ทุ่งดอกไม้",939,683),
     mark("trail","ทางหิน",1292,447)],defs:{},props:[]};
 const sprites={};
 let state=10537;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[Math.floor(rnd()*a.length)];
 function add(key,x,y,h,colliders=[],o={}){
   const {file,cell,anchor}=local[key]??library[key];
   const name=(o.prefix??"")+key+"-"+h,H=Y(h),W=H*cell[0]/cell[1];
   if(!sprites[name]){
     sprites[name]={id:name,file:local[key]?file:"../six-fields/"+file,cell,
       anchor:anchor??[Math.round(cell[0]*(o.ax??.5)),Math.round(cell[1]*(o.ay??.9))],
       worldHeight:H,worldWidth:W,...(o.canopyAlpha ? {canopyAlpha:o.canopyAlpha} : {}),layer:o.flat?"deck":"depth",
       shadow:o.flat||o.rim||o.noShadow?null:[Math.round(W*.36),Math.round(W*.08)]};
     layout.defs[name]={id:name,height:H,colliders,label:o.label??key};
   }
   layout.props.push({id:name,...point(x,y),...(o.flip?{flip:true}:{})});
 }
 // The pond is a deck. Its banks have stepped collision, leaving the corners free.
 add("lotus",401,448,196,[rect(0,0,258,72),rect(0,0,216,116),rect(0,0,148,150),rect(-65,60,72,42)],{flat:true,ay:.5,label:"บ่อบัว"});
 add("bells",388,373,205,[rect(0,-12,94,30)],{ay:.94,canopyAlpha:.24,label:"กระดิ่งเกสร"});
 add("column",584,407,91,[round(12)],{ay:.93,label:"เสาหินขาว"});
 for(const [x,y,h] of [[128,165,43],[168,732,54],[985,552,40],[1069,806,42],[1270,333,47],[619,135,44],[704,516,36],[1460,122,35],[428,827,47]])
   add("bells",x,y,h,[],{flip:x%2===0,canopyAlpha:.28,label:"ดอกกระดิ่ง"});
 // Both sides use one stone stair sprite, mirrored across the gate.
 add("east-steps",1606,430,140,[],{flat:true,ay:.57,label:"บันไดหิน"});
 for(const x of [743,867])add("flag",x,82,64,[round(6)],{label:"ธงเนินลม",flip:x>800});
 for(const x of [703,810])add("lantern",x,892,38,[round(6)],{label:"โคมแอ่งน้ำ"});
 for(const [x,y] of [[1452,402],[1529,559],[1200,875],[1438,171],[1587,355],[1619,635],[1350,666],[1194,104],[1440,873],[1546,821],[1587,164]]){
    const key=x===1350?"red-maple":pick(["fir","elm","spruce","gold-maple"]);
    add(key,x,y,pick([75,94,110,126]),[round(8)],{flip:rnd()<.5,label:"โคนไม้"});
 }
 for(const [x,y] of [[70,143],[591,480],[343,314],[1437,263],[162,806],[552,815],[910,122],[1183,724],[1524,688],[218,247]]){
    add(pick(["rock","mushroom-stump"]),x,y,33,[round(7)],{label:"หินและตอไม้"});
 }
 for(let side=0;side<4;side++){
   const hor=side<2,max=hor?1672:941;
   for(let j=0;j<=max;j+=29){
     if(Math.abs(j-[805,756,-200,430][side])<78)continue;
     const x=hor?j:side===2?21:1651,y=hor?(side===0?27:938):j;
     const forest=x>1300, k=forest?pick(["elm","spruce","bush","fir"]):pick(["rock","bush","fern","lupine","silk"]);
     add(k,x,y-rnd()*10,forest?pick([83,101]):pick([38,52]),[hor?rect(0,-9,30,37):rect(0,-6,40,30)],
       {prefix:"rim"+side+"-",rim:true,flip:rnd()<.5,label:"ขอบทุ่ง"});
     add(forest?"bush":x<670?"lupine":"silk",x+13,y+11+rnd()*24,pick([30,43]),[],{flat:true,flip:rnd()<.5});
   }
 }
 // Broken diagonals of wildflowers from cool to warm, with open hunting grounds.
 for(const [cx,cy,len] of [
  [228,106,422],[445,145,437],[121,299,200],[192,449,150],[170,523,300],
  [408,587,458],[324,757,560],[467,835,618],[392,903,640],[127,637,220],
  [870,113,586],[1032,326,612],[992,480,504],[1094,580,634],[1142,748,574],[1290,829,423],
  [1436,326,324],[862,824,310],[1384,631,287],[1365,169,380],[614,301,190]
 ]){
   for(let i=0;i<len/10;i++){
     const dx=(rnd()-.5)*len,x=cx+dx,y=cy-dx*.24+Math.sin(x/58)*17+(rnd()-.5)*88;
     if(y<15||y>920||x<15||x>1650)continue;
     const key=x<660||rnd()<.25?"lupine":"silk";
     add(key,x,y,pick([13,19,23,27,33,43]),[],{prefix:"detail-",flat:true,label:"ดอกไม้ป่า"});
   }
 }
 for(let i=0;i<1270;i++){
   const x=35+rnd()*1600,y=30+rnd()*872;
   const key=pick(["moss","daisy","blossoms","buttercups","daisy","buttercups","fern"]);
   add(key,x,y,pick([8,11,15,17]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
 }
 return {layout,sprites};
}
