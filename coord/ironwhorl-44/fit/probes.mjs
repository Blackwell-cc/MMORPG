// Browser-side, static QA only. Never save a probe canvas as artwork.
export function markNeck(paint) {
  return (c,tone,opening,...args)=>{
    paint(c,tone,opening,...args);
    if (!globalThis.probeThroat) return;
    c.save();c.fillStyle="#00ff40";c.fill(new Path2D(opening));c.restore();
  };
}

export async function visibleThroat(render,rect) {
  const prev=globalThis.probeThroat;
  globalThis.probeThroat=true;
  try {
    const probe=await render();
    const pixels=probe.getContext("2d").getImageData(...rect).data;
    let exposed=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i]<8 && pixels[i+1]>247 && Math.abs(pixels[i+2]-64)<8 && pixels[i+3]>247)exposed++;
    }
    return exposed;
  } finally {
    globalThis.probeThroat=prev;
  }
}

// Restrict the comparison to the eyes that must remain uncovered.
export function changedPixels(before,after,rect) {
  const [a,b]=[before,after].map(im=>im.getContext("2d").getImageData(...rect).data);
  let n=0;
  for(let i=0;i<a.length;i+=4){
    if(Math.max(...[0,1,2,3].map(k=>Math.abs(a[i+k]-b[i+k])))>4)n++;
  }
  return n;
}
