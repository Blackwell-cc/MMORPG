import { forgeGlow } from "./forge-glow.ts";
import type { ActionEvent, MageBoltEvent } from "@upclass/shared";
import { MAGE_PERIOD_MS, MAGE_RATE, MAGE_SPEED, AIM_HEIGHT } from "@upclass/shared/data/mage.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { WarriorView } from "./warrior.ts";
import type { SlimeView } from "./slime.ts";
import type { WorldImages } from "./assets.ts";
import { focus, hug } from "./meadow-hands.mjs";
import { outfitLayers } from "./outfit-layers.ts";
import { warriorKit } from "./warrior-rig.ts";
import { evaluate } from "./codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import { UNIT } from "./units.ts";
import { draw, sets, skeleton, scale, charge, bolt, impact, arrive, destination } from "./codex/mage/mage.mjs";

type Point = { x: number; y: number };
interface Body {
  prev?: Point;
  walked: number;
  cast?: { start: number; target?: string; id: string };
  tip?: Point;
}
type Shot = MageBoltEvent & { d: number; angle: number; last: number };
type Ctx = CanvasRenderingContext2D;

// Visuals follow the same sync clock as the Warrior layer. Only the room
// decides when a shot exists and which hit it produced.
export class MageArt {
  private portraitCache?: { url: string; canvas: HTMLCanvasElement };

  private kit(bits: number) {
    const kit = sets().mage;
    if (bits & 1) kit.body = "wolf";
    if (bits & 2) kit.legs = "wolf";
    if (bits & 4) kit["right-hand"] = "wolf";
    if (bits & 8) kit["left-hand"] = "wolf";
    return kit;
  }

  drawPortrait(c: Ctx, img: WorldImages, bits: number, mage: boolean) {
    const kit = mage ? this.kit(bits) : warriorKit(bits);
    const rig = mage ? skeleton({kit,moving:false,time:0,gait:"walk",walked:0,cast:false},0) : evaluate("idle",0);
    const outfit03 = outfitLayers(img,bits);
    if (mage && outfit03?.book) hug(rig);
    draw(c,{face:img.idle,parts:img.rig,shield:img.wolfShield,outfit03},
      mage ? "mage" : "warrior",kit,rig,204,498,1,1);
  }

  portrait(img: WorldImages) {
    if (!this.portraitCache) {
      const canvas = document.createElement("canvas");
      canvas.width = 388;
      canvas.height = 524;
      const c = canvas.getContext("2d")!;
      const kit = sets().mage;
      const rig = skeleton({kit,moving:false,time:0,gait:"walk",walked:0,cast:false},0);
      draw(c,{face:img.idle,parts:img.rig,shield:img.wolfShield,shadow:img.shadow},"mage",kit,rig,204,498,1,1);
      this.portraitCache = { canvas, url: canvas.toDataURL() };
    }
    return this.portraitCache;
  }

  private bodies = new Map<string, Body>();
  private shots = new Map<string, Shot>();
  private bursts: (Point & { at: number })[] = [];

  set(id: string, active: boolean) {
    if (!active) {
      if (this.bodies.delete(id)) {
        for (const [k,b] of this.shots) if (b.actorId === id) this.shots.delete(k);
      }
    } else if (!this.bodies.has(id)) this.bodies.set(id, { walked: 0 });
  }

  has(id: string) { return this.bodies.has(id); }

  cancel(id: string) {
    const body = this.bodies.get(id);
    if (body) body.cast = undefined;
  }

  cast(e: ActionEvent, start: number) {
    const body = this.bodies.get(e.actorId);
    if (body) body.cast = { start, target: e.targetId, id: e.actionId };
  }

  launch(e: MageBoltEvent, start: number) {
    const body = this.bodies.get(e.actorId);
    const tip = body?.cast?.id === e.actionId ? body.tip : undefined;
    this.shots.set(e.actionId, { ...e, launchedAt: start*1000, ...(tip ?? {}), d: 0, angle: 0, last: start });
  }

  contact(id: string, now: number, monsters: Map<string, SlimeView>) {
    const shot = this.shots.get(id);
    if (!shot) return;
    const target = monsters.get(shot.targetId);
    this.bursts.push({ ...(target ? this.aim(target) : { x: shot.x, y: shot.y }), at: now });
    this.shots.delete(id);
  }

  private aim(m: SlimeView): Point {
    return { x: m.wx, y: m.wy - (AIM_HEIGHT[MONSTER_TYPES[m.typeId]?.codexKey ?? ""] ?? 30) };
  }

  draw(ctx: Ctx, img: WorldImages, p: WarriorView, now: number, calm: boolean, monsters: Map<string, SlimeView>) {
    const body = this.bodies.get(p.id)!;
    const kit = this.kit(p.rigBits);
    const alive = p.life.kind === "alive";
    if (body.cast && (!alive || (now-body.cast.start)*1000 >= MAGE_PERIOD_MS || (p.rigBits & 4))) body.cast = undefined;
    const target = body.cast?.target ? monsters.get(body.cast.target) : undefined;
    const side = target && Math.abs(target.wx-p.wx)>3 ? Math.sign(target.wx-p.wx) : p.facing;
    const moving = alive && (p.isSelf ? p.walkIntent : p.moving);
    if (body.prev && moving) {
      const dx = p.wx-body.prev.x;
      body.walked += Math.min(26, Math.hypot(dx,p.wy-body.prev.y)) * (dx*side < -.1 ? -1 : 1);
    }
    body.prev = { x:p.wx, y:p.wy };
    const ms = body.cast ? Math.max(0, (now-body.cast.start)*1000*MAGE_RATE) : 0;
    const r = skeleton({kit, moving, time: now*1000, gait:"jog", walked:body.walked, cast:!!body.cast},ms);
    // The art surface is in demo units. Positions in messages stay in world pixels.
    ctx.save();
    ctx.translate(p.x,p.y);
    if (!alive) { ctx.rotate(-side*1.13); ctx.globalAlpha *= .68; }
    if (!calm && p.hurt && now-p.hurt.time < .1) ctx.filter = "brightness(1.45)";
    const outfit03 = outfitLayers(img,p.rigBits);
    if (outfit03?.book) hug(r);
    if (outfit03?.staff) r.crystal = focus(r);
    draw(ctx,{outfit03,face:img.idle,parts:img.rig,shield:img.wolfShield,shadow:img.shadow},"mage",kit,r,0,0,scale/UNIT,side);
    if (alive && p.forgeLevel >= 7 && r.tip) {
      ctx.save();
      ctx.scale(side*scale/UNIT,scale/UNIT);
      forgeGlow(ctx,r.tip.x,r.tip.y,p.forgeLevel,now, calm, !!body.cast);
      ctx.restore();
    }
    if (body.cast && r.crystal) {
      ctx.scale(side*scale/UNIT,scale/UNIT);
      charge(ctx,r,ms,calm);
      // Use the exact release frame even if the last painted frame was early.
      const release = skeleton({kit,moving,time:now*1000,gait:"jog",walked:body.walked,cast:true},500);
      const tip = outfit03?.staff ? focus(release) : release.tip;
      if (tip) body.tip = { x:p.wx+side*tip.x*scale, y:p.wy+tip.y*scale };
    }
    ctx.restore();
  }

  front(ctx: Ctx, now: number, calm: boolean, monsters: Map<string, SlimeView>) {
    if (!this.shots.size && !this.bursts.length) return;
    ctx.save();
    ctx.scale(1/UNIT,1/UNIT);
    for (const [id,b] of this.shots) {
      const t = monsters.get(b.targetId);
      if (!t || t.hp <= 0 || b.d > 730 || now-b.launchedAt/1000 > 1.25) {
        this.shots.delete(id);
        continue;
      }
      const a = this.aim(t);
      const d = Math.hypot(a.x-b.x,a.y-b.y);
      const step = Math.min(d, Math.max(0,now-b.last)*MAGE_SPEED);
      b.last=now;
      b.angle=Math.atan2(a.y-b.y,a.x-b.x);
      b.x+=Math.cos(b.angle)*step;
      b.y+=Math.sin(b.angle)*step;
      b.d+=step;
      bolt(ctx,b,calm);
    }
    this.bursts = this.bursts.filter(b=>now-b.at<.26);
    for (const b of this.bursts) {
      ctx.save();
      ctx.translate(b.x,b.y);ctx.scale(scale,scale);ctx.translate(-destination.x,-destination.y);
      impact(ctx,arrive+(now-b.at)*1000,calm);
      ctx.restore();
    }
    ctx.restore();
  }
}
