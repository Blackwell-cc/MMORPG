import type { RigState } from "./youngleaf-look.ts";

/** The contact cell is selected at the server clock's damage boundary (u=.55). */
export function plumMotionFrame(pose: RigState, u: number, moving: boolean, now: number): number {
  if (pose === "windup") return 3;
  if (pose === "attack") return u < .55 ? 3 : 4;
  if (pose === "recover") return u < .5 ? 3 : 0;
  if (pose === "move" || moving) return 1 + Math.floor(now * 7) % 2;
  return 0;
}

/** Small, local attack accents. Damage and the area telegraph are still server-owned. */
export function paintPlumContact(ctx:CanvasRenderingContext2D,key:string,x:number,y:number,angle:number,height:number,u:number) {
  if(u<.55||u>1)return;
  const progress=(u-.55)/.45;
  const strength=1-progress;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.globalAlpha*=strength*.78;
  ctx.lineCap="round";
  ctx.lineWidth=2+strength*2;
  if(key==="pr-stump"){
    ctx.strokeStyle="#d6b47e";
    ctx.scale(1,.6);
    ctx.beginPath();
    ctx.ellipse(0,0,height*(.42+.52*progress),height*(.42+.52*progress),0,0,Math.PI*2);
    ctx.stroke();
  }else if(key==="pr-moth"||key==="pr-snail"){
    ctx.strokeStyle=key==="pr-moth"?"#f5d1e5":"#75e2e6";
    ctx.translate(height*(.32+progress*1.5),-height*.36);
    for(const shift of [-1,0,1]){
      ctx.beginPath();
      ctx.ellipse(shift*7,0,12+progress*8,height*.27,0,-Math.PI*.48,Math.PI*.48);
      ctx.stroke();
    }
  }else{
    ctx.strokeStyle=key==="pr-seed"?"#ecd3a1":key==="pr-marten"?"#f5bf84":"#db9d83";
    ctx.translate(height*.36,-height*.25);
    for(const shift of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(-height*.13,shift*height*.14);
      ctx.quadraticCurveTo(height*.23,shift*height*.19,height*(.26+progress*.24),shift*height*.03);
      ctx.stroke();
    }
  }
  ctx.restore();
}
