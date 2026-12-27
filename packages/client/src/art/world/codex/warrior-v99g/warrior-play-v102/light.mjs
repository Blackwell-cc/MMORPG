// คัดจาก previews/warrior-play-v102/light.mjs @ 441671d (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {TAU,brush,ease,fill,halo,jewel} from '../warrior-play-v99f/ink.mjs';
import {paintCast} from '../warrior-play-v99f/cast.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {wind,impact,cleavePose} from './motion.mjs';

export const durationS=1.86,burstS=.55;
const ivory='#fffbe0',gold='#ffbd43',fire='#ff5518';
const frac=x=>x-Math.floor(x);
const polar=(a,d)=>[Math.cos(a)*d,Math.sin(a)*d];
function arc(c,r,a,b,w,color){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
// Every strip samples the actual equipped tip, including in the previous positions.
// Draw behind the rig, then paint the live edge over the hand attachment.
export function paintTrail(c,t,{bits,dy=0,sample=cleavePose},calm=false){
  if(t<=wind||t>=impact+.254)return;
  const end=Math.min(t,impact),start=wind+(impact-wind)*ease((t-impact-.02)/.24);
  if(end<=start)return;
  const line=[],inside=[],lip=[],flare=[];
  for(let i=0;i<=20;i++){
    const k=i/20,age=start+(end-start)*k;
    const {tip,root}=socket(sample(age,dy),bits);
    const spot=(s)=>[root[0]+(tip[0]-root[0])*s,root[1]+(tip[1]-root[1])*s];
    const width=Math.sin(k*Math.PI*.82)*ease((t-wind)/.092);
    line.push(tip);lip.push(spot(1+.24*width));inside.push(spot(1-.78*width));
    flare.push(spot(1+.52*width));
  }
  c.save();
  c.globalAlpha*=ease((t-wind)/.046)*(1-ease((t-impact)/.246))*(calm?.58:1);
  const grad=c.createLinearGradient(0,-515,0,0);
  grad.addColorStop(0,'#fb8e1300');grad.addColorStop(.33,'#dc44149e');
  grad.addColorStop(.7,'#ff791ce0');grad.addColorStop(1,'#ffdd80ed');
  fill(c,[...lip,...inside.reverse()],grad);
  brush(c,lip,30,'#b84117a1');brush(c,lip,15,gold);
  brush(c,line,41,'#ff851c');brush(c,line,23,'#ffe885');brush(c,line,11,ivory);
  if(!calm){
    c.globalCompositeOperation='lighter';
    brush(c,flare.slice(4),6,'#ffdc95');
    brush(c,inside.slice(1,17),8,'#ffd698');
    for(let i=3;i<19;i+=4){
      const [x,y]=lip[i];halo(c,x,y,71,fire,.3);
      jewel(c,x,y,9+6*frac(i*.754),ivory,t*6+i);
    }
  }
  c.restore();
}
export function paintBlade(c,t,{rig,bits},calm=false){
  const intensity=ease((t-.074)/.20)*(1-ease((t-.57)/.32));
  if(!intensity)return;
  const {root,tip}=socket(rig,bits),x=tip[0]-root[0],y=tip[1]-root[1],len=Math.hypot(x,y);
  c.save();c.translate(...root);c.rotate(Math.atan2(y,x));c.globalAlpha*=intensity*(calm?.62:1);
  const blade=[[0,0],[len*.6,0],[len+7,0]];
  brush(c,blade,41,'#f64c13a3');brush(c,blade,28,gold);brush(c,blade,13,ivory);
  if(!calm){
    for(const s of [-1,1]){
      const curl=[];
      for(let j=0;j<=10;j++){
        const k=j/10;
        curl.push([k*len,s*Math.sin(k*Math.PI)*(20+11*Math.sin(8*k-t*38))]);
      }
      brush(c,curl,4.5,s>0?ivory:gold);
    }
  }
  c.globalCompositeOperation='lighter';
  halo(c,len*.72,0,97,fire,.38);
  halo(c,len,0,55,gold,.6);
  jewel(c,len,0,calm?12:19+22*ease((t-.19)/.122),ivory,calm?0:t*6);
  c.restore();
}

// Hand-placed fissure network, measured from the strike in world pixels.
// Branch sockets carry the parent's propagation distance. New branches cannot light early.
const lines=[];
function vein(points,w,start=0){
  let distance=start;
  const nodes=points.map(([x,y],i)=>{
    if(i)distance+=Math.hypot(x-points[i-1][0],y-points[i-1][1]);
    return {x,y,d:distance};
  });
  lines.push({nodes,w});
  return (i,rest,width)=>vein([[nodes[i].x,nodes[i].y],...rest],width,nodes[i].d);
}
const spine=vein([[0,0],[27,-6],[39,5],[66,0],[76,9],[88,-4],[104,2],[120,-8],[151,-6],[170,-15],[192,-11]],14);
spine(2,[[50,26],[68,33],[66,49],[88,63],[99,81]],6);
spine(3,[[71,-21],[89,-30],[91,-47],[108,-48],[119,-63]],7);
spine(7,[[131,12],[145,16],[154,32]],4);
const upper=vein([[0,0],[13,-19],[8,-37],[26,-51],[21,-64],[37,-77],[39,-97],[60,-109]],10);
upper(3,[[45,-47],[58,-58],[63,-74]],4);
upper(2,[[-15,-50],[-13,-66],[-31,-72]],4);
const lower=vein([[0,0],[-1,22],[19,39],[17,58],[36,69],[31,84],[52,102]],11);
lower(2,[[38,38],[46,52],[57,55]],5);
lower(4,[[59,73],[62,86],[72,89]],3);
vein([[0,0],[-17,21],[-36,18],[-45,38],[-69,40],[-85,61]],7);
vein([[0,0],[-25,-10],[-33,-33],[-51,-37],[-58,-55],[-76,-59]],8);
vein([[0,0],[-30,3],[-53,-3],[-65,7]],5);

// Directions and taper widths belong to the fixed fissure network, not to age.
const segments=lines.map(({nodes,w})=>nodes.slice(1).map((b,index)=>{
  const a=nodes[index],vx=b.x-a.x,vy=b.y-a.y,r=Math.hypot(vx,vy);
  return {a,b,vx,vy,X:-vy/r,Y:vx/r,
    u:w*(1-index/(nodes.length-1))*.5,v:w*(1-(index+1)/(nodes.length-1))*.5};
}));
const fractureLayers=[
  [1.63,'#cb89578f',2],[1.52,'#341824',0],[.99,'#1c101c',0],
  [.81,'#e44415',0],[.49,'#ff9030',0],[.205,'#fff1a1',0]
];
const recentFracturePaths=new Map();
let completeFracturePaths;

function fractureChunks(front){
  const chunks=[];
  for(const branch of segments){
    for(const {a,b,vx,vy,X,Y,u,v} of branch){
      if(front<=a.d)break;
      const k=Math.min(1,(front-a.d)/(b.d-a.d));
      const x=a.x+k*vx,y=a.y+k*vy;
      chunks.push({a,x,y,u,v:v*k,X,Y});
    }
  }
  return chunks;
}

function writeFractureLayer(path,chunks,size){
  for(const {a,x,y,u,v,X,Y} of chunks){
    path.moveTo(a.x+u*X*size,a.y+u*Y*size);path.lineTo(x+v*X*size,y+v*Y*size);
    path.lineTo(x-v*X*size,y-v*Y*size);path.lineTo(a.x-u*X*size,a.y-u*Y*size);
    path.closePath();path.moveTo(a.x+u*size,a.y);path.arc(a.x,a.y,u*size,0,TAU,true);
  }
}

// Quake paints several rotated copies in one frame. Reuse their exact geometry
// while it grows; after .25s the shape is constant for the remainder of the effect.
// Keep only a bounded set of growing fronts when multiple casts overlap.
function fracturePaths(front){
  const complete=front===232;
  const cached=complete?completeFracturePaths:recentFracturePaths.get(front);
  if(cached)return cached;
  const chunks=fractureChunks(front);
  const paths=fractureLayers.map(([size])=>{
    const path=new Path2D();writeFractureLayer(path,chunks,size);return path;
  });
  if(complete)completeFracturePaths=paths;
  else{
    if(recentFracturePaths.size>=4)recentFracturePaths.delete(recentFracturePaths.keys().next().value);
    recentFracturePaths.set(front,paths);
  }
  return paths;
}

export function fractures(c,age,calm){
  const front=232*(1-(1-Math.min(1,age/.25))**2);
  const heat=1-ease((age-.28)/.95);
  const paths=typeof Path2D==='undefined'?undefined:fracturePaths(front);
  const chunks=paths?undefined:fractureChunks(front);
  function layer(i){
    const [size,color,offset]=fractureLayers[i];
    c.save();c.translate(0,offset);c.fillStyle=color;
    if(paths)c.fill(paths[i]);
    else{
      c.beginPath();writeFractureLayer(c,chunks,size);c.fill();
    }
    c.restore();
  }
  layer(0);layer(1);layer(2);
  c.save();c.globalAlpha*=heat*(calm?.63:1);
  layer(3);layer(4);layer(5);
  if(!calm){
    c.globalCompositeOperation='lighter';
    for(const {nodes} of lines)for(let j=1;j<nodes.length;j+=3){
      const p=nodes[j];if(p.d>=front)continue;
      halo(c,p.x,p.y,22,fire,.26*heat);
    }
  }
  c.restore();
}
// A stone's facets have a fixed silhouette. Its animation is entirely in the
// outer scale/rotation, so each facet path can be shared between particles.
export function makeFacetPainter(facets){
  let paths;
  return c=>{
    if(typeof Path2D==='undefined'){
      for(const [points,color] of facets)fill(c,points,color);
      return;
    }
    paths??=facets.map(([points])=>{
      const path=new Path2D();
      path.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)path.lineTo(...points[i]);
      path.closePath();return path;
    });
    for(let i=0;i<facets.length;i++){
      c.fillStyle=facets[i][1];c.fill(paths[i]);
    }
  };
}
const paintStoneFacets=makeFacetPainter([
  [[[-1,0],[-.45,-.86],[.6,-.65],[1,.21],[.1,.88],[-.85,.52]],'#462023'],
  [[[-1,0],[-.45,-.86],[.6,-.65],[.3,.03],[-.2,.24]],'#b96332'],
  [[[-1,0],[-.45,-.86],[.6,-.65],[-.23,-.52]],'#ffd477']
]);
export function stone(c,x,y,r,angle){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r);
  paintStoneFacets(c);
  c.restore();
}
function groundBurst(c,age,calm){
  const k=Math.min(1,age/.46),u=1-(1-k)**3;
  if(k>=1)return;
  c.save();c.globalAlpha*=(1-ease((k-.06)/.92))*(calm?.4:1);
  const r=22+u*145;
  for(let i=0;i<7;i++){
    const a=TAU*i/7+(calm?0:.25*u);
    arc(c,r,a,a+.72,10-5*k,'#ec721aa0');arc(c,r,a,a+.72,2.8,ivory);
    arc(c,r*.84,a+.34,a+.92,2,'#ffc25d');
  }
  halo(c,0,0,122,'#ff7422',.51);
  if(!calm)for(let i=0;i<24;i++){
    const d=(.51+.52*frac(i*.715))*r,a=i*2.4;
    const [x,y]=polar(a,d);
    halo(c,x,y,13+25*frac(i*.3),'#dd9448',.38);
    if(i%2===1)stone(c,x,y,3+frac(i*.38)*5,a+k*4);
  }
  c.restore();
}
export function paintCleave(c,t,{cast,contact},calm=false){
  if(t<0||t>=durationS)return;
  const {x,y,dx,dy}=cast;
  paintCast(c,t,{x,y,contactS:impact},calm);
  if(t<impact){
    const strength=ease(t/.286)*(1-ease((t-.337)/.155));
    c.save();c.translate(x,y);c.globalAlpha*=strength*(calm?.45:1);
    halo(c,0,-51,111,'#ffae26',.23);
    for(let i=0;i<(calm?4:14);i++){
      const a=i*2.4+(calm?0:t*2.1),r=72+26*frac(.38*i);
      const [xx,yy]=polar(a,r),h=19+frac(.76*i)*68;
      brush(c,[[xx,yy*.53],[xx,yy*.53-h*.52],[xx,yy*.53-h]],i%2?2:4,i%3?gold:ivory);
      jewel(c,xx,yy*.53-h,i%3?4:8,ivory,.22);
    }
    c.restore();
  }
  if(!contact?.point||t<impact)return;
  const age=t-impact;
  c.save();c.translate(contact.point.x,contact.point.y);
  c.scale(1,.62);c.rotate(Math.atan2(dy/.62,dx));
  c.globalAlpha*=1-ease((t-1.09)/.77);
  fractures(c,age,calm);groundBurst(c,age,calm);
  c.restore();
}
export function paintBurst(c,t,{point,dx,dy,points=[]},calm=false){
  if(t<0||t>=burstS)return;
  c.save();c.translate(point.x,point.y);
  c.globalAlpha*=1-ease((t-.128)/.422);
  const u=1-(1-t/burstS)**3;
  for(const target of points){
    const xx=target.x-point.x,yy=target.y-point.y;
    if(Math.hypot(xx,yy)>39&&t<.213){
      c.save();c.globalAlpha*=1-ease(t/.213);
      const line=[[0,0],[.43*xx+7,.43*yy-8],[.65*xx-4,.65*yy],[xx,yy]];
      brush(c,line,15,'#ff751c90');brush(c,line,5,ivory);c.restore();
    }
  }
  if(!calm)for(let i=0;i<23;i++){
    const a=i*2.4,k=frac(i*.618),d=(43+89*k)*u;
    const xx=Math.cos(a)*d+dx*u*19,yy=Math.sin(a)*d*.45+dy*u*19;
    const h=Math.sin(Math.PI*Math.min(1,t/(.29+.21*k)))*(21+81*k);
    if(i%3===1)stone(c,xx,yy-h,3+k*5,a+t*7);
    else{
      brush(c,[[xx*.6,(yy-h)*.63],[xx*.83,yy-h*.91],[xx,yy-h]],1.5+3*(1-u),i%3?gold:ivory);
      jewel(c,xx,yy-h,2+4*k,ivory,a+t*5);
    }
  }
  c.globalAlpha*=(1-ease((t-.052)/.18))*(calm?.44:1);
  halo(c,0,-6,72,'#ff6e18',.76);
  c.globalCompositeOperation='lighter';
  const lift=1-ease(t/.224);
  for(let i=-2;i<=2;i++){
    const x=i*42,y=-lift*(i===0?141:Math.abs(i)===1?93:59);
    const line=[[0,0],[x*.47,y*.42],[x,y]];
    brush(c,line,i===0?31:14,'#ff7719');brush(c,line,i===0?13:5,ivory);
  }
  jewel(c,0,-5,24*lift,ivory,.18);c.restore();
}
