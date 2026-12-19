import type { ActionEvent, MageBoltEvent } from "@upclass/shared";
import { ARCHER_BASIC, ARCHER_VOLLEY, VOLLEY, ARCHER_SCALE as scale, ARCHER_SPEED, SHAFT } from "@upclass/shared/data/archer.ts";
import { AIM_HEIGHT } from "@upclass/shared/data/mage.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { WarriorView } from "./warrior.ts";
import type { SlimeView } from "./slime.ts";
import type { WorldImages } from "./assets.ts";
import { outfitLayers } from "./outfit-layers.ts";
import { UNIT } from "./units.ts";

import archer from "../../../../../previews/archer-stills-v1/a.png?url";
import hunter from "../../../../../previews/archer-a-rig/hunter.png?url";
import mantles from "../../../../../previews/archer-a-rig/mantles.png?url";
import idle from "../../../playtest/archer.png?url";

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };
type Mark = Point & { at: number; angle: number };
type Body = { prev?: Point; walked: number; cast?: { target: string; start: number; angle?: number; id: string; volley: boolean } };
type Shot = MageBoltEvent & { origin: Point; d: number; angle: number; last: number; started: number };
// Rooms without an Archer should not pay to load the animation bundle.
type Rig = typeof import("./codex/archer/archer.mjs");
let rig: Rig | undefined;
let loading: Promise<void> | undefined;
function loadRig() {
  loading ??= import("./codex/archer/archer.mjs").then(module => { rig = module; })
    .catch(error => { console.warn("Archer animation unavailable", error); });
}
const zero = { x: 0, y: 0, a: 0 };
// Source rig keys are in the original 800 ms clip. Retiming only the draw
// leaves the walk cycle and the world-space trajectory independent.
const free = 444;
const shotKey = (action: string, hit: number) => `${action}/${hit}`;
function poseAt(ms: number, volley: boolean) {
  const move = volley ? ARCHER_VOLLEY : ARCHER_BASIC;
  const first = move.beats[0]!.atMs;
  if (ms <= first) return free * ms / first;
  const last = move.beats[move.beats.length - 1]!.atMs;
  // Keep the grip extended during the rapid pulses, then settle back to idle.
  if (ms < last) return free + 35 * Math.abs(Math.sin(Math.PI * 2 * (ms - first) / (last - first)));
  return free + (800 - free) * (ms - last) / (move.durationMs - last);
}

function aim(t: SlimeView) {
  return { x: t.wx, y: t.wy - (AIM_HEIGHT[MONSTER_TYPES[t.typeId]?.codexKey ?? ""] ?? 30) };
}

function texture(url: string) {
  const img = new Image();
  img.src = url;
  return img;
}

export function paintArrow(c: Ctx, x: number, y: number, size: number) {
  c.save();
  c.translate(x, y);
  // The HUD may cache its first paint before the full animation bundle arrives.
  c.scale(size/48,size/48);
  c.rotate(-Math.PI/4);
  c.lineJoin = "round";
  c.lineWidth = 2;
  c.strokeStyle = "#302435";
  c.shadowColor = "#99edff";
  c.shadowBlur = size * .09;
  const profile = new Path2D("M23 0 L6 -8 L9 -2 L-10 -2 L-16 -7 H-23 L-18 0 L-23 7 H-16 L-10 2 L9 2 L6 8 Z");
  c.fillStyle = "#faffff";
  c.stroke(profile);
  c.fill(profile);
  c.fillStyle = "#88cdea";
  c.fill(new Path2D("M23 0 H10 L6 8 Z M-18 0 H-10 L-16 7 H-23 Z"));
  c.restore();
}

// The server owns target, release and damage. Interpolate only the visible shaft.
export class ArcherArt {
  private bodies = new Map<string, Body>();
  private shots = new Map<string, Shot>();
  private flashes: Mark[] = [];
  private impacts: Mark[] = [];
  private forks: (Mark & { length: number })[] = [];
  private portraitCache?: { url: string; canvas: HTMLCanvasElement };
  private textures?: { archer: HTMLImageElement; hunter: HTMLImageElement; mantles: HTMLImageElement; tailor?: object };
  private stand?: HTMLImageElement;

  set(id: string, active: boolean) {
    if (!active) {
      if (this.bodies.delete(id)) for (const [k,b] of this.shots) if (b.actorId === id) this.shots.delete(k);
      return;
    }
    if (!this.bodies.has(id)) this.bodies.set(id, { walked: 0 });
    loadRig();
    this.stand ??= texture(idle);
    this.textures ??= { archer: texture(archer), hunter: texture(hunter), mantles: texture(mantles) };
  }
  has(id: string) { return this.bodies.has(id); }
  private kit(base: Record<string,string>, bits: number) {
    const kit = { ...base };
    if (bits & 1) { kit.body="wolf"; kit.wrists="steel"; }
    if (bits & 2) { kit.legs="wolf"; kit.feet="wolf"; }
    if (bits & 4) kit["right-hand"]="wolf";
    if (bits & 8) kit["left-hand"]="wolf";
    return kit;
  }
  drawPortrait(c: Ctx, img: WorldImages, bits: number) {
    const art = this.textures;
    if (!rig || !art?.archer.naturalWidth || !art.hunter.naturalWidth || !art.mantles.naturalWidth) return false;
    const kit = this.kit(rig.defaults.archer, bits);
    art.tailor ??= rig.prepare(art,"forest");
    const images = { ...art, face:img.idle, parts:img.rig, shield:img.wolfShield, outfit03:outfitLayers(img,bits) };
    const pose = rig.skeleton({kit, hero:{x:0,y:0,side:1}, targets:[], moving:false, time:0, gait:"jog", walked:0},0);
    rig.actor(c,images,"archer",kit,194,498,1,1,false,{pose});
    return true;
  }
  portrait() {
    if (!this.portraitCache) {
      const canvas = document.createElement("canvas");
      canvas.width = 388; canvas.height = 524;
      const stand = this.stand ??= texture(idle);
      if (!stand.naturalWidth) return;
      canvas.getContext("2d")!.drawImage(stand,0,0);
      this.portraitCache = { url: idle, canvas };
    }
    return this.portraitCache;
  }
  cancel(id: string) {
    const b = this.bodies.get(id);
    if (b) b.cast = undefined;
  }
  cast(e: ActionEvent, start: number) {
    const b = this.bodies.get(e.actorId);
    if (b && e.targetId) b.cast = { start, target:e.targetId, id:e.actionId, volley:e.moveId === VOLLEY.id };
  }
  launch(e: MageBoltEvent, start: number, monsters: Map<string,SlimeView>) {
    const t = monsters.get(e.targetId);
    if (!t) return;
    const a = aim(t), angle = Math.atan2(a.y-e.y, a.x-e.x);
    const reach = Math.min(SHAFT,Math.hypot(a.x-e.x,a.y-e.y));
    if (!e.arrowIndex) this.flashes.push({ x:e.x,y:e.y,at:start,angle });
    this.shots.set(shotKey(e.actionId, e.arrowIndex ?? 0), { ...e, origin:{x:e.x, y:e.y}, x:e.x+reach*Math.cos(angle), y:e.y+reach*Math.sin(angle),
      d:0, last:start, started:start, angle });
  }
  contact(action: string, now: number, monsters: Map<string,SlimeView>, hitIndex: number) {
    const id = shotKey(action, hitIndex);
    const b = this.shots.get(id);
    if (!b) return;
    const t = monsters.get(b.targetId);
    if (hitIndex === 1 || hitIndex === 2) {
      this.shots.delete(id);
      return;
    }
    const end = t ? aim(t) : {x:b.x,y:b.y};
    if (hitIndex >= ARCHER_VOLLEY.beats.length) {
      // A short afterimage keeps the branching readable even at melee distance.
      const dx = end.x - b.origin.x, dy = end.y - b.origin.y;
      this.forks.push({...b.origin, length:Math.hypot(dx,dy), angle:Math.atan2(dy,dx), at:now});
    }
    this.impacts.push({ ...end, angle:b.angle, at:now });
    this.shots.delete(id);
  }

  draw(c: Ctx, img: WorldImages, p: WarriorView, now: number, calm: boolean, monsters: Map<string,SlimeView>) {
    const b = this.bodies.get(p.id)!, art = this.textures!;
    const alive = p.life.kind === "alive";
    if (b.cast && (!alive || (now-b.cast.start)*1000 >= (b.cast.volley ? ARCHER_VOLLEY : ARCHER_BASIC).durationMs || p.rigBits & 12)) b.cast = undefined;
    const target = b.cast && monsters.get(b.cast.target);
    const side = target && Math.abs(target.wx-p.wx)>3 ? Math.sign(target.wx-p.wx) : p.facing;
    const moving = alive && (p.isSelf ? p.walkIntent : p.moving);
    if (b.prev && moving) {
      const dx = p.wx-b.prev.x;
      b.walked += Math.min(26,Math.hypot(dx,p.wy-b.prev.y)) * (dx*side < -.1 ? -1 : 1);
    }
    b.prev = { x:p.wx, y:p.wy };
    const k = scale/UNIT;
    if (!rig || !art.archer.naturalWidth || !art.hunter.naturalWidth || !art.mantles.naturalWidth) {
      if (this.stand?.naturalWidth) {
        c.save();
        c.translate(p.x,p.y);
        c.scale(side*k,k);
        c.drawImage(this.stand,-192,-498);
        c.restore();
      }
      return;
    }
    const { actor, defaults, player, prepare, skeleton } = rig;
    const kit = this.kit(defaults.archer, p.rigBits);
    c.save(); c.translate(p.x,p.y);
    if (!alive) { c.rotate(-side*1.13); c.globalAlpha *= .68; }
    if (!calm && p.hurt && now-p.hurt.time < .1) c.filter="brightness(1.45)";
    art.tailor ??= prepare(art,"forest");
    const images = { ...art, face:img.idle, parts:img.rig, shield:img.wolfShield, shadow:img.shadow, outfit03:outfitLayers(img,p.rigBits) };
    const ms = b.cast ? poseAt(Math.max(0,(now-b.cast.start)*1000), b.cast.volley) : 0;
    const targets = target && b.cast ? [{id:b.cast.target,x:target.wx,cy:aim(target).y}] : [];
    const pose = skeleton({kit,hero:{...b.prev,side},targets,moving,time:now*1000,gait:"jog",walked:b.walked,cast:b.cast},ms);
    if (b.cast) {
      if (ms>=free) b.cast.angle=pose.elevation;
      player(c,images,{pose,gear:kit,k,side});
    } else actor(c,images,"archer",kit,0,0,k,side,true,{pose});
    c.restore();
  }

  front(c: Ctx, now: number, calm: boolean, monsters: Map<string,SlimeView>) {
    if (!rig || (!this.shots.size && !this.flashes.length && !this.impacts.length && !this.forks.length)) return;
    const { arrow, release, strike, wake } = rig;
    c.save(); c.scale(1/UNIT,1/UNIT);
    const local = (b:Point & {angle:number}) => {
      c.save(); c.translate(b.x,b.y); c.rotate(b.angle); c.scale(scale,scale);
    };
    this.forks = this.forks.filter(f => !calm && now-f.at < .19);
    for (const f of this.forks) {
      const t = (now - f.at) / .19;
      if (t < 0 || f.length < 5) continue;
      c.save(); c.translate(f.x,f.y); c.rotate(f.angle);
      c.globalAlpha *= (1-t)**2;
      const n = f.length;
      for (const [width, color] of [[7,"#48d8ff66"],[2,"#e1ffff"]] as const) {
        c.lineWidth = width; c.strokeStyle = color;
        c.beginPath(); c.moveTo(n*t,0); c.quadraticCurveTo(n*.63, 10*(1-t), n,0); c.stroke();
      }
      c.restore();
    }
    this.flashes = this.flashes.filter(b => now-b.at < .135);
    for (const f of this.flashes) {
      local(f); release(c,(now-f.at)*1000,calm,zero); c.restore();
    }
    for (const [id,b] of this.shots) {
      const target = monsters.get(b.targetId);
      if (!target || now-b.started>1.25 || b.d>730) { this.shots.delete(id); continue; }
      const t = aim(target), dx=t.x-b.x, dy=t.y-b.y;
      const d = Math.hypot(dx,dy), step = Math.min(d,Math.max(0,now-b.last)*ARCHER_SPEED);
      b.last = now;
      if (d>.01) b.angle = Math.atan2(dy,dx);
      b.x += step*Math.cos(b.angle); b.y += step*Math.sin(b.angle); b.d += step;
      if (target.hp<=0) continue;
      local(b);
      if (b.arrowIndex !== undefined) {
        // Twin wind trails peel away on launch and converge on the locked target.
        const side = b.arrowIndex === 1 ? -1 : b.arrowIndex === 2 ? 1 : 0;
        const arc = Math.sin(Math.PI * b.d / Math.max(1, b.d+d-step));
        c.translate(0, side * arc * 54);
        if (!calm) {
          c.save();
          c.lineCap = "round";
          const tail = -Math.min((b.d + SHAFT)/scale, 470);
          for (const [width, color] of [[24,"#46d8ff55"],[10,"#76eeffcc"],[4,"#edffff"]] as const) {
            c.lineWidth=width; c.strokeStyle=color;
            c.beginPath(); c.moveTo(tail, -side*arc*19);
            c.quadraticCurveTo(tail*.5, side*arc*10,0,0); c.stroke();
          }
          c.restore();
        }
      }
      c.translate(-SHAFT/scale,0);
      const elapsed=(now-b.started)*1000, length=b.d/scale;
      if (!calm && elapsed>0) wake(c,{age:0,elapsed},ms=>({x:(ms-elapsed-free)*length/elapsed,y:0,a:0}),{x:-length});
      arrow(c,{arrow:zero,shot:free},true); c.restore();
    }
    this.impacts = this.impacts.filter(b=>now-b.at < (calm ? .112 : .31));
    for (const f of this.impacts) {
      local(f); strike(c,{age:(now-f.at)*1000},calm,zero); c.restore();
    }
    c.restore();
  }
}
