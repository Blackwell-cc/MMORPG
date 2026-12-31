import * as PathUI from "../../ui/archer-ii.mjs";
import * as PathFX from "./archer-ii-fx.mjs";
const trialNight=import.meta.env?.VITE_UPCLASS_ARCHER_PATH==="nightstalker";
import { StrideLean, leanStride } from "./stride-lean.ts";
import { hasMain } from "../../logic/warrior-look.ts";
import { forgeGlow } from "./forge-glow.ts";
import type { ActionEvent, MageBoltEvent } from "@upclass/shared";
import { eventRate } from "@upclass/shared/rules/attack-speed.ts";
import { THORNS, ARCHER_THORNS, SEED, ARCHER_SEED, RAIN, BRAND, ARCHER_BRAND, TEMPEST, ARCHER_PIERCE, PIERCE, PIERCE_PATH, ARCHER_BASIC, ARCHER_VOLLEY, VOLLEY, ARCHER_SCALE as scale, ARCHER_SPEED, SHAFT } from "@upclass/shared/data/archer.ts";
import { AIM_HEIGHT } from "@upclass/shared/data/mage.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { WarriorView } from "./warrior.ts";
import type { SlimeView } from "./slime.ts";
import type { PortraitImages, WorldImages } from "./assets.ts";
import { fittedHead } from "./character-look.ts";
import { outfitLayers } from "./outfit-layers.ts";
import { classLayers } from "./class-costume.ts";
import { drawTempest, type StormFlight, wingGust, windSeal, windDraw, windFlight, windBurst } from "./archer-wind.ts";
import { ThornArt, thornDraw, thornFlight, type ThornContact } from "./archer-thorns.ts";
import { SeedArt, seedDraw, seedFlight, type SeedContact } from "./archer-seed.ts";
import { drawFireBuff, fireOrbit } from "./archer-burst.ts";
import { drawRain } from "./archer-rain.ts";
import { FireArt, fireFlight, fireDraw, type FireContact } from "./archer-fire.ts";
import { UNIT } from "./units.ts";
import { isNullCanvas } from "./null-canvas.ts";
import { drawFiltered } from "./filter-plate.ts";
import { BODY_REACH } from "./player-reach.ts";

import archer from "../../../../../previews/archer-stills-v1/a.png?url";
import hunter from "../../../../../previews/archer-a-rig/hunter.png?url";
import mantles from "../../../../../previews/archer-a-rig/mantles.png?url";
import idle from "../../../playtest/archer.png?url";

type Ctx = CanvasRenderingContext2D;
type Point = { x: number; y: number };
type Mark = Point & { drakeShot?:boolean; nightShot?: boolean; at: number; angle: number; pierce?: boolean };
type Body = { nightShot?: boolean; stride: StrideLean; burstRank:number; burstMs:number; wingMs: number; prev?: Point; walked: number; cast?: { target: string; air?: number; start: number; rate: number; angle?: number; id: string; volley: boolean; pierce: boolean; plant:boolean; thorns:boolean; fire:boolean } };
type Shot = MageBoltEvent & { drakeShot?:boolean; nightShot?: boolean; origin: Point; d: number; angle: number; last: number; started: number };
// Rooms without an Archer should not pay to load the animation bundle.
type Rig = typeof import("./codex/archer/archer.mjs");
let rig: Rig | undefined;
let loading: Promise<void> | undefined;
/** (G18.78) ท่า rig ของ Archer โหลดไม่ได้ (ไม่ลองซ้ำในหน้านี้) */
let rigFailed = false;
// A dedicated Archer path build selects art only. No URL or stored player
// field grants an advanced job, modifies the lock or resolves combat.
type NightRig = typeof import("./codex/nightstalker/nightstalker.mjs");
let night: NightRig | undefined;
let nightLoading: Promise<void> | undefined;
let pendingPath = false;
function loadPath(path="") {
  if (!nightLoading && (path==="night"||import.meta.env?.VITE_UPCLASS_ARCHER_PATH === "nightstalker")) {
    pendingPath = true;
    nightLoading = import("./codex/nightstalker/nightstalker.mjs")
      .then(module => { night = module; })
      .catch(error => console.warn("Nightstalker art unavailable, keeping Archer",error))
      .finally(() => { pendingPath = false; });
  }
}
function loadRig() {
  loadPath();
  loading ??= import("./codex/archer/archer.mjs").then(module => { rig = module; })
    .catch(error => { rigFailed = true; console.warn("Archer animation unavailable", error); });
}
const zero = { x: 0, y: 0, a: 0 };
// Source rig keys are in the original 800 ms clip. Retiming only the draw
// leaves the walk cycle and the world-space trajectory independent.
const free = 444;
const shotKey = (action: string, hit: number) => `${action}/${hit}`;
// (G4.28) ตีไว: เวลาในท่าตามตาราง = เวลาจริง × rate ของเหตุการณ์ (ยิงปกติ ศรสามดอก ศรฝังเมล็ด) · ท่าอื่น rate = 1
const castMs = (cast: { start: number; rate: number }, now: number) => (now - cast.start) * 1000 * cast.rate;
function poseAt(ms: number, volley: boolean, pierce: boolean) {
  const move = pierce ? ARCHER_PIERCE : volley ? ARCHER_VOLLEY : ARCHER_BASIC;
  const first = move.beats[0]!.atMs;
  if (pierce && ms <= first) {
    // Nock early, hold the draw, then let the string snap on the server beat.
    const u=ms/first;
    return u<.68 ? u*364/.68 : u<.90 ? 364+(u-.68)*36/.22 : 400+(u-.9)*(free-400)/.1;
  }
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

type WindArrow = {
  ray: NonNullable<MageBoltEvent["pierce"]>; bow: Point; started: number; actorId: string; stop: number;
};

// The server's ray stays in world space, even when the archer runs or the first monster dies.
function drawWindArrow(c: Ctx, w: WindArrow, now: number, calm: boolean) {
  const {ray:r, bow} = w;
  if (now<w.started) return true;
  const traveled=SHAFT+Math.max(0,now-w.started)*PIERCE_PATH.speed;
  const tip=Math.min(traveled,w.stop);
  const fade=Math.max(0,traveled-w.stop)/(PIERCE_PATH.speed*.26);
  if (fade>=1 || tip<=0) return false;
  // Ease the height difference from the serving to the hit line over the first
  // few shaft lengths. In particular, a close horizontal shot must not point down.
  const weight = Math.max(0, 1 - tip / Math.min(r.length, SHAFT * 3));
  const x = r.x + r.dx*tip + (bow.x-r.x)*weight;
  const y = r.y + r.dy*tip - PIERCE_PATH.height + (bow.y-r.y+PIERCE_PATH.height)*weight;
  const length=Math.hypot(x-bow.x,y-bow.y);
  if (length<1) return true;
  c.save(); c.translate(x,y);
  c.rotate(Math.atan2(y-bow.y,x-bow.x));
  windFlight(c,length,now-w.started,fade,calm);
  c.restore();
  return true;
}

// (G18.12) ภาพและชุดผ้าที่เตรียมแล้ว (แคนวาส 1435×1096) ใช้ร่วมทุกตัววาดในหน้า: ตัวเตรียมใต้จอโหลดกับโลกใช้ชุดเดียวกัน ไม่ซ้ำในหน่วยความจำ
let STAND: HTMLImageElement | undefined;
let TEXTURES: { archer: HTMLImageElement; hunter: HTMLImageElement; mantles: HTMLImageElement; tailor?: object } | undefined;
// The server owns target, release and damage. Interpolate only the visible shaft.
export class ArcherArt {
  private bodies = new Map<string, Body>();
  private fire = new FireArt();
  private seeds = new SeedArt();
  private thorns = new ThornArt();
  private rains = new Map<string,StormFlight>();
  private storms = new Map<string,StormFlight>();
  private wind = new Map<string, WindArrow>();
  private shots = new Map<string, Shot>();
  private flashes: Mark[] = [];
  private impacts: Mark[] = [];
  private forks: (Mark & { length: number })[] = [];
  private portraitCache?: { url: string; canvas: HTMLCanvasElement };
  private textures?: { archer: HTMLImageElement; hunter: HTMLImageElement; mantles: HTMLImageElement; tailor?: object };
  private stand?: HTMLImageElement;

  set(id: string, active: boolean, wingMs = 0, burstMs = 0, burstRank = 0) {
    if (!active) {
      for (const [k,w] of this.wind) if (w.actorId === id) this.wind.delete(k);
      if (this.bodies.delete(id)) for (const [k,b] of this.shots) if (b.actorId === id) this.shots.delete(k);
      return;
    }
    const body = this.bodies.get(id);
    if (body) { body.wingMs = wingMs; body.burstMs = burstMs; body.burstRank=burstRank; }
    else this.bodies.set(id, { stride:new StrideLean(), walked: 0, wingMs, burstMs, burstRank });
    loadRig();
    this.stand ??= (STAND ??= texture(idle));
    this.textures ??= (TEXTURES ??= { archer: texture(archer), hunter: texture(hunter), mantles: texture(mantles) });
  }
  has(id: string) { return this.bodies.has(id); }
  /** (G5.91) โหลดท่าและภาพไว้ก่อน (ยังไม่มีตัวไหนเป็นนักธนู) · ready() บอกว่าครบหรือยัง */
  preload() {
    loadRig();
    this.stand ??= (STAND ??= texture(idle));
    this.textures ??= (TEXTURES ??= { archer: texture(archer), hunter: texture(hunter), mantles: texture(mantles) });
  }
  /**
   * (G18.78 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ภาพของตัวเองที่ภาพหน้าตัวละครใช้ (ท่า rig และภาพ archer hunter mantles)
   * "loading" ยังมาไม่ครบ (หรือยังไม่ได้ set) · "ready" ครบ วาดได้ · "failed" ไฟล์ไหนโหลดไม่ได้ (หน้าเลือกตัวละครแสดงชื่อแทน)
   */
  portraitPictures(): "loading" | "ready" | "failed" {
    if (rigFailed) return "failed";
    const art = this.textures;
    if (!art) return "loading";
    const own = [art.archer, art.hunter, art.mantles];
    if (own.some(i => i.complete && !i.naturalWidth)) return "failed";
    return !pendingPath && rig && own.every(i => i.complete && i.naturalWidth) ? "ready" : "loading";
  }
  /** (G18.12) ชุดท่าและภาพของ Archer โหลดครบ (ตัวเตรียมใต้จอโหลดรอจนพร้อม) · ต้อง set() ก่อนจึงเริ่มโหลด */
  ready() { return !pendingPath && !!rig && !!this.textures?.archer.naturalWidth && !!this.textures.hunter.naturalWidth && !!this.textures.mantles.naturalWidth; }
  private kit(base: Record<string,string>, bits: number) {
    const kit = { ...base };
    if (bits & 1) { kit.body="wolf"; kit.wrists="steel"; }
    if (bits & 2) { kit.legs="wolf"; kit.feet="wolf"; }
    if (bits & 4) kit["right-hand"]="wolf";
    if (bits & 8) kit["left-hand"]="wolf";
    // The bow occupies the main slot but is held by the far hand.
    if (!hasMain(bits)) kit["left-hand"]="none";
    return kit;
  }
  drawPortrait(c: Ctx, img: PortraitImages, bits: number, customHead?: import("./character-look.ts").CharacterHead, starter=false) {

    const art = this.textures;
    if (!rig || !art || ![art.archer,art.hunter,art.mantles].every(img=>img.complete && img.naturalWidth)) return false;
    const kit = this.kit(rig.defaults.archer, bits);
    art.tailor ??= rig.prepare(art,"forest");
    const outfit03 = classLayers(outfitLayers(img,bits,customHead?.key),bits);
    const images = { ...art, customHead:fittedHead(customHead, outfit03, "hood"), face:img.idle, parts:img.rig, shield:img.wolfShield, outfit03 };
    const pose = rig.skeleton({kit, hero:{x:0,y:0,side:1}, targets:[], moving:false, time:0, gait:"jog", walked:0},0);
    const path=PathUI.mine(),drake=path==="drake"?PathFX.dragon():undefined;
    if(drake&&hasMain(bits)){c.save();c.translate(194,498);drake.body(c,pose,1,1,0,false,false,0,0,true,null);c.restore()}
    else if (night && (path==="night"||trialNight) && hasMain(bits)) {
      c.save();
      c.translate(194,498);
      night.body(c,pose,images,1,1,0,false,false,0,0,true,0);
      c.restore();
    } else rig.actor(c,images,"archer",kit,194,498,1,1,false,{pose});
    return true;
  }
  portrait() {
    if (!this.portraitCache) {
      const canvas = document.createElement("canvas");
      canvas.width = 388; canvas.height = 524;
      const stand = this.stand ??= texture(idle);
      // Cached requests can expose naturalWidth before the PNG is drawable on reload.
      if (!stand.complete || !stand.naturalWidth) return;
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
    // (G2.17) ไม่มีเป้า = ยิงลม เล็งตาม e.angle
    if (b) b.nightShot = !!night && (trialNight||PathUI.pathOf(e.actorId)==="night") && (e.moveId===ARCHER_BASIC.moveId||e.moveId.startsWith("archer.night"));
    if (b && (e.targetId || (e.moveId===ARCHER_BASIC.moveId && e.angle !== undefined))) b.cast = { start, rate:eventRate(e), target:e.targetId ?? "", ...(e.targetId ? {} : { air:e.angle }), id:e.actionId, plant:e.moveId===SEED.id || e.moveId===THORNS.id, thorns:e.moveId===THORNS.id, fire:e.moveId===BRAND.id || e.moveId===RAIN.id, volley:e.moveId === VOLLEY.id, pierce:e.moveId === PIERCE.id || e.moveId === TEMPEST.id };
  }
  launch(e: MageBoltEvent, start: number, monsters: Map<string,SlimeView>) {
    if (e.rain) {
      this.rains.set(e.actionId,{...e.rain,bow:{x:e.x,y:e.y},start});
      return;
    }
    if (e.tempest) {
      this.storms.set(e.actionId,{...e.tempest, bow:{x:e.x,y:e.y}, start});
      this.flashes.push({x:e.x,y:e.y,at:start,pierce:true,angle:Math.atan2(e.tempest.y-e.y,e.tempest.x-e.x)});
      return;
    }
    if (e.pierce) {
      this.wind.set(e.actionId, {ray:e.pierce,bow:{x:e.x,y:e.y},started:start,actorId:e.actorId,stop:e.pierce.length});
      this.flashes.push({x:e.x,y:e.y,at:start,pierce:true,angle:Math.atan2(e.pierce.dy,e.pierce.dx)});
      return;
    }
    const t = monsters.get(e.targetId);
    if (!t && !e.air) return;
    const a = e.air ?? aim(t!), angle = Math.atan2(a.y-e.y, a.x-e.x);
    const reach = Math.min(SHAFT,Math.hypot(a.x-e.x,a.y-e.y));
    const path=PathUI.pathOf(e.actorId);
    const drakeShot=path==="drake"&&!e.fireArrow&&!e.seedArrow&&!e.thornArrow&&e.arrowIndex===undefined;
    const nightShot = !!night && (trialNight||path==="night") && !e.fireArrow && !e.seedArrow && !e.thornArrow && e.arrowIndex === undefined;
    // Keep the shared launch hook in the same scope as the projectile for Drake Ranger.
    if (!e.fireArrow && !e.seedArrow && !e.thornArrow && !e.arrowIndex) this.flashes.push({ x:e.x,y:e.y,at:start,angle });
    if(drakeShot)this.flashes[this.flashes.length-1]!.drakeShot=true;
    if (nightShot) this.flashes[this.flashes.length-1]!.nightShot = true;
    this.shots.set(shotKey(e.actionId, e.arrowIndex ?? 0), { ...e, nightShot, drakeShot, origin:{x:e.x, y:e.y}, x:e.x+reach*Math.cos(angle), y:e.y+reach*Math.sin(angle),
      d:0, last:start, started:start, angle });
  }
  contact(action: string, now: number, monsters: Map<string,SlimeView>, hitIndex: number, targetId?: string, fire?:FireContact, seed?:SeedContact, thorns?:ThornContact, ownThorns=false) {
    if(thorns && targetId){
      this.shots.delete(shotKey(action,0));
      if (ownThorns && hitIndex===0 && thorns.combo) this.seeds.consume(targetId);
      this.thorns.impact(thorns,hitIndex,now);
      return;
    }
    if (seed && targetId) {
      const t=monsters.get(targetId);
      this.shots.delete(shotKey(action,0));
      this.seeds.impact(targetId,t ? aim(t) : undefined,seed,now,hitIndex>0);
      return;
    }
    if (fire && targetId) {
      const t=monsters.get(targetId);
      this.shots.delete(shotKey(action,0));
      this.fire.impact(targetId,t ? aim(t) : undefined,fire,now,hitIndex>0);
      return;
    }
    if (this.storms.has(action) || this.rains.has(action)) return;
    const w = this.wind.get(action);
    if (w) {
      const t = targetId && monsters.get(targetId);
      if (t) {
        const r=w.ray;
        this.impacts.push({...aim(t), pierce:true, angle:Math.atan2(r.dy,r.dx), at:now});
        // A server contact can lead the interpolated tip by a frame plus the target radius.
        // Catch up along the original ray without steering toward a moving target.
        const along = Math.min(r.length,Math.max(0,(t.wx-r.x)*r.dx+(t.wy-r.y)*r.dy));
        w.started = Math.min(w.started, now - (along-SHAFT)/PIERCE_PATH.speed);
        if (hitIndex+1 >= PIERCE_PATH.targets) w.stop = along;
      }
      return;
    }
    const id = shotKey(action, hitIndex);
    const b = this.shots.get(id);
    if (!b) return;
    // (G3.14) โดนตัวไหน ลูกจบที่ตัวนั้น (ยิงลม หรือมีตัวขวางหน้าเป้า)
    const t = monsters.get(targetId || b.targetId);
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
    if(b.drakeShot)this.impacts.push({...end,angle:b.angle,at:now,drakeShot:true});
    else if (b.nightShot) this.impacts.push({ ...end, angle:b.angle, at:now, nightShot:true });
    else this.impacts.push({ ...end, angle:b.angle, at:now });
    this.shots.delete(id);
  }

  stormGround(c:Ctx, now:number, calm:boolean) {
    this.thorns.ground(c,now,calm);
    if (!this.rains.size && !this.storms.size) return;
    c.save(); c.scale(1/UNIT,1/UNIT);
    for (const [id,f] of this.rains) {
      if (!drawRain(c,f,now,calm,true)) this.rains.delete(id);
    }
    for (const [id,f] of this.storms) {
      if (!drawTempest(c,f,now,calm,true)) this.storms.delete(id);
    }
    c.restore();
  }

  ground(c: Ctx, p: WarriorView, now: number, calm: boolean) {
    const body = this.bodies.get(p.id);
    if (!body || p.life.kind!=="alive" || p.disconnected || (p.rigBits & 12)) return;
    const cast = body.cast;
    if (body.burstMs > 0) {
      c.save(); c.translate(p.x,p.y); c.scale(1/UNIT,1/UNIT);
      drawFireBuff(c,body.burstMs,calm,!!cast?.fire,body.burstRank);
      c.restore();
    }
    if (body.wingMs > 0) {
      c.save(); c.translate(p.x,p.y); c.scale(1/UNIT,1/UNIT);
      wingGust(c, body.wingMs, calm, p.isSelf ? p.walkIntent : p.moving, !!(cast?.pierce || cast?.volley || cast?.plant || cast?.fire));
      c.restore();
    }
    if (!cast || !(cast.pierce || cast.volley || cast.plant || cast.fire)) return;
    c.save(); c.translate(p.x,p.y); c.scale(1/UNIT,1/UNIT);
    windSeal(c,(now-cast.start)*cast.rate,cast.pierce,calm,cast.fire,cast.plant);
    c.restore();
  }

  draw(c: Ctx, img: WorldImages, p: WarriorView, now: number, calm: boolean, monsters: Map<string,SlimeView>) {
    const b = this.bodies.get(p.id)!, art = this.textures!;
    const alive = p.life.kind === "alive";
    if (p.isSelf && !alive) this.seeds.clearMarks();
    if (b.cast && (!alive || castMs(b.cast,now) >= (b.cast.thorns ? ARCHER_THORNS : b.cast.plant ? ARCHER_SEED : b.cast.fire ? ARCHER_BRAND : b.cast.pierce ? ARCHER_PIERCE : b.cast.volley ? ARCHER_VOLLEY : ARCHER_BASIC).durationMs || p.rigBits & 12)) b.cast = undefined;
    const target = b.cast && monsters.get(b.cast.target);
    // (G2.17) ยิงลม: เล็งจุดไกล ๆ ตามทิศที่ยิง สูงเท่าตอนเล็งมอน
    const air = b.cast?.air === undefined ? undefined : { x:p.wx+Math.cos(b.cast.air)*400, y:p.wy+Math.sin(b.cast.air)*400-30 };
    const aimX = target?.wx ?? air?.x;
    const side = aimX !== undefined && Math.abs(aimX-p.wx)>3 ? Math.sign(aimX-p.wx) : p.facing;
    const moving = alive && (p.isSelf ? p.walkIntent : p.moving);
    const travel = b.prev ? Math.hypot(p.wx-b.prev.x,p.wy-b.prev.y) : 0;
    const weight = b.stride.sample(now, moving, !alive || !!b.cast || travel>=65);
    if (b.prev && moving) {
      const dx = p.wx-b.prev.x;
      b.walked += Math.min(26,travel) * (dx*side < -.1 ? -1 : 1);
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
    const orbit = alive && !p.disconnected && b.burstMs>0 && !(p.rigBits & 12);
    c.save(); c.translate(p.x,p.y);
    if (orbit) {
      c.save(); c.scale(1/UNIT,1/UNIT); fireOrbit(c,b.burstMs,calm,false,b.burstRank); c.restore();
    }
    if (!alive) { c.rotate(-side*1.13); c.globalAlpha *= .68; }
    const flash = !calm && p.hurt && now-p.hurt.time < .1 ? "brightness(1.45)" : undefined;
    art.tailor ??= prepare(art,"forest");
    const outfit03 = classLayers(outfitLayers(img,p.rigBits,p.look.head?.key),p.rigBits);
    const images = { ...art, customHead:fittedHead(p.look.head, outfit03, "hood"), face:img.idle, parts:img.rig, shield:img.wolfShield, shadow:img.shadow, outfit03 };
    const ms = b.cast ? poseAt(Math.max(0,castMs(b.cast,now)), b.cast.volley, b.cast.pierce || b.cast.plant || b.cast.fire) : 0;
    const targets = target && b.cast ? [{id:b.cast.target,x:target.wx,cy:aim(target).y}] : air && b.cast ? [{id:b.cast.target,x:air.x,cy:air.y}] : [];
    const posed = () => skeleton({kit,hero:{...b.prev!,side},targets,moving,time:now*1000,gait:"jog",walked:b.walked,cast:b.cast},ms);
    if (isNullCanvas(c)) {
      // (G18.92) นอกจอ (canvas เปล่า): เดินสถานะและเตรียมชุดกับหัวครบแล้ว (เริ่มโหลดภาพตามเดิม) ข้ามงานวาด
      // สถานะที่งานวาดเก็บไว้มีแค่มุมเล็งตอนปล่อยสาย (ท่าถัดไปอ่านต่อ): คิดโครงเฉพาะเฟรมที่จำมุมนี้
      if (b.cast && hasMain(p.rigBits) && ms>=free && b.cast.angle == null) b.cast.angle=posed().elevation;
      c.restore();
      return;
    }
    const pose = leanStride(posed(), "archer", b.walked / ((1400/3)*scale), weight);
    // (G18.93) แสงขาวตอนโดนผ่านแผ่นรอง (filter-plate.ts): กรอบ = BODY_REACH รอบเท้า รวมตอนร่าย (H วัดทุกท่ารวมร่ายแล้วอยู่ในกรอบ: บันทึก G18.92 19:05)
    const box = { left: -BODY_REACH.side, right: BODY_REACH.side, top: -BODY_REACH.up, bottom: BODY_REACH.down };
    drawFiltered(c, flash, box, (c) => {
    const path=PathUI.pathOf(p.id);
    const drake=path==="drake"?PathFX.dragon():undefined;
    if(path==="night")loadPath(path);
    if(drake&&hasMain(p.rigBits)){
      if (b.cast && ms>=free) b.cast.angle=pose.elevation;
      drake.body(c,pose,k,side,ms,!!b.cast,moving,weight,now,calm,img.shadow);
    }else if (night && (trialNight||path==="night") && hasMain(p.rigBits) && (!b.cast || b.nightShot)) {
      if (b.cast && ms>=free) b.cast.angle=pose.elevation;
      PathFX.twins(c,p.id,side,UNIT,()=>{night!.body(c,pose,images,k,side,ms,!!b.cast,moving,weight,now,calm,b.walked);});
      night.body(c,pose,images,k,side,ms,!!b.cast,moving,weight,now,calm,b.walked);
    } else if (b.cast && hasMain(p.rigBits)) {
      if (ms>=free) b.cast.angle=pose.elevation;
      // Existing class I skills keep their bow and timing under the new costume.
      if (night && (trialNight||path==="night")) night.body(c,pose,images,k,side,ms,true,moving,weight,now,calm,b.walked,15);
      else player(c,images,{pose,gear:kit,k,side});
      if ((b.cast.pierce || b.cast.plant || b.cast.fire) && pose.serving && ms<free) {
        const grip=pose.serving;
        c.save(); c.translate(side*k*grip.x,k*grip.y); c.scale(side/UNIT,1/UNIT);
        c.rotate(grip.a*Math.PI/180);
        if (b.cast.thorns) thornDraw(c,castMs(b.cast,now)/ARCHER_THORNS.beats[0].atMs);
        else if (b.cast.plant) seedDraw(c,castMs(b.cast,now)/ARCHER_SEED.beats[0].atMs,calm);
        else if (b.cast.fire) fireDraw(c,castMs(b.cast,now)/ARCHER_BRAND.beats[0].atMs,calm);
        else windDraw(c,castMs(b.cast,now)/ARCHER_PIERCE.beats[0].atMs,calm);
        c.restore();
      }
    } else actor(c,images,"archer",kit,0,0,k,side,true,{pose});
    if (alive && hasMain(p.rigBits) && p.forgeLevel >= 7 && pose.left) {
      c.scale(side*k,k);
      forgeGlow(c,pose.left.hand.x,pose.left.hand.y,p.forgeLevel,now, calm, !!b.cast);
    }
    if (orbit) {
      c.save(); c.scale(1/UNIT,1/UNIT); fireOrbit(c,b.burstMs,calm,true,b.burstRank); c.restore();
    }
    });
    c.restore();
  }

  front(c: Ctx, now: number, calm: boolean, monsters: Map<string,SlimeView>) {
    if (!rig || (!this.thorns.active && !this.seeds.active && !this.fire.active && !this.rains.size && !this.shots.size && !this.storms.size && !this.wind.size && !this.flashes.length && !this.impacts.length && !this.forks.length)) return;
    const { arrow, release, strike, wake } = rig;
    c.save(); c.scale(1/UNIT,1/UNIT);
    const local = (b:Point & {angle:number}, unit=scale) => {
      c.save(); c.translate(b.x,b.y); c.rotate(b.angle); c.scale(unit,unit);
    };
    const position=(id:string)=>{
      const m=monsters.get(id);
      return m && m.hp>0 ? aim(m) : undefined;
    };
    if (this.fire.active) this.fire.draw(c,now,calm,position);
    this.thorns.draw(c,now,calm);
    if (this.seeds.active) this.seeds.draw(c,now,calm,position);
    for (const rain of this.rains.values()) drawRain(c,rain,now,calm,false);
    for (const storm of this.storms.values()) drawTempest(c,storm,now,calm,false);
    for (const [id,flight] of this.wind) {
      if (!drawWindArrow(c,flight,now,calm)) this.wind.delete(id);
    }
    this.forks = this.forks.filter(f => !calm && now-f.at < .19);
    for (const f of this.forks) {
      const t = (now - f.at) / .19;
      if (t < 0 || f.length < 5) continue;
      c.save(); c.translate(f.x,f.y); c.rotate(f.angle);
      c.globalAlpha *= (1-t)**2;
      const n = f.length;
      for (const [width, color] of [[7,"#a056ff88"],[2,"#f7e9ff"]] as const) {
        c.lineWidth = width; c.strokeStyle = color;
        c.beginPath(); c.moveTo(n*t,0); c.quadraticCurveTo(n*.63, 10*(1-t), n,0); c.stroke();
      }
      c.restore();
    }
    this.flashes = this.flashes.filter(b => now-b.at < (b.pierce ? .25 : .135));
    for (const f of this.flashes) {
      local(f,f.pierce ? 1 : scale);
      if (f.pierce) windBurst(c,(now-f.at)/.25,true,calm);
      else if(f.drakeShot)PathFX.dragon()?.muzzle(c,(now-f.at)/.235,calm);
      else if (night && f.nightShot) night.muzzle(c,(now-f.at)*1000,calm);
      else release(c,(now-f.at)*1000,calm,zero);
      c.restore();
    }
    for (const [id,b] of this.shots) {
      const target = monsters.get(b.targetId);
      if ((!target && !b.air) || now-b.started>1.25 || b.d>730) { this.shots.delete(id); continue; }
      const t = b.air ?? aim(target!), dx=t.x-b.x, dy=t.y-b.y;
      if (b.air && Math.hypot(dx,dy) < 1) { this.shots.delete(id); continue; }
      const d = Math.hypot(dx,dy), step = Math.min(d,Math.max(0,now-b.last)*ARCHER_SPEED);
      b.last = now;
      if (d>.01) b.angle = Math.atan2(dy,dx);
      b.x += step*Math.cos(b.angle); b.y += step*Math.sin(b.angle); b.d += step;
      if (target && target.hp<=0) continue;
      if (b.thornArrow) {
        local(b,1); thornFlight(c,b.d,now-b.started,calm); c.restore();
        continue;
      }
      if (b.seedArrow) {
        local(b,1); seedFlight(c,b.d,now-b.started,calm); c.restore();
        continue;
      }
      if (b.fireArrow) {
        local(b,1); fireFlight(c,b.d,now-b.started,calm); c.restore();
        continue;
      }
      // Keep the ordinary white shaft, with a slimmer fire wake than Brand.
      if (b.arrowIndex===undefined && (this.bodies.get(b.actorId)?.burstMs ?? 0)>0) {
        local(b,1); c.scale(.78,.5); fireFlight(c,b.d,now-b.started,calm); c.restore();
      }
      local(b);
      if(b.drakeShot){PathFX.dragon()?.flightFX(c,b.d/scale,now-b.started,calm);c.restore();continue}
      if (night && b.nightShot) {
        night.flight(c,b.d/scale,calm);
        c.restore();
        continue;
      }
      if (b.arrowIndex !== undefined) {
        // Twin wind trails peel away on launch and converge on the locked target.
        const side = b.arrowIndex === 1 ? -1 : b.arrowIndex === 2 ? 1 : 0;
        const arc = Math.sin(Math.PI * b.d / Math.max(1, b.d+d-step));
        c.translate(0, side * arc * 54);
        if (!calm) {
          c.save();
          c.lineCap = "round";
          const tail = -Math.min((b.d + SHAFT)/scale, 470);
          for (const [width, color] of [[24,"#a158ff70"],[10,"#c794ffcc"],[4,"#fffaff"]] as const) {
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
      local(f,f.pierce ? 1 : scale);
      if (f.pierce) windBurst(c,(now-f.at)/(calm ? .112 : .31),false,calm);
      else if(f.drakeShot)PathFX.dragon()?.impactFX(c,(now-f.at)/.46,calm);
      else if (night && f.nightShot) night.impact(c,(now-f.at)*1000,calm);
      else strike(c,{age:(now-f.at)*1000},calm,zero);
      c.restore();
    }
    c.restore();
  }
}
