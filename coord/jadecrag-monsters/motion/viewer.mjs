import { MOTION, STATES, contacts, duration, phase, pose, vertex, fragmentPose } from './model.mjs';

const pack=window.motionPack;
const stage=document.querySelector('canvas');
const ctx=stage.getContext('2d');
const layer=document.createElement('canvas');
const gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
if(!gl) throw Error('WebGL unavailable');
const load=async src=>{const im=new Image();im.src=src;await im.decode();return im;};

function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
const program=gl.createProgram();
gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec2 p; attribute vec2 uv; uniform vec2 resolution; varying vec2 tex; void main(){gl_Position=vec4(p.x/resolution.x*2.0-1.0,1.0-p.y/resolution.y*2.0,0.0,1.0);tex=uv;}`));
gl.attachShader(program,shader(gl.FRAGMENT_SHADER,`precision mediump float; varying vec2 tex; uniform sampler2D art; uniform float opacity; void main(){gl_FragColor=texture2D(art,tex)*opacity;}`));
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
const resolution=gl.getUniformLocation(program,'resolution'), opacity=gl.getUniformLocation(program,'opacity');
const position=gl.getAttribLocation(program,'p'), texcoord=gl.getAttribLocation(program,'uv');
const buffer=gl.createBuffer(),indexBuffer=gl.createBuffer();
const divisions=24, nodes=(divisions+1)**2, geo=new Float32Array(nodes*4), indices=[];
for(let y=0;y<=divisions;y++)for(let x=0;x<=divisions;x++){const i=(y*(divisions+1)+x)*4;geo[i+2]=x/divisions;geo[i+3]=y/divisions;}
for(let y=0;y<divisions;y++)for(let x=0;x<divisions;x++){const i=y*(divisions+1)+x;indices.push(i,i+1,i+divisions+1,i+1,i+divisions+2,i+divisions+1);}
gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,16,0);gl.enableVertexAttribArray(texcoord);gl.vertexAttribPointer(texcoord,2,gl.FLOAT,false,16,8);
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.uniform1i(gl.getUniformLocation(program,'art'),0);
function texture(im){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);return tex;}
const [hero,mobs,fields]=await Promise.all([load(pack.hero),Promise.all(pack.mobs.map(load)),Promise.all(pack.fields.map(load))]);
const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
/** Preserve detached rock/plate silhouettes as independent rigid art pieces. */
function separateFragments(im,index){
  const base=makeCanvas(im.width,im.height),g=base.getContext('2d');
  g.drawImage(im,0,0);
  if(![0,2,5].includes(index))return {base,pieces:[]};
  const pixels=g.getImageData(0,0,base.width,base.height),{width:w,height:h,data}=pixels;
  const seen=new Uint8Array(w*h),regions=[];
  for(let p=0;p<w*h;p++){
    if(seen[p]||!data[4*p+3])continue;
    const ids=[p];seen[p]=1;
    let left=w,right=0,top=h,bottom=0;
    const add=q=>{if(!seen[q]&&data[q*4+3]){seen[q]=1;ids.push(q);}};
    for(let k=0;k<ids.length;k++){
      const q=ids[k],x=q%w,y=(q/w)|0;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      if(x)add(q-1);if(x<w-1)add(q+1);if(y)add(q-w);if(y<h-1)add(q+w);
    }
    regions.push({ids,left,right,top,bottom});
  }
  regions.sort((a,b)=>b.ids.length-a.ids.length);
  const pieces=[];
  for(const region of regions.slice(1)){
    const {ids,left,right,top,bottom}=region;
    const u=(left+right+1)/(2*w),v=(top+bottom+1)/(2*h);
    if(ids.length<100||(index===5&&(ids.length>6500||v>.35)))continue;
    const image=makeCanvas(right-left+1,bottom-top+1),ctx=image.getContext('2d');
    const cut=ctx.createImageData(image.width,image.height);
    for(const q of ids){
      const x=q%w-left,y=((q/w)|0)-top;
      const from=q*4,to=(y*image.width+x)*4;
      cut.data.set(data.subarray(from,from+4),to);data[from+3]=0;
    }
    ctx.putImageData(cut,0,0);pieces.push({image,u,v});
  }
  g.putImageData(pixels,0,0);
  return {base,pieces};
}
const sprites=mobs.map(separateFragments);
for(const [i,im] of mobs.entries())pack.measures[i].width=Math.round(pack.measures[i].height*im.width/im.height);
const textures=sprites.map((s,i)=>{
  const h=pack.measures[i].height*2,w=Math.round(h*s.base.width/s.base.height);
  const small=makeCanvas(w,h),g=small.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(s.base,0,0,w,h);return texture(small);
});
function drawFragments(i,x,ground,s,facing,p,spec,state,t){
  const {width,height}=pack.measures[i],w=width*s,h=height*s;
  const flip=facing===MOTION[i].native?1:-1;
  ctx.save();ctx.translate(x,ground+p.y*s);ctx.scale(flip,1);ctx.translate(p.x*s,0);
  ctx.rotate(p.angle);ctx.scale(p.sx,p.sy);ctx.globalAlpha=p.alpha;
  for(const part of sprites[i].pieces){
    const delta=fragmentPose(spec,i,state,t,part.u,part.v);
    const pw=part.image.width/mobs[i].width*w,ph=part.image.height/mobs[i].height*h;
    ctx.save();ctx.translate((part.u+delta.x-.5)*w,(part.v+delta.y-1)*h);
    ctx.rotate(delta.angle);ctx.drawImage(part.image,-pw/2,-ph/2,pw,ph);ctx.restore();
  }
  ctx.restore();
}
const names={idle:'ยืน',move:'เคลื่อนที่',attack:'โจมตี',hurt:'โดนตี',break:'BREAK',defeat:'ล้ม',windup:'ง้าง',between:'จังหวะต่อ',recovery:'คืนท่า','contact 1':'จังหวะโดน 1','contact 2':'จังหวะโดน 2'};
const stateInput=document.querySelector('#state'), speedInput=document.querySelector('#speed'), facingInput=document.querySelector('#facing'), focusInput=document.querySelector('#focus'), pauseButton=document.querySelector('#pause');
let playing=true,elapsed=0,last=performance.now(),recording=false;
const sequence=[['idle',1800],['move',2200],['attack',4900],['hurt',800],['break',900],['defeat',1500]];
const total=sequence.reduce((a,[,ms])=>a+ms,0);
function demo(t){t=t%total;for(const [state,ms] of sequence){if(t<ms)return {state,time:t};t-=ms;}return {state:'idle',time:0};}
function frameTime(spec,i,state,t){const end=duration(spec,i,state);return state==='hurt'||state==='break'||state==='defeat'?Math.min(t,end):t%end;}
function drawShadow(x,y,w,h,alpha=1){ctx.save();ctx.translate(x,y);ctx.scale(w,h);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(10,8,12,${.46*alpha})`);g.addColorStop(1,'rgba(10,8,12,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();}
function text(value,x,y,size=20,color='#fff3db',align='center'){ctx.save();ctx.textAlign=align;ctx.textBaseline='middle';ctx.font=`bold ${size}px Tahoma, sans-serif`;ctx.lineWidth=3;ctx.strokeStyle='#192124';ctx.strokeText(value,x,y);ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();}
function mesh(i,x,ground,scale,facing,p){
  const {width,height}=pack.measures[i],w=width*scale,h=height*scale,flip=facing===MOTION[i].native?1:-1;
  const ca=Math.cos(p.angle),sa=Math.sin(p.angle);
  for(let n=0;n<nodes;n++){
    const off=4*n,u=geo[off+2],v=geo[off+3],[vx,vy]=vertex(u,v,p);
    const lx=(vx-.5)*w*p.sx,ly=(vy-1)*h*p.sy;
    geo[off]=x+flip*(p.x*scale+lx*ca-ly*sa);geo[off+1]=ground+p.y*scale+lx*sa+ly*ca;
  }
  gl.bindTexture(gl.TEXTURE_2D,textures[i]);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geo,gl.DYNAMIC_DRAW);gl.uniform1f(opacity,p.alpha);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
}
function layout(focus){return focus===-1?{width:1800,height:830,scale:1,ids:[0,1,2,3,4,5],panelW:600,panelH:350,header:50,footer:40}:{width:900,height:615,scale:1.5,ids:[focus],panelW:900,panelH:525,header:50,footer:40};}
function render(now,stateMode=stateInput.value,focus=Number(focusInput.value),facing=Number(facingInput.value)){
  const l=layout(focus);if(stage.width!==l.width||stage.height!==l.height||layer.width!==l.width||layer.height!==l.height){stage.width=l.width;stage.height=l.height;layer.width=l.width;layer.height=l.height;}
  const action=stateMode==='demo'?demo(now):{state:stateMode,time:now};
  ctx.fillStyle='#142026';ctx.fillRect(0,0,l.width,l.height);
  text(`หุบเขาศิลาหยก · สาธิตท่า ${names[action.state]} · ปิด FX`,l.width/2,25,24);
  gl.viewport(0,0,l.width,l.height);gl.uniform2f(resolution,l.width,l.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  const labels=[];
  for(const [slot,i] of l.ids.entries()){
    const spec=pack.species[i],m=pack.measures[i],t=frameTime(spec,i,action.state,action.time),p=pose(spec,i,action.state,t);
    const x=focus===-1?(slot%3)*l.panelW:0,y=l.header+(focus===-1?Math.floor(slot/3)*(l.panelH+l.footer):0),s=l.scale;
    ctx.drawImage(fields[i],x,y,l.panelW,l.panelH);
    const mobX=x+(facing===-1?400:200)*s,ground=y+253*s;
    const heroX=mobX+facing*Math.round(spec.reach*.88)*s;
    const stride=action.state==='move'?18*Math.sin(2*Math.PI*t/MOTION[i].gait):0;
    const flip=facing===MOTION[i].native?1:-1;
    drawShadow(heroX,ground,29*s,7*s);ctx.save();ctx.translate(heroX,ground);if(facing===1)ctx.scale(-1,1);ctx.drawImage(hero,-hero.width*s/2,-hero.height*s,hero.width*s,hero.height*s);ctx.restore();
    drawShadow(mobX+stride*s+flip*p.x*s,ground,Math.min(m.width*.45,82)*s,9*s,p.alpha);
    mesh(i,mobX+stride*s,ground,s,facing,p);
    labels.push({x,y,s,i,spec,t,state:action.state,phase:phase(spec,i,action.state,t),heroX,mobX,ground,meshX:mobX+stride*s,pose:p});
  }
  ctx.drawImage(layer,0,0);ctx.imageSmoothingQuality='high';
  for(const p of labels)drawFragments(p.i,p.meshX,p.ground,p.s,facing,p.pose,p.spec,p.state,p.t);
  for(const p of labels){
    ctx.fillStyle='#152329';ctx.fillRect(p.x,p.y+l.panelH,l.panelW,l.footer);
    text(`${p.i+1}  ${p.spec.name} · Lv.${p.spec.lo}–${p.spec.hi}`,p.x+l.panelW/2,p.y+l.panelH+19,19);
    text('Warrior',p.heroX,p.ground+19*p.s,15*p.s);
    text(`${names[p.phase]||p.phase} · ${(p.t/1000).toFixed(2)}s`,p.mobX,p.ground+21*p.s,15*p.s,'#d7ffbe');
    if(p.state==='attack') {const hits=contacts(p.spec,p.i), bx=p.x+18,by=p.y+14,bw=l.panelW-36;ctx.fillStyle='#182329b8';ctx.fillRect(bx,by,bw,5);ctx.fillStyle='#d5b178';ctx.fillRect(bx,by,bw*p.t/p.spec.period,5);for(const hit of hits){ctx.fillStyle='#fff4cb';ctx.fillRect(bx+bw*hit/p.spec.period,by-3,2,11);}}
    ctx.strokeStyle='#465354';ctx.strokeRect(p.x+.5,p.y+.5,l.panelW-1,l.panelH+l.footer-1);
  }
  return labels.map(p=>({i:p.i,state:p.state,phase:p.phase,time:p.t}));
}
function tick(now){if(!recording&&playing){elapsed+=(now-last)*Number(speedInput.value);render(elapsed);}last=now;requestAnimationFrame(tick);}
for(const control of [stateInput,facingInput,focusInput])control.addEventListener('change',()=>{elapsed=0;render(elapsed);});
pauseButton.addEventListener('click',()=>{playing=!playing;pauseButton.textContent=playing?'พัก':'เล่นต่อ';});
document.querySelector('#restart').onclick=()=>{elapsed=0;render(0);};
window.jadecrag={render,sequence,total,fragmentCounts:sprites.map(s=>s.pieces.length),measures:pack.measures,async record(){recording=true;render(0,'demo',-1,-1);const stream=stage.captureStream(30);const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:5500000});const chunks=[];const done=new Promise(resolve=>{rec.ondataavailable=e=>chunks.push(e.data);rec.onstop=resolve;});rec.start();let start=performance.now();await new Promise(resolve=>{function frame(now){const t=now-start;render(Math.min(t,total-1),'demo',-1,-1);if(t<total)requestAnimationFrame(frame);else resolve();}requestAnimationFrame(frame);});rec.stop();await done;stream.getTracks().forEach(track=>track.stop());recording=false;const blob=new Blob(chunks,{type:'video/webm'});return await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});}};
render(0);window.motionReady=true;requestAnimationFrame(tick);
