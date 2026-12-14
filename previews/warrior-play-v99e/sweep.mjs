// The footprint is a world-space sector, not a perspective ellipse.
// All visible energy is clipped to the same fan used for the hit test.
export const durationS=.405;
export function paintSweep(ctx,t,{x,y,angle,spread,radius},calm){
  if(t>=durationS)return;
  const pre=t<0,k=Math.min(1,Math.max(0,t/durationS));
  const u=pre?0:1-(1-k)**3,fade=pre ? .42:1-k*k;
  const h=spread/2;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,radius,-h,h);ctx.closePath();ctx.clip();
  ctx.globalAlpha*=fade;
  const g=ctx.createRadialGradient(0,0,0,0,0,radius);
  g.addColorStop(0,'#fbad2914');g.addColorStop(.56,'#ffa12722');
  g.addColorStop(.9,pre?'#ffdb696b':'#ffb12999');g.addColorStop(1,'#ffe185c4');
  ctx.fillStyle=g;ctx.fill();
  ctx.strokeStyle='#ffe8a4';ctx.lineWidth=pre?3:5;ctx.stroke();
  if(!pre){
    const band=(r,from,to,w,color)=>{
      ctx.beginPath();ctx.arc(0,0,r,from,to);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
    };
    ctx.globalCompositeOperation='lighter';
    const end=h*(.35+.65*Math.min(1,u*2.7));
    for(const [d,w,col] of [[17,30,'#ec641c60'],[14,12,'#ff9d50b5'],[9,4,'#fff1af']]){
      band(radius-d,-h+u*.7,end,w*(1-.72*k),col);
    }
    if(!calm){
      for(let j=1;j<=24;j++){
        const a=(j*1.618%1-.5)*spread,r=radius*(.48+.4*(j%7)/7+.29*u);
        band(r,a,a+.012+.05*(1-u),1.8+j%3,'#ffdd81');
      }
      band(radius*(.52+.46*u),-h,h,6*(1-u),'#ffd5779c');
    }
  }
  ctx.restore();
}
