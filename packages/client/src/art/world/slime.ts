import { levelBreak } from "@upclass/shared/rules/monster-shield.ts";
// สไลม์บนจอ: ภาพ slime.png ของ Codex ขยับตามท่าในเดโม (กระดึบ ย่อตัว เบียด กระโดดทุบ สะดุ้ง ยุบตัวตอนตาย)
// สูตรท่าทางมาจาก previews/warrior-wide-sweep/app.mjs (drawMonster, bar) และ starter-slime.mjs / slime-slam.mjs
// ตำแหน่ง HP โหมด และการตาย มาจากเซิร์ฟเวอร์ ไฟล์นี้วาดอย่างเดียว
import type { MonsterMode } from "@upclass/shared";
import { clamp, slimeSlamPose, smooth, starterSlimePose } from "./codex/painters.js";
import type { WorldImages } from "./assets.ts";
import { toDemo } from "./units.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { fieldBoss, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { claimBurst, paintBreak, stunTitle } from "./monster-break.ts";
import { BURST_DONE_S, RigClock, stunMsOf, type StunLook } from "./youngleaf-look.ts";

/**
 * ขนาดภาพสไลม์และเงาเทียบภาพเดิม (Codex V78 "ลดขนาดสไลม์อีก 20%" · V80 คงไว้ครั้งเดียว) ยึดโคนเดิม
 * เฉพาะภาพ: ระยะชน ระยะตี วงเตือน วงล็อกเป้า และแถบ HP ไม่เปลี่ยน · ลูกทีม ก รอบ 9
 */
export const SLIME_ART_SCALE = 0.8;

interface SlamPlay {
  startAt: number;
  /** ฉากเวลาในรูปแบบ SLAM_STUDY (วินาที) ปรับให้กระแทกตรงเวลาโดนของเซิร์ฟเวอร์ */
  scene: { start: number; launch: number; land: number; recover: number; spawn: { x: number; y: number }; landing: { x: number; y: number }; radius: number };
}

interface BumpPlay {
  startAt: number;
  dir: [number, number];
  scene: Record<string, unknown>;
}

export class SlimeView {
  level: number | undefined;
  wx = 0;
  wy = 0;
  /** หันไปทาง +x หรือไม่ ภาพต้นฉบับหันซ้าย */
  faceRight = false;
  hp = 1;
  maxHp = 1;
  fill = 1;
  trail = 1;
  mode: MonsterMode = "idle";
  targeted = false;
  hitAt = Number.NEGATIVE_INFINITY;
  power = 0.53;
  knockAngle = 0;
  deadAt: number | null = null;
  hidden = false;
  /** สร้างภาพแตกตัวไปแล้วหรือยัง */
  burst = false;
  slam: SlamPlay | undefined;
  bump: BumpPlay | undefined;
  protected lastMoveAt = Number.NEGATIVE_INFINITY;
  private placed = false;
  protected lastTick = 0;
  /** (G6.23) ทิศที่ห้องส่งมา (เรเดียน) · faceRight ยังใช้กับภาพสไลม์เดิม */
  facingAngle = Math.PI;
  /** (G6.10) โล่จากสถานะห้อง · shieldMax 0 = ไม่มีโล่ (ไม่วาดหลอด) */
  shield = 0;
  shieldMax = 0;
  /** (G6.10) สตันถึงเวลานี้ (ms เวลาเครื่อง แปลงจากเวลาเซิร์ฟเวอร์) · 0 = ไม่สตัน */
  protected stunUntilMs = 0;
  private breakUntilMs = 0;
  /** (G6.23) นาฬิกาท่า/สตันจากเหตุการณ์ของห้อง (หน่วย ms เวลาเครื่อง) */
  readonly clock: RigClock;
  /** โบนัสระหว่างสตันของชนิดนี้ (ป้ายบนหัว) */
  get bonusPct(): number {
    const def = MONSTER_TYPES[this.typeId];
    return def?.shield ? levelBreak(this.level ?? def.level).bonusPct : 0;
  }
  /** ได้โควตาเล่นช่วงระเบิดของภาพแตกครั้งล่าสุดไหม (monster-break.ts BURST_CAP) */
  private burstSlot = true;

  constructor(
    readonly id: string,
    readonly typeId: string,
  ) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    this.clock = new RigClock(stunMsOf(typeId), (h % 1000) / 1000);
  }

  /** (G6.10) โล่จากสถานะห้อง */
  setShield(shield: number, shieldMax: number): void {
    this.shield = Math.max(0, shield);
    this.shieldMax = Math.max(0, shieldMax);
  }

  /**
   * (G6.10) สตันที่เหลือ (ms) จากสถานะห้อง ณ เวลาเครื่อง now (วินาที)
   * แปลงเป็นเวลาเครื่องครั้งเดียว ขยับเฉพาะเมื่อห้องเปลี่ยนค่าจริง (ต่างเกิน 120 ms) กันภาพสั่นตามเวลาเครือข่าย
   */
  setStun(leftMs: number, now: number): void {
    if (!(leftMs > 0)) {
      this.stunUntilMs = 0;
      this.breakUntilMs = 0;
      return;
    }
    const until = now * 1000 + leftMs;
    if (Math.abs(until - this.stunUntilMs) > 120) this.stunUntilMs = until;
  }

  /** (G6.10) ผลโดนจาก HitEvent: โล่แตก = เล่นภาพแตกครั้งเดียว · stunLeftMs = สตันที่เหลือตอนได้ข้อความ */
  serverHit(now: number, hit: { killed?: boolean; broke?: boolean; stunLeftMs?: number }): void {
    const ms = now * 1000;
    const stunUntil = hit.stunLeftMs && hit.stunLeftMs > 0 ? ms + hit.stunLeftMs : 0;
    if (stunUntil) this.stunUntilMs = stunUntil;
    if (hit.broke) {
      this.burstSlot = claimBurst(this.id, ms);
      this.breakUntilMs = stunUntil;
    }
    if (hit.killed) this.breakUntilMs = 0;
    this.clock.onHit(ms, { ...(hit.killed ? { killed: true } : {}), ...(hit.broke ? { broke: true } : {}), stunUntil });
  }

  /** สตันอยู่ไหม (ภาพ) */
  stunLook(now: number): StunLook | undefined {
    const look = this.clock.stun(now * 1000);
    // ไม่ได้โควตาระเบิด: เลื่อนไปช่วงดาววน (อายุและความยาวเลื่อนเท่ากัน ดาวยังหมุนและจางตอนหมดสตัน)
    if (look && !this.burstSlot && look.age < BURST_DONE_S) return { ...look, age: look.age + BURST_DONE_S, duration: look.duration + BURST_DONE_S };
    return look;
  }

  /** ความสูงตัวบนจอ (หน่วยเดโม) ใช้วางภาพโล่แตก · สไลม์: ภาพ 73 × SLIME_ART_SCALE */
  bodyHeight(): number {
    return 73 * SLIME_ART_SCALE;
  }

  /** ขอบบนของหลอด HP (หน่วยเดโมเทียบเท้า) */
  barOffset(): number {
    return 86;
  }

  /** ตัวคูณขนาดเงา */
  shadowScale(): number {
    return SLIME_ART_SCALE;
  }

  /** (G9.77) ภาพของมอนตัวนี้พร้อมวาดแล้ว (จอโหลดเปลี่ยนแมพรอ) · สไลม์ใช้ภาพที่โหลดก่อนเข้าฉาก */
  artReady(): boolean {
    return true;
  }

  /** (G9.77) ภาพของมอนตัวนี้โหลดพลาด รอขอใหม่ */
  artFailed(): boolean {
    return false;
  }

  /** (G9.77) ภาพยังไม่พร้อม: ส่วนที่ดาวน์โหลดมาแล้ว 0–1 (จอโหลดนับเป็นความคืบหน้า) */
  artProgress(): number {
    return 0;
  }

  get x(): number {
    return toDemo(this.wx);
  }
  get y(): number {
    return toDemo(this.wy);
  }

  moveTo(wx: number, wy: number, now: number): void {
    if (this.placed && Math.hypot(wx - this.wx, wy - this.wy) > 0.01) this.lastMoveAt = now;
    this.placed = true;
    this.wx = wx;
    this.wy = wy;
  }

  setHp(hp: number, maxHp: number): void {
    if (this.maxHp !== maxHp || (this.hidden && hp >= maxHp)) {
      this.fill = hp;
      this.trail = hp;
    }
    this.hp = hp;
    this.maxHp = Math.max(1, maxHp);
  }

  setMode(mode: MonsterMode, now: number): void {
    if (mode === "dead" && this.deadAt === null) this.deadAt = now;
    if (mode !== "dead" && this.hidden && this.hp > 0) this.respawn();
    // (G6.10) สตัน = ท่าที่ค้างถูกยกเลิก (ห้องยกเลิกแล้ว ไม่มีฮิตตามมา)
    if (mode === "stunned") {
      this.slam = undefined;
      this.bump = undefined;
    }
    this.mode = mode;
  }

  protected respawn(): void {
    this.hidden = false;
    this.burst = false;
    this.deadAt = null;
    this.slam = undefined;
    this.bump = undefined;
    this.fill = this.hp;
    this.trail = this.hp;
  }

  get alive(): boolean {
    return this.deadAt === null && !this.hidden;
  }

  hit(now: number, power: number, angle: number, killed: boolean): void {
    this.hitAt = now;
    this.power = power;
    this.knockAngle = angle;
    if (killed && this.deadAt === null) this.deadAt = now;
  }

  startSlam(now: number, elapsedS: number, warnS: number, radiusDemo: number): void {
    // เดโม: เตือน 0.36→1.61 วินาที ลอยตัวที่ 62% ของช่วงเตือน แล้วคืนตัวหลังกระแทก
    const spot = { x: this.x, y: this.y };
    this.slam = {
      startAt: now - elapsedS,
      scene: { start: 0, launch: warnS * 0.624, land: warnS, recover: warnS + 0.5, spawn: spot, landing: spot, radius: radiusDemo },
    };
  }

  startBump(now: number, elapsedS: number, atS: number, durationS: number, toward: { x: number; y: number } | undefined): void {
    let dx = toward ? toward.x - this.x : this.faceRight ? 1 : -1;
    let dy = toward ? toward.y - this.y : 0;
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    // เดโม starter-slime: ย่อตัว 0.21 วินาที เบียด 0.12 วินาที (โดนตอนลงพื้น) คืนตัว 0.44 วินาที ยื่นไปข้างหน้า 34 หน่วย
    const windup = Math.max(0.05, atS - 0.12);
    this.bump = {
      startAt: now - elapsedS,
      dir: [dx, dy],
      scene: {
        start: -10,
        approachEnd: 0,
        launch: windup,
        land: atS,
        recover: Math.max(atS + 0.15, durationS),
        spawn: { x: 0, y: 0 },
        near: { x: 0, y: 0 },
        landing: { x: dx * 34, y: dy * 34 },
      },
    };
  }

  /** อัปเดตแถบ HP ให้ลดลื่นตามเดโม (เขียวตามทันที ส้มตามหลัง) */
  tick(now: number): { burstNow: boolean } {
    const dt = Math.min(0.1, Math.max(0, now - (this.lastTick || now)));
    this.lastTick = now;
    this.fill = this.hp + (this.fill - this.hp) * Math.exp(-15 * dt);
    if (now - this.hitAt > 0.13) this.trail = this.fill + (this.trail - this.fill) * Math.exp(-8 * dt);
    if (this.trail < this.fill) this.trail = this.fill;
    let burstNow = false;
    if (this.deadAt !== null && !this.burst && now - this.deadAt >= (fieldBoss(this.typeId)?.fallMs ?? 115) / 1000) {
      this.burst = true;
      this.hidden = true;
      burstNow = true;
    }
    if (this.slam && now - this.slam.startAt > this.slam.scene.recover + 0.7) this.slam = undefined;
    if (this.bump && now - this.bump.startAt > (this.bump.scene.recover as number) + 0.1) this.bump = undefined;
    this.clock.onState(now * 1000, { mode: this.mode, stunUntil: this.stunUntilMs, hp: this.hp }, this.moving);
    return { burstNow };
  }

  get moving(): boolean {
    return this.lastTick - this.lastMoveAt < 0.15;
  }

  draw(ctx: CanvasRenderingContext2D, img: WorldImages, now: number): void {
    if (this.hidden) return;
    let ox = 0;
    let oy = 0;
    let z = 0;
    let sx = 1;
    let sy = 1;
    let rock = 0;
    if (this.slam) {
      const pose = slimeSlamPose(now - this.slam.startAt, this.slam.scene);
      z = pose.z;
      sx = pose.sx;
      sy = pose.sy;
      rock = pose.rock;
    } else if (this.bump) {
      const pose = starterSlimePose(now - this.bump.startAt, this.bump.scene);
      ox = pose.x;
      oy = pose.y;
      sx = pose.sx;
      sy = pose.sy;
      rock = pose.rock * (this.faceRight ? -1 : 1);
    } else if (this.deadAt === null && this.stunLook(now)) {
      // (G6.10) สตัน: ยุบตัวเป็นแอ่งแล้วเอียงช้า ๆ (ท่าง่ายของสไลม์เดิม ภาพโล่แตกวาดรอบตัว)
      const st = this.stunLook(now)!;
      const sway = Math.sin(st.u * Math.PI * 2 * 1.65);
      sx = 1.12 + 0.03 * sway;
      sy = 0.84 - 0.03 * sway;
      rock = 0.07 * sway;
    } else if (this.moving && this.deadAt === null) {
      // กระดึบติดพื้นตอนเดิน (เดโม starter-slime ช่วง approach: 3 จังหวะต่อ 1.12 วินาที)
      const cycle = Math.sin((now * Math.PI * 6) / 1.12);
      sx = 1 + 0.081 * cycle;
      sy = 1 - 0.14 * cycle;
      rock = -0.055 * cycle;
    }
    const age = now - this.hitAt;
    const u = clamp((age - 0.031) / 0.27, 0, 1);
    const hop = Math.sin(u * Math.PI) * (1 - u) * this.power;
    const death = this.deadAt === null ? 0 : now - this.deadAt;
    const compression = smooth(death / 0.115);
    const recoil = age >= 0 && age < 0.15 ? Math.sin((Math.PI * age) / 0.15) * (1 - age / 0.15) : 0;
    const squash = 1 - 0.4 * compression - 0.19 * recoil;
    const widen = 1 + 0.2 * compression + 0.17 * recoil;
    const stun = this.deadAt === null ? this.stunLook(now) : undefined;
    if (stun) paintBreak(ctx, this.x, this.y, this.bodyHeight(), stun, "back");
    ctx.save();
    ctx.translate(this.x + ox, this.y + oy - z);
    ctx.rotate(Math.cos(this.knockAngle) * hop * 0.19 + rock);
    ctx.scale((this.faceRight ? -1 : 1) * (1 + hop * 0.24) * widen * sx * SLIME_ART_SCALE, Math.max(0.31, 1 - hop * 0.19) * squash * sy * SLIME_ART_SCALE);
    if (age >= 0 && age < 0.047) ctx.filter = "brightness(0) invert(1)";
    ctx.drawImage(img.slime, -40, -73, 80, 80);
    ctx.restore();
    if (stun) paintBreak(ctx, this.x, this.y, this.bodyHeight(), stun, "front");
  }

  /** ความสูงที่ลอยอยู่ (ใช้ย่อเงา) */
  lift(now: number): number {
    if (!this.slam) return 0;
    return slimeSlamPose(now - this.slam.startAt, this.slam.scene).z as number;
  }

  /**
   * แถบ HP เหนือหัว จาก bar() ในเดโม
   * (G6.10) มอนมีโล่: หลอดโล่สีเทาใต้ HP (paint.mjs) · ระหว่างสตันมีป้ายโบนัสและเวลาที่เหลือเหนือหลอด
   */
  drawBar(ctx: CanvasRenderingContext2D, now: number): void {
    if (this.hidden || this.hp <= 0) return;
    const width = isFieldBoss(this.typeId) ? 144 : 70;
    const height = 10;
    const x = this.x - width / 2;
    const stun = this.stunLook(now);
    // ระหว่างสตัน หลอดย้ายลงใต้เท้า เปิดที่ให้คำ BREAK และดาววนเหนือหัว (previews/youngleaf-hunt/paint.mjs paintHealth)
    const y = stun ? this.y + 52 : this.y - this.barOffset();
    const recent = now - this.hitAt < 0.14;
    const shielded = this.shieldMax > 0;
    const extra = shielded ? 6 : 0;
    ctx.save();
    if (stun && this.bonusPct > 0 && now * 1000 < this.breakUntilMs) {
      ctx.font = "bold 12px Tahoma, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.lineJoin = "round";
      const title = stunTitle(this.bonusPct, Math.min(stun.leftMs, this.breakUntilMs - now * 1000));
      ctx.strokeStyle = "#20201d";
      ctx.lineWidth = 3;
      ctx.strokeText(title, this.x, y - 5);
      ctx.fillStyle = "#ffe79d";
      ctx.fillText(title, this.x, y - 5);
    }
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, width + 6, height + 6 + extra, 8);
    ctx.fillStyle = "#262231";
    ctx.fill();
    ctx.strokeStyle = this.targeted ? "#ffe4a5" : "#746174";
    ctx.lineWidth = 1.35;
    ctx.stroke();
    if (shielded) {
      ctx.beginPath();
      ctx.roundRect(x, y + height + 2, width, 4, 1.5);
      ctx.fillStyle = "#45454a";
      ctx.fill();
      const sw = (width * Math.min(this.shield, this.shieldMax)) / this.shieldMax;
      if (sw > 0) {
        ctx.beginPath();
        ctx.roundRect(x, y + height + 2, sw, 4, 1.5);
        ctx.fillStyle = "#bcbec1";
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 5);
    ctx.clip();
    ctx.fillStyle = "#473747";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = recent ? "#ffd695" : "#e9a96d";
    ctx.fillRect(x, y, (width * this.trail) / this.maxHp, height);
    const health = ctx.createLinearGradient(0, y, 0, y + height);
    health.addColorStop(0, "#ff8796");
    health.addColorStop(0.55, "#e75373");
    health.addColorStop(1, "#bf3559");
    const filled = (width * this.fill) / this.maxHp;
    if (filled > 0) {
      ctx.beginPath();
      ctx.roundRect(x, y, filled, height, Math.min(filled / 2, 5));
      ctx.fillStyle = health;
      ctx.fill();
      ctx.fillStyle = "#fff0da98";
      if (filled > 6) ctx.fillRect(x + 3, y + 2, filled - 6, 1.6);
    }
    ctx.restore();
  }
}
