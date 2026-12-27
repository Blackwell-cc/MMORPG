// Shared by the game, picker bake and equipment proof. All coordinates are rig pixels.
export const NOVICE_FIT={
 version:4,
 torso:[-58,-112,116,157],
 upper:{width:55,start:-18,end:15},
 forearm:{width:44,start:-12,end:0},
 boot:{width:84,left:-32,top:-6,join:-18,bottom:24,sourceJoin:.56,strips:8},
 collar:{rect:[365*388/1079-194,570*524/1457-347+8,310*388/1079,230*524/1457],
  clip:'M-47 -139 H35 V-106 L28 -98 L22 -80 L15 -61 H-11 L-29 -90 L-43 -104Z'},
};
const rad=Math.PI/180;
const mix=(a,b,t)=>a+(b-a)*t;
function basis(angle){return{x:Math.cos(angle),y:Math.sin(angle)}}
function triangle(c,img,s,d){
 const [s0,s1,s2]=s,[d0,d1,d2]=d;
 const sx1=s1.x-s0.x,sy1=s1.y-s0.y,sx2=s2.x-s0.x,sy2=s2.y-s0.y;
 const det=sx1*sy2-sx2*sy1;
 const xx=((d1.x-d0.x)*sy2-(d2.x-d0.x)*sy1)/det;
 const xy=((d2.x-d0.x)*sx1-(d1.x-d0.x)*sx2)/det;
 const yx=((d1.y-d0.y)*sy2-(d2.y-d0.y)*sy1)/det;
 const yy=((d2.y-d0.y)*sx1-(d1.y-d0.y)*sx2)/det;
 c.save();c.beginPath();
 // Subpixel expansion prevents hairline cracks between adjacent triangles.
 const orientation=Math.sign((d1.x-d0.x)*(d2.y-d0.y)-(d1.y-d0.y)*(d2.x-d0.x));
 const normal=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);return{x:orientation*dy/l,y:-orientation*dx/l}};
 for(const [i,p] of d.entries()){
  const n=normal(d[(i+2)%3],p),m=normal(p,d[(i+1)%3]),x=n.x+m.x,y=n.y+m.y;
  const k=.65/(x*n.x+y*n.y);
  c[i?'lineTo':'moveTo'](p.x+x*k,p.y+y*k);
 }
 c.closePath();c.clip();
 c.transform(xx,yx,xy,yy,d0.x-xx*s0.x-xy*s0.y,d0.y-yx*s0.x-yy*s0.y);
 c.drawImage(img,0,0);c.restore();
}
// Bend a single raster continuously. The original outline and folds stay in the image.
export function stripImage(c,img,row,strips=8){
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 for(let i=0;i<strips;i++){
  const a=i/strips,b=(i+1)/strips;
  const s=[{x:0,y:a*h},{x:w,y:a*h},{x:w,y:b*h},{x:0,y:b*h}];
  const d=[row(a,0),row(a,1),row(b,1),row(b,0)];
  triangle(c,img,[s[0],s[1],s[2]],[d[0],d[1],d[2]]);
  triangle(c,img,[s[0],s[2],s[3]],[d[0],d[2],d[3]]);
 }
}
export function sleeveImage(c,img,from,to,fit){
 const distance=Math.hypot(to.x-from.x,to.y-from.y),angle=Math.atan2(to.y-from.y,to.x-from.x);
 const along=basis(angle),across=basis(angle-Math.PI/2);
 const span=distance+fit.end-fit.start;
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 if(!w||!h||!span||!fit.width)return;
 const left=-fit.width*.5;
 // Each sleeve row has the same across vector and a linear offset along the limb.
 // That is one affine rectangle, so the full raster maps exactly without strip seams.
 c.save();
 c.transform(across.x*fit.width/w,across.y*fit.width/w,along.x*span/h,along.y*span/h,
  from.x+along.x*fit.start+across.x*left,from.y+along.y*fit.start+across.y*left);
 c.drawImage(img,0,0);c.restore();
}
export function bootImage(c,b,img){
 const f=NOVICE_FIT.boot,a=b.ankle,angle=(b.knee.a-90)*rad;
 const normal=basis(angle),up=basis(b.knee.a*rad);
 const top={x:b.knee.x+up.x*f.top,y:b.knee.y+up.y*f.top};
 const ax=basis(a.a*rad),ay=basis((a.a+90)*rad);
 const bottom=(x,y)=>({x:a.x+ax.x*x+ay.x*y,y:a.y+ax.y*x+ay.y*y});
 stripImage(c,img,(v,u)=>{
  const x=f.left+u*f.width;
  if(v>=f.sourceJoin)return bottom(x,mix(f.join,f.bottom,(v-f.sourceJoin)/(1-f.sourceJoin)));
  const t=v/f.sourceJoin,join=bottom(x,f.join);
  return{x:mix(top.x+normal.x*x,join.x,t),y:mix(top.y+normal.y*x,join.y,t)};
 },f.strips);
}
