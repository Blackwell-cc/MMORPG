// คัดจาก previews/meadow-motion-v2/glade.mjs @ c2d4bbc (Codex · ทดลองเล่นตามที่เจ้าของขอ 15 ธ.ค. 2026 ยังไม่อนุมัติ) · tools/sync-visual-youngleaf.mjs · ห้ามแก้มือ
// Local 512px skeletons. The ground plane stays at y=423 / 434.
const sin=Math.sin, pi=Math.PI, clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const cache=new WeakMap();
function part(img,path,inside=true){
  const cv=document.createElement('canvas');cv.width=cv.height=512;
  const c=cv.getContext('2d');
  c.drawImage(img,0,0);
  c.globalCompositeOperation=inside?'destination-in':'destination-out';
  c.fill(new Path2D(path));
  return cv;
}
function setup(img,isCap){
  if(cache.has(img))return cache.get(img);
  let parts;
  if(isCap){
    const cap='M0 0 H512 V340 L362 330 L351 310 Q348 287 319 274 Q300 238 256 255 Q222 250 190 291 L169 327 L141 351 L0 385 Z';
    const left='M184 437 Q188 406 209 391 Q244 366 257 390 Q266 409 231 435 L200 445Z';
    const right='M286 422 Q288 394 314 371 Q343 344 361 369 L383 421 L330 458 Z';
    const under=part(img,cap,false), feet=part(under,left+' '+right,false);
    parts={hat:part(img,cap),body:feet,front:part(img,left),back:part(img,right)};
  }else{
    const leaf='M196 0 H420 V210 L335 202 L305 191 Q290 186 275 198 L261 192 L250 178 L196 160Z';
    parts={body:part(img,leaf,false),leaf:part(img,leaf)};
  }
  cache.set(img,parts);return parts;
}
function joint(c,img,x,y,a,sx=1,sy=1,dx=0,dy=0){
  c.save();c.translate(x+dx,y+dy);c.rotate(a);c.scale(sx,sy);c.drawImage(img,-x,-y);c.restore();
}
function oval(c,x,y,w,h,fill,stroke){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=5;c.stroke()}
}
function scatter(c,t,cap){
  const u=clamp((t-.18)/.82);
  if(!u)return;
  c.save();c.globalAlpha=(1-smooth((u-.56)/.44))*smooth(u*8);
  for(let i=0;i<17;i++){
    const a=i*2.4,v=165+i%4*36;
    const x=244+Math.cos(a)*v*u*(.38+.62*Math.abs(sin(7.4*i))), y=365-(cap?u*(232+sin(a)*140):u*(440+sin(a)*190)-448*u*u);
    const r=(8+i%4*3)*(1-u*.73);
    oval(c,x,y,r,r,cap?'#e1bcff':'#5ddcd6',cap?'#9563aa':'#21888e');
    oval(c,x-r*.3,y-r*.3,r*.24,r*.24,'white');
  }
  c.restore();
}
export function draw(c,img,key,state,t){
  const cap=key==='puffcap',rig=setup(img,cap),a=t*2*pi;
  const step=state==='move'?sin(a):0, idle=state==='idle'?sin(a):0;
  const wind=state==='windup'?smooth(t):state==='attack'?1-smooth(t/.55):0;
  const contact=state==='attack'?smooth(t/.55)-.27*smooth((t-.55)/.45):state==='recover'?.73*(1-smooth(t)):0;
  const recovery=state==='recover'?sin(t*2*pi)*(1-t):0;
  const hurt=state==='hurt'?sin(pi*Math.sqrt(t))*(1-t):0;
  const dying=state==='death'?smooth(t/.52):0;
  c.save();
  c.globalAlpha*=1-dying;
  if(state==='hurt'&&t<.24)c.filter='brightness(1.48)';
  if(!cap){
    // Elastic jelly, forward mass transfer, then delayed oscillation of the shoot.
    const f=state==='move'?sin(a):idle*.24, press=.105*f+.285*wind-.09*contact-.085*recovery+.18*hurt+.79*dying;
    c.translate(258+33*wind-153*contact+45*hurt,422);
    c.transform(1+.56*press,0,.14*contact-.07*wind-.07*step,1-press,0,0);
    c.translate(-258,-422);
    oval(c,273,227,71,48,'#55c7c5','#462920');
    c.drawImage(rig.body,0,0);
    oval(c,280,196,21,8,'#299da7');
    joint(c,rig.leaf,280,194,.11*idle+.17*step+.26*wind-.23*contact+.26*recovery-.19*hurt);
  }else{
    const shift=step*12+idle*3+wind*22-contact*92+hurt*56;
    const lift=14*step*step+18*hurt;
    c.translate(254+shift,432-lift);
    c.rotate(.115*step+.04*idle+.19*wind-.36*contact+.17*recovery+.12*hurt);
    c.scale(1+.12*dying,1-.12*wind-.66*dying);
    c.translate(-254,-432);
    // The stem behind the moving feet and the brim.
    oval(c,335,311,23,30,'#e6bfa1','#482c24');
    oval(c,257,314,87,80,'#f3d4bc','#482c24');
    oval(c,258,337,78,64,'#f2cfae');
    c.drawImage(rig.body,0,0);
    const feet=step*.32;
    joint(c,rig.front,224,406,feet,1,1,step*14,Math.min(0,-step*23));
    joint(c,rig.back,324,393,-feet,1,1,-step*14,Math.min(0,step*23));
    const blink=state==='idle'?smooth((t-.25)*9)*(1-smooth((t-.67)*9)):0;
    const wide=Math.max(wind,hurt);
    if(blink>.02||wide>.03){
      for(const [x,y,r] of [[226,303,21],[303,282,17]]){
        c.save();c.translate(x,y);c.rotate(-.31);
        oval(c,0,0,r+6,18,'#fbe1ca');
        if(blink>.02){
          c.strokeStyle='#432219';c.lineWidth=6;c.lineCap='round';c.beginPath();c.moveTo(-r,-3);c.quadraticCurveTo(0,10,r,-3);c.stroke();
        }else{
          oval(c,0,0,r*.78,8+wide*12,'#583124','#35201a');oval(c,-4,-5,5,5,'#fffbef');
        }c.restore();
      }
    }
    joint(c,rig.hat,252,248,.035*idle+.044*step+.054*wind-.065*contact+.07*recovery-.06*hurt,
      1+.046*hurt,1-.14*hurt,0,3*idle+3*step+7*contact+2*wind);
  }
  c.restore();
  if(state==='death')scatter(c,t,cap);
}
