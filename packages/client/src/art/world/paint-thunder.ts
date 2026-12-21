// Purely visual. Local coordinates relative to the sprite foot, in design units.
type Ctx = CanvasRenderingContext2D;
const motion = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;

export function shardLift(x:number, t:number, calm:boolean) {
  return calm ? 0 : 18*Math.sin(t*1.9+x*.021)+4*Math.sin(t*3.1+x*.05);
}

function arc(c:Ctx,x:number,y:number,u:number,v:number,t:number,strength:number) {
  const n=Math.max(4,Math.ceil(Math.hypot(u-x,v-y)/6));
  const phase=Math.floor(t*8)*17+x+v;
  c.beginPath();
  c.moveTo(x,y);
  for(let i=1;i<n;i++){
    const f=i/n, spread=Math.min(6,n*.68)*Math.sin(Math.PI*f);
    c.lineTo(x+(u-x)*f+spread*Math.sin(phase+i*32),y+(v-y)*f+spread*Math.sin(phase+i*9));
  }
  c.lineTo(u,v);
  const alpha=c.globalAlpha;
  c.globalAlpha=alpha*strength;
  c.strokeStyle="#ff780044";c.lineWidth=4;c.stroke();
  c.strokeStyle="#ffbd2e";c.lineWidth=1.45;c.stroke();
  c.strokeStyle="#fffbd2";c.lineWidth=.58;c.stroke();
  c.globalAlpha=alpha;
}

export function paintCharge(c:Ctx,id:string,x:number,h:number,seconds:number) {
  const t=motion?.matches ? 0 : seconds;
  const pulse=.34+.66*Math.pow(.5+.5*Math.sin(t*3.2+x),3);
  c.save();
  c.scale(7136/1672,4014/941);
  c.lineJoin="round";
  if(id==="rod-80" && x<800){
    arc(c,-1,-66,73,-66,t,.7+.3*pulse);
    arc(c,13,-66,32,-81,t,pulse);
  }else if(id==="orb-112"){
    for(const side of [-1,1]){
      arc(c,side*18,-68,side*39,-76,t,.85);
      arc(c,side*14,-78,side*15,-97,t,pulse);
      arc(c,side*13,3,side*68,21,t*.28,.56);
    }
  }else if(id==="wall-156"){
    arc(c,-78,-122,76,-76,t,pulse);
  }else if(id==="tree-160"){
    arc(c,-9,-95,8,-175,t,pulse);
    arc(c,-18,-144,30,-129,t,.72);
    for(let i=0;i<7;i++){
      const a=i*.89;
      arc(c,-8,0,Math.cos(a)*96,Math.sin(a)*43,t*.18,.48*pulse+.38);
    }
  }else if(id.startsWith("crystal-")){
    const k=h*941/4014;
    arc(c,-k*.3,-k*.36,k*.2,-k*.71,t,pulse);
  }
  c.restore();
}

export function floatShard(c:Ctx,x:number,t:number) {
  c.translate(0,shardLift(x,t,motion?.matches??false));
}
