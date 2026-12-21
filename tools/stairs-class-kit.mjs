// Extend the approved drop snapshot without reallocating any old interval.
export const stairsKit = [
  ["fs-ember-helm","หมวกเกราะแผงใบเพลิง","warrior",{str:2,vit:1,dex:1,def:3},"แผงใบเมเปิลชุบยางสนทนประกายไฟจากหางกระรอก"],
  ["fs-ember-hat","หมวกเวทลูกสนอำพัน","mage",{int:2,dex:1,luk:1,def:3},"ลูกสนอำพันที่ปีกหมวกเก็บความอุ่นจากดงสนไฟ"],
  ["fs-ember-hood","ฮู้ดพรานเมเปิลเพลิง","archer",{dex:2,agi:1,luk:1,def:3},"ผ้าคลุมแซมใบชาดช่วยพรางตัวท่ามกลางดงเมเปิล"],
  ["fs-ember-quiver","ซองลูกธนูขนชาด","archer",{hp:18,def:2},"บุขนชะมดเนื้อนุ่มเพื่อลดเสียงกระทบของลูกธนู"],
  ["fs-solar-helm","หมวกเกราะเขาสุริยัน","warrior",{str:1,vit:3,def:3},"เขาโค้งคู่รับแรงปะทะอย่างแกะบนลานสุริยัน"],
  ["fs-solar-hat","หมวกเวทเขาวน","mage",{int:2,vit:2,def:3},"เกลียวเขาแกะขลิบทองสะท้อนแสงยามเที่ยงบนสันผา"],
  ["fs-solar-hood","ฮู้ดพรานเกล็ดเขาวน","archer",{dex:2,vit:2,def:3},"พรานบนผาซ้อนเกล็ดหินไว้ใต้แนวเขาเพื่อกันสะเก็ดศิลา"],
  ["fs-solar-quiver","ซองลูกธนูปีกวายุ","archer",{hp:12,def:3},"ขนเหยี่ยวตัดลมหน้าผา เกล็ดศิลาช่วยคุ้มปลายลูกธนู"],
];
export function addStairsKit(c){
  const mob = key => c.tables.find(t=>t.key===key);
  const wall = mob("wavefin-viper");
  const p = wall.rows.find(r=>r.itemTypeId==="fs-tide-wall").winnerChance;
  // Two quiver sources together should match the route chance of one shield or book.
  const q = 1 - (1-p)**(wall.kills/(mob("ringtail-civet").kills+mob("gale-hawk").kills));
  for(const [id,name,role,stats,description] of stairsKit){
    const maple=id.startsWith("fs-ember-"), quiver=id.endsWith("-quiver");
    const t=mob(quiver ? maple?"ringtail-civet":"gale-hawk" : maple?"ember-squirrel":"sunhorn-ram");
    const winnerChance=quiver?q:1-.93**(1/t.kills);
    const remaining=1-t.rows.reduce((sum,r)=>sum+r.winnerChance,0);
    if(c.items[id] || winnerChance>=remaining)throw Error(id);
    c.items[id]={id,name,description,family:maple?"maple":"slate",slot:quiver?"left-hand":"head",
      kind:quiver?"quiver":"head",classes:[role],minLevel:20,stats,sellPrice:quiver?455:350,
      maxStack:1,pool:"equipment",role:quiver?"secondary":"armor"};
    t.rows.push({itemTypeId:id,pool:"equipment",winnerChance,min:1,max:1,chance:winnerChance/remaining});
  }
}
// Isolate the eight outlined sprites by connected silhouette, not cell boundaries.
// A brim can extend into the next cell. Keep all opaque material inside outlines.
export function packStairsKit(PNG,src){
  const {width:w,height:h,data}=src;
  const n=w*h, mark=new Uint8Array(n), q=new Int32Array(n);
  let end=0;
  function visit(i,exterior){
    if(mark[i])return;
    if(exterior && (data[4*i]<180 || data[4*i+1]<153 || data[4*i+2]<127) && data[4*i+3])return;
    mark[i]=1;q[end++]=i;
  }
  function flood(outside){
    for(let k=0;k<end;k++){
      const i=q[k],x=i%w;
      if(x)visit(i-1,outside);
      if(x<w-1)visit(i+1,outside);
      if(i>=w)visit(i-w,outside);
      if(i<n-w)visit(i+w,outside);
    }
  }
  for(let x=0;x<w;x++){visit(x,true);visit(n-1-x,true)}
  for(let y=0;y<h;y++){visit(y*w,true);visit((y+1)*w-1,true)}
  flood(true);
  const pieces=new Map();
  for(let i=0;i<n;i++){
    if(mark[i])continue;
    end=0;visit(i,false);flood(false);
    if(end<8000)continue;
    let l=w,r=0,t=h,b=0;
    for(const p of q.subarray(0,end)){
      const x=p%w,y=Math.floor(p/w);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    const index=Math.floor((l+r)*2/w)+4*Math.floor((t+b)/h);
    const size=464,dx=Math.floor((size-1-l-r)/2),dy=Math.floor((size-1-t-b)/2);
    if(pieces.has(index)||r-l>=size||b-t>=size)throw Error("Check atlas "+[index,l,r,t,b]);
    const png=new PNG({width:size,height:size});png.data.fill(0);
    for(const p of q.subarray(0,end)){
      png.data.set(data.subarray(p*4,p*4+4),4*((Math.floor(p/w)+dy)*size+p%w+dx));
    }
    pieces.set(index,png);
  }
  if(pieces.size!==stairsKit.length)throw Error("Check sprite count "+pieces.size);
  return new Map(stairsKit.map(([id],i)=>[id,pieces.get(i)]));
}
