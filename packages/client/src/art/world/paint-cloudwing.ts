type View = { x:number; y:number; width:number; height:number };
const fract = (n:number) => n-Math.floor(n);
const seed = (x:number,y:number,i:number) => fract(Math.sin(x*37.719+y*79.147+i*17.17)*43758.5453);

/** Ground-level mountain gusts and local cloud banks. Purely cosmetic in world coordinates. */
export function cloudwingWeather(c: CanvasRenderingContext2D, v: View, time: number, calm=false) {
  c.save();
  // Distant cloud banks move beside the high ridges, leaving the combat area readable.
  const banks: readonly [number,number,number][] = [[2700,1150,620],[4750,2200,430],[7150,900,570],[9600,1500,610],[11080,3750,520]];
  for (const [x,y,r] of banks) {
    if (x+2*r<v.x||x-2*r>v.x+v.width||y+r<v.y||y-r>v.y+v.height) continue;
    for(let i=0;i<3;i++){
      const phase=fract(i*.37+time*.035),cx=x+(phase-.5)*r*1.45,cy=y+Math.sin(i*2.3+time*.13)*r*.19;
      c.save();c.translate(cx,cy);c.scale(1,.30);
      c.globalAlpha=.55+.45*Math.sin(Math.PI*phase);
      const mist=c.createRadialGradient(0,0,0,0,0,r);
      mist.addColorStop(0,'rgba(213,228,240,.18)');mist.addColorStop(.54,'rgba(221,232,242,.08)');mist.addColorStop(1,'rgba(213,228,240,0)');
      c.fillStyle=mist;c.fillRect(-r,-r,r*2,r*2);c.restore();
    }
  }
  if(!calm){
    // Each cell generates two drifting streaks. Their phase survives camera movement.
    const step=345;
    c.lineCap='round';
    for(let row=Math.floor((v.y-100)/step);row<=Math.ceil((v.y+v.height+100)/step);row++)for(let col=Math.floor((v.x-130)/step);col<=Math.ceil((v.x+v.width+130)/step);col++)for(let i=0;i<2;i++){
      const r=seed(col,row,i),phase=fract(seed(col,row,i+4)+time*(.16+r*.08));
      const x=col*step+phase*step,y=row*step+seed(col,row,i+6)*step+18*Math.sin(time*1.7+r*7),length=26+r*49;
      c.globalAlpha=(.12+.28*r)*Math.sin(Math.PI*phase)**2;
      c.strokeStyle=x>8500?'#e5f2f9':'#fbf2d7';c.lineWidth=1.7+r*1.6;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-length*.48,y+length*.21,x-length,y+length*.31);c.stroke();
    }
  }
  c.restore();
}
