// UPCLASS Online — V97. Assets for the UI only. Run with Node and the V71 preview dependencies.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const {createCanvas,loadImage,GlobalFonts}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('@napi-rs/canvas');
const root=fileURLToPath(new URL('../../',import.meta.url));
const folder=root+'art/proposals/bag-shop-v97/', out=root+'coord/screens-v97/';
for(const d of [folder,out]) mkdirSync(d,{recursive:true});
const img={}, assets={};
for(const [family,weight] of [['Title','SemiBold'],['Body','Medium']]) {
  assert.ok(GlobalFonts.registerFromPath(root+'previews/field-hud/prompt/Prompt-'+weight+'.ttf',family));
}
const get=async path=>loadImage(root+path);
const pack=async (sub,names)=>{for(const id of names.split(' '))img[id]=await get('art/final/'+sub+'/'+id+'.png')};
await pack('items-v93/png','cap traveler-sword traveler-shield traveler-pants tracker-shield tracker-outfit amber hp-m jelly');
await pack('quest-ui-v71','quest-board guild-crest close');
await pack('shop-v86','tab tab-active cart-line badge-locked badge-checked quantity-button slot-item slot-empty slot-selected');
await pack('village-v69','oak birch bush fern daisy');
await pack('warrior-v8','idle shadow');
img.hud=await get('previews/field-hud/icons.png');
let canvas,c;
function init(w,h,z=2) {
  canvas=createCanvas(Math.round(w*z),Math.round(h*z));
  c=canvas.getContext('2d');c.scale(z,z);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.lineCap='round';c.lineJoin='round';
}
const ink='#422c1d', paper='#fff2ce', green='#154638', muted='#7d5739', gold='#efc06b';
function grad(x,y,w,h,colors) {
  const g=c.createLinearGradient(x,y,x+w,y+h);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
const vertical=(y,h,...colors)=>grad(0,y,0,h,colors);
function style(fill,line,sw) {
  if(fill){c.fillStyle=fill;c.fill()}
  if(line){c.lineWidth=sw;c.strokeStyle=line;c.stroke()}
}
function box(x,y,w,h,r,fill,line,sw=1){
  c.beginPath();c.roundRect(x,y,w,h,r);style(fill,line,sw);
}
function disc(x,y,w,h,fill,line,sw=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);style(fill,line,sw);
}
function poly(points,fill,line,sw=1,close=true) {
  c.beginPath();for(let i=0;i<points.length;i+=2)c[i?'lineTo':'moveTo'](points[i],points[i+1]);
  if(close)c.closePath();style(fill,line,sw);
}
function line(x,y,u,v,col,sw=1){poly([x,y,u,v],null,col,sw,false)}
function txt(s,x,y,size,color=ink,align='left',family='Title',max=0) {
  c.save();c.font=size+'px '+family;c.textAlign=align;c.fillStyle=color;
  const width=c.measureText(s).width;
  if(max&&width>max+1)throw Error('text overflow: '+s+' '+width+'/'+max);
  c.fillText(s,x,y+size*.34);c.restore();
}
function mid(s,x,y,size,color=ink,max=0){txt(s,x,y,size,color,'center','Title',max)}
function sprite(id,x,y,w,h=w){c.drawImage(img[id],x,y,w,h)}
function hud(i,x,y,size){
  const xs=[3,252,503,746,986,1253],ys=[4,259,515,756,1006,1253],col=i%5,row=Math.floor(i/5);
  c.drawImage(img.hud,xs[col],ys[row],xs[col+1]-xs[col]-(i===2?10:0),ys[row+1]-ys[row],x,y,size,size);
}
function star(x,y,r,col) {
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.moveTo(0,-1.18);c.quadraticCurveTo(.1,-.1,.83,0);c.quadraticCurveTo(.1,.1,0,1.18);
  c.quadraticCurveTo(-.1,.1,-.83,0);c.quadraticCurveTo(-.1,-.1,0,-1.18);style(col);c.restore();
}
function save(id,w,h,label,source,meta={}) {
  assert.ok(!assets[id]);
  const target=createCanvas(2*w,2*h),ct=target.getContext('2d');
  ct.imageSmoothingQuality='high';ct.drawImage(canvas,0,0,w*2,h*2);
  const raw=target.toBuffer('image/png'),file=id+'.png';
  writeFileSync(folder+file,raw);img[id]=target;
  assets[id]={label,file,cell:[w*2,h*2],screenSize:[w,h],frames:1,anchor:[0,0],worldHeight:null,
    faces:'none',frameMs:[0],keys:{},status:'proposal',source,rights:'Project UI. See pack rights.',
    sha256:createHash('sha256').update(raw).digest('hex'),...meta};
}
const source='V97 original procedural UI for UPCLASS Online';
const projectArt='Blackwell-cc/MMORPG V34 and V93 project art';
function crystal() {
  const e='#422746';
  poly([3,17,10,8,17,10,18,22,10,27,3,24], '#8a62bd',e,1.65);
  poly([3.5,17,10,9,9,18,4,23],'#dfb9ff');
  poly([14,9,23,5,28,10,25,22,14,27,9,21],vertical(6,20,'#eccfff','#7b49b8','#58318a'),e,1.6);
  poly([15,9,22,6,20,13,12,19],'#efdcff');
  poly([20,13,27,10,24,21,15,26],'#8654cb');
  poly([20,13,23,6,27,10],'#b994fd');
  line(20,13,14,25,'#593071',1);line(20,13,26.5,10,'#593071',1);
  star(8,6,4.4,'#96581f');star(8,6,3,'#ffde75');
}
function funnel(){
  poly([2,5,28,5,28,9,18,19,18,25,12,28,12,19,2,9],vertical(4,22,'#ffe69c','#dc9c47','#a86b32'),ink,2);
  poly([5,9,12,10,15,18,15,24,13,25,13,19],'#fff3b4');
  disc(15,6,13,3.4,'#926033',ink,1.6);disc(15,6,11.6,2.2,'#43332b','#ffde85',1.4);
}
function ore(){
  poly([2,21,7,10,15,6,23,9,28,20,22,25,7,25],vertical(6,17,'#b6c3ca','#424360'),ink,1.8);
  poly([7,11,15,7,19,8,14,13,8,14],'#e2e6e4');
  poly([14,13,22,10,25,17,21,20,12,19],'#60768c');
  poly([3,21,8,15,14,16,17,21,12,25,7,25],'#728192',ink,1.4);
  poly([5,20,9,16,13,17,11,20],'#b6c8d2');
  line(19,9,16,14,'#ffe299',1.6);line(16,14,22,14,'#f5c667',1.8);line(22,14,20,18,'#f5c667',1.4);
  star(24,6,3.4,'#b78035');star(24,6,2.6,'#fff7be');
}
const bagCats=['all','weapon','gear','use','refine','drop','quest'];
const bagLabels=['ทั้งหมด','อาวุธ','อุปกรณ์','ยา/ของใช้','วัสดุตีบวก','ของดรอป','ของเควส'];
const shopCats=['all','use','weapon','gear','material'];
const shopLabels=['ทั้งหมด','ของใช้','อาวุธ','อุปกรณ์','วัตถุดิบ'];
function drawCategory(id,shop) {
  if(id==='all')return shop?funnel():hud(0,0,0,30);
  if(id==='weapon')return hud(1,0,0,30);
  if(id==='quest')return hud(2,0,0,30);
  if(id==='refine')return crystal();
  if(id==='material')return ore();
  if(id==='use')return sprite('hp-m',-1,-1,32);
  if(id==='gear')return sprite('tracker-outfit',-1,-1,32);
  sprite('jelly',-1,-1,32);
}
for(const [prefix,size,cats,labels] of [['bag',30,bagCats,bagLabels],['shop',22,shopCats,shopLabels]]){
  cats.forEach((id,i)=>{
    init(30,30,6);drawCategory(id,prefix==='shop');
    save(prefix+'-'+id,size,size,labels[i],id==='material'||id==='refine'||(prefix==='shop'&&id==='all')?source:projectArt,{category:id});
  });
}
const slots=[
  ['head','หมวก','cap',16,16],['right-hand','มือขวา','traveler-sword',16,108],
  ['left-hand','มือซ้าย','tracker-shield',16,200],['accessory-1','ประดับ 1','amber',16,292],
  ['body','เสื้อ','tracker-outfit',296,16],['legs','กางเกง','traveler-pants',296,108],['accessory-2','ประดับ 2','amber',296,292]
];
function silhouette(id,flip){
  // The muted inset follows the approved item's alpha. Equipment is supplied separately by the game.
  const mask=createCanvas(160,160),g=mask.getContext('2d');
  g.imageSmoothingQuality='high';if(flip){g.translate(160,0);g.scale(-1,1)}
  g.drawImage(img[id],0,0,160,160);g.globalCompositeOperation='source-in';
  for(const [dy,color] of [[1.2,'#fff3cd'],[0,'#b49662'],[-1.1,'#937541']]){
    g.fillStyle=color;g.fillRect(0,0,160,160);
    c.save();c.globalAlpha=dy<0?.32:.96;c.drawImage(mask,7,7+dy,44,44);c.restore();
  }
}
for(const [id,label,spriteId,x,y] of slots) {
  init(58,58,5);
  box(1,1.6,56,55.6,7,'#442712',ink,1.35);
  box(1,1,56,54.8,6.7,vertical(0,55,'#ffe79e','#b98139','#f7cd76'));
  box(2.8,2.8,52.4,51.4,5.3,vertical(3,53,'#dcc193','#f3dfb5','#f6e8c9'),'#986533',.92);
  box(4.2,4.3,49.6,48.7,4.5,null,'#ffedba',1.1);
  silhouette(spriteId,id==='accessory-2');
  const gleam='#efdbac';
  if(id==='head'){
    c.beginPath();c.moveTo(15,28);c.quadraticCurveTo(27,22,43,25);style(null,gleam,1.9);
    star(35,25,3.7,gleam);
  }
  if(id==='legs'){
    line(20,19,38,19,gleam,1.6);box(25,17,7,4,1,null,gleam,1.45);
    line(29,29,29,43,gleam,1.2);
  }
  if(id==='left-hand'){
    poly([18,31,29,25,40,31],null,gleam,1.8,false);
    poly([18,35,29,29,40,35],null,gleam,1.8,false);
  }
  if(id==='body'){
    poly([21,16,29,22,37,16],null,gleam,1.8,false);line(19,36,39,36,gleam,1.5);
    box(26,34,6,4,1,null,gleam,1.2);
  }
  if(id.startsWith('accessory')) {
    const u=id.endsWith('2')?14:44;
    star(u,15,4.7,'#b39562');star(u,15,2.8,'#ffefc6');
    if(id.endsWith('2'))star(10,21,2.2,'#ae8f5b');
  }
  save('empty-'+id,58,58,label,'V97 frame + V93 '+spriteId+' silhouette',{slot:id,panelPosition:[x,y]});
}
for(const size of [48,64]){
  init(64,64,5);
  const rim='#593622';
  // A sealed tag rather than a guessed item silhouette.
  c.save();c.translate(32,32);c.rotate(-.14);
  box(-22,-24,44,50,8,vertical(-24,50,'#dcad5f','#976236'),rim,2.5);
  box(-20,-22,40,44,6,vertical(-22,44,'#fff6d2','#edcb88'),'#ffecaa',1.5);
  box(-17,-19,34,38,4,null,'#cb9048',1);
  c.beginPath();c.moveTo(-8,-6);c.bezierCurveTo(-8,-16,9,-16,8,-6);c.bezierCurveTo(7,0,-1,-2,-1,5);style(null,'#814622',5);
  disc(-1,12,2.8,2.8,'#814622');c.restore();
  star(50,13,9,rim);star(50,13,6,'#ffdf79');star(50,13,3,'#fff9d0');
  save('unknown-'+size,size,size,'ยังไม่มีภาพไอเทม',source);
}
for(const up of [true,false]){
  init(24,12,6);
  if(!up){c.translate(0,12);c.scale(1,-1)}
  poly([0,12,12,.5,24,12],up?'#234f43':'#fff0cb','#4e2e1c',1.6,false);
  poly([1.7,12,12,2,22.3,12],null,'#e7bb6e',1.5,false);
  save('pointer-'+(up?'up':'down'),24,12,up?'ชี้ขึ้น':'ชี้ลง',source,{tip:[24,up?0:24]});
}
for(const plus of [false,true]){
  init(14,14,8);
  for(const [y,col] of [[1,'#ffffffcc'],[0,'#4b2e19']]){
    box(1.45,5.7+y,11.1,2.6,1,col);
    if(plus)box(5.7,1.45+y,2.6,11.1,1,col);
  }
  save(plus?'plus':'minus',14,14,plus?'เพิ่มจำนวน':'ลดจำนวน',source);
}
for(const w of [97,126]){
  init(w,40,5);
  box(.65,.8,w-1.3,38.6,19.3,'#4e2b18','#281d12',1);
  box(1.35,1.3,w-2.7,36.3,18,vertical(1,36,'#ffe6a0','#b37e38','#ffdb84'));
  box(3.2,3.1,w-6.4,32.9,16.4,vertical(3,34,'#fffaea','#ffefc9'),'#945f2d',1);
  box(4.4,4.2,w-8.8,30.3,15,null,'#ffffdd',.85);
  save('wallet-'+(w===97?'shop':'bag'),w,40,'พื้นช่องเหรียญ',source,{stretchCenter:[40,w-40]});
}

// A small glade behind the original Warrior, designed around the measured boot line.
function glade(){
  init(370,392,2);
  c.save();c.beginPath();c.roundRect(0,0,370,392,11);c.clip();
  box(0,0,370,392,0,vertical(0,392,'#163f34','#5f9460','#abc979','#547c43','#1d412e'));
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');box(0,0,370,392,0,g);
  }
  halo(194,178,162,'#ffed9cb3');
  for(const [key,x,y,w,o] of [['birch',-35,-22,219,.34],['oak',211,18,233,.30],['oak',-183,-106,341,.88],['birch',240,-112,263,.9],['bush',-12,156,129,.64],['bush',260,160,123,.63]]){
    c.globalAlpha=o;sprite(key,x,y,w,w*img[key].height/img[key].width);
  }
  c.globalAlpha=1;
  box(0,0,370,392,0,vertical(0,370,'#04332885','#1f603944','#113e31a1'));
  for(const [x,w] of [[128,23],[168,9],[202,45],[280,20]]) {
    poly([x,22,x+w,22,x-18,269,x-w-66,269],vertical(32,240,'#fff6b623','#ffffce00'));
  }
  for(const [key,x,y,w] of [['bush',-75,192,198],['bush',235,214,191],['fern',-8,229,129],['fern',252,228,135],['daisy',53,242,57],['daisy',253,249,54],['bush',-32,297,216],['bush',196,312,220]]){
    sprite(key,x,y,w,w*img[key].height/img[key].width);
  }
  const vignette=c.createRadialGradient(185,196,62,185,198,214);
  vignette.addColorStop(0,'#07352800');vignette.addColorStop(.62,'#042e213e');vignette.addColorStop(1,'#09281fbf');
  box(0,0,370,392,0,vignette);
  box(0,0,370,228,0,vertical(0,228,'#082a26ef','#0c3526ac','#11412800','#162f2100'));
  for(const [x,y] of [[99,127],[245,115],[128,184],[278,220],[91,268],[242,254],[287,154],[122,78]]) {
    halo(x,y,13,'#fae46e63');star(x,y,2.1,'#fff3a6');
  }
  for(const x of [0,270])box(x,0,100,392,0,grad(x,0,100,0,x?['#15261100','#0e251b80']:['#0e251b80','#15261100']));
  disc(185,322,107,26,'#0b211b92');
  for(const [y,rx,ry,fill] of [[320,91,19,'#674321'],[317,94,20,'#c08c41'],[313,96,21,'#694427'],[309,98,21,'#987244'],[307,100,22,'#eed28b']]){
    disc(185,y,rx,ry,fill,'#4f361f',1.1);
  }
  disc(185,303,100,22,vertical(281,44,'#d6c183','#ffebaf','#cfac66'),'#79522a',1.5);
  disc(185,303,94,18,vertical(285,36,'#92753f','#beaa6d','#e4d299'),'#fff2bb',1.1);
  disc(185,303,85,15,null,'#f7dc9a',1);
  for(let i=-2;i<=2;i++){
    const x=185+i*26,y=331-i*i*.95;
    poly([x-4,y,x,y-2.7,x+4,y,x,y+2.7],'#eecb72','#6b4520',.8);
  }
  poly([175,331,185,326,195,331,185,338],'#1f6a55','#ffdb84',1.3);
  star(185,331,3.3,'#ffefaa');
  sprite('fern',50,317,80);sprite('daisy',89,331,56);sprite('fern',228,320,84);sprite('daisy',216,339,44);
  box(0,337,370,55,0,vertical(337,55,'#112c2300','#05211b96'));
  for(const x of [45,325])for(const y of [86,178,270,362]){
    if(x===325&&y===270)continue;
    const g=c.createRadialGradient(x,y,0,x,y,48);g.addColorStop(0,'#092a1ebe');g.addColorStop(1,'#092a1e00');
    disc(x,y,48,22,g);
  }
  c.restore();
  save('glade',370,392,'ฉากหลังและแท่นยืน แยกตัวละคร','V69 village foliage + V97 original painted podium and glade',{footAnchor:[370,606],heroRect:[106,96,158,230]});
}
glade();
for(const checked of [true,false]){
  init(20,20,6);box(1,1,18,18,4,checked?vertical(1,18,'#427657','#154838'):vertical(1,18,'#e7d6b3','#fffbeb'),'#52351c',1.4);
  box(2,2,16,16,3,null,checked?'#fac874':'#fff6d8',1);
  if(checked)poly([5.3,10,8.7,13.4,15,6.6],null,'#fff4cf',2.75,false);
  save('check-'+(checked?'on':'off'),20,20,checked?'เลือก':'ไม่เลือก',source);
}
init(259,196,3);
box(1.2,1.4,256.6,193.4,11,'#153e33','#3d261a',2);
box(3.4,3.4,252.2,189.2,9,null,gold,1.3);
box(6,38,247,152,6,vertical(38,152,'#fffae9','#ffedc9'),'#ad7740',1);
for(const y of [106,149]){line(18,y,241,y,'#c1a164');for(const x of [18,241])poly([x-3,y,x,y-3,x+3,y,x,y+3],'#b48141')}
save('auto-panel',259,196,'กรอบเงื่อนไขเลือกขาย',source);
const meta={id:'bag-shop-v97',status:'proposal',date:'2026-12-14',base:'6d30b6a',
  rights:'Original UPCLASS Online / Blackwell-cc/MMORPG project art. Project V34 HUD atlas, approved V91/V93 icon art, V69 village sprites and new V97 procedural drawing. No external image assets.',
  scale:2,units:'cell, anchor, tip and footAnchor in PNG pixels. screenSize, panelPosition, stretchCenter and heroRect in 1440 x 810 layout units. World zoom does not apply.',
  usage:'Only empty-* includes a slot border. No character, item data, price or text baked into the glade, wallet or auto-panel. Add real content separately.',
  assets};
writeFileSync(folder+'manifest.json',JSON.stringify(meta,null,2)+'\n');
console.log('V97 asset count',Object.keys(assets).length);


// Presentation plates. Values in these fixtures are illustrative only.
const {scenery}=await import('../walk-marker-v96/scenery.mjs');
const place=await scenery({map:'town',origin:{y:1330}},1920,1080,1.03,3840,1330);
await pack('items-v93/png','azure-wolf-outfit azure-wolf-shield azure-wolf-sword azure-wolf-pants moon-alpha-outfit moon-alpha-sword hp-s mp-m mp-s mp-l hp-l violet leaf traveler-outfit tracker-shield tracker-pants tracker-sword');
function plate(w,h){
  const z=Math.min(w/1440,h/810);
  init(w,h,1);c.drawImage(place.floor,0,0,w,h);c.drawImage(place.front,0,0,w,h);
  box(0,0,w,h,0,'#09190f83');c.translate(w/2,h/2);c.scale(z,z);c.translate(-720,-405);
}
function saveScreen(id){writeFileSync(out+id+'.png',canvas.toBuffer('image/png'))}
function decor(x,y,w) {
  line(x,y,x+w,y,'#a17a41');line(x,y+1,x+w,y+1,'#fff8dc');
  for(const a of [x,x+w])poly([a-3.5,y,a,y-3.5,a+3.5,y,a,y+3.5],'#b68843');
}
function frame(x,y,w,h,small=false) {
  const a=img['quest-board'],t=small?68:80;
  const u=[0,96,a.width-96,a.width],v=[0,120,a.height-116,a.height],X=[x,x+46,x+w-46,x+w],Y=[y,y+t,y+h-(small?21:36),y+h];
  c.save();c.shadowColor='#100a05e0';c.shadowBlur=23;c.shadowOffsetY=6;box(x+4,y+6,w-8,h-10,17,'#221913');c.restore();
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)c.drawImage(a,u[i],v[j],u[i+1]-u[i],v[j+1]-v[j],X[i],Y[j],X[i+1]-X[i]+.1,Y[j+1]-Y[j]+.1);
}
function move(x,y){for(let i=0;i<6;i++)disc(x+9*(i%3),y+Math.floor(i/3)*8,2,2,'#d7b270','#463a21',.55)}
function wallet(kind,x,y,num){
  const w=kind==='shop'?97:126;
  sprite('wallet-'+kind,x,y,w,40);hud(9,x+9,y+7,26);
  txt(num,x+w-13,y+20,19,ink,'right','Title',w-51);
}
function hero(){
  sprite('glade',0,0,370,392);box(0,0,370,392,12,null,'#9f7536',2);
  mid('Aster',185,28,26,paper);mid('Warrior  ·  Lv. 1',185,57,17,'#ffd47f');
  sprite('shadow',109,290,152,30);sprite('idle',106,96,158,230);
  for(const [id,label,,x,y] of slots){
    sprite('empty-'+id,x,y,58);
    c.save();c.shadowColor='#07241a';c.shadowBlur=4;c.shadowOffsetY=2;mid(label,x+29,y+70,15,'#fff7df',84);c.restore();
  }
}
function tab(x,y,w,h,label,on=false,icon=null,fs=17){
  sprite(on?'tab-active':'tab',x-3,y-3,w+6,h+6);
  if(icon){sprite(icon,x+12,y+(h-30)/2,30);txt(label,x+51,y+h/2,fs,on?paper:ink,'left','Title',w-56)}
  else mid(label,x+w/2,y+h/2,fs,on?paper:ink,w-9);
}
function character(){
  frame(0,0,420,766.5);sprite('guild-crest',28,23,45);
  txt('ตัวละคร',86,45,27,paper);move(216,40);sprite('close',365,29,33);
  txt('อุปกรณ์สวมใส่',26,116,20,green);
  c.save();c.translate(25.5,140);hero();c.restore();
  txt('HP',31.5,569,19);
  box(75.5,556,317,26,13,vertical(556,26,'#ff987f','#d64737','#a62c26'),'#713326',1.6);
  mid('100 / 100',234,569,16,'#fffdf1');
  txt('Base Lv. 1',31.5,614,17);txt('0.0%',392,614,17,muted,'right');
  box(31.5,631,361,8,4,'#dcc99e');
  decor(34,669,351);
  disc(41,708,9,9,muted);mid('i',41,708,13,paper);txt('ช่องอุปกรณ์ยังว่าง ระบบสวมใส่ยังไม่เปิด',58,708,15,muted,'left','Body',330);
}
function details(){
  frame(0,0,360,292,true);
  sprite('pointer-up',286, -10,24,12);
  sprite('slot-item',19,9,58);sprite('jelly',24,13,48);
  txt('เยลลี่สไลม์',87,26,20,paper);txt('ของดรอป  ·  5 ชิ้น',87,50,15,'#f1d696');sprite('close',311,18,32);
  txt('ก้อนวุ้นใสจากสไลม์ใบไม้ ขายให้ร้านในหมู่บ้านได้',22,99,14,ink,'left','Body',316);
  decor(26,128,308);
  txt('ได้จาก',22,153,15,muted);txt('สไลม์ใบไม้  ·  ทุ่งใบอ่อน',109,153,15);
  txt('โอกาส 80%  ครั้งละ 1–2 ชิ้น',109,175,14,muted,'left','Body');
  txt('ร้านรับซื้อ',22,204,15,muted);hud(9,109,193,22);txt('ชิ้นละ 2 เหรียญ',139,204,15);
  tab(22,228,160,35,'    ล็อกไอเทม',false,null,15);sprite('badge-locked',40,236,19);
}
function bag(popup){
  frame(0,0,592.5,755);hud(0,28,22,40);txt('กระเป๋า',82,44,27,paper);
  move(228,38);wallet('bag',396,26,'137');sprite('close',538,30,33);
  const demo=['cap','tracker-outfit','tracker-pants','tracker-sword','jelly','traveler-sword','traveler-shield','traveler-outfit','traveler-pants','amber',
    'azure-wolf-sword','azure-wolf-shield','azure-wolf-outfit','azure-wolf-pants','tracker-shield','hp-s','hp-m','hp-l','mp-s','mp-m','mp-l','leaf','violet'];
  const ids=popup?Array(28).fill('jelly'):demo;
  txt(ids.length+' / 200 ช่อง',566,116,17,muted,'right');
  box(25.5,142,540,43,8,'#fffcf2','#89673e',1.6);
  disc(47,161,7,7,null,muted,2);line(52,166,58,172,muted,2);
  txt('ค้นหาในกระเป๋า',70,164,16,'#967853','left','Body');
  box(25.5,196,200,41,7,vertical(196,41,'#fffbed','#fff5da'),'#745333',1.6);
  txt('ลำดับเดิม',38,216,16);line(185,199,185,234,'#c3894b');poly([197,213,204,220,211,213],null,ink,3,false);
  tab(408,196,157,41,'    ล็อกไอเทม',false,null,16);sprite('badge-locked',424,206,20);
  bagCats.forEach((id,i)=>tab(25.5,252+66.5*i,137,56,bagLabels[i],!i,'bag-'+id,16));
  for(let i=0;i<30;i++){
    const x=185+76*(i%5),y=255+76*Math.floor(i/5);
    sprite(i<ids.length?(popup&&i===4?'slot-selected':'slot-item'):'slot-empty',x-4,y-4,76);
    if(i>=ids.length)continue;
    sprite(ids[i],x+6,y+6,56);
    if(popup||i>14||i===4){
      const n=String(popup?i+1:i===4?5:i-13);
      c.save();c.font='15px Title';c.lineWidth=3;c.strokeStyle='#fff9ed';c.textAlign='right';c.strokeText(n,x+62,y+62);c.restore();
      txt(n,x+62,y+57,15,ink,'right');
    }
    if(!popup&&i===9)sprite('badge-locked',x+46,y-5,24);
  }
  if(popup){c.save();c.translate(225,336);details();c.restore()}
}
for(const [w,h,popup] of [[1920,1080,false],[1920,1080,true],[1366,768,true]]){
  plate(w,h);
  c.save();c.translate(196,21);character();c.restore();
  c.save();c.translate(648,28.5);bag(popup);c.restore();
  saveScreen('V97-'+(popup?'detail':'bag')+'-'+w);
}

// D2. The popover and the five categories are shown in separate states.
await pack('shop-v86','merchant');
function search(x,y,w,label){
  box(x,y,w,42,8,'#fffcf1','#86633a',1.5);
  disc(x+20,y+19,6.8,6.8,null,muted,2);line(x+25,y+24,x+31,y+30,muted,2);
  txt(label,x+41,y+21,15,'#866e53','left','Body',w-48);
}
function sort(x,y,w,label) {
  box(x,y,w,42,7,vertical(y,42,'#fffbed','#fff5da'),'#745333',1.6);
  txt(label,x+11,y+21,15,ink,'left','Title',w-53);
  line(x+w-38,y+3,x+w-38,y+39,'#c3894b');
  poly([x+w-27,y+18,x+w-20,y+25,x+w-13,y+18],null,ink,2.8,false);
}
function rulePanel(x,y){
  c.save();c.translate(x,y);
  c.save();c.shadowColor='#281300ad';c.shadowBlur=19;c.shadowOffsetY=5;sprite('auto-panel',0,0,259,196);c.restore();
  mid('เงื่อนไขเลือกขายอัตโนมัติ',129.5,20,16,paper,233);
  for(let i=0;i<4;i++){
    const X=18+i%2*114,Y=47+Math.floor(i/2)*28;
    sprite(i===3?'check-on':'check-off',X,Y,20);txt(shopLabels[i+1],X+26,Y+10,15);
  }
  txt('เก็บไว้ชนิดละ',18,128,15);
  box(132,114,65,27,6,'#fffbee','#906a37',1.3);
  mid('0',164.5,128,15);txt('ชิ้น',209,128,15);
  mid('ข้ามของที่ล็อกไว้เสมอ',129.5,161,13,green);
  mid('บันทึกในเครื่องนี้',129.5,178,12,muted);
  c.restore();
}
function shopLeft(){
  frame(0,0,405,692);hud(0,28,25,36);txt('กระเป๋าของฉัน',78,45,22,paper);
  move(253,40);sprite('close',345,29,33);search(28,105,223,'ค้นหาในกระเป๋า');sort(262,105,115,'ทุกหมวด');
  txt('3 / 200 ช่อง',28,179,17,muted);tab(219,161,158,36,'    ล็อกไอเทม',false,null,15);sprite('badge-locked',239,169,20);
  for(let i=0;i<30;i++){
    const x=28+i%6*59.4,y=213+Math.floor(i/6)*59.4;
    sprite(i===0?'slot-selected':i<3?'slot-item':'slot-empty',x-3,y-3,58);
    if(i<3){
      sprite('jelly',x+4,y+3,44);
      const count=['1/40','25','6'][i];
      c.save();c.font='14px Title';c.lineWidth=3;c.strokeStyle='#fff9ed';c.textAlign='right';c.strokeText(count,x+49,y+48);c.restore();
      txt(count,x+49,y+43,14,ink,'right');
      if(i===0)sprite('badge-checked',x+33,y-3,22);
      if(i===2)sprite('badge-locked',x+33,y-3,22);
    }
  }
  decor(30,521,344);
  sprite('merchant',27,544,76,76);
  txt('ร้านรับซื้อ',117,558,19,green);
  txt('เลือกของที่อยากขายได้เลยครับ',117,586,15,muted,'left','Body');
  txt('ผมจะรวมยอดให้ในตะกร้า',117,606,15,muted,'left','Body');
  disc(39,642,9,9,ink);mid('i',39,642,13,paper);
  txt('ลากของไปที่ตะกร้า หรือคลิกขวาเพื่อเลือกขาย',56,642,14,muted,'left','Body',330);
}
function step(x,y,w,h,label,disabled=false){
  c.save();c.globalAlpha=disabled?.45:1;
  box(x,y+.7,w,h,6,'#6e4723');
  box(x+.6,y,w-1.2,h-1.2,5.8,vertical(y,h,'#fffbed','#f4daa0'),'#694a27',1.2);
  box(x+2,y+1.5,w-4,h-4.2,4,null,'#fffae670',1.1);
  if(label)mid(label,x+w/2,y+h/2,label==='×'?16:12.5);
  c.restore();
}
function shopRight(showRules) {
  frame(0,0,975,772);sprite('guild-crest',29,23,44);txt('ร้านค้าหมู่บ้าน',88,45,26,paper);
  move(452,38);wallet('shop',778,26,'137');sprite('close',908,30,33);
  hud(7,30,108,28);txt('สินค้าที่ร้านรับซื้อ',67,123,20);
  tab(378,107,136,34,'เลือกอัตโนมัติ',false,null,15);
  tab(521,107,38,34,'',showRules);hud(8,528,112,24);
  ['ซื้อ','ขาย','ซื้อคืน'].forEach((s,i)=>tab(34+178*i,158,169,46,s,i===1,null,18));
  const spans=[[34,92],[132,90],[230,86],[324,99],[431,104]];
  for(const [i,id] of shopCats.entries()){
    const [x,w]=spans[i];sprite('shop-'+id,x+2,224,22);
    txt(shopLabels[i],x+29,235,16,i?muted:green,'left','Title',w-29);
  }
  line(34,254,559,254,'#c79d59');line(36,253,123,253,green,3);
  search(34,270,343,'ค้นหาไอเทม');sort(389,270,170,'ลำดับในร้าน');
  for(let i=0;i<3;i++){
    const x=34+133.333*i,y=329;
    box(x,y,125,99,8,vertical(y,99,i===0?'#f2f8df':'#fffbef',i===0?'#d9edce':'#ffefc9'),i===0?green:'#b79358',i===0?2.2:1);
    txt('×'+[40,25,6][i],x+7,y+13,13,muted);
    sprite('jelly',x+40,y+9,45);
    mid('เยลลี่สไลม์',x+62.5,y+62,15);
    hud(9,x+43,y+74,18);txt('2',x+67,y+83,15);
    if(i!==1)sprite(i?'badge-locked':'badge-checked',x+98,y+6,21);
  }
  box(34,662,525,64,8,'#fffbefb5','#b48d4e');
  sprite('slot-item',41,665,58);sprite('jelly',47,671,46);txt('เยลลี่สไลม์',109,683,17);
  txt('วัตถุดิบ  ·  ชิ้นละ 2 เหรียญ',109,708,15,muted,'left','Body');txt('ในตะกร้า 1 ชิ้น',546,694,15,green,'right');
  line(580,113,580,717,'#b6894b');for(const v of [113,717])poly([575,v,580,v-5,585,v,580,v+5],'#bd9348');
  hud(14,598,108,28);txt('ตะกร้า',637,123,20);txt('1 รายการ  ·  1 ชิ้น',941,123,15,muted,'right');
  box(600,158,342,331,10,vertical(158,331,'#eddaab','#f6e6bf'),'#b0894e');
  box(608,166,326,88,8,'#fffbef','#be9b67');
  sprite('jelly',614,185,46);txt('เยลลี่สไลม์',663,186,16);
  hud(9,852,176,19);txt('2',878,186,16);step(900,174,25,25,'×');
  step(663,212,52,27,'ต่ำสุด',true);
  for(const [i,id] of ['minus','plus'].entries()){
    const x=719+74*i;step(x,212,29,27,'',i===0);c.save();c.globalAlpha=i===0?.45:1;sprite(id,x+7.5,218.5,14);c.restore();
  }
  box(751,212,39,27,5,'#fffcf1','#b48a4a');mid('1',771,226,14);
  step(827,212,52,27,'สูงสุด');
  txt('× 2',920,226,13,muted,'right');
  box(600,506,342,130,11,vertical(506,130,'#30624f','#123c33'),'#502c1c',3);
  box(603,509,336,124,9,null,'#dbaa58');line(616,587,926,587,'#b68e47');
  for(const [s,n,y,z] of [['ยอดขาย','+2',532,17],['เงินที่มี','137',565,16],['เงินหลังขาย','139',610,21]]){
    txt(s,618,y,z,paper);hud(9,848,y-11,22);txt(n,924,y,z,paper,'right');
  }
  disc(612,658,9,9,ink);mid('i',612,658,13,paper);txt('ของที่ล็อกไว้จะไม่ถูกเลือกขาย',630,658,15,muted,'left','Body');
  box(600,679,228,47,9,vertical(679,47,'#fff6c1','#ffd77a','#dd8e36'),'#60371b',3);
  box(603,682,222,40,6,null,'#fff4b5',1.4);poly([622,703,627,708,637,695],null,ink,3,false);mid('ยืนยันขาย',720,702,19);
  tab(839,679,102,47,'ล้าง',false,null,18);
  if(showRules)rulePanel(320,146);
}
for(const [w,h,show] of [[1920,1080,false],[1920,1080,true],[1366,768,true]]){
  plate(w,h);
  c.save();c.translate(19,57);shopLeft();c.restore();
  c.save();c.translate(447,19);shopRight(show);c.restore();
  saveScreen('V97-'+(show?'rules':'shop')+'-'+w);
}
