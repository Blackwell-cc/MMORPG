/** Ice sparkle on fixed glacial props, entirely cosmetic. */
export function glacierGlint(c:CanvasRenderingContext2D,file:string,w:number,h:number,ax:number,ay:number,t:number){
  if(file!=='props/crown.webp'&&file!=='props/frozen-falls.webp'&&file!=='props/ice-slab.webp')return;
  const count=file==='props/crown.webp'?7:4;
  c.save();c.translate(-ax,-ay);c.globalCompositeOperation='lighter';
  for(let i=0;i<count;i++){
    const a=Math.pow(Math.max(0,Math.sin(t*1.2+i*2.33)),11);if(a<.05)continue;
    const x=w*(.23+(i*.197)%.58),y=h*(.28+(i*.263)%.48),r=3+8*a;
    c.save();c.globalAlpha*=a*.70;c.strokeStyle='#e5f8ff';c.lineWidth=1.8;c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);c.stroke();c.restore();
  }
  c.restore();
}
