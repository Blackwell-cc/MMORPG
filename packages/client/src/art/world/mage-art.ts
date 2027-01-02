import {solarIdle} from "./sun-fit.mjs";
import * as cleric from "./cleric-art.ts";
import { CLERIC_CLOCK, clericAim } from "@upclass/shared/data/cleric.ts";
import { hasMain, hasOff } from "../../logic/warrior-look.ts";
import { forgeGlow } from "./forge-glow.ts";
import type { ActionEvent, MageBoltEvent } from "@upclass/shared";
import { eventRate } from "@upclass/shared/rules/attack-speed.ts";
import { MAGE_BASIC, MAGE_RATE, MAGE_SPEED, AIM_HEIGHT } from "@upclass/shared/data/mage.ts";
import { carryWeight, firePhase, mageClock, magePose } from "./mage-motion.ts";
import { elementCharge } from "./mage-battle-fx.ts";
import { isEarthCast, elementSpell, FIRE_BALL, FLAME_PILLAR, FIRE_CAST_MS } from "@upclass/shared/data/mage-541.ts";
import { fireCharge, fireFlight, firePages } from "./mage-fire.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { WarriorView } from "./warrior.ts";
import type { SlimeView } from "./slime.ts";
import type { PortraitImages, WorldImages } from "./assets.ts";
import { at, focus } from "./meadow-hands.mjs";
import { fittedHead } from "./character-look.ts";
import { outfitLayers } from "./outfit-layers.ts";
import { classLayers } from "./class-costume.ts";
import { warriorKit } from "./warrior-kit.ts";
import { evaluate } from "./codex/warrior-v99g/warrior-rig-v99b/motion.mjs";
import { UNIT } from "./units.ts";
import { isNullCanvas } from "./null-canvas.ts";
import { drawFiltered } from "./filter-plate.ts";
import { BODY_REACH } from "./player-reach.ts";
import { draw, skeleton, scale, charge, bolt, impact, arrive, destination } from "./codex/mage/mage.mjs";

import idle from "./codex/mage/stand-a.png?url";
import sprite from "./codex/mage/mage-a.webp?url";
import { makeMageA } from "./mage-a.mjs";
import { guardianStaffOn } from "../../logic/warrior-look.ts";
import { mageAppearance } from "./mage-a-kit.ts";
import face from "./codex/mage/scholar.webp?url";
import coat from "./codex/mage/atlas-jacket.webp?url";
import hat from "./codex/mage/atlas-sky.webp?url";
import hands from "./codex/mage/atlas-focus.webp?url";

type Studio = typeof import("./codex/archer/archer.mjs");
function texture(src: string) {
  const image = new Image();
  image.src = src;
  return image;
}
async function loadScholar() {
  const layers = { mageA:texture(sprite), scholar: texture(face), "atlas-jacket": texture(coat), "atlas-sky": texture(hat), "atlas-focus": texture(hands) };
  const [studio] = await Promise.all([import("./codex/archer/archer.mjs"), ...Object.values(layers).map(image => image.decode())]);
  return { studio, a:makeMageA(layers.mageA), layers: { ...layers, tailor: studio.prepare(layers, "robe") as {bare:HTMLCanvasElement} } };
}
// (G18.12) ภาพชั้นและชุดผ้าที่เตรียมแล้ว (แคนวาส 1435×1096) ใช้ร่วมทุกตัววาดในหน้า: ตัวเตรียมใต้จอโหลดกับโลกใช้ชุดเดียวกัน
// โหลดไม่สำเร็จ = ล้างไว้ให้ครั้งถัดไปลองใหม่ (เหมือนเดิม)
let scholarLoad: ReturnType<typeof loadScholar> | undefined;
let STAND: HTMLImageElement | undefined;
function sharedScholar(): ReturnType<typeof loadScholar> {
  scholarLoad ??= loadScholar().catch((err: unknown) => {
    scholarLoad = undefined;
    throw err;
  });
  return scholarLoad;
}

type Point = { x: number; y: number };
interface Body {
  cleric?: boolean;
  moveStart?: number;
  prev?: Point;
  walked: number;
  carry?: number;
  sampledAt?: number;
  /** (G4.28) rate: ตีไว (ActionEvent.rate) หรือร่ายเวทไวของเวท 541 · เวลาในท่า = เวลาจริง × rate */
  cast?: { start: number; rate: number; duration:number; target?: string; id: string; air?: number; fire:boolean; pillar:boolean; element?:string; launched?:boolean };
  tip?: Point;
}
type Shot = MageBoltEvent & { origin?: Point; d: number; angle: number; last: number };
type Ctx = CanvasRenderingContext2D;
type MagePose = ReturnType<typeof skeleton>;

// Visuals follow the same sync clock as the Warrior layer. Only the room
// decides when a shot exists and which hit it produced.
export class MageArt {
  private portraitCache?: { url: string; canvas: HTMLCanvasElement };

  private stand?: HTMLImageElement;
  private art?: Awaited<ReturnType<typeof loadScholar>>;
  private pending = false;
  private load() {
    this.stand ??= (STAND ??= texture(idle));
    if (this.art || this.pending) return;
    this.pending = true;
    void sharedScholar().then(art => { this.art = art; })
      .catch(err => console.warn("Mage 03 layers unavailable", err))
      .finally(() => { this.pending = false; });
  }
  /** (G5.91) โหลดภาพชั้นไว้ก่อน (ยังไม่มีตัวไหนเป็นนักเวท) · ready() บอกว่าครบหรือยัง */
  preload() { this.load(); }
  private kit(studio: Studio, bits: number) {
    const kit = { ...studio.defaults.mage };
    if (bits & 1) { kit.body = "wolf"; kit.shoulders = "none"; kit.wrists = "steel"; }
    if (bits & 2) { kit.legs = "wolf"; kit.feet = "wolf"; }
    if (bits & 4) kit["right-hand"] = "wolf";
    if (bits & 8) kit["left-hand"] = "wolf";
    if (!hasMain(bits)) kit["right-hand"]="none";
    if (!hasOff(bits)) kit["left-hand"]="none";
    return kit;
  }
  drawPortrait(c: Ctx, img: PortraitImages, bits: number, mage: boolean, customHead?: import("./character-look.ts").CharacterHead, starter=false, novice=false) {
    const outfit03 = classLayers(outfitLayers(img,bits,customHead?.key),bits,novice);
    const base = { customHead: fittedHead(customHead, outfit03, mage ? "wizard" : "steel"), face:img.idle, parts:img.rig, shield:img.wolfShield, outfit03 };
    if (!mage) {
      draw(c,base,"warrior",warriorKit(bits),outfit03?.solarLion?solarIdle(evaluate("idle",0)):evaluate("idle",0),204,498,1,1);
      return true;
    }
    if (!this.art) return false;
    const {studio,layers} = this.art;
    const kit = this.kit(studio,bits);
    const look=mageAppearance(this.art.a,bits,outfit03,base.customHead,layers.tailor.bare);
    if (customHead || look.classHead || import.meta.env?.MODE==="queen-fit") kit.head = "none";
    const pose = studio.rig(kit,{walk:false,ms:0,distance:0});
    const {customHead:portraitHead,motion}=look.forPose(pose);
    const wide=outfit03?.wideStaff || outfit03?.pineMage;
    studio.actor(c,{...layers,...base,outfit03:look.outfit03,customHead:portraitHead},"mage",kit,guardianStaffOn(bits)?233:wide?208:204,507,wide ? .94 : 1,1,false,motion);
    return true;

  }
  portrait() {
    if (!this.portraitCache) {
      const stand = this.stand ??= texture(idle);
      if (!stand.complete || !stand.naturalWidth) return;
      const canvas = document.createElement("canvas");
      canvas.width = 388;
      canvas.height = 524;
      canvas.getContext("2d")!.drawImage(stand,0,0);
      this.portraitCache = { canvas, url: idle };
    }
    return this.portraitCache;
  }

  private bodies = new Map<string, Body>();
  private shots = new Map<string, Shot>();
  private bursts: (Point & { at: number; sunAngle?:number })[] = [];

  isCleric(id:string) {return !!this.bodies.get(id)?.cleric;}
  set(id: string, active: boolean, sun=false) {
    if (!active) {
      if (this.bodies.delete(id)) {
        for (const [k,b] of this.shots) if (b.actorId === id) this.shots.delete(k);
      }
    } else if (!this.bodies.has(id) || this.isCleric(id)!==sun) {
      if(sun) void cleric.ready(); else this.load();
      this.bodies.set(id, { walked: 0, cleric:sun });
    }
  }

  has(id: string) { return this.bodies.has(id); }
  /** (G18.12) ภาพชั้นของ Mage โหลดครบ (ตัวเตรียมใต้จอโหลดรอจนพร้อม) · ต้อง set() ก่อนจึงเริ่มโหลด */
  ready() { return !!this.art; }

  cancel(id: string) {
    const body = this.bodies.get(id);
    if (body) body.cast = undefined;
  }

  cast(e: ActionEvent, start: number, rate = eventRate(e)) {
    const body = this.bodies.get(e.actorId);
    if (body) { delete body.tip; body.cast = { start, ...mageClock(e.moveId,rate), target: e.targetId, id: e.actionId, element:isEarthCast(e.moveId) || elementSpell(e.moveId) || e.moveId.endsWith(".advanced") ? e.moveId : undefined, fire:e.moveId===FIRE_BALL || e.moveId===FLAME_PILLAR, pillar:e.moveId===FLAME_PILLAR, ...(e.targetId || e.angle === undefined || e.moveId !== MAGE_BASIC.moveId ? {} : { air: e.angle }) }; }
  }

  spellTip(actorId:string,actionId:string): Point | undefined {
    const body=this.bodies.get(actorId);
    return body?.cast?.id===actionId ? body.tip : undefined;
  }

  launch(e: MageBoltEvent, start: number) {
    const body = this.bodies.get(e.actorId);
    const tip = body?.cast?.id === e.actionId ? body.tip : undefined;
    if ((body?.cleric || e.fireBall) && body?.cast?.id===e.actionId) body.cast.launched=true;
    this.shots.set(e.actionId, { ...e, launchedAt: start*1000, ...(tip ?? {}), ...(body?.cleric ? {origin:tip ?? {x:e.x,y:e.y}} : {}), d: 0, angle: 0, last: start });
  }

  contact(id: string, now: number, monsters: Map<string, SlimeView>, hitId?: string) {
    const shot = this.shots.get(id);
    if (!shot) return;
    // (G3.14) ยิงลมไม่มีเป้า: แตกที่ตัวที่โดน
    const target = monsters.get(shot.targetId || (hitId ?? ""));
    if (!shot.fireBall) this.bursts.push({ ...(target ? this.aim(target) : { x: shot.x, y: shot.y }), ...(shot.origin?{sunAngle:shot.angle}:{}), at: now });
    this.shots.delete(id);
  }

  private aim(m: SlimeView): Point {
    return { x: m.wx, y: m.wy - (AIM_HEIGHT[MONSTER_TYPES[m.typeId]?.codexKey ?? ""] ?? 30) };
  }

  draw(ctx: Ctx, img: WorldImages, p: WarriorView, now: number, calm: boolean, monsters: Map<string, SlimeView>) {
    const body = this.bodies.get(p.id)!;

    const alive = p.life.kind === "alive";
    if (body.cast && (!alive || (now-body.cast.start)*1000 >= body.cast.duration || (p.rigBits & 4))) body.cast = undefined;
    const target = body.cast?.target ? monsters.get(body.cast.target) : undefined;
    // (G2.17) ยิงลม: หันตามทิศที่ยิง
    const air = body.cast?.air === undefined ? 0 : Math.cos(body.cast.air);
    const side = target && Math.abs(target.wx-p.wx)>3 ? Math.sign(target.wx-p.wx) : Math.abs(air) > .01 ? Math.sign(air) : p.facing;
    const moving = alive && (p.isSelf ? p.walkIntent : p.moving);
    body.carry=carryWeight(body.carry ?? 0,moving,now-(body.sampledAt ?? now));
    body.sampledAt=now;
    if (body.prev && moving) {
      const dx = p.wx-body.prev.x;
      body.walked += Math.min(26, Math.hypot(dx,p.wy-body.prev.y)) * (dx*side < -.1 ? -1 : 1);
    }
    body.prev = { x:p.wx, y:p.wy };
    const elapsed = body.cast ? Math.max(0,(now-body.cast.start)*1000) : 0;
    const ms = body.cast?.fire || body.cast?.element ? firePhase(elapsed,body.cast.rate) : elapsed*(body.cast?.rate ?? 1);

    // The art surface is in demo units. Positions in messages stay in world pixels.
    ctx.save();
    ctx.translate(p.x,p.y);
    if (!alive) { ctx.rotate(-side*1.13); ctx.globalAlpha *= .68; }
    if(body.cleric) {
      const aim=target ? clericAim({x:p.wx,y:p.wy},this.aim(target))
        : body.cast?.air===undefined ? 0 : Math.min(36,Math.max(-34,Math.asin(Math.sin(body.cast.air))*180/Math.PI));
      cleric.paint(ctx,p,body,now,elapsed*(body.cast?.rate??1)/(CLERIC_CLOCK*MAGE_RATE),moving,side,aim,calm);
      ctx.restore();
      return;
    }
    const flash = !calm && p.hurt && now-p.hurt.time < .1 ? "brightness(1.45)" : undefined;
    // (G18.93) แสงขาวตอนโดนผ่านแผ่นรอง (filter-plate.ts): กรอบ = BODY_REACH รอบเท้า รวมตอนร่าย (H วัดทุกท่ารวมร่ายแล้วอยู่ในกรอบ: บันทึก G18.92 19:05)
    const box = { left: -BODY_REACH.side, right: BODY_REACH.side, top: -BODY_REACH.up, bottom: BODY_REACH.down };
    if (!this.art) {
      const stand = this.stand;
      if (stand?.complete && stand.naturalWidth) drawFiltered(ctx, flash, box, (c) => {
        c.scale(side*scale/UNIT,scale/UNIT);
        c.drawImage(stand,-204,-507);
      });
      ctx.restore();
      return;
    }
    const {studio,layers} = this.art;
    const kit = this.kit(studio,p.rigBits);
    if (p.look.head) kit.head = "none";
    const motion = {kit,moving,time:now*1000,gait:"jog" as const,walked:body.walked,carry:body.carry};
    const castPose = (phase: number) => magePose(studio,motion,phase);
    const worn = classLayers(outfitLayers(img,p.rigBits,p.look.head?.key),p.rigBits);
    const look=mageAppearance(this.art.a,p.rigBits,worn,fittedHead(p.look.head,worn,"wizard"),layers.tailor.bare);
    if(look.classHead || import.meta.env?.MODE==="queen-fit") kit.head="none";
    const {outfit03}=look;
    // The star staff's crystal is 111 rig units above the hand. Equipped staves use their own socket.
    const socket = outfit03?.staff ? (outfit03.focus ?? focus)
      : (pose: MagePose) => at(pose.right.hand,0,-111*(pose.projection ?? 1));
    // (G18.92) ปลายคทาตอนปล่อยเวท: ลูกเวทออกจากจุดนี้ (launch · spellTip)
    const castTip = () => {
      const tip = socket(castPose(500));
      body.tip = { x:p.wx+side*tip.x*scale, y:p.wy+tip.y*scale };
    };
    if (isNullCanvas(ctx)) {
      // (G18.92) นอกจอ (canvas เปล่า): เดินสถานะและเตรียมชุดกับหัวครบแล้ว (เริ่มโหลดภาพตามเดิม) ข้ามงานวาด
      // สถานะที่งานวาดเก็บไว้มีแค่ปลายคทาระหว่างร่าย
      if (body.cast && castPose(ms).crystal) castTip();
      ctx.restore();
      return;
    }
    const r = magePose(studio,motion,body.cast ? ms : undefined);

    const {customHead,motion:actorMotion}=look.forPose(r);
    drawFiltered(ctx, flash, box, (ctx) => {
    studio.actor(ctx,{...layers,outfit03,customHead,face:img.idle,parts:img.rig,shield:img.wolfShield,shadow:img.shadow},
      "mage",kit,0,0,scale/UNIT,side,true,actorMotion);
    if (alive && hasMain(p.rigBits) && p.forgeLevel >= 7) {
      // Forge glow (+7 and up) rides the staff tip, same as the Warrior blade and Archer bow.
      const tip = socket(r);
      ctx.save();
      ctx.scale(side*scale/UNIT,scale/UNIT);
      forgeGlow(ctx,tip.x,tip.y,p.forgeLevel,now,calm,!!body.cast);
      ctx.restore();
    }
    if (body.cast && r.crystal) {
      r.crystal = socket(r);
      ctx.scale(side*scale/UNIT,scale/UNIT);
      if (body.cast.fire || body.cast.element) {
        const u=elapsed*body.cast.rate/FIRE_CAST_MS;
        const cover=(r.left as typeof r.left & {cover?:Point & {a:number}}).cover;
        if(outfit03?.book && cover) firePages(ctx,cover,u);
        const head=socket(r);
        ctx.translate(head.x,head.y);
        ctx.scale(1/scale,1/scale);
        if(body.cast.element) elementCharge(ctx,body.cast.element,u,calm);
        else if(!body.cast.launched) fireCharge(ctx,{x:0,y:0},u,calm,!body.cast.pillar);
      } else charge(ctx,r,ms,calm);
      castTip();
    }
    });
    ctx.restore();
  }

  front(ctx: Ctx, now: number, calm: boolean, monsters: Map<string, SlimeView>) {
    if (!this.shots.size && !this.bursts.length) return;
    ctx.save();
    ctx.scale(1/UNIT,1/UNIT);
    for (const [id,b] of this.shots) {
      const t = monsters.get(b.targetId);
      if (b.air ? Math.hypot(b.air.x-b.x,b.air.y-b.y) < 1 || now-b.launchedAt/1000 > 1.25
          : !t || t.hp <= 0 || b.d > 730 || now-b.launchedAt/1000 > 1.25) {
        this.shots.delete(id);
        continue;
      }
      const a = b.air ?? this.aim(t!);
      const d = Math.hypot(a.x-b.x,a.y-b.y);
      const step = Math.min(d, Math.max(0,now-b.last)*MAGE_SPEED);
      b.last=now;
      b.angle=Math.atan2(a.y-b.y,a.x-b.x);
      b.x+=Math.cos(b.angle)*step;
      b.y+=Math.sin(b.angle)*step;
      b.d+=step;
      if (b.origin) cleric.flight(ctx,b,b.origin,now*1000-b.launchedAt,calm);
      else if (b.fireBall) fireFlight(ctx,b,now*1000-b.launchedAt,calm,true);
      else bolt(ctx,b,calm);
    }
    this.bursts = this.bursts.filter(b=>now-b.at<.26);
    for (const b of this.bursts) {
      if(b.sunAngle!==undefined){ cleric.burst(ctx,b,b.sunAngle,(now-b.at)*1000,calm);continue; }
      ctx.save();
      ctx.translate(b.x,b.y);ctx.scale(scale,scale);ctx.translate(-destination.x,-destination.y);
      impact(ctx,arrive+(now-b.at)*1000,calm);
      ctx.restore();
    }
    ctx.restore();
  }
}
