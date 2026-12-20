// G7.94 approved headwear and quiver; extend only the old no-drop interval.
export const towerKit = [
 ["wt-guard-helm","หมวกเกราะเชิงเทิน","warrior",{str:3,vit:1,dex:1,def:4},"เกราะกระเบื้องโค้งรับยอดหอคอย แซมผลึกตาน้ำตรงหน้าผาก"],
 ["wt-guard-hat","หมวกเวทโคมยาม","mage",{int:3,dex:1,luk:1,def:4},"โคมเล็กข้างปีกหมวกส่องอักษรในตำราของผู้เฝ้าบ่อ"],
 ["wt-guard-hood","ฮู้ดลาดตระเวนปีกชาด","archer",{dex:3,agi:1,vit:1,def:4},"ฮู้ดของหน่วยลาดตระเวน ตราปีกธงเขี้ยวงาส่งสัญญาณเหนือแนวไม้"],
 ["wt-guard-quiver","ซองลูกธนูปีกเขี้ยวเพลิง","archer",{vit:3,dex:2,agi:1,hp:18,def:4},"ซองหนังบุผ้านุ่มแต่งตราปีกชาด เขี้ยวหมูเพลิงค้ำปากซองให้คงรูป"],
];
export function addTowerKit(c) {
 const table=key=>c.tables.find(t=>t.key===key);
 const shield=table("roof-mole"),boar=table("hearth-boar");
 const q=1-(1-shield.rows.find(r=>r.itemTypeId==="wt-wall").winnerChance)**(shield.kills/boar.kills);
 for(const [id,name,role,stats,description] of towerKit) {
  const quiver=id.endsWith("-quiver");
  const t=table(quiver?"hearth-boar":role==="warrior"?"roof-mole":role==="mage"?"cistern-toad":"pennant-bat");
  const winnerChance=quiver?q:1-.93**(1/t.kills);
  const remaining=1-t.rows.reduce((n,r)=>n+r.winnerChance,0);
  if(c.items[id] || !(winnerChance>0 && winnerChance<remaining))throw Error(id);
  c.items[id]={id,name,description,family:"pennant",slot:quiver?"left-hand":"head",kind:quiver?"quiver":"head",classes:[role],minLevel:25,stats,sellPrice:quiver?575:450,maxStack:1,pool:"equipment",role:quiver?"secondary":"armor"};
  t.rows.push({itemTypeId:id,pool:"equipment",winnerChance,chance:winnerChance/remaining,min:1,max:1});
 }
}
// Flood only exterior ivory. Keep interior lining and light metal intact.
// Resample each isolated silhouette into a centered 464 px inventory sprite.
export function packTowerKit(PNG,src,kit=towerKit) {
 const {width:w,height:h,data}=src,n=w*h,mark=new Uint8Array(n),q=new Int32Array(n);
 let end=0;
 function visit(i,outside) {
  if(mark[i])return;
  if(outside && (data[4*i]<180 || data[4*i+1]<153 || data[4*i+2]<127) && data[4*i+3])return;
  mark[i]=1;q[end++]=i;
 }
 function flood(outside) {
  for(let k=0;k<end;k++){const i=q[k],x=i%w;if(x)visit(i-1,outside);if(x<w-1)visit(i+1,outside);if(i>=w)visit(i-w,outside);if(i<n-w)visit(i+w,outside)}
 }
 for(let x=0;x<w;x++){visit(x,true);visit(n-1-x,true)}
 for(let y=0;y<h;y++){visit(y*w,true);visit((y+1)*w-1,true)}
 flood(true);
 const pieces=new Map();
 for(let i=0;i<n;i++) {
  if(mark[i])continue;
  end=0;visit(i,false);flood(false);if(end<8000)continue;
  let l=w,r=0,t=h,b=0;
  const mask=new Set(q.subarray(0,end));
  for(const p of mask){const x=p%w,y=Math.floor(p/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  const index=Math.floor((l+r)/w)+2*Math.floor((t+b)/h);
  if(pieces.has(index))throw Error("duplicate silhouette "+index);
  const size=464,scale=420/Math.max(r-l+1,b-t+1),dw=Math.round((r-l+1)*scale),dh=Math.round((b-t+1)*scale);
  const dx=Math.floor((size-dw)/2),dy=Math.floor((size-dh)/2),png=new PNG({width:size,height:size});png.data.fill(0);
  for(let y=0;y<dh;y++)for(let x=0;x<dw;x++){
   const sx=l+(x+.5)/scale-.5,sy=t+(y+.5)/scale-.5,x0=Math.floor(sx),y0=Math.floor(sy),fx=sx-x0,fy=sy-y0;
   let a=0;const rgb=[0,0,0];
   for(let oy=0;oy<2;oy++)for(let ox=0;ox<2;ox++){
    const px=x0+ox,py=y0+oy,p=py*w+px;if(px<0||px>=w||py<0||py>=h||!mask.has(p))continue;
    const weight=(ox?fx:1-fx)*(oy?fy:1-fy)*data[p*4+3]/255;
    a+=weight;for(let c=0;c<3;c++)rgb[c]+=data[p*4+c]*weight;
   }
   const out=4*((y+dy)*size+x+dx);png.data[out+3]=Math.round(a*255);
   if(a)for(let c=0;c<3;c++)png.data[out+c]=Math.round(rgb[c]/a);
  }
  pieces.set(index,png);
 }
 if(pieces.size!==kit.length)throw Error("sprite count "+pieces.size);
 return new Map(kit.map(([id],i)=>[id,pieces.get(i)]));
}
