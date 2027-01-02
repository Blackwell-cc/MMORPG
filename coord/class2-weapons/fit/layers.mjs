
const rad=Math.PI/180;
const p=(x,y)=>({x,y});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
// Remove chroma spill and pale matte pixels only at exposed sprite edges.
// The white feathers, gold highlights and pale hair inside the dark outline are protected.
function cleanEdges(d,w,h,mint){
 const pixels=w*h;
 for(let pass=0;pass<3;pass++){
  const remove=[];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const n=y*w+x,i=n*4;if(!d[i+3])continue;
   if(d[i-1]&&d[i+7]&&d[i-w*4+3]&&d[i+w*4+3])continue;
   const r=d[i],g=d[i+1],b=d[i+2],lo=Math.min(r,g,b),hi=Math.max(r,g,b);
   const pale=mint?lo>150&&g>=r-2&&g>=b-3&&hi-lo<85:lo>188&&hi-lo<55;
   if(pale)remove.push(i);
  }
  for(const i of remove)d[i+3]=0;
 }
 // Reject tiny disconnected scraps from the background while keeping tassels and rune shards.
 const seen=new Uint8Array(pixels),queue=new Int32Array(pixels);
 for(let first=0;first<pixels;first++){
  if(seen[first]||!d[first*4+3])continue;
  let head=0,tail=0;
  function add(n){if(n<0||n>=pixels||seen[n]||!d[n*4+3])return;seen[n]=1;queue[tail++]=n;}
  add(first);
  while(head<tail){const n=queue[head++];if(n%w)add(n-1);if(n%w<w-1)add(n+1);add(n-w);add(n+w);}
  if(tail<36)for(let i=0;i<tail;i++)d[queue[i]*4+3]=0;
 }
}
function key(image, mint){
 const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
 const c=canvas.getContext('2d');c.drawImage(image,0,0);
 const pixels=c.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
 const w=canvas.width,h=canvas.height;
 if(mint){
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2];if(g>145&&r>95&&b>105&&g-r>5&&g-b>2)d[i+3]=0;}
 }else{
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
  function add(x,y){if(x<0||x>=w||y<0||y>=h)return;const n=y*w+x;if(seen[n])return;seen[n]=1;const i=n*4,r=d[i],g=d[i+1],b=d[i+2];if(r>233&&g>224&&b>207&&r-g<24&&g-b<28){queue[tail++]=n;d[i+3]=0;}}
  for(let x=0;x<w;x++){add(x,0);add(x,h-1);}
  for(let y=0;y<h;y++){add(0,y);add(w-1,y);}
  add(1428,100);
  while(head<tail){const n=queue[head++],x=n%w,y=Math.floor(n/w);add(x-1,y);add(x+1,y);add(x,y-1);add(x,y+1);}
 }
 cleanEdges(d,w,h,mint);
 c.putImageData(pixels,0,0);return canvas;
}
function shape(points){const path=new Path2D();points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();return path;}
function stamp(c,tex,mask,anchor,to,s,a=0,sy=s){
 c.save();c.translate(to.x,to.y);c.rotate(a);c.scale(s,sy);c.translate(-anchor.x,-anchor.y);c.clip(mask);c.drawImage(tex,0,0);c.restore();
}
function segment(c,tex,mask,a,b,toA,toB,width=1){
 stamp(c,tex,mask,a,toA,dist(toA,toB)/dist(a,b)*width,angle(toA,toB)-angle(a,b));
}
function line(c,a,b,width,color){
 c.save();c.lineCap='round';c.lineWidth=width+2;c.strokeStyle='#211c2b';c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();c.lineWidth=width;c.strokeStyle=color;c.stroke();c.restore();
}
const names=['gale','thunder'];
const defs={
 gale:{
  head:{mask:shape([[200,0],[660,0],[660,325],[594,325],[560,339],[433,340],[367,330],[365,388],[291,388],[289,278],[200,273]]),anchor:p(506,333),size:.60},
  chest:{mask:shape([[432,329],[560,329],[586,386],[580,455],[573,486],[589,522],[576,548],[461,553],[449,520],[449,479],[418,431],[424,389]]),anchor:p(521,521),size:.61},
  skirt:{mask:shape([[450,516],[581,516],[609,594],[641,738],[608,719],[593,699],[552,698],[515,678],[478,704],[447,731],[410,711],[343,735],[353,665],[393,581]]),anchor:p(521,521),size:.56},
  arms:[
   {shoulder:p(415,416),elbow:p(365,505),hand:p(325,607),pad:shape([[327,380],[380,347],[433,341],[484,373],[476,400],[433,448],[308,486],[327,444]]),
    upper:shape([[388,438],[447,441],[400,514],[369,538],[320,523],[329,480]]),fore:shape([[333,491],[400,505],[375,567],[355,600],[298,610],[284,558],[306,519]])},
   {shoulder:p(602,414),elbow:p(628,505),hand:p(652,607),pad:shape([[553,347],[604,350],[635,372],[651,424],[639,477],[599,456],[571,423],[550,381]]),
    upper:shape([[573,435],[622,438],[654,510],[600,527],[582,484]]),fore:shape([[598,501],[651,490],[680,548],[683,600],[623,608],[601,572]])}
  ],
  legs:[
   {hip:p(457,657),knee:p(416,785),ankle:p(408,916),cuff:p(407,880),thigh:shape([[416,680],[485,666],[484,750],[464,792],[372,795],[359,744],[379,700]]),
    shin:shape([[374,751],[433,753],[467,783],[438,839],[439,892],[372,894],[368,815]]),boot:shape([[371,866],[442,867],[450,924],[466,950],[463,978],[356,978],[355,945]])},
   {hip:p(554,657),knee:p(550,783),ankle:p(563,909),cuff:p(545,881),thigh:shape([[513,677],[591,664],[611,746],[590,796],[503,797],[493,745]]),
    shin:shape([[507,754],[572,751],[603,789],[576,840],[588,894],[507,897],[502,812]]),boot:shape([[505,864],[582,862],[595,913],[641,934],[646,974],[503,974]])}
  ]
 },
 thunder:{
  head:{mask:shape([[810,31],[1240,31],[1240,320],[1178,327],[1042,328],[1004,311],[959,312],[916,359],[874,422],[827,405],[809,248]]),anchor:p(1107,205),size:.62},
  chest:{mask:shape([[1035,319],[1167,320],[1192,374],[1198,452],[1185,482],[1190,513],[1140,523],[1052,516],[1052,478],[1031,453],[1022,397]]),anchor:p(1120,496),size:.60},
  skirt:{mask:shape([[1051,485],[1190,484],[1231,590],[1276,734],[1250,771],[1222,742],[1170,738],[1134,778],[1097,766],[1067,731],[1020,761],[940,774],[944,732],[978,626]]),anchor:p(1120,496),size:.57},
  arms:[
   {shoulder:p(1017,410),elbow:p(967,506),hand:p(941,607),pad:shape([[949,401],[976,347],[1009,334],[1089,372],[1080,415],[1059,450],[960,466],[944,441]]),
    upper:shape([[984,429],[1049,444],[1016,521],[951,530],[928,506]]),fore:shape([[929,490],[1016,501],[1008,561],[978,599],[917,608],[890,552]])},
   {shoulder:p(1210,408),elbow:p(1251,505),hand:p(1271,608),pad:shape([[1171,359],[1202,343],[1235,359],[1256,396],[1257,447],[1218,466],[1180,428]]),
    upper:shape([[1179,431],[1234,430],[1280,508],[1222,531],[1193,483]]),fore:shape([[1221,503],[1281,493],[1308,542],[1304,599],[1245,610],[1210,570]])}
  ],
  legs:[
   {hip:p(1036,690),knee:p(1030,785),ankle:p(1024,909),thigh:shape([[994,686],[1089,676],[1096,750],[1069,794],[977,795],[973,743]]),
    shin:shape([[982,754],[1056,747],[1080,785],[1056,833],[1064,894],[978,896],[976,815]]),boot:shape([[978,867],[1067,867],[1070,921],[1081,947],[1079,979],[966,979],[965,946]])},
   {hip:p(1162,690),knee:p(1173,785),ankle:p(1179,909),thigh:shape([[1112,687],[1203,680],[1225,744],[1207,798],[1124,798],[1112,741]]),
    shin:shape([[1124,754],[1198,749],[1223,785],[1200,839],[1208,892],[1124,897],[1122,812]]),boot:shape([[1124,866],[1208,866],[1215,915],[1268,944],[1269,974],[1121,974]])}
  ]
 }
};
// The alpha crop is shared by the original wrist socket and bag icon.
function tightFist(image){
 const source=document.createElement('canvas');source.width=image.width;source.height=image.height;
 const c=source.getContext('2d');c.drawImage(image,0,0);
 const pixels=c.getImageData(0,0,source.width,source.height).data;
 let x0=source.width,y0=source.height,x1=0,y1=0;
 for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++){
  if(pixels[(y*source.width+x)*4+3]<32)continue;
  x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);
 }
 if(x1<=x0||y1<=y0)throw Error('Thunderstone fist has no visible pixels');
 const crop=document.createElement('canvas');crop.width=x1-x0+1;crop.height=y1-y0+1;
 crop.getContext('2d').drawImage(source,x0,y0,crop.width,crop.height,0,0,crop.width,crop.height);
 return crop;
}
export function makeLayers(images){
 const tex=key(images.source,true),icons=key(images.icons,false);
 const fist=tightFist(images.fist);
 const dagger=shape([[1175,422],[1195,395],[1238,345],[1246,302],[1242,280],[1261,243],[1271,220],[1299,186],[1332,169],[1351,172],[1373,134],[1370,91],[1388,62],[1425,49],[1455,58],[1480,81],[1481,117],[1470,135],[1484,147],[1501,184],[1501,260],[1443,270],[1426,244],[1381,273],[1346,306],[1308,355],[1266,389],[1220,410]]);
 const rune=shape([[1226,949],[1226,705],[1263,701],[1263,605],[1328,598],[1337,634],[1413,610],[1454,598],[1493,625],[1518,674],[1523,946],[1394,955],[1385,929],[1320,941],[1270,915]]);
 function chest(c,id,r){
  const d=defs[id],a=r.chest.a*rad;
  stamp(c,tex,d.skirt.mask,d.skirt.anchor,r.chest,d.skirt.size,a,.43);
  stamp(c,tex,d.chest.mask,d.chest.anchor,r.chest,d.chest.size,a);
 }
 function arm(c,id,b,far,r){
  const d=defs[id].arms[+far],{shoulder,elbow,hand}=b,shade=id==='gale'?'#264b61':'#3b2d56';
  line(c,shoulder,elbow,far?26:31,shade);line(c,elbow,hand,far?25:28,shade);
  segment(c,tex,d.upper,d.shoulder,d.elbow,shoulder,elbow);
  segment(c,tex,d.fore,d.elbow,d.hand,elbow,hand);
  stamp(c,tex,d.pad,d.shoulder,shoulder,id==='gale'?.58:.58,r.chest.a*rad);
 }
 function leg(c,id,b,far){
  const d=defs[id].legs[+far],{hip,knee,ankle}=b;
  line(c,hip,knee,40,'#33283e');line(c,knee,ankle,32,'#342941');
  segment(c,tex,d.thigh,d.hip,d.knee,hip,knee);
  segment(c,tex,d.shin,d.knee,d.ankle,knee,ankle);
  stamp(c,tex,d.boot,d.ankle,ankle,.56,ankle.a*rad);
 }
 return {
  gale(state){
   const layers={};
   if(state.body){layers.chest=(c,r)=>chest(c,'gale',r);layers.arm=(c,r,k)=>arm(c,'gale',r[k],k==='left',r);}
   if(state.legs)layers.legs=(c,r)=>{leg(c,'gale',r.far,true);leg(c,'gale',r.near,false);};
   if(state.head)layers.headId='cloudwing';
   if(state.main)layers.dagger=icons;
   if(state.off)layers.offDagger=icons;
   if(state.main||state.off)layers.guardianKnife=(c,near)=>{
    // Orient the tip to the original blade vector in the grip-local space.
    const grip=p(1389,151), tip=p(1180,422), target=(near?50:117)*rad;
    stamp(c,icons,dagger,grip,p(0,0),.32,target-angle(grip,tip));
   };
   const d=defs.gale.head;
   return {layers,customHead:state.head?{back(){},front(c){stamp(c,tex,d.mask,d.anchor,p(0,0),d.size);}}:undefined};
  },
  thunder(state){
   return {...state,
    chest:(c,r)=>chest(c,'thunder',r),
    arm:(c,b,far,r)=>arm(c,'thunder',b,far,r),
    leg:(c,b,far)=>leg(c,'thunder',b,far),
    headPaint(c,r,to){const d=defs.thunder.head;stamp(c,tex,d.mask,d.anchor,to,d.size,r.head.a*rad);},
    mainPaint(c,h){
     // Original cut(1,"wand",right.hand,113,258,.96,right.hand.a+7).
     // Preserve the visible original bounds x=67..149, y=217..301 and wrist.
     c.save();c.translate(h.x,h.y);c.rotate((h.a+7)*rad);c.scale(.96,.96);
     c.drawImage(fist,67-113,217-258,82,84);
     c.restore();
    },
    offPaint(c,to,r,a){stamp(c,icons,rune,p(1378,777),to,.31,a*rad);}
   };
  }
 };
}


const iconRects=[[54,18,340,430],[435,18,390,450],[872,17,258,458],[1173,39,345,396],[11,581,294,335],[309,530,377,478],[705,550,234,442],[938,583,285,388],[1225,586,302,370]];
export function iconImages(image,fistImage){
 const tex=key(image,false);
 return iconRects.map(([x,y,w,h],index)=>{
  if(index===7){
   const fist=tightFist(fistImage),canvas=document.createElement('canvas');canvas.width=canvas.height=256;
   const c=canvas.getContext('2d'),factor=240/Math.max(fist.width,fist.height);
   c.imageSmoothingQuality='high';c.drawImage(fist,(256-fist.width*factor)/2,(256-fist.height*factor)/2,fist.width*factor,fist.height*factor);
   return canvas.toDataURL('image/png');
  }
  const crop=document.createElement('canvas');crop.width=w;crop.height=h;
  const c=crop.getContext('2d');c.drawImage(tex,x,y,w,h,0,0,w,h);
  const pix=c.getImageData(0,0,w,h),d=pix.data,seen=new Uint8Array(w*h),q=new Int32Array(w*h);
  for(let start=0;start<w*h;start++){
   if(seen[start]||d[start*4+3]===0)continue;
   let end=0,index=0;
   function add(i){if(i<0||i>=w*h||seen[i]||d[i*4+3]===0)return;seen[i]=1;q[end++]=i;}
   add(start);
   while(index<end){const i=q[index++];if(i%w>0)add(i-1);if(i%w<w-1)add(i+1);add(i-w);add(i+w);}
   if(end<900)for(let j=0;j<end;j++)d[q[j]*4+3]=0;
  }
  c.putImageData(pix,0,0);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const out=canvas.getContext('2d'),factor=240/Math.max(w,h);
  out.imageSmoothingQuality='high';out.drawImage(crop,(256-w*factor)/2,(256-h*factor)/2,w*factor,h*factor);
  return canvas.toDataURL('image/png');
 });
}
