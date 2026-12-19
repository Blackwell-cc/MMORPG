type View = { x:number; y:number; width:number; height:number };
// Small clusters of seeds drift east beneath feet and gate markers.
// World-space cells keep each gust in place while the camera moves.
export function paintWind(ctx: CanvasRenderingContext2D, v: View, time: number) {
  ctx.save();
  for (let col=Math.floor(v.x/720)-1; col<=(v.x+v.width)/720; col++) {
    for (let row=Math.floor(v.y/450)-1; row<=(v.y+v.height)/450; row++) {
      const seed=col*23+row*37+col*row;
      const t=time*(.11+.025*Math.sin(seed))+seed*.618;
      const phase=t-Math.floor(t);
      const x=col*720+phase*770, y=row*450+210+157*Math.sin(seed);
      const fade=.58*Math.sin(Math.PI*phase)**2;
      for (let i=0;i<5;i++) {
        const angle=time*2+seed+i;
        ctx.globalAlpha=fade*(.76+.24*Math.cos(angle));
        ctx.fillStyle=i%2?"#ffdb80":"#fff4cb";
        ctx.beginPath();
        ctx.ellipse(x+i*36,y+67*Math.cos(seed+i*4)+23*Math.sin(angle),5+i%3,1.65,.64*Math.cos(angle),0,2*Math.PI);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}
