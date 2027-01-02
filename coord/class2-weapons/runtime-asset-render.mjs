
import {MOTION,pose,vertex,contacts} from './motion/model.mjs';
async function load(src){const image=new Image();image.src=src;await image.decode();return image;}
function samples(end,step,exact=[]){return [...new Set([0,...Array.from({length:Math.floor(end/step)},(_,n)=>(n+1)*step),...exact,end])].sort((a,b)=>a-b);}
function renderIcon(image,rect,cream){
 const [x,y,w,h]=rect,patch=document.createElement('canvas');patch.width=w;patch.height=h;
 const c=patch.getContext('2d');c.drawImage(image,x,y,w,h,0,0,w,h);
 const pixels=c.getImageData(0,0,w,h),d=pixels.data;
 if(cream){
  const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
  function add(n){if(n<0||n>=w*h||seen[n])return;seen[n]=1;const i=n*4,r=d[i],g=d[i+1],b=d[i+2];if(r>222&&g>207&&b>184&&r-g<32&&g-b<35){d[i+3]=0;queue[tail++]=n;}}
  for(let i=0;i<w;i++){add(i);add((h-1)*w+i);}for(let j=0;j<h;j++){add(j*w);add(j*w+w-1);}
  while(head<tail){const n=queue[head++];if(n%w)add(n-1);if(n%w<w-1)add(n+1);add(n-w);add(n+w);}
  c.putImageData(pixels,0,0);
 }
 let left=w,top=h,right=0,bottom=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>32){left=Math.min(left,i);top=Math.min(top,j);right=Math.max(right,i);bottom=Math.max(bottom,j);}
 const cropW=right-left+1,cropH=bottom-top+1;if(cropW<=0||cropH<=0)throw Error('Empty item');
 const icon=document.createElement('canvas');icon.width=icon.height=128;const out=icon.getContext('2d'),scale=122/Math.max(cropW,cropH);out.imageSmoothingQuality='high';out.drawImage(patch,left,top,cropW,cropH,(128-cropW*scale)/2,(128-cropH*scale)/2,cropW*scale,cropH*scale);
 return icon.toDataURL('image/webp',.96);
}
window.renderAssets=async function(pack){
 const assets={},metadata={};
 const loot=await load(pack.loot);
 const icons=await Promise.all(pack.icons.map(load));
 for(const row of pack.items){
  const n=row.art.label-1;
  if(row.pool==='equipment'){const img=icons[n];assets[row.id+'.webp']=renderIcon(img,[0,0,img.width,img.height],false);}
  else{const z=loot.width/4;assets[row.id+'.webp']=renderIcon(loot,[n%4*z+8,Math.floor(n/4)*z+8,z-16,z-16],true);}
 }
 const layer=document.createElement('canvas'),gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL unavailable');
 function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
 const program=gl.createProgram();
 gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec2 p; attribute vec2 uv; uniform vec2 resolution; varying vec2 tex; void main(){gl_Position=vec4(p.x/resolution.x*2.0-1.0,1.0-p.y/resolution.y*2.0,0.0,1.0);tex=uv;}'));
 gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec2 tex; uniform sampler2D art; uniform float opacity; void main(){gl_FragColor=texture2D(art,tex)*opacity;}'));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const resolution=gl.getUniformLocation(program,'resolution'),opacity=gl.getUniformLocation(program,'opacity'),position=gl.getAttribLocation(program,'p'),texcoord=gl.getAttribLocation(program,'uv');
 const buffer=gl.createBuffer(),indexBuffer=gl.createBuffer(),divisions=24,nodes=(divisions+1)**2,geo=new Float32Array(nodes*4),indices=[];
 for(let y=0;y<=divisions;y++)for(let x=0;x<=divisions;x++){const i=(y*(divisions+1)+x)*4;geo[i+2]=x/divisions;geo[i+3]=y/divisions;}
 for(let y=0;y<divisions;y++)for(let x=0;x<divisions;x++){const i=y*(divisions+1)+x;indices.push(i,i+1,i+divisions+1,i+1,i+divisions+2,i+divisions+1);}
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(texcoord);gl.vertexAttribPointer(texcoord,2,gl.FLOAT,false,16,8);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.uniform1i(gl.getUniformLocation(program,'art'),0);
 for(const [i,spec] of pack.species.entries()){
  const img=await load(pack.mobs[i]),measure=pack.measures[i],w=measure.width,h=measure.height;
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const [key,val] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,key,val);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  const scale=1.25,cellW=Math.ceil((w+140)*scale),cellH=Math.ceil((h+130)*scale),cx=cellW/2,ground=(h+72)*scale;
  layer.width=cellW;layer.height=cellH;
  const attackEnd=spec.windup+(MOTION[i].echo.at(-1)??0)+MOTION[i].recovery;
  const stateTimes={idle:samples(1800,100),move:samples(MOTION[i].gait,75),attack:samples(attackEnd,75,contacts(spec,i)),hurt:samples(205,45),break:samples(spec.profiles[0].stunMs,60),defeat:samples(760,70)};
  const frames=[];for(const [state,times] of Object.entries(stateTimes))for(const time of times)frames.push({state,time});
  const cols=8,rows=Math.ceil(frames.length/cols),atlas=document.createElement('canvas');atlas.width=cellW*cols;atlas.height=cellH*rows;
  const c=atlas.getContext('2d');
  for(const [f,{state,time}] of frames.entries()){
   const p=pose(spec,i,state,time),ca=Math.cos(p.angle),sa=Math.sin(p.angle);
   gl.viewport(0,0,cellW,cellH);gl.uniform2f(resolution,cellW,cellH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   for(let n=0;n<nodes;n++){const o=4*n,[vx,vy]=vertex(geo[o+2],geo[o+3],p),lx=(vx-.5)*w*p.sx,ly=(vy-1)*h*p.sy;geo[o]=cx+scale*(p.x+lx*ca-ly*sa);geo[o+1]=ground+scale*(p.y+lx*sa+ly*ca);}
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geo,gl.DYNAMIC_DRAW);gl.uniform1f(opacity,p.alpha);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   c.drawImage(layer,(f%cols)*cellW,Math.floor(f/cols)*cellH);
  }
  const states={};let offset=0;for(const [state,times] of Object.entries(stateTimes)){states[state]={offset,times};offset+=times.length;}
  const file=spec.key+'-motion.webp';
  assets[file]=atlas.toDataURL('image/webp',.93);
  metadata[spec.key]={file,cellW,cellH,cols,cx,ground,scale,baseHeight:h,native:MOTION[i].native,states,attackEnd};
  gl.deleteTexture(texture);
 }
 return {assets,metadata};
};
