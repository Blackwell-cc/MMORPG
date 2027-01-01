import type {LightFx, LightPoint} from "@upclass/shared/data/cleric.ts";
import {type C, type Tone, tau, clamp, out, line, ring, path, glow, flare, star, palette, feather, seal, ribbon} from "../cleric-runes.ts";

const gold="#ffb52c", ivory="#ffffdd", aqua="#58eaff";
function shaft(c:C,x:number,y:number,h:number,w:number,col:string) {
  const g=c.createLinearGradient(0,y,0,y-h);
  g.addColorStop(0,col+"dc");g.addColorStop(.54,col+"55");g.addColorStop(1,col+"00");
  c.fillStyle=g;
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w*1.7,y-h);c.lineTo(x+w*1.7,y-h);c.lineTo(x+w,y);c.fill();
}
function ritual(c:C,tone:Tone,age:number,ms:number,front:boolean,low:boolean,big:boolean){
  const [,mid,light,hot]=palette[tone];
  const t=clamp(age/ms),finish=clamp((age-ms)/390);
  const phase=low?0:age*.0018;
  const r=(big?155:105)*(.45+.55*out(age/310)+finish*.23);
  c.globalAlpha*=clamp(age/90)*(1-finish);
  if(!front){
    c.save();c.scale(1,.46);
    glow(c,0,0,r*1.42,mid);
    ring(c,r,2,mid);ring(c,r-5,1,hot);ring(c,r*.61,2,light);
    c.save();c.rotate(-phase);
    for(let i=0;i<12;i++){
      c.rotate(tau/12);
      c.beginPath();c.moveTo(-r*.22,-r*.77);c.lineTo(0,-r*.52);c.lineTo(r*.22,-r*.77);
      line(c,hot,1.6);
      path(c,light,0,-r*.95,5,-r*.8,0,-r*.71,-5,-r*.8);
    }
    c.restore();
    // The travelling star closes the seal at the actual release frame.
    const end=tau*t-Math.PI/2;
    ring(c,r+4,5,mid,-Math.PI/2,end);
    ring(c,r+4,2.8,hot,-Math.PI/2,end);
    const x=Math.cos(end)*(r+4),y=Math.sin(end)*(r+4);
    glow(c,x,y,28,light);star(c,x,y,14,hot,2.6);
    c.restore();
    if(!low)for(let i=-4;i<=4;i++)shaft(c,i*18,5,(96+34*Math.sin(i+phase*4))*out(t*2),4,light);
  }
  const n=low?6:18;
  for(let j=0;j<n;j++){
    const a=tau*j/n+phase;
    if((Math.sin(a)>0)!==front)continue;
    const u=low?j/n:(j*.618+age/930)%1;
    const x=Math.cos(a)*r*(.85-.48*u),y=Math.sin(a)*r*.39-u*108;
    c.save();c.globalAlpha*=Math.sin(Math.PI*u);
    shaft(c,x,y+26,26,1.5,light);star(c,x,y,6,hot);
    if(j%3===0)feather(c,x,y,21,5,a-1,tone);
    c.restore();
  }
}
function bell(c:C,t:number,last:boolean,low:boolean){
  c.save();c.translate(0,-140+out(t*4)*22);
  const k=(last?1.32:1)*(.8+.2*out(t*6));
  c.scale(k,k);c.rotate(low?0:Math.sin(t*tau)*.19*(1-t));
  glow(c,0,2,93,gold);
  ring(c,48,1.5,ivory);ring(c,52,2,gold);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    star(c,Math.cos(a)*52,Math.sin(a)*52,i%3?3:8,ivory);
  }
  c.save();c.translate(0,-27);ring(c,7,4,ivory);c.restore();
  const brass=c.createLinearGradient(-34,0,34,0);
  for(const [i,col] of ["#a44209","#ffba28","#ffffcb","#ffda4b","#c45209","#fff5a6"].entries())
    brass.addColorStop(i/5,col);
  c.beginPath();c.moveTo(-32,25);c.bezierCurveTo(-14,16,-29,-22,0,-24);
  c.bezierCurveTo(29,-22,14,16,32,25);c.closePath();c.fillStyle=brass;c.fill();line(c,ivory,2);
  c.beginPath();c.ellipse(0,25,32,7,0,0,tau);c.fillStyle="#be5a12";c.fill();line(c,ivory,3);
  path(c,"#c97409",0,-14,10,2,0,16,-10,2);star(c,0,2,7,ivory);
  flare(c,0,31,10,"light");
  for(const d of [-1,1])for(let j=0;j<4;j++)
    feather(c,d*27,6+j*4,42-j*6,7,d===1?-.48+j*.25:Math.PI+.48-j*.25,"light");
  c.restore();
}

// Arched lancets rise in staggered pairs around a rotating rose window.
function cathedral(c:C,age:number,low:boolean){
  const a=clamp((6000-age)/740)*out(age/410);
  c.globalAlpha*=a;
  c.save();c.globalAlpha*=.66;seal(c,"light",316,low?0:-age/3100,true);c.restore();
  glow(c,0,-105,228,gold,170);
  for(const sign of [-1,1])for(let j=0;j<3;j++){
    const v=low?1:out((age-90*j)/580),x=sign*(80+j*67),y=-25+j*16;
    if(!v)continue;
    c.save();c.translate(x,y);c.scale(1,v);
    const h=205-24*j;
    shaft(c,0,0,h+105,12,gold);
    for(const d of [-1,1]){
      c.beginPath();c.moveTo(d*26,0);c.lineTo(d*26,-h+54);
      c.quadraticCurveTo(d*25,-h+25,0,-h);
      line(c,"#fca72799",6);line(c,ivory,1.6);
      shaft(c,d*24,0,h-24,3,ivory);
      path(c,"#fffbc988",d*19,-h+51,d*7,-h+29,d*7,-22,d*19,-52);
    }
    star(c,0,-h,9,ivory);star(c,0,-h+50,5,gold,3);
    c.restore();
  }
  c.save();c.translate(0,-157);c.rotate(low?0:age/3600);
  ring(c,69,6,gold);ring(c,69,2,ivory);ring(c,60,1,ivory);
  for(let i=0;i<12;i++){
    c.rotate(tau/12);
    c.beginPath();c.moveTo(0,-14);c.bezierCurveTo(-14,-36,-15,-45,0,-59);
    c.bezierCurveTo(15,-45,14,-36,0,-14);line(c,"#fffcd9",1.8);
    star(c,0,-69,6,ivory);
  }
  flare(c,0,0,19,"light");c.restore();
}
function flood(c:C,t:number,charged:boolean,low:boolean){
  const f=out(t*1.6);
  glow(c,0,-14,196,aqua,83);
  shaft(c,0,0,330,27*(1-t),aqua);
  for(const side of [-1,1]){
    ribbon(c,"water",15*(1-t),u=>[side*Math.sin(u*7+t*9)*(50-38*u),-250*u],low?12:32);
    for(let i=0;i<(low?1:3);i++){
      const r=f*(203-i*24);
      ribbon(c,charged&&i===1?"light":"water",12-i*2,u=>{
        const a=t*2+u*Math.PI+side*Math.PI*.5;
        return [Math.cos(a)*r,Math.sin(a)*r*.45-32*Math.sin(u*8+t*tau)*Math.sin(t*Math.PI)];
      });
    }
    for(let j=0;j<(low?5:18);j++){
      const u=(j*.618)%1,x=side*(26+165*u)*f;
      const y=-Math.sin(t*Math.PI)*(55+87*((j*.37)%1))+48*Math.sin(j);
      star(c,x,y,3+3*u,ivory);
      if(j%4===1)feather(c,x,y,21,6,-1.6+t*2,"water");
    }
  }
}
function aura(c:C,key:string,age:number,front:boolean,low:boolean){
  const phase=low?0:age*.0019,warm=key==="sunrise",cyan=key==="nectar";
  const tone=cyan?"water":"light",color=cyan?aqua:gold;
  if(!front){
    c.save();c.translate(0,-45);
    if(!warm){
      c.scale(1,1.21);
      ring(c,49,2,color);ring(c,46,1,ivory);
      glow(c,0,18,51,color);
    }else {
      c.translate(0,-13);
      for(const d of [-1,1])for(let j=0;j<5;j++)
        feather(c,d*18,10+j*5,64-j*8+Math.sin(phase*2)*5,9,d===1?-.55+j*.27:Math.PI+.55-j*.27,"light");
      ring(c,44,1.6,gold);
    }
    c.restore();
  }
  for(let j=0;j<6;j++){
    const a=tau*j/6+phase;
    if((Math.sin(a)>0)!==front)continue;
    const x=Math.cos(a)*53,y=Math.sin(a)*16-22-10*Math.sin(a*2+phase);
    star(c,x,y,4,ivory);
    if(warm)feather(c,x,y,17,6,a-1,tone);
    else {
      path(c,color+"9c",x,y-12,x+9,y-8,x+7,y+5,x,y+12,x-7,y+5,x-9,y-8);
      line(c,ivory,1);
    }
  }
}

export function dawnArt(c:C,e:LightFx,age:number,front:boolean,low:boolean,actor?:LightPoint,target?:LightPoint) {
  const key=e.id.slice(7),ult=key==="cathedral",water=key==="river"||key==="nectar";
  const tone=water?"water":"light";
  const p=e.kind==="cast"?actor:e.kind==="aid"?target??e.point:"point" in e?e.point:undefined;
  if(!p)return;
  c.save();c.translate(p.x,p.y);
  if(low)c.globalAlpha*=.66;
  if(e.kind==="cast"){
    ritual(c,tone,age,e.ms,front,low,ult);
  }else if(e.kind==="aid"){
    if(e.seconds) aura(c,key,age,front,low);
    if(front&&age<800&&e.bonus!=="sync"){
      const f=age/800;
      c.globalAlpha*=clamp((1-f)*3);
      const message=e.seconds?(key==="sunrise"?"พรแห่งรุ่งอรุณ":"โล่ +"+e.value):
        (e.value?"+"+e.value:"")+(e.bonus?" "+e.bonus:"");
      if(message){
        c.font="bold 16px Tahoma, sans-serif";c.textAlign="center";
        c.lineWidth=3;c.strokeStyle="#112923";c.fillStyle=e.seconds?ivory:"#82ffcb";
        const y=(e.seconds?-99:-57)-f*38;
        c.strokeText(message,0,y);c.fillText(message,0,y);
      }
      if(!low)for(let i=0;i<5;i++)
        star(c,Math.sin(i*4+f)*48,-f*86-6*i,5,water?aqua:ivory);
    }
  }else if(e.kind==="strike"&&front){
    const t=clamp(age/430);
    c.globalAlpha*=1-t;
    if(t<1){
      flare(c,0,0,(e.combo?34:18)*(1-t),tone);
      if(!low)for(let i=0;i<6;i++){
        const a=i*tau/6;
        star(c,Math.cos(a)*out(t)*42,Math.sin(a)*out(t)*34,5,ivory);
      }
      if(e.combo)ring(c,59*out(t),4,gold);
    }
  }else if(e.kind==="pulse"){
    if(ult&&e.index===-1){
      if(!front)cathedral(c,age,low);
    }else{
      const last=e.index===5,t=clamp(age/(key==="chime"&&!last?470:930));
      c.globalAlpha*=clamp((1-t)*2);
      if(t<1&&!front){
        if(water)flood(c,t,e.index===1,low);
        else{
          c.save();c.scale(1,.52);
          ring(c,e.size*out(t),last?10:5,gold);
          ring(c,e.size*out(t),2,ivory);
          ring(c,.84*e.size*out(t),1.6,ivory);
          c.restore();
          if(key==="chime")bell(c,t,last,low);
          if(key==="reflection"){
            c.save();c.translate(0,-51);c.rotate(t*1.2);
            path(c,gold,0,-46,25,0,0,46,-25,0);line(c,ivory,3);flare(c,0,0,24,tone);
            c.restore();
          }
          if(ult){
            shaft(c,0,0,460,last?55:18,gold);
            shaft(c,0,0,390,last?18:5,ivory);
            if(last)flare(c,0,-75,56,"light");
          }
        }
      }
      if(t<1&&!water&&!low)for(let i=0;i<(last?26:14);i++){
        const a=i*tau/(last?26:14)+e.index;
        if((Math.sin(a)>0)!==front)continue;
        const x=Math.cos(a)*out(t)*e.size,y=Math.sin(a)*out(t)*e.size*.5;
        if(ult||last)shaft(c,x,y,120+90*Math.sin(i*5),4,gold);
        feather(c,x,y-35*t,24,7,a+t,tone);star(c,x,y,6,ivory);
      }
    }
  }
  c.restore();
}
