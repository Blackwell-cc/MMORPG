'use strict';
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const root='../../packages/client/public/art/';
const files=new Map();
const gold='#ffe495',mint='#9dffdd',ivory='#fff6db';
async function load(file){
  if(files.has(file))return files.get(file);
  const img=new Image();img.src=file;
  files.set(file,img);await img.decode();return img;
}
function line(path,width,color,dash=[]){
  ctx.save();ctx.beginPath();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.moveTo(...path[0]);for(const p of path.slice(1))ctx.lineTo(...p);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.stroke();ctx.restore();
}
function label(text,x,y,size,color=ivory,align='center'){
  ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.font=size+'px Prompt';ctx.fillText(text,x,y);
}
function panel(x,y,w,h,r,bg,border){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=bg;ctx.fill();
  if(border){ctx.strokeStyle=border;ctx.lineWidth=1.7;ctx.stroke()}
}
function pill(x,y,t,kind='lock',size=22){
  const color=kind==='safe'?mint:kind==='lock'?'#ead39c':gold;
  ctx.save();ctx.font=size+'px Prompt';const w=Math.ceil(ctx.measureText(t).width)+66,h=size+24;
  ctx.shadowColor='#021213bd';ctx.shadowBlur=9;ctx.shadowOffsetY=3;
  panel(x-w/2,y-h/2,w,h,14,kind==='safe'?'#073d33f7':'#10232afa',color);
  ctx.shadowColor='transparent';ctx.translate(x-w/2+25,y);
  if(kind==='lock'){
    ctx.beginPath();ctx.arc(0,-3,5.6,Math.PI,2*Math.PI);ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke();
    panel(-8,-3,16,13,3,color);panel(-1.5,1,3,5,1,'#263234');
  }else{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(0,-10);ctx.lineTo(11,0);ctx.lineTo(8,0);ctx.lineTo(8,9);ctx.lineTo(2,9);ctx.lineTo(2,2);ctx.lineTo(-2,2);ctx.lineTo(-2,9);ctx.lineTo(-8,9);ctx.lineTo(-8,0);ctx.fill();
  }
  label(t,21,1,size,kind==='lock'?ivory:color,'left');ctx.restore();
}
function ring(x,y,r,color,locked=false){
  ctx.save();ctx.translate(x,y);ctx.scale(1,.56);
  ctx.shadowColor=color;ctx.shadowBlur=r*.17;
  ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fillStyle=color+'30';ctx.fill();ctx.lineWidth=Math.max(3,r*.067);ctx.strokeStyle=color;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r*.78,0,7);ctx.lineWidth=Math.max(1,r*.028);ctx.setLineDash(locked?[r*.21,r*.12]:[]);ctx.stroke();
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.save();ctx.translate(0,r);ctx.rotate(Math.PI/4);ctx.fillStyle=ivory;ctx.fillRect(-r*.07,-r*.07,r*.14,r*.14);ctx.restore()}
  ctx.restore();
}
function trail(a,b,r){
  const [x,y]=a,[u,v]=b,dist=Math.hypot(u-x,v-y);
  let seed=127;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v-y,u-x));
  for(let i=0;i<8;i++)line([[0,0],[dist,0]],r*(2.6-i*.15),'#938d8622');
  for(let n=0;n<dist*6;n++){
    let t=rand()*dist,d=(rand()+rand()-1)*r*1.5;
    ctx.fillStyle=['#c9ba9630','#aca38926','#443e3c33','#97887544'][n%4];
    ctx.beginPath();ctx.ellipse(t,d,rand()*6+1,rand()*3+1,rand()*2,0,7);ctx.fill();
  }ctx.restore();
}
async function view(s,box,crop,isTown=false,detail=false){
  const [left,top,width,height]=box,[x,y,w]=crop,z=width/w,h=height/z;
  const art=isTown?s.village:s.art,dir=root+(isTown?'v69/':'v64/');
  const inFrame=(a,b,dx,dy)=>a<x+w&&a+dx>x&&b<y+h&&b+dy>y;
  const tiles=art.tiles.filter(t=>inFrame(t.x,t.y,t.worldWidth,t.worldHeight));
  const props=(isTown?s.town:s.props).map(o=>({...o,d:art.sprites[o.id]})).filter(o=>o.d&&inFrame(o.x-o.d.worldWidth,o.y-o.d.worldHeight,o.d.worldWidth*2,o.d.worldHeight*2)).sort((a,b)=>a.y-b.y);
  const file=d=>d.atlas===undefined?dir+d.file:d.file;
  await Promise.all([...new Set([...tiles.map(t=>dir+t.file),...props.map(p=>file(p.d)),dir+art.shadow.file,root+'v62/warrior/idle.png'])].map(load));
  ctx.save();ctx.beginPath();ctx.rect(...box);ctx.clip();ctx.translate(left,top);ctx.scale(z,z);ctx.translate(-x,-y);
  ctx.imageSmoothingQuality='high';
  for(const t of tiles)ctx.drawImage(files.get(dir+t.file),t.x-.5/z,t.y-.5/z,t.worldWidth+1/z,t.worldHeight+1/z);
  if(!isTown){
    trail([3840,2190],[3840,2484],50);trail([5500,3470],[5500,4320],68);if(s.forest)trail([-40,2160],[780,2140],64);else trail([1124,2160],[140,2140],64);trail([7170,2100],[7540,2100],62);
  }
  const sprite=({d,x,y,flip})=>{
    const [cw,ch]=d.cell,k=d.worldWidth/cw;
    ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
    ctx.drawImage(files.get(file(d)),cw*(d.atlas??0),0,cw,ch,-d.anchor[0]*k,-d.anchor[1]*k,d.worldWidth,d.worldHeight);
    ctx.restore();
  };
  props.filter(o=>o.d.layer==='water').forEach(sprite);
  const shadow=(a,b,rx,ry)=>ctx.drawImage(files.get(dir+art.shadow.file),a-rx,b-ry,rx*2,ry*2);
  for(const p of props)if(p.d.shadow)shadow(p.x,p.y,...p.d.shadow);
  if(!isTown){shadow(5303,4134,143,48);shadow(5697,4134,143,48)}
  for(const layer of ['deck','depth'])props.filter(o=>o.d.layer===layer && (isTown || !o.id.startsWith('edge-south') || Math.abs(o.x-5500)>100)).forEach(sprite);
  if(!isTown&&s.name==='meadow'){
    const points=s.routes[1];
    line(points,19,'#3c2d1faa',[23,27]);line(points,10,gold,[23,27]);
  }
  function avatar(a,b){shadow(a,b,49,12);ctx.drawImage(files.get(root+'v62/warrior/idle.png'),a-47.5,b-124,95,138)}
  if(s.name==='minimap'){ctx.restore();return}
  if(!isTown){
    for(const [id,pts] of Object.entries(s.routes))ring(...pts.at(-1),detail?56:72,id==='1'?mint:'#f3d8a0',id!=='1');
    if(detail)avatar(5500,3808);
  }else{ring(6060,550,56,mint);avatar(6060,785)}
  ctx.restore();
}
function leader(pts){
  line(pts,5,'#0c252c94');line(pts,1.8,'#f0dfb6');
}
function tag(x,y,t){
  ctx.save();ctx.font='20px Prompt';
  const w=ctx.measureText(t).width+36;
  panel(x-w/2,y-19,w,38,12,'#0a242ae8','#c9b586');label(t,x,y+1,20);ctx.restore();
}
window.drawStudy=async function(s){
  await document.fonts.load('24px Prompt');
  canvas.width=s.name==='meadow'?1920:1680;canvas.height=s.name==='gates'?1120:s.name==='pair'?1240:1080;
  ctx.fillStyle='#0b2325';ctx.fillRect(0,0,canvas.width,canvas.height);
  if(s.name==='hollow'){
    canvas.width=1920;canvas.height=900;
    ctx.fillStyle='#0b2325';ctx.fillRect(0,0,1920,900);
    // The forest panel is a small art study, with no assumed game map coordinates.
    const grove=[
      ['oak',52,1590],['spruce',266,1560],['oak',420,1575],['elm',664,1550],['oak',803,1610],
      ['elm',40,1700],['cliff',325,1640],['oak',544,1700],['spruce',711,1690],['oak',927,1780],
      ['spruce',196,1780],['elm',373,1820],['bush',229,1845],['log',268,1970],['oak',70,1940],
      ['birch',420,1950],['fern',416,1960],['fern',166,1860],['rock',216,1895],['daisy',306,1901],
      ['iris',460,2025],['fern',91,2048],['bush',789,2070],['west',710,2088,true],
      ['fern',546,2100],['daisy',489,2076],['daisy',105,2022],['rock',505,2272],
      ['iris',355,2238],['bush',216,2298],['fern',645,2275],['daisy',609,2286],['oak',942,2400],
      ['cliff',43,2420],['fern',170,2360],['spruce',332,2520],['elm',617,2530],['birch',114,2520]
    ].map(([id,x,y,flip])=>({id,x,y,flip}));
    const forest={...s,props:grove,routes:{forest:[[680,2160]]},forest:true};
    await view(forest,[0,0,958,812],[0,1505,960],false,true);
    await view(s,[962,0,958,812],[0,1505,960],false,true);
    line([[960,0],[960,812]],3,'#d2b883');
    line([[0,812],[1920,812]],2,'#d2b883');
    pill(478,60,'ป่าโพรงไม้   ·   ขอบตะวันออก','lock',28);
    panel(1241,34,398,52,14,'#073d33f7',mint);
    label('ทุ่งใบอ่อน   ·   ขอบตะวันตก',1440,61,28,mint);
    label('ฝั่งป่า  •  ทางออกสู่ทุ่งใบอ่อน',478,857,28,ivory);
    label('ฝั่งทุ่ง  •  ทางเข้าไปป่าโพรงไม้',1440,857,28,ivory);
    line([[913,855],[1007,855]],3,gold);
    line([[924,845],[913,855],[924,865]],3,gold);line([[996,845],[1007,855],[996,865]],3,gold);
    return;
  }
  if(s.name==='meadow'){
    await view(s,[0,0,1920,1080],[0,0,7680]);
    panel(26,22,338,62,18,'#0a242af2','#d9bd81');label('ทุ่งใบอ่อน',48,55,31,ivory,'left');label('ผังประตู  •  ร่าง',341,55,18,gold,'right');
    leader([[240,160],[302,143],[353,143]]);pill(459,143,'ถ้ำผาหมอก  ·  ปิด','lock',18);
    leader([[1634,159],[1587,129],[1512,129]]);pill(1390,129,'เหนือ  ·  ด่านสำรอง','lock',21);
    leader([[91,542],[147,566],[207,566]]);pill(327,566,'ตะวันตก  ·  ป่าโพรงไม้','lock',21);
    leader([[1831,527],[1783,571],[1717,571]]);pill(1610,571,'ตะวันออก  ·  ถ้ำผลึก','lock',21);
    leader([[1399,1000],[1445,1042],[1501,1042]]);pill(1661,1042,'ใต้  ·  หมู่บ้านนักผจญภัย','safe',24);
    ctx.beginPath();ctx.arc(960,540,14,0,7);ctx.fillStyle='#0d787a';ctx.fill();ctx.strokeStyle=ivory;ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.arc(960,540,5,0,7);ctx.fillStyle=ivory;ctx.fill();
    tag(872,539,'ลานเกิด');tag(1074,957,'สะพานใต้');
  }else if(s.name==='pair'){
    await view(s,[0,0,1680,596],[4300,3460,2400],false,true);
    await view(s,[0,644,1680,596],[4810,0,2500],true,true);
    ctx.save();ctx.translate(0,80);panel(0,514,1680,52,0,'#0d3030');
    line([[0,515],[1680,515]],2,'#b39b62');line([[0,565],[1680,565]],2,'#b39b62');
    label('ทุ่งใบอ่อน',780,542,25,ivory,'right');label('หมู่บ้านนักผจญภัย',900,542,25,ivory,'left');
    for(const dir of [1,-1]){const x=840+dir*12,y=540;line([[x,y-12*dir],[x,y+12*dir]],3,gold);line([[x-7,y+dir*5],[x,y+dir*12],[x+7,y+dir*5]],3,gold)}
    ctx.restore();pill(323,100,'ออกทางใต้  ·  กลับหมู่บ้าน','safe',27);
    pill(328,1100,'ออกทางเหนือ  ·  ไปทุ่งใบอ่อน','safe',27);
  }else{
    const cases=[
      [[0,0,838,558],[4890,3435,1220],'ใต้   /   หมู่บ้านนักผจญภัย','safe'],
      [[842,0,838,558],[6000,0,1240],'เหนือ   /   ด่านสำรอง'],
      [[0,562,838,558],[0,1640,1170],'ตะวันตก   /   ป่าโพรงไม้'],
      [[842,562,838,558],[6510,1590,1170],'ตะวันออก   /   ถ้ำผลึก']];
    for(const [box,crop,t,kind] of cases){
      await view(s,box,crop,false,true);
      pill(box[0]+419,box[1]+(box[1]?504:kind?45:512),t,kind,25);
    }
  }
};
