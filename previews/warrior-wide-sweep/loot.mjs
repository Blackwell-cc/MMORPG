import { LEVEL_AT, levelDisplay, paintAscension } from './level-up.mjs';

// A scripted preview only. Times are relative to the existing slime burst.
export function makeLootStudy(c,w,reset,cue,unlock,calm,status){
  const start=document.querySelector('#hunt'),take=document.querySelector('#take'),hold=document.querySelector('#hold');
  const leveling=document.querySelector('main').dataset.level==='true';
  const names=['วุ้นสไลม์','จี้สุริยัน'];
  const sat=v=>Math.max(0,Math.min(1,v)),ease=v=>sat(v)**2*(3-2*sat(v));
  let running,death,pick,done,played;
  const age=()=>death?w.t-death.time:-1;
  const pos=i=>[death.x+(i?125:-10),death.y+27];
  function init(play=false){
    reset();running=play;death=null;pick=[null,null];done=0;played=new Set();
    w.targets.length=1;
    Object.assign(w.targets[0],{x:631,y:430,hp:31,maxHp:31,fill:31,trail:31,guardMax:0,guard:0});
    w.player.x=402;w.random=()=>.99;
    take.disabled=true;start.textContent=play?'เล่นซ้ำ':'เริ่มล่า';
    if(play)unlock();
  }
  const once=(id,kind)=>{if(!played.has(id)){played.add(id);cue(kind)}};
  let collecting=false;
  start.onclick=()=>{collecting=false;init(true)};
  take.onclick=()=>{unlock();collecting=true;take.disabled=true};
  function control(){
    if(!running)return [0,0,false];
    if(!death){
      if(w.t>.32&&w.targets[0].hp&&w.chaseTargetId===null)w.chase(0);
      return [0,0,false];
    }
    const t=age();
    if(t>=.53)once('xp','xp');
    if(t>=.87)once('soft','softDrop');
    if(t>=1.06)once('gold','goldDrop');

    if(leveling&&t>=LEVEL_AT)once('level','levelUp');
    if(t>(leveling?3.7:3.15)&&!hold.checked)collecting=true;
    take.disabled=collecting||t<1.1;
    if(!collecting||done===2)return [0,0,false];
    const i=done,[x,y]=pos(i),dx=x-w.player.x,dy=y-w.player.y,d=Math.hypot(dx,dy);
    if(pick[i]===null&&d<72)pick[i]=t;
    if(pick[i]===null)return [dx/d,dy/d,false];
    if(t-pick[i]>=.32){once('take'+i,i?'collectGold':'collect');done++}
    return [0,0,false];
  }
  function glow(x,y,rx,ry,color,opacity=1){
    if(rx<=0||ry<=0)return;
    c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=opacity;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,color+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function poly(points,color,edge,width=2){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    c.fillStyle=color;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function star(x,y,r,color){
    poly([[x,y-r*1.5],[x+r*.21,y-r*.22],[x+r,y],[x+r*.21,y+r*.22],[x,y+r*1.5],[x-r*.21,y+r*.22],[x-r,y],[x-r*.21,y-r*.22]],color);
  }
  function icon(i,x,y,s,angle=0){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);c.lineJoin='round';
    if(!i){
      const jelly=new Path2D('M-14 6 Q-15 -3 -5 -10 Q0 -14 4 -18 Q7 -12 12 -6 Q21 10 7 12 Q-12 16 -14 6Z');
      c.fillStyle='#41dcca';c.fill(jelly);c.strokeStyle='#1d3340';c.lineWidth=2.7;c.stroke(jelly);
      c.fillStyle='#258da0';c.fill(new Path2D('M-11 6 Q4 12 11 -4 Q19 13 0 11 Q-9 11 -11 6'));
      c.fillStyle='#e0ffff';c.beginPath();c.ellipse(-5,-4,4,2.4,-.9,0,7);c.fill();star(4,3,2.4,'#c3ffff');
    }else{
      c.strokeStyle='#512e27';c.lineWidth=6;c.beginPath();c.arc(0,-17,4,0,7);c.stroke();c.strokeStyle='#ffdb73';c.lineWidth=2.5;c.stroke();
      poly([[0,-15],[9,-8],[19,-11],[15,3],[7,11],[0,21],[-7,11],[-15,3],[-19,-11],[-9,-8]],'#f09b31','#4c2830',2.6);
      poly([[-16,-8],[0,1],[16,-8],[10,4],[0,15],[-10,4]],'#fff2a1');
      poly([[0,-12],[10,0],[0,13],[-10,0]],'#b43c39','#784126');
      poly([[0,-10],[7,0],[0,4],[-7,0]],'#ff7952');
      poly([[0,-10],[0,3],[-7,0]],'#ffce69');star(-4,-4,3.5,'#fffce2');
    }
    c.restore();
  }
  function beacon(x,y,t,alpha){
    if(alpha<=0)return;
    c.save();c.translate(x,y);c.globalAlpha*=alpha*(calm.checked?.58:1);
    glow(0,-38,67,124,'#ffab25',.44);glow(0,0,86,25,'#ffb329',.93);
    glow(0,-4,45,25,'#fff296');glow(0,-28,28,97,'#ffb63a',.88);
    glow(0,-86,33,148,'#ffc346',.34);glow(0,-109,14,141,'#ffdb78',.35);
    for(const [width,h,col] of [[24,201,'#ffa52ba0'],[13,190,'#ffdb70ce'],[5,150,'#fffab9'],[1.6,121,'#ffffee']]){
      const g=c.createLinearGradient(0,0,0,-h);g.addColorStop(0,col);g.addColorStop(.35,col);g.addColorStop(1,'#ffbf4400');
      c.save();c.filter='blur('+(width>15?7:width>5?3:1)+'px)';
      poly([[-width,0],[-width*.33,-h],[width*.4,-h],[width,0]],g);c.restore();
    }
    c.shadowColor='#ffb21b';c.shadowBlur=7;
    for(let k=0;k<3;k++){
      c.beginPath();c.ellipse(0,-3,32+k*5,9+k*1.2,-.1,t*1.7+k*2.1,t*1.7+k*2.1+1.48);
      c.strokeStyle=k?'#ffdf76':'#ffffcb';c.lineWidth=2-k*.4;c.stroke();
    }
    for(let k=0;k<2;k++)for(let j=0;j<96;j++){
      const point=u=>[Math.sin(u*11-t*2.7+k*.52)*(30-23*u),-u*113-4];
      c.beginPath();c.moveTo(...point(j/96));c.lineTo(...point((j+1)/96));
      c.strokeStyle=k?'#ffe09d':'#fffde0';c.lineWidth=(k?.65:1.65)*(1-j/100);c.stroke();
    }
    for(let j=0;j<(calm.checked?7:23);j++){
      const u=(j*.617+t*(.31+j%4*.04))%1,x=Math.sin(j*19+u*2)*(14+j%26)*(1-u*.55);
      star(x,-u*142, (1.5+3.8*(.5+.5*Math.sin(j+t*5)))*Math.sin(Math.PI*u),'#ffffda');
    }
    c.restore();
  }
  function label(text,x,y,color,size){
    c.save();c.font='700 '+size+'px "Warrior Combat", Tahoma, sans-serif';c.textAlign='center';c.lineJoin='round';
    c.strokeStyle='#242033';c.lineWidth=size*.19;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);c.restore();
  }
  function panel(x,y,width,height){
    c.fillStyle='#12272eed';c.beginPath();c.roundRect(x,y,width,height,13);c.fill();
    c.strokeStyle='#fff3bb55';c.lineWidth=1.2;c.stroke();
  }
  function drawItem(i,t,p){
    const a=t-.29-i*.19;if(a<0)return;
    const [x,y]=pos(i),u=sat(a/.58),b=Math.max(0,a-.58),v=pick[i]===null?0:sat((t-pick[i])/.32);
    const tx=p.x,ty=p.y-46;
    if(v===1){
      const f=sat((t-pick[i]-.32)/.42);
      if(f<1)for(let j=0;j<10;j++){
        const r=12+40*f,angle=j*2.4;star(tx+r*Math.cos(angle),ty+r*Math.sin(angle),5*(1-f),i?'#ffeb91':'#befff3');
      }
      return;
    }
    const ix=death.x+(x-death.x)*u,iy=death.y-30+(y-death.y+10)*u-4*u*(1-u)*(i?112:76)-Math.abs(Math.sin(b*15))*11*Math.exp(-b*7)-Math.sin(b*3)*2;
    if(u===1){
      glow(x,y,30,9,'#213331',.81*(1-v));glow(x,y-9,32,23,'#ffffed',.68*(1-v));
      if(i)beacon(x,y,b,ease(b/.16)*(1-v));
      if(!v)label(names[i],x,y+31,i?'#ffe49a':'#fffaf0',17);
    }
    const fly=q=>[ix+(tx-ix)*q,iy+(ty-iy)*q-44*Math.sin(Math.PI*q)];
    if(v)for(let j=0;j<12;j++){const q=Math.max(0,v-j*.024);glow(...fly(q),12-j*.7,9-j*.6,i?'#ffdd67':'#b3ffef',.75-j*.06)}
    const [cx,cy]=fly(v);glow(cx,cy,25,25,i?'#ffdc61':'#efffff',.61);
    icon(i,cx,cy,(.8+.2*u)*(1-.72*v),Math.sin(u*Math.PI)*(i?.55:-.47));
    if(i&&u===1)star(cx+13,cy-10,3+2*Math.sin(t*6),'#ffffec');
  }
  function ascend(front){
    if(leveling)paintAscension(c,w.player,age(),front,calm.checked,{glow,star,poly,label});
  }
  function paint(){
    const t=age(),p=w.player,progress=ease((t-.53)/.55);
    if(death){
      for(let j=0;j<7;j++){
        const u=sat((t-.06-j*.036)/.45);
        if(!u||u===1)continue;
        const x=death.x+(p.x-death.x)*u,y=death.y-38-66*Math.sin(Math.PI*u)-j*3;
        glow(x,y,16,16,'#68ffda');star(x,y,4,'#edfff8');
      }
      const expEnd=leveling?LEVEL_AT:2.18;
      if(t>.53&&t<expEnd){
        c.save();c.globalAlpha=sat((expEnd-t)/.32);
        label('+24 EXP',p.x,p.y-118-25*ease((t-.53)/.54),'#9fffe1',29);c.restore();
      }
      for(let i=0;i<2;i++)drawItem(i,t,p);
      ascend(true);
    }
    const msg=!running?'กดเริ่มล่าเพื่อดูภาพพร้อมเสียง':!death?'Warrior กำลังล่าสไลม์':done===2?'เก็บครบแล้ว · EXP +24 · วุ้นสไลม์ ×1 · จี้สุริยัน ×1':collecting?'กำลังเก็บไอเทม':t<1.1?'สไลม์แตกตัวและปล่อยรางวัล':hold.checked?'กดเก็บไอเทมเมื่อพร้อม':'ดูแสงของทั้งสองชิ้นก่อน Warrior วิ่งไปเก็บ';
    const hud=leveling?levelDisplay(t):{xp:Math.round(36+24*progress),max:100};
    const summary=leveling&&hud.level===2?'เลเวล 2 · EXP '+hud.xp+' / 120 · '+msg:msg;
    if(status.textContent!==summary)status.textContent=summary;
    c.save();c.resetTransform();
    panel(32,30,278,81);label(leveling?'Lv. '+hud.level:'Warrior',97,65,'#ffedbc',24);label('EXP  '+hud.xp+' / '+hud.max,223,65,'#cefff0',19);
    for(const [width,col] of [[238,'#091a25'],[238*(leveling?hud.xp/hud.max:.36+.24*progress),'#65e6b4']]){
      c.fillStyle=col;c.beginPath();c.roundRect(52,80,width,11,6);c.fill();
    }
    if(t>=2.18)label('+24 EXP',103,146,'#9fffe1',24);
    for(let i=0;i<done;i++){
      const y=32+i*68;panel(987,y,258,58);icon(i,1020,y+29,.94);
      label(names[i]+'   ×1',1140,y+37,i?'#ffe49a':'#ffffff',21);
    }
    c.restore();
  }
  return {init,control,paint,behind:()=>ascend(false),burst:e=>{death=e}};
}
