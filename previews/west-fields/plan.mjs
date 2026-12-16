// G9.35. Coordinates here are in the unscaled source paintings. Every contact
// shape is at the foot of its own object. Grass, paths and flowers stay free.
export function plan(key) {
  const stairs = key === "steps";
  if (!stairs && key !== "tower") throw Error("Unknown field");
  const [width,height,sw,sh] = stairs ? [6208,3492,1670,941] : [4800,2700,1672,941];
  const X=x=>Math.round(x*width/sw), Y=y=>Math.round(y*height/sh);
  const point=(x,y)=>({x:X(x),y:Y(y)});
  const id=stairs?"forest-stairs-01":"watchtower-01";
  const defs={},props=[],canopies=[];
  function solid(name,x,y,w,h) {
    const index=props.length, ref=key+"-"+index;
    props.push({id:ref,...point(x,y)});
    const shape=h?{shape:"rect",w:X(w),h:Y(h)}:{shape:"circle",r:X(w)};
    defs[ref]={id:ref,label:name,height:Y(h||2*w),colliders:[{...shape,dx:0,dy:0}]};
  }
  function edges(rects) {
    for(const [l,t,r,b] of rects) solid("ชายป่า",(l+r)/2,(t+b)/2,r-l,b-t);
  }
  // Independent crown depth when the player crosses behind the trunk.
  function tree(x,y,r,top,half){
    solid("ต้นไม้",x,y,r);
    canopies.push([X(x),Y(y),X(half),Y(y-top)]);
  }
  const gate=(id,label,x,y,u,v,to)=>({id,label,...point(x,y),radius:56,arrive:point(u,v),to});
  const links=[],landmarks=[];
  const site=(id,name,x,y)=>landmarks.push({id,name,...point(x,y)});
  if(stairs){
    edges([[0,0,63,941],[0,0,595,93],[0,0,318,143],[565,75,615,115],
      [685,0,1670,65],[692,60,752,102],[859,60,975,100],[1515,60,1670,138],
      [1572,0,1670,372],[1540,330,1580,391],[1550,443,1670,475],[1594,462,1670,941],
      [0,870,801,941],[0,841,252,876],[680,838,815,876],[912,839,968,941],
      [954,884,1670,941],[1410,855,1670,894],[1494,799,1670,856]]);
    for(const t of [[244,194,12,40,45],[396,220,13,84,47],[328,388,11,278,57],
       [796,242,13,117,62],[969,368,13,245,57],[1090,250,15,135,65],[1230,181,12,75,56],
       [1397,207,11,45,52],[1441,341,12,234,54],[300,645,19,478,88],
       [586,593,14,479,42],[1004,564,13,445,58],[1424,701,17,573,70]]) tree(...t);
    for(const o of [["ตาน้ำ",152,209,186,104],["หิน",181,399,22],["ตอไม้",554,316,33],
      ["หิน",605,385,16],["ป้าย",819,412,9],["ตะกร้า",1170,248,20],["หิน",1297,269,16],
      ["นาฬิกาแดด",131,792,53],["เสาหัก",430,755,18],["หิน",700,674,22],
      ["ตอไม้",1113,741,27],["หิน",1168,765,16]]) solid(...o);
    links.push(gate("moss-pass","ป่าโพรงไม้",650,45,650,130,"hollowwood-01"),
      gate("village-stairs","หมู่บ้านนักผจญภัย",1515,420,1445,420,"town-01"),
      gate("south-bridge","หอคอย",865,821,866,758,"watchtower-01"));
    site("orchard","สวนผลไม้",1152,310);site("spring","ตาน้ำมอส",318,254);
    site("sun","ลานแดด",1253,592);site("sundial","นาฬิกาแดด",484,668);
  } else {
    edges([[0,0,71,941],[0,0,769,98],[0,90,205,155],[715,90,791,171],
      [906,0,1672,101],[902,92,962,170],[1460,97,1672,135],[1598,120,1672,448],
      [1623,510,1672,941],[0,866,1672,941],[0,816,110,876],[1477,805,1672,887]]);
    for(const t of [[237,267,12,125,18],[272,245,11,110,17],[553,268,12,109,50],
      [641,396,10,304,37],[1079,306,17,158,73],[1335,187,19,45,71],[1517,227,16,116,59],
      [246,815,22,611,98],[591,690,10,602,35],[880,715,19,569,83],[1336,682,14,568,59]]) tree(...t);
    for(const o of [["หอคอย",377,497,134,97],["โรงเก็บของ",491,510,100,72],
      ["ฟืน",557,533,46,32],["รางน้ำ",207,308,91,39],["หิน",232,422,17],["หิน",710,286,18],
      ["หิน",858,441,24],["หิน",1326,255,22],["เกวียน",1428,351,141,55],
      ["เสาธง",1534,470,6],["เสาธง",1630,504,6],["เตาไฟ",153,823,22],["หิน",644,687,15],
      ["ตอไม้",721,819,41],["กองฟาง",1148,684,42],["หิน",1183,833,25],
      ["มัดข้าว",1452,762,92,43]])solid(...o);
    links.push(gate("north-bridge","บันไดป่า",848,189,847,274,"forest-stairs-01"),
      gate("caravan","ค่ายกระโจม",1576,488,1491,495,null));
    site("clover","ลานดอกขาว",652,226);site("slope","เนินลม",1237,311);
    site("grain","ทุ่งหลังเก็บเกี่ยว",1204,612);site("maple","ลานใบสนิม",451,772);
  }
  const spawn={...(stairs?point(782,458):point(682,516)),clearRadius:125};
  return {layout:{id,width,height,paintedInGround:true,spawn,defs,props,links,landmarks},canopies,sw,sh};
}
