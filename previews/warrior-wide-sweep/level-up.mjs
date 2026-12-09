// Visual fixture only. Production uses the server-confirmed before/after states.
const cut=x=>Math.min(1,Math.max(0,x));
const out=x=>1-(1-cut(x))**3;
const smoothSky=x=>cut(x)**2*(3-2*cut(x));
export const LEVEL_AT=.29, SKY_START=LEVEL_AT-.14;
export function levelDisplay(t){
  if(t<LEVEL_AT)return {level:1,xp:88+Math.round(12*out(t/.22)),max:100};
  return {level:2,xp:Math.round(12*out((t-LEVEL_AT)/.24)),max:120};
}

// Draw behind the sprite so the bright core never hides the face or equipment.
function skylight(c,u,calm,glow,star,poly){
  const fall=cut((u+LEVEL_AT-SKY_START)/(LEVEL_AT-SKY_START));
  const end=-315*(1-fall**1.45),spread=out(u/.105);
  const width=27+36*spread;
  c.save();
  c.globalAlpha*=smoothSky(fall*5)*(1-smoothSky((u-.065)/.41))*(calm?.27:1);
  const light=c.createLinearGradient(-width,0,width,0);
  for(const [at,color] of [[0,'#ffe69a00'],[.22,'#ffe69a45'],[.4,'#fff3aec4'],[.48,'#fffef0'],[.52,'#ffffff'],[.6,'#fff3aec4'],[.78,'#ffe69a45'],[1,'#ffe69a00']])light.addColorStop(at,color);
  c.fillStyle=light;c.fillRect(-width,-430,width*2,430+end);
  if(!calm){
    for(let j=0;j<12;j++){
      const x=(j%2?1:-1)*width*(.18+(j%7)*.104);
      const y=end-((j*67+fall*160+Math.max(0,u)*500)%245);
      poly([[x-1.3,y-113],[x+1.4,y-92],[x,y]],j%3?'#fff6bae0':'#ffffff');
    }
    glow(0,end,61,42,'#fff6a2');glow(0,end,90,5,'#fffde3');
    if(u<0)star(0,end,17,'#ffffff');
  }
  c.restore();
}

export function paintAscension(c,p,t,front,calm,{glow,star,poly,label}){
  const u=t-LEVEL_AT;
  if(t<SKY_START||u>=1.02)return;
  const rise=out(u/.15),fade=1-smoothSky((u-.52)/.5);
  c.save();c.translate(p.x,p.y);
  if(!front)skylight(c,u,calm,glow,star,poly);
  if(u<0){c.restore();return}
  c.globalAlpha*=fade;
  if(!front){
    c.globalAlpha*=calm?.48:1;
    const size=.66+.34*rise;
    glow(0,-42,96,112,'#fff1a0',.72*(1-smoothSky(u/.49)));
    glow(0,0,96*size,29*size,'#70ffe5',.91);
    glow(0,-7,62*size,22*size,'#fff6a1',.95);
    for(let j=0;j<3;j++){
      const r=[63,69,54][j]*size;
      c.beginPath();c.ellipse(0,0,r,r*.28,0,0,Math.PI*2);
      c.strokeStyle=['#ffec90','#bcfff1','#ffffed'][j];c.lineWidth=j===1?.9:2;c.stroke();
    }
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6+(calm?0:u*.7);
      star(66*size*Math.cos(a),18.5*size*Math.sin(a),j%3?2:5,'#ffffc5');
    }
    if(!calm){
      const wave=out(u/.36),r=41+67*wave;
      c.globalAlpha*=1-wave;c.strokeStyle='#fff9b8';c.lineWidth=3;
      c.beginPath();c.ellipse(0,0,r,r*.28,0,0,Math.PI*2);c.stroke();
    }
  }else{
    if(!calm){
      const flash=1-smoothSky(u/.17);
      glow(0,-5,129,6,'#fffde2',flash);glow(0,-10,57,30,'#fff9c7',flash*.82);
    }
    for(let j=0;j<(calm?5:24);j++){
      const f=cut(u/(.48+.075*(j%7))),d=out(f);
      const x=(j%2?1:-1)*(24+d*(18+j*37%52));
      const y=-5-d*(30+j*47%92)+51*f*f;
      const r=(2+j%4)*(1-f)*(.65+.35*Math.cos(j+u*17));
      glow(x,y,r*3,r*3,'#ffda68',.62);star(x,y,r,j%3?'#fffedf':'#ffdf67');
    }
    // Compact lettering pops on contact, then settles above the head.
    c.translate(0,-120+(calm?0:10*(1-rise)));
    const s=calm?1:1-.17*(1-rise)+.09*Math.sin(Math.PI*cut(u/.18));
    c.scale(s,s);
    const title=c.createLinearGradient(0,-20,0,2);
    title.addColorStop(0,'#fffef1');title.addColorStop(.53,'#fff2a3');title.addColorStop(1,'#ffbf48');
    label('LEVEL UP!',0,0,title,25);
    star(-78,-10,5,'#fff4ad');star(78,-10,5,'#fff4ad');
  }
  c.restore();
}
