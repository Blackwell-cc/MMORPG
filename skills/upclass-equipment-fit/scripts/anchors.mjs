// V99g. Call in chest space, after the coat and before the head.
// The top follows the neck joint. The opening follows the unscaled chest.
export function fittedNeck(c, r, insetNeck, tone, {fabric, trim, depth=0}) {
  const a=r.chest.a*Math.PI/180, tilt=(r.neck.a-r.chest.a)*Math.PI/180;
  const dx=r.neck.x-r.chest.x, dy=r.neck.y-r.chest.y;
  const x=dx*Math.cos(a)+dy*Math.sin(a), y=dy*Math.cos(a)-dx*Math.sin(a);
  const edge=u=>[x+u*Math.cos(tilt)+12*Math.sin(tilt),y+u*Math.sin(tilt)-12*Math.cos(tilt)].join(" ");
  c.save();
  c.translate(0,depth);
  insetNeck(c,tone,`M${edge(-23)} L${edge(17)} L18 -105 Q10 -97 6 -94 Q-6 -100 -22 -106Z`,-22,18,-118,2.4);
  c.lineJoin="round";
  const rim=new Path2D("M-29 -114 Q-13 -104 5 -98 L8 -89 L-18 -99 Z M8 -89 L10 -98 L25 -110 L22 -99Z");
  c.fillStyle=fabric;c.fill(rim);
  c.strokeStyle="#311a1b";c.lineWidth=2.4;c.stroke(rim);
  c.strokeStyle=trim;c.lineWidth=2.2;
  c.stroke(new Path2D("M-25 -110 Q-10 -102 3 -97 L6 -92 M10 -93 L12 -97 L22 -105"));
  c.restore();
}

// Split on the straight bare shaft. Keep the head and pommel isotropic.
// Coordinates below are local to the grip, +Y toward the floor.
export function staffMount(image,{angle,origin,scale,split,top,bottom,colors,jewel},at) {
  const a=angle*Math.PI/180;
  const coord=([x,y])=>[(x-origin[0])*Math.cos(a)-(y-origin[1])*Math.sin(a),
    (x-origin[0])*Math.sin(a)+(y-origin[1])*Math.cos(a)].map(n=>n*scale);
  const [fx,fy]=coord(jewel);
  return {
    focus(r){return at(r.right.hand,fx,(fy+top)*(r.projection??1))},
    staff(c){
      const stamp=(y,lo,hi)=>{
        c.save();
        c.beginPath();c.rect(-image.width,lo,2*image.width,hi-lo);c.clip();
        c.translate(0,y);c.scale(scale,scale);c.rotate(a);
        c.drawImage(image,-origin[0],-origin[1]);c.restore();
      };
      c.save();
      const start=top+split,end=bottom+split;
      const paint=c.createLinearGradient(-6,0,6,0);
      colors.forEach((v,i)=>paint.addColorStop(i/(colors.length-1),v));
      c.fillStyle="#2b1624";c.fillRect(-7,start-2,14,end-start+4);
      c.fillStyle=paint;c.fillRect(-5,start,10,end-start);
      stamp(top,start-image.height,start+1);
      stamp(bottom,end-1,end+image.height);
      for(const y of [start,end]){
        const band=new Path2D("M-9 -3 Q0 -6 9 -3 L9 3 Q0 1 -9 3Z");
        c.save();c.translate(0,y);c.lineWidth=2;c.strokeStyle="#542614";
        c.fillStyle="#ed9e1b";c.fill(band);c.stroke(band);
        c.fillStyle="#ffef95";c.fillRect(-5,-3,6,3);c.restore();
      }
      c.restore();
    }
  };
}
