// G7.99. The same inventory texture bends around the head in neck space.
// Rows run across the brow, sockets, cheeks and chin. A second set of
// landmarks on the far temple lets the bridge project past that cheek.
type Ctx = CanvasRenderingContext2D;
type Point = readonly [number, number];
type Row = readonly [number, ...Point[]];
type Shell = { columns: readonly number[]; rows: readonly Row[] };

const stag: Shell = {
  columns: [0, 96, 150, 205, 260, 314, 410],
  rows: [
    [0,   [-118,-176],[-58,-175],[-11,-163],[32,-160],[60,-162],[82,-160],[118,-159]],
    [112, [-108,-131],[-42,-123],[0,-113],[39,-109],[63,-110],[82,-111],[117,-114]],
    [194, [-94,-86],[-37,-76],[4,-68],[44,-65],[65,-65],[82,-70],[112,-76]],
    [249, [-94,-59],[-37,-45],[8,-32],[48,-32],[69,-35],[84,-43],[109,-55]],
    [289, [-91,-37],[-35,-26],[7,-17],[53,-17],[71,-20],[85,-27],[106,-40]],
    [344, [-76,-14],[-25,-4],[10,1],[60,-2],[74,-6],[83,-13],[101,-21]],
    [410, [-70,4],[-20,13],[12,21],[54,17],[68,11],[80,2],[96,-4]],
  ]
};
const owl: Shell = {
  columns: [0, 92, 148, 189, 215, 241, 282, 338, 426],
  rows: [
    [0,   [-112,-151],[-58,-150],[-11,-151],[18,-149],[33,-148],[48,-147],[69,-144],[85,-140],[118,-134]],
    [123, [-108,-99],[-42,-95],[-4,-89],[24,-86],[39,-86],[53,-87],[67,-88],[84,-91],[111,-95]],
    [187, [-98,-72],[-32,-65],[3,-60],[28,-57],[44,-56],[57,-57],[68,-59],[83,-64],[109,-71]],
    [248, [-91,-47],[-32,-36],[7,-29],[32,-28],[49,-29],[60,-29],[71,-31],[84,-36],[105,-49]],
    [289, [-88,-28],[-29,-17],[6,-15],[34,-15],[55,-16],[65,-16],[73,-17],[85,-21],[101,-35]],
    [360, [-75,-6],[-17,-1],[9,6],[34,8],[63,10],[69,8],[77,4],[86,-3],[100,-9]],
    [426, [-64,16],[-12,19],[9,23],[27,21],[50,18],[62,17],[73,14],[81,10],[99,4]],
  ]
};

// Fit both sides of the same cloth. Keep the leaf spray on the left,
// open up the far side above the brow and turn the hem back under the jaw.
const hood: Shell = {
  columns: [0, 56, 94, 145, 210, 405],
  rows: [
    [0,   [141,-178],[118,-191],[77,-205],[28,-207],[-27,-207],[-160,-200]],
    [45,  [149,-157],[118,-170],[85,-177],[32,-184],[-27,-179],[-160,-171]],
    [85,  [155,-134],[117,-146],[88,-158],[37,-162],[-27,-149],[-160,-144]],
    [137, [144,-104],[119,-111],[91,-121],[32,-118],[-27,-109],[-160,-109]],
    [205, [127,-68],[111,-66],[87,-66],[27,-63],[-27,-62],[-160,-62]],
    [264, [124,-27],[85,-27],[58,-27],[18,-25],[-27,-22],[-160,-22]],
    [318, [108,10],[70,10],[45,10],[18,10],[-27,15],[-160,15]],
    [405, [108,66],[70,66],[45,66],[18,66],[-27,74],[-160,74]],
  ]
};

// Smooth between landmarks without moving a pinned edge. The unequal
// distances between rows matter around the beak and the peak of the hood.
function subdivide(t:readonly number[],points:readonly Point[]){
  const result:Point[]=[];
  for(let i=1;i<t.length;i++){
    const a=Math.max(0,i-2),b=Math.min(t.length-1,i+1);
    const start=points[i-1]!,end=points[i]!, step=(t[i]!-t[i-1]!)/8;
    const mid=(k:0|1)=>(start[k]+end[k])/2+step*(
      (end[k]-points[a]![k])/(t[i]!-t[a]!) -
      (points[b]![k]-start[k])/(t[b]!-t[i-1]!));
    result.push(start,[mid(0),mid(1)]);
  }
  result.push(points[points.length-1]!);
  return result;
}
function smooth(shape:Shell):Shell{
  const interleave=(v:readonly number[])=>v.flatMap((n,i)=>i?[(v[i-1]!+n)/2,n]:[n]);
  const columns=interleave(shape.columns);
  const y=shape.rows.map(([v])=>v);
  const strips=shape.rows.map(([, ...p])=>subdivide(shape.columns,p));
  const samples=columns.map((_,i)=>subdivide(y,strips.map(row=>row[i]!)));
  const rows=interleave(y).map((v,i):Row=>[v,...samples.map(col=>col[i]!)]);
  return {columns,rows};
}

function project(c:Ctx, source:HTMLCanvasElement, {columns,rows}: Shell) {
  // Map two triangles per patch. Overlap by a fraction of a rig pixel to
  // cover the antialiased edge of each clip. No mesh work on later frames.
  const triangle=(a:Point,b:Point,d:Point,u:number,v:number,du:number,dv:number)=>{
    const x1=(b[0]-a[0])/du, y1=(b[1]-a[1])/du;
    const x2=(d[0]-a[0])/dv, y2=(d[1]-a[1])/dv;
    const cx=(a[0]+b[0]+d[0])/3,cy=(a[1]+b[1]+d[1])/3;
    c.save();
    c.beginPath();
    for(const [x,y] of [a,b,d])c.lineTo(x+(x-cx)*.045,y+(y-cy)*.045);
    c.closePath();c.clip();
    c.transform(x1,y1,x2,y2,a[0]-x1*u-x2*v,a[1]-y1*u-y2*v);
    // Limit the texture read to this patch and its antialias margin.
    const x=Math.min(u,u+du)-6,y=Math.min(v,v+dv)-6,w=Math.abs(du)+12,h=Math.abs(dv)+12;
    c.drawImage(source,x,y,w,h,x,y,w,h);
    c.restore();
  };
  for(let i=1;i<rows.length;i++){
    const [v,...top]=rows[i-1]!,[end,...bottom]=rows[i]!;
    for(let j=1;j<columns.length;j++){
      const u=columns[j-1]!,right=columns[j]!;
      triangle(top[j-1]!,top[j]!,bottom[j-1]!,u,v,right-u,end-v);
      triangle(bottom[j]!,bottom[j-1]!,top[j]!,right,end,u-right,v-end);
    }
  }
}

function paint(c:Ctx,path:string,color:string|CanvasGradient,edge?:string,width=2){
  const p=new Path2D(path);
  c.fillStyle=color;c.fill(p);
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
}

function faceplate(c:Ctx, isOwl:boolean) {
  // Inset lights inside the existing socket outlines, before perspective.
  const inner=isOwl ? "M121 206 Q160 212 178 239 Q136 237 121 206Z"
                    : "M125 216 Q164 222 179 250 Q142 243 125 216Z";
  c.save();
  for(let i=0;i<2;i++){
    c.save();
    if(i){c.translate(isOwl?430:410,0);c.scale(-1,1)}
    c.shadowColor=isOwl?"#3df5ff":"#ffae37";c.shadowBlur=10;
    paint(c,inner,isOwl?"#83fff7":"#ffdb75");
    c.restore();
  }
  c.globalCompositeOperation="source-atop";
  const shade=c.createLinearGradient(82,0,350,0);
  shade.addColorStop(0,"#2c18164f");
  shade.addColorStop(.25,"#ffd37d05");
  shade.addColorStop(.51,"#fffce412");
  shade.addColorStop(.55,"#40211b3d");
  shade.addColorStop(.8,"#37242a42");
  shade.addColorStop(1,"#47273728");
  c.fillStyle=shade;c.fillRect(0,0,426,426);
  c.restore();
}

function liner(c:Ctx,isOwl:boolean){
  // Curve the lining under the jaw and return a short fastening behind the ear.
  const color=isOwl?"#14292c":"#402524";
  if(!isOwl){
    const strap=c.createLinearGradient(-56,-64,-37,-51);
    strap.addColorStop(0,"#49251a");strap.addColorStop(.45,"#95532a");strap.addColorStop(1,"#391b17");
    paint(c,"M-26 -58 Q-43 -75 -59 -69 Q-55 -66 -55 -57 Q-44 -57 -30 -40Z",strap,"#301716",2.5);
    paint(c,"M-57 -68 Q-47 -70 -35 -61 L-36 -59 Q-47 -66 -55 -66Z","#e8aa4b");
    const brass=c.createRadialGradient(-49,-63,.5,-48,-62,4);
    brass.addColorStop(0,"#fff4af");brass.addColorStop(.55,"#efad46");brass.addColorStop(1,"#a24a17");
    paint(c,"M-52 -62 A4 4 0 1 1 -44 -62 A4 4 0 1 1 -52 -62Z",brass,"#291819",1.4);
  }
  paint(c,"M-42 -65 Q18 -112 78 -64 L74 -25 Q71 12 31 13 Q-12 11 -32 -13 L-38 -24Z",color,"#231515",2.7);
  if(isOwl)paint(c,"M34 -22 L80 -24 L72 3 Q65 9 52 13 L42 10Z","#19282d");
  paint(c,"M-32 -29 Q-10 -2 35 8 L53 3 Q37 22 -19 -7Z",isOwl?"#28414a":"#5a3628");
}

const cache=new WeakMap<HTMLImageElement, {front?:HTMLCanvasElement;back?:HTMLCanvasElement}>();
export function fittedShell(c:Ctx, image:HTMLImageElement, id:string, pass:"front"|"back"="front"){
  const layers=cache.get(image)??{};
  if(!layers[pass]){
    const isHood=id==="ag-crest",isOwl=id==="wb-diadem";
    const source=document.createElement("canvas");
    source.width=image.naturalWidth;source.height=image.naturalHeight;
    const s=source.getContext("2d")!;
    if(isHood&&pass==="front"){
      s.clip(new Path2D("M0 0H405V405H0Z M49 273 Q52 261 69 251 Q100 232 101 190 Q105 161 115 153 Q139 128 152 131 Q196 156 228 188 Q239 212 253 246 Q262 266 229 281 L180 309 L141 313 Q61 304 49 273Z"),"evenodd");
    }
    s.drawImage(image,0,0);
    if(!isHood)faceplate(s,isOwl);
    const canvas=document.createElement("canvas");
    canvas.width=600;canvas.height=600;
    const g=canvas.getContext("2d")!;
    g.scale(2,2);g.translate(150,220);g.lineJoin="round";
    if(!isHood)liner(g,isOwl);
    project(g,source,smooth(isHood?hood:isOwl?owl:stag));
    if(isHood&&pass==="front"){
      // Inner shadow under the lip sits over the fringe, never over the eyes.
      const shade=g.createLinearGradient(0,-125,0,-62);
      shade.addColorStop(0,"#201315ad");shade.addColorStop(1,"#20131500");
      paint(g,"M-37 -69 Q-10 -90 32 -123 Q37 -125 47 -119 Q71 -107 85 -87 L79 -53 L-36 -59Z",shade);
    }
    layers[pass]=canvas;cache.set(image,layers);
  }
  c.drawImage(layers[pass]!, -150,-220,300,300);
}
