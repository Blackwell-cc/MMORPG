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
 const layout={id,width,height,spawn:{...point(863,463),clearRadius:180},paintedInGround:false,
   links:[gate("sun-banners","ซากนครสุริยศิลา",985,76,985,146,"sun-ruins-01"),
     gate("forest-lamps","ป่าโพรงไม้",1510,455,1436,455,"hollowwood-01"),
     gate("bells-path","ทุ่งกระดิ่งเกสร",805,872,805,800,"pollen-bells-01")],
   landmarks:[mark("chimes","ศิลากระดิ่งลม",530,425),mark("needle","ลานเข็มทิศ",390,650),
     mark("kite","ต้นว่าว",1172,818),mark("grove","แนวไม้เอน",1168,358),
     mark("road","สามแยกรวงลม",737,525)],defs:{},props:[]};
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
 // A shallow footprint leaves a walkable strip behind each canopy.
 add("chimes",529,386,287,[rect(-14,-4,174,34)],{ax:.38,ay:.93,canopyAlpha:.23,label:"ศิลากระดิ่งลม"});
 add("kite",1185,762,215,[rect(0,-4,105,31)],{ax:.33,canopyAlpha:.26,label:"ต้นว่าว"});
 add("compass",390,650,136,[],{flat:true,ay:.5,label:"ลานเข็มทิศ"});
 for(const [x,y,h] of [[307,618,87],[469,625,49],[543,74,44],[1282,73,54]])
   add("pillar",x,y,h,[round(10)],{label:"เสาหิน"});
 for(const [x,y,h] of [[1058,250,139],[1215,331,91],[1296,315,123],[823,682,103]])
   add("jade",x,y,h,[round(14)],{ax:.31,canopyAlpha:.26,label:"ไม้เอนลม"});
 // Identical flags and banners at both ends. Posts stand across the east-west road.
 for(const x of [923,1047])add("banner",x,85,76,[round(6)],{label:"ธงสุริยัน",flip:x>985});
 for(const x of [743,867])add("flag",x,897,64,[round(6)],{label:"ธงชายทุ่ง",flip:x>805});
 for(const y of [399,554])add("post",1540,y,91,[round(9)],{label:"เสาโคมคู่",ax:.33});
 for(const [x,y,h] of [[111,109,78],[319,271,29],[170,523,75],[610,537,35],[1056,511,24],[484,783,59],[641,50,41],[89,691,44],[1538,100,40]])
   add("slab",x,y,h,[rect(0,-h*.18,h*1.4,h*.44)],{label:"โขดหิน",flip:x%2===0});
 for(const [x,y,h] of [[197,377,42],[909,401,63],[740,685,55],[1376,853,59],[1456,176,43],[249,97,52],[201,810,55],[134,253,44],[476,481,32],[324,743,41],[891,131,32],[607,239,28],[1140,550,41],[1441,689,38]])
   add("oats",x,y,h,[],{flat:true,label:"รวงลม"});
 for(let side=0;side<4;side++){
   const hor=side<2,max=hor?1672:941;
   for(let j=0;j<=max;j+=29){
     if(Math.abs(j-[985,805,-200,455][side])<87)continue;
     const x=hor?j:side===2?11:1664,y=hor?(side===0?15:949):j;
     const forest=x>1450,k=forest?pick(["elm","spruce","bush","elm"]):side===2?pick(["rock","slab","bush","elm","fern"]):pick(["rock","bush","fern","oats"]);
     add(k,x,y-rnd()*10,forest?pick([91,127,158]):side===2?pick([52,71]):pick([29,42]),[hor?rect(0,-8,30,37):rect(0,-6,40,30)],
       {prefix:"rim"+side+"-",rim:true,flip:k!=="oats"&&rnd()<.5,label:"ขอบเนิน"});
     add(forest?"bush":pick(["blossoms","buttercups","daisy"]),x+13,y-15+rnd()*42,pick([24,35]),[],{flat:true,flip:rnd()<.5});
   }
 }
 for(const [cx,cy,len] of [[300,133,236],[440,393,403],[582,389,227],[1088,239,239],[1216,331,178],[1198,761,353],[331,670,332],[807,689,223],[241,901,645],[1093,910,575],[1500,778,244],[1582,218,203],[1120,77,304],[479,787,189],[259,520,185]]){
   for(let i=0;i<len/8;i++){
     const dx=(rnd()-.5)*len,x=cx+dx,y=cy-dx*.16+Math.sin(x/41)*12+(rnd()-.5)*43;
     if(y<15||y>935||x<15||x>1650)continue;
     add(pick(["blossoms","daisy","buttercups","moss","fern"]),x,y,pick([12,16,21,25]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
   }
 }
 for(let i=0;i<420;i++){
   const x=35+rnd()*1600,y=30+rnd()*872;
   add(pick(["moss","moss","daisy","buttercups","fern"]),x,y,pick([8,11,15]),[],{prefix:"detail-",flat:true,flip:rnd()<.5});
 }
 return {layout,sprites};
}
