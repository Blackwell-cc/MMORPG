type View = {x:number;y:number;width:number;height:number};
const TAU=Math.PI*2;
const frac=(v:number)=>v-Math.floor(v);
const seed=(x:number,y:number,i:number)=>frac(Math.sin(x*37.719+y*79.147+i*17.17)*43758.5453);

/** Cosmetic wind-driven snow, anchored to the world so scrolling never resets particles. */
export function winterSnow(c:CanvasRenderingContext2D, view:View, time:number, calm=false,intensity=1){
  if(calm)return;
  const cell=190, left=Math.floor((view.x-100)/cell), top=Math.floor((view.y-80)/cell);
  const right=Math.ceil((view.x+view.width+100)/cell), bottom=Math.ceil((view.y+view.height+80)/cell);
  c.save();c.lineCap='round';
  for(let gy=top;gy<=bottom;gy++)for(let gx=left;gx<=right;gx++){
    for(let i=0;i<2;i++){
      const r=seed(gx,gy,i), speed=.34+r*.28;
      const x=gx*cell+frac(seed(gx,gy,i+3)+time*speed)*cell;
      const y=gy*cell+frac(seed(gx,gy,i+5)-time*speed*.41)*cell;
      const pulse=.5+.5*Math.sin(time*1.3+r*TAU),length=8+16*r;
      c.globalAlpha=Math.min(.72,(.17+.22*pulse)*intensity*(intensity>1?1:y<1800?1:.72));c.strokeStyle='#e1f4ff';c.lineWidth=1+r*1.5;
      c.beginPath();c.moveTo(x,y);c.lineTo(x-length,y+length*.4);c.stroke();
    }
  }
  c.restore();
}

/** The two conduits carry a visual pulse. No hazard or player damage is tied to the arc. */
export function winterLightning(c:CanvasRenderingContext2D,view:View,time:number){
  const x1=5390,y1=1080,x2=6154,y2=1080;
  if(view.x+view.width<x1-100||view.x>x2+100||view.y+view.height<y1-190||view.y>y1+100)return;
  c.save();c.lineJoin='round';c.lineCap='round';
  c.beginPath();c.moveTo(x1,y1);
  for(let i=1;i<14;i++){
    const f=i/14,x=x1+(x2-x1)*f;
    const y=y1-125*Math.sin(f*Math.PI)+Math.sin(i*2.7+time*9)*36*Math.sin(f*Math.PI);
    c.lineTo(x,y);
  }
  c.lineTo(x2,y2);
  c.strokeStyle='rgba(255,184,82,.19)';c.lineWidth=22;c.stroke();
  c.strokeStyle='rgba(255,210,126,.52)';c.lineWidth=9;c.stroke();
  c.strokeStyle='#fff0b9';c.lineWidth=2.6;c.stroke();c.restore();
}
