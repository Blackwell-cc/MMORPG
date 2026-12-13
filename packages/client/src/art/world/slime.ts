// สไลม์บนจอ: ภาพ slime.png ของ Codex ขยับตามท่าในเดโม (กระดึบ ย่อตัว เบียด กระโดดทุบ สะดุ้ง ยุบตัวตอนตาย)
// สูตรท่าทางมาจาก previews/warrior-wide-sweep/app.mjs (drawMonster, bar) และ starter-slime.mjs / slime-slam.mjs
// ตำแหน่ง HP โหมด และการตาย มาจากเซิร์ฟเวอร์ ไฟล์นี้วาดอย่างเดียว
import type { MonsterMode } from "@upclass/shared";
import { clamp, slimeSlamPose, smooth, starterSlimePose } from "./codex/painters.js";
import type { WorldImages } from "./assets.ts";
import { toDemo } from "./units.ts";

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
  private lastMoveAt = Number.NEGATIVE_INFINITY;
  private placed = false;
  private lastTick = 0;

  constructor(
    readonly id: string,
    readonly typeId: string,
  ) {}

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
    this.mode = mode;
  }

  private respawn(): void {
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
    if (this.deadAt !== null && !this.burst && now - this.deadAt >= 0.115) {
      this.burst = true;
      this.hidden = true;
      burstNow = true;
    }
    if (this.slam && now - this.slam.startAt > this.slam.scene.recover + 0.7) this.slam = undefined;
    if (this.bump && now - this.bump.startAt > (this.bump.scene.recover as number) + 0.1) this.bump = undefined;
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
    ctx.save();
    ctx.translate(this.x + ox, this.y + oy - z);
    ctx.rotate(Math.cos(this.knockAngle) * hop * 0.19 + rock);
    ctx.scale((this.faceRight ? -1 : 1) * (1 + hop * 0.24) * widen * sx * SLIME_ART_SCALE, Math.max(0.31, 1 - hop * 0.19) * squash * sy * SLIME_ART_SCALE);
    if (age >= 0 && age < 0.047) ctx.filter = "brightness(0) invert(1)";
    ctx.drawImage(img.slime, -40, -73, 80, 80);
    ctx.restore();
  }

  /** ความสูงที่ลอยอยู่ (ใช้ย่อเงา) */
  lift(now: number): number {
    if (!this.slam) return 0;
    return slimeSlamPose(now - this.slam.startAt, this.slam.scene).z as number;
  }

  /** แถบ HP เหนือหัว จาก bar() ในเดโม (ไม่มีแถบเกราะ เพราะวง 1 ยังไม่มีระบบเกราะ) */
  drawBar(ctx: CanvasRenderingContext2D, now: number): void {
    if (this.hidden || this.hp <= 0) return;
    const width = 70;
    const height = 10;
    const x = this.x - width / 2;
    const y = this.y - 86;
    const recent = now - this.hitAt < 0.14;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, width + 6, height + 6, 8);
    ctx.fillStyle = "#262231";
    ctx.fill();
    ctx.strokeStyle = this.targeted ? "#ffe4a5" : "#746174";
    ctx.lineWidth = 1.35;
    ctx.stroke();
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
