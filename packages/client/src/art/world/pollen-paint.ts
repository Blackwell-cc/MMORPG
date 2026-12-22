// (G9.75) หมอกและเกสรทุ่งกระดิ่งเกสร รุ่นเร็ว: ภาพเหมือน paint-pollen.ts (คัดจาก Codex ห้ามแก้ไฟล์นั้น)
// ต่างกันจุดเดียว: เดิมสร้าง createRadialGradient ใหม่ทุกเม็ดทุกเฟรม (ราว 150 เม็ดแถวดอกกระดิ่ง)
// ที่นี่วาดไล่สีเม็ดเกสรลงภาพเล็กครั้งเดียว แล้ว drawImage ตามขนาดและความทึบเดิม
// ตำแหน่ง หมอก ลำดับสุ่ม และขาวกากบาทใช้ตัวเลขเดียวกับต้นฉบับทุกตัว (ไม่มีค่าใหม่)
type View = {x:number; y:number; width:number; height:number};

let fog: HTMLCanvasElement | undefined;
function mistTexture() {
  const tile = document.createElement("canvas");
  tile.width=448; tile.height=120;
  const brush=tile.getContext("2d")!;
  for(let i=0;i<52;i++){
    const f=i/51, x=55+f*338;
    const y=60+13*Math.sin(f*8.8)+Math.sin(i*27)*8;
    brush.save();
    brush.translate(x,y);
    brush.scale(37+12*Math.cos(i*31),12+Math.sin(i*7)*5+Math.sin(f*Math.PI)*12);
    const g=brush.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,"rgba(249,243,255,.28)");
    g.addColorStop(.5,"rgba(215,220,255,.13)");
    g.addColorStop(1,"rgba(214,224,255,0)");
    brush.globalAlpha=Math.sin(f*Math.PI);
    brush.fillStyle=g;
    brush.fillRect(-1,-1,2,2);
    brush.restore();
  }
  return tile;
}

/** ครึ่งความกว้างของภาพเม็ดเกสร (พิกเซล) เม็ดใหญ่สุดกว้าง 17.5 หน่วยโลก ซูมสองเท่าบนจอ dpr 2 ยังไม่เกินนี้ */
export const GRAIN_RADIUS = 64;
let grain: HTMLCanvasElement | undefined;
/** ภาพเม็ดเกสรหนึ่งเม็ด: ไล่สีเดียวกับต้นฉบับ วาดครั้งเดียวต่อหน้า */
export function grainTexture(doc: Pick<Document, "createElement"> = document): HTMLCanvasElement {
  const tile = doc.createElement("canvas");
  tile.width = tile.height = GRAIN_RADIUS * 2;
  const brush = tile.getContext("2d")!;
  const g = brush.createRadialGradient(GRAIN_RADIUS, GRAIN_RADIUS, 0, GRAIN_RADIUS, GRAIN_RADIUS, GRAIN_RADIUS);
  g.addColorStop(0,"#fffacb"); g.addColorStop(.21,"#ffc13fbb"); g.addColorStop(1,"#ff992000");
  brush.fillStyle = g;
  brush.fillRect(0, 0, tile.width, tile.height);
  return tile;
}

const waves = [
  [465,516,955],[1310,367,1260],[1840,682,885],[430,1110,1240],[1010,1260,790],
  [1850,1300,1050],[601,1810,1470],[1750,1850,1030],[1190,2090,1350],
  [525,2470,1090],[1530,2740,1260],[2120,3080,1200],[2820,840,850],
  [3080,2240,850],[3970,1580,1170],[5130,1740,900],
] as const;
function field() {
  let state=49811;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  return Array.from({length:460},(_,i)=>{
    const near=i<150, a=random()*Math.PI*2,r=260+random()*665;
    return {
      x:near?1480+r*Math.cos(a):random()*5830+180,
      y:near?1520+r*.74*Math.sin(a):random()*3230+120,
      p:random()*Math.PI*2, rate:.34+random()*.45, size:1.2+random()*2.3,
    };
  });
}
let pollen:ReturnType<typeof field> | undefined;

export function paintPollenFast(ctx:CanvasRenderingContext2D,v:View,t:number) {
  fog ??= mistTexture();
  grain ??= grainTexture();
  pollen ??= field();
  ctx.save();
  for (const [i,[x,y,w]] of waves.entries()) {
    if (x+w<v.x || x-w>v.x+v.width || y+240<v.y || y-240>v.y+v.height) continue;
    for(let layer=0;layer<2;layer++){
      const phase=t*(.18+layer*.06)+i*7+layer*2.2;
      ctx.save();
      ctx.translate(x+Math.sin(phase)*132,y+Math.cos(phase*1.7)*21+layer*41);
      ctx.rotate(-.12+.05*Math.sin(phase));
      if(layer)ctx.scale(-1,1);
      ctx.globalAlpha=(x < 2500 ? .53 : .22)*(.83+.17*Math.cos(phase));
      ctx.drawImage(fog,-w*.5,-w*.09,w,w*.18);
      ctx.restore();
    }
  }
  ctx.globalCompositeOperation="lighter";
  ctx.fillStyle="#fff8dbbb";
  for (const {x,y,p,rate,size} of pollen) {
    if(x<v.x-90 || y<v.y-85 || x>v.x+v.width+90 || y>v.y+v.height+85) continue;
    const phase=t*rate+p;
    const u=x+65*Math.sin(phase)+14*Math.cos(2.6*phase);
    const z=y+42*Math.cos(phase*1.3)+18*Math.sin(phase*2);
    const r=size*(.72+.28*Math.sin(2.5*phase)), halo=r*5;
    ctx.globalAlpha=.5+.44*Math.sin(phase*2.1);
    ctx.drawImage(grain,u-halo,z-halo,halo*2,halo*2);
    if(r>2.5){
      ctx.fillRect(u-1,z-r*2,2,4*r);ctx.fillRect(u-r*1.5,z-1,3*r,2);
    }
  }
  ctx.restore();
}
