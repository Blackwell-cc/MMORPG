import { lake } from "./moon-water.generated.ts";

type Walker = {id:string; wx:number; wy:number; life:{kind:string}};
type View = {x:number; y:number; width:number; height:number};
type Wave = {x:number; y:number; start:number};
const lifespan = .82;

// Sample actual world positions, so moving the camera or standing still never makes a wake.
export class Footsteps {
  private last = new Map<string,{x:number; y:number; distance:number}>();
  private waves: Wave[] = [];

  clear() {
    this.last.clear();
    this.waves.length = 0;
  }

  update(players: Iterable<Walker>, now:number, wet:(x:number,y:number)=>boolean) {
    this.waves = this.waves.filter(w=>now-w.start < lifespan);
    const seen = new Set<string>();
    for (const {id,wx:x,wy:y,life} of players) {
      if (life.kind !== "alive") continue;
      seen.add(id);
      const p = this.last.get(id);
      const step = p ? Math.hypot(x-p.x,y-p.y) : 0;
      let distance = p && step < 200 ? p.distance + step : 0;
      if (distance >= 40) {
        if (wet(x,y)) this.waves.push({x,y,start:now});
        distance %= 40;
      }
      this.last.set(id,{x,y,distance});
    }
    for (const id of this.last.keys()) if (!seen.has(id)) this.last.delete(id);
    if (this.waves.length > 64) this.waves.splice(0,this.waves.length-64);
    return this.waves;
  }
}

function waterMask() {
  const shape = new Path2D(lake.shore);
  for (const [x,y,rx,ry] of lake.pools) {
    shape.moveTo(x+rx,y);
    shape.ellipse(x,y,rx,ry,0,0,2*Math.PI);
    shape.closePath();
  }
  const path = new Path2D();
  path.addPath(shape,new DOMMatrix().scale(lake.width/1672,lake.height/941));
  return path;
}

export class MoonRipples extends Footsteps {
  private path?: Path2D;

  paint(ctx: CanvasRenderingContext2D, view: View, now:number, players: Iterable<Walker>, calm:boolean) {
    if (calm) { this.clear(); return; }
    const path = this.path ??= waterMask();
    ctx.save();
    ctx.resetTransform();
    const waves = this.update(players,now,(x,y)=>
      x>=view.x-100 && x<=view.x+view.width+100 && y>=view.y-100 && y<=view.y+view.height+100 &&
      ctx.isPointInPath(path,x,y));
    ctx.restore();
    if (!waves.length) return;

    ctx.save();
    ctx.clip(path);
    for (const {x,y,start} of waves) {
      const t = (now-start)/lifespan;
      const radius = 12+71*t*(1.65-.65*t);
      ctx.globalAlpha = .9*(1-t)**1.35;
      ctx.lineWidth = 3.5-2*t;
      ctx.strokeStyle = "#a4faff";
      ctx.beginPath();
      ctx.ellipse(x,y,radius,radius*.44,0,0,2*Math.PI);
      ctx.stroke();
      ctx.strokeStyle = "#f2fcff";
      for (const a of [.27,3.38]) {
        ctx.beginPath();
        ctx.ellipse(x,y,radius*.73,radius*.32,0,a,a+1.87);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
