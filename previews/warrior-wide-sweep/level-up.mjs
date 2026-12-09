// Display fixture only. The game supplies the confirmed before/after states.
export const LEVEL_AT=1.64;
export function levelDisplay(t){
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  if(t<LEVEL_AT)return {level:1,xp:88+Math.round(12*ease((t-.53)/.81)),max:100};
  return {level:2,xp:Math.round(12*ease((t-LEVEL_AT)/.56)),max:120};
}

export function paintAscension(c,p,t,front,calm,{glow,star,poly,label}){
  const u=t-LEVEL_AT;
  if(u<0||u>1.78)return;
  const cut=x=>Math.min(1,Math.max(0,x)),rise=1-(1-cut(u/.32))**3;
  c.save();c.translate(p.x,p.y);c.globalAlpha*=cut(u/.075)*cut((1.78-u)/.46);
  if(!front){
    c.globalAlpha*=calm?.34:1;
    glow(0,-52,101,155,'#2cffe2',.56);
    glow(0,0,96,29,'#70ffe5',.91);
    glow(0,-7,62,22,'#fff6a1',.95);
    const beam=c.createLinearGradient(0,0,0,-156*rise);
    beam.addColorStop(0,'#fffcd4');beam.addColorStop(.36,'#6effec82');beam.addColorStop(1,'#61fff200');
    c.save();c.filter='blur(8px)'; poly([[-39,0],[-48,-166],[48,-166],[39,0]],beam); c.restore();
    for(let j=0;j<13&&!calm;j++){
      const x=42*Math.sin(j*13.2),h=(75+62*Math.cos(j*8.2+u*3))*rise;
      poly([[x-2,0],[x+1,-h],[x+2,0]],beam);
    }
    for(let j=0;j<3;j++){
      const r=(j===2?54:63+j*6)*(.55+.45*rise);
      c.beginPath();c.ellipse(0,0,r,r*.28,0,0,Math.PI*2);
      c.strokeStyle=['#ffec90','#bcfff1','#ffffed'][j];c.lineWidth=j===1?.9:2;c.stroke();
    }
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6+(calm?0:u*.7);
      star(66*Math.cos(a),18.5*Math.sin(a),j%3?2:5,'#ffffc5');
    }
  }else{
    for(let j=0;j<(calm?6:31);j++){
      const f=(j*.618+u*(.44+.07*(j%5)))%1;
      const x=(j%2?1:-1)*(30+32*Math.abs(Math.sin(j*7.2))+f*12),y=-f*132;
      const color=j%3?'#eefffa':'#ffdf67';
      glow(x,y,8,9,color,.52);star(x,y,(2+j%4)*Math.sin(Math.PI*f),color);
    }
    const y=-151+(calm?0:19*(1-rise));
    c.translate(0,y);
    const s=calm?1:.71+.29*rise+.07*Math.sin(Math.PI*cut(u/.38));
    c.scale(s,s);c.lineJoin='round';
    glow(0,-6,153,52,'#103444',.72);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      for(let j=0;j<3;j++){
        const x=94-j*5,dy=-15+j*9;
        poly([[x,dy],[x+18,dy-3],[x+42-j*6,dy-16+j*4],[x+20-j*4,dy+5],[x,dy+6]],j?'#ffce60':'#fff3a4','#503445',1.8);
      }
      star(144,-24,5,'#fffeda');c.restore();
    }
    const title=c.createLinearGradient(0,-23,0,6);
    title.addColorStop(0,'#ffffee');title.addColorStop(.49,'#fff1a0');title.addColorStop(.54,'#ffce52');title.addColorStop(1,'#ffab42');
    label('LEVEL UP!',0,3,title,31);
    label('Lv. 2',0,29,'#a8ffea',21);
    star(0,-36,7,'#fff1a2');star(-14,-32,2.6,'#fffde8');star(14,-32,2.6,'#fffde8');
  }
  c.restore();
}
