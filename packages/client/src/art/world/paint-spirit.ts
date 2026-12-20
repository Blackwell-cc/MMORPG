type Context = CanvasRenderingContext2D;
type View = {x:number;y:number;width:number;height:number};
const lamps = [[.04,.66],[.226,.49],[.282,.416],[.353,.37],[.416,.318],[.478,.256],[.529,.18],[.637,.228],[.74,.35],[.992,.455]] as const;

export function spiritPosition(seed:number,t:number){
  const a=t*.68+seed*2.4;
  return {x:Math.sin(a)*132+Math.cos(a*.47)*28,y:Math.sin(2*a)*28+Math.cos(a*.81)*17-60};
}

function bloom(c:Context,x:number,y:number,r:number,colour:string){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,colour);g.addColorStop(1,"transparent");
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}

// A wind wave travels down each loose, torn sail hem. The mast and hull stay rigid.
export function hem(u:number,t:number,phase:number){
  const wind=t*2.3-u*4.7+phase;
  return {x:u*(.11*Math.sin(wind)+.12*Math.sin(.71*t)-.24),y:u*(.89+.06*Math.cos(wind))};
}
function sail(c:Context,x:number,y:number,len:number,t:number,phase:number){
  c.beginPath();c.moveTo(x,y);
  for(const side of [1,-1])for(let i=0;i<=15;i++){
    const u=side===1?i/15:1-i/15,p=hem(u,t,phase);
    c.lineTo(x+len*(p.x+side*.063*(1-u)),y+len*p.y);
  }
  c.fillStyle="#c3d1b1ea";c.fill();c.lineWidth=1.5;c.strokeStyle="#f4ebc8aa";c.stroke();
}
export function paintSpirit(c:Context,file:string,seed:number,w:number,h:number,ax:number,ay:number,t:number){
  if(file==="props/ship.webp"){
    c.save();c.translate(-ax,-ay);
    for(const [x,y,len] of [[.567,.514,.104],[.613,.524,.076],[.685,.534,.092],[.451,.54,.086],[.723,.493,.098]] as const){
      sail(c,x*w,y*h,len*h,t,x*18);
    }
    c.globalCompositeOperation="lighter";
    for(const [x,y] of lamps)bloom(c,x*w,y*h,w*(.046+.009*Math.sin(t*1.7+x*8)),"#17ffcd55");
    c.restore();
  }else if(file==="props/stone.webp"||file==="props/silk.webp"){
    c.save();c.globalCompositeOperation="lighter";
    for(let i=0;i<2;i++){
      const phase=seed*.011+i*1.6,p=spiritPosition(phase,t);
      const x=p.x+(i?105:-105),y=p.y-h*.31;
      c.save();c.translate(x,y);c.scale(1,.48);
      bloom(c,0,80,138,"#37ebc649");c.restore();
      bloom(c,x,y,55,"#27ffdaac");
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x-31,y-7,x+11,y-27,x+8*Math.sin(t*2+phase),y-48);
      c.bezierCurveTo(x+4,y-22,x+23,y-10,x,y);
      c.fillStyle="#60fce1";c.fill();
      c.beginPath();c.arc(x,y-10,6,0,Math.PI*2);c.fillStyle="#e7fffd";c.fill();
    }
    c.restore();
  }
}

const mist=[[450,2980],[1560,3410],[2320,3580],[3440,2450],[5120,2250],[6490,3190],[6690,580],[1100,780]] as const;
export function drift(c:Context,v:View,t:number){
  for(const [cx,cy] of mist){
    if(cx<v.x-1050||cx>v.x+v.width+1050||cy<v.y-280||cy>v.y+v.height+280)continue;
    for(let i=0;i<6;i++){
      const a=i*1.4+cx+t*.25;
      c.save();c.translate(cx+(i-2.5)*145+150*Math.sin(a),cy+72*Math.cos(a));
      c.scale(1,.24);bloom(c,0,0,495,"#aadde921");c.restore();
    }
  }
}
