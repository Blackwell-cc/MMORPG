// ตัววาดรูปทรงชั่วคราว: วงกลม วงรี สี่เหลี่ยม เส้น และตัวเลขธรรมดาเท่านั้น ไม่ใช่ภาพจริง
// ใช้ทดสอบว่าระบบทำงาน จนกว่าเจ้าของอนุมัติภาพของ Codex
import Phaser from "phaser";
import type { AreaShape, MonsterMode } from "@upclass/shared";
import type { DropClaim } from "../logic/world-rules.ts";
import { TH } from "../logic/text-th.ts";
import {
  DEPTH,
  type DamageSpec,
  type DropSprite,
  type MonsterSprite,
  type PlayerSprite,
  type SwingSpec,
  type TelegraphHandle,
  type WorldRenderer,
} from "../view/renderer.ts";

export const FONT = '"Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif';
const TEXT_RES = Math.min(2, globalThis.devicePixelRatio || 1);

const COLOR = {
  ground: 0x3f6b45,
  groundLine: 0x4a7a50,
  border: 0x24402a,
  self: 0xffd166,
  other: 0x8ecae6,
  outline: 0x1b1b1b,
  hpBack: 0x2b2b2b,
  hpPlayer: 0x52b788,
  hpMonster: 0xe63946,
  slime: 0x7bd389,
  slimeEdge: 0x2d6a4f,
  windup: 0xf4a261,
  target: 0xffe066,
  hostile: 0xff3b30,
  friendly: 0xfff3b0,
  swingBasic: 0xffffff,
  swingSkill: 0xffb703,
  dropMine: 0xffd166,
  dropOther: 0x9a9a9a,
  dropFree: 0xf1faee,
} as const;

/** แถบเลือดเล็ก ๆ เหนือหัว */
class HpBar {
  private readonly back: Phaser.GameObjects.Rectangle;
  private readonly fill: Phaser.GameObjects.Rectangle;

  constructor(
    scene: Phaser.Scene,
    container: Phaser.GameObjects.Container,
    y: number,
    private readonly width: number,
    color: number,
  ) {
    this.back = scene.add.rectangle(0, y, width + 2, 6, COLOR.hpBack).setStrokeStyle(1, COLOR.outline);
    this.fill = scene.add.rectangle(-width / 2, y, width, 4, color).setOrigin(0, 0.5);
    container.add([this.back, this.fill]);
  }

  set(hp: number, maxHp: number): void {
    const ratio = maxHp > 0 ? Math.min(1, Math.max(0, hp / maxHp)) : 0;
    this.fill.width = this.width * ratio;
  }
}

class PlaceholderPlayer implements PlayerSprite {
  private readonly root: Phaser.GameObjects.Container;
  private readonly nose: Phaser.GameObjects.Arc;
  private readonly label: Phaser.GameObjects.Text;
  private readonly hp: HpBar;
  private labelText = "";

  constructor(
    scene: Phaser.Scene,
    private readonly isSelf: boolean,
  ) {
    const body = scene.add.circle(0, 0, 18, isSelf ? COLOR.self : COLOR.other).setStrokeStyle(3, COLOR.outline);
    this.nose = scene.add.circle(14, 0, 5, COLOR.outline);
    this.label = scene.add
      .text(0, -46, "", { fontFamily: FONT, fontSize: "14px", color: "#ffffff", stroke: "#000000", strokeThickness: 3, resolution: TEXT_RES })
      .setOrigin(0.5, 1);
    this.root = scene.add.container(0, 0, [body, this.nose, this.label]).setDepth(DEPTH.actor);
    this.hp = new HpBar(scene, this.root, -30, 40, COLOR.hpPlayer);
  }

  setPosition(x: number, y: number): void {
    this.root.setPosition(x, y).setDepth(DEPTH.actor + y / 10000);
  }

  setFacing(angle: number): void {
    this.nose.setPosition(Math.cos(angle) * 14, Math.sin(angle) * 14);
  }

  setHp(hp: number, maxHp: number): void {
    this.hp.set(hp, maxHp);
  }

  setLabel(name: string, level: number): void {
    const text = `${name}${this.isSelf ? ` (${TH.you})` : ""} · ${TH.level(level)}`;
    if (text !== this.labelText) {
      this.labelText = text;
      this.label.setText(text);
    }
  }

  setDisconnected(disconnected: boolean): void {
    this.root.setAlpha(disconnected ? 0.4 : 1);
  }

  destroy(): void {
    this.root.destroy();
  }
}

class PlaceholderMonster implements MonsterSprite {
  private readonly root: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Ellipse;
  private readonly ring: Phaser.GameObjects.Arc;
  private readonly hp: HpBar;
  private mode: MonsterMode = "idle";
  private flashUntil = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.ring = scene.add.circle(0, 2, 30).setStrokeStyle(2, COLOR.target).setFillStyle(0, 0).setVisible(false);
    this.body = scene.add.ellipse(0, 0, 46, 32, COLOR.slime).setStrokeStyle(3, COLOR.slimeEdge);
    this.root = scene.add.container(0, 0, [this.ring, this.body]).setDepth(DEPTH.actor);
    this.hp = new HpBar(scene, this.root, -26, 40, COLOR.hpMonster);
  }

  setPosition(x: number, y: number): void {
    this.root.setPosition(x, y).setDepth(DEPTH.actor + y / 10000);
  }

  setFacing(_angle: number): void {
    // วงรีไม่มีหน้า ภาพจริงของ Codex ค่อยใช้ค่านี้
  }

  setHp(hp: number, maxHp: number): void {
    this.hp.set(hp, maxHp);
  }

  setMode(mode: MonsterMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.root.setAlpha(mode === "dead" ? 0.3 : 1);
    if (this.scene.time.now >= this.flashUntil) this.applyFill();
  }

  flashHit(critical: boolean): void {
    this.body.setFillStyle(0xffffff);
    this.flashUntil = this.scene.time.now + 70;
    this.scene.time.delayedCall(70, () => this.applyFill());
    this.scene.tweens.add({ targets: this.body, scale: { from: critical ? 1.25 : 1.12, to: 1 }, duration: 140, ease: "Quad.easeOut" });
  }

  setTargeted(targeted: boolean): void {
    this.ring.setVisible(targeted);
  }

  destroy(): void {
    this.scene.tweens.killTweensOf(this.body);
    this.root.destroy();
  }

  private applyFill(): void {
    if (!this.body.active) return;
    this.body.setFillStyle(this.mode === "windup" ? COLOR.windup : COLOR.slime);
  }
}

class PlaceholderDrop implements DropSprite {
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly root: Phaser.GameObjects.Container;
  private claim: DropClaim | undefined;

  constructor(scene: Phaser.Scene, qty: number) {
    this.box = scene.add.rectangle(0, 0, 14, 14, COLOR.dropFree).setStrokeStyle(2, COLOR.outline);
    const parts: Phaser.GameObjects.GameObject[] = [this.box];
    if (qty > 1) {
      parts.push(
        scene.add
          .text(10, 4, `×${qty}`, { fontFamily: FONT, fontSize: "12px", color: "#ffffff", stroke: "#000000", strokeThickness: 3, resolution: TEXT_RES })
          .setOrigin(0, 0.5),
      );
    }
    this.hint = scene.add
      .text(0, -16, "F", { fontFamily: FONT, fontSize: "13px", color: "#ffe066", stroke: "#000000", strokeThickness: 3, resolution: TEXT_RES })
      .setOrigin(0.5, 1)
      .setVisible(false);
    parts.push(this.hint);
    this.root = scene.add.container(0, 0, parts).setDepth(DEPTH.drop);
  }

  setPosition(x: number, y: number): void {
    this.root.setPosition(x, y);
  }

  setClaim(claim: DropClaim): void {
    if (claim === this.claim) return;
    this.claim = claim;
    this.box.setFillStyle(claim === "mine" ? COLOR.dropMine : claim === "other" ? COLOR.dropOther : COLOR.dropFree);
  }

  setInRange(inRange: boolean): void {
    this.hint.setVisible(inRange);
  }

  destroy(): void {
    this.root.destroy();
  }
}

/** วาดรูปทรงของพื้นที่ท่าลง Graphics ตามสัดส่วน scale (1 = เต็มพื้นที่) */
function traceArea(g: Phaser.GameObjects.Graphics, area: AreaShape, scale: number): void {
  if (area.shape === "circle") {
    g.beginPath();
    g.arc(area.x, area.y, Math.max(0.5, area.radius * scale), 0, Math.PI * 2);
    g.closePath();
  } else if (area.shape === "cone") {
    // สมมติว่า spread คือความกว้างทั้งหมดของกรวย (ไม่ใช่ครึ่งเดียว) และ x,y คือปลายกรวย
    g.slice(area.x, area.y, Math.max(0.5, area.radius * scale), area.angle - area.spread / 2, area.angle + area.spread / 2);
  } else {
    // สมมติว่า x,y คือจุดเริ่มของแนว ยื่นออกไปตาม angle ยาว length กว้าง width (กึ่งกลางอยู่บนแนว)
    const len = Math.max(0.5, area.length * scale);
    const cos = Math.cos(area.angle);
    const sin = Math.sin(area.angle);
    const hw = area.width / 2;
    const pts = [
      [0, -hw],
      [len, -hw],
      [len, hw],
      [0, hw],
    ].map(([u, v]) => new Phaser.Math.Vector2(area.x + u! * cos - v! * sin, area.y + u! * sin + v! * cos));
    g.beginPath();
    g.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i]!.x, pts[i]!.y);
    g.closePath();
  }
}

class PlaceholderTelegraph implements TelegraphHandle {
  private readonly g: Phaser.GameObjects.Graphics;
  private last = -1;

  constructor(
    scene: Phaser.Scene,
    private readonly area: AreaShape,
    private readonly hostile: boolean,
  ) {
    this.g = scene.add.graphics().setDepth(DEPTH.telegraph);
    this.setProgress(0);
  }

  setProgress(progress: number): void {
    const p = Math.round(progress * 100) / 100;
    if (p === this.last) return;
    this.last = p;
    const color = this.hostile ? COLOR.hostile : COLOR.friendly;
    const g = this.g;
    g.clear();
    g.fillStyle(color, this.hostile ? 0.14 : 0.08);
    traceArea(g, this.area, 1);
    g.fillPath();
    g.lineStyle(2, color, this.hostile ? 0.9 : 0.4);
    traceArea(g, this.area, 1);
    g.strokePath();
    if (p > 0) {
      g.fillStyle(color, this.hostile ? 0.38 : 0.16);
      traceArea(g, this.area, p);
      g.fillPath();
    }
  }

  destroy(): void {
    this.g.destroy();
  }
}

export class PlaceholderWorld implements WorldRenderer {
  constructor(private readonly scene: Phaser.Scene) {}

  createGround(width: number, height: number): void {
    const s = this.scene;
    s.add.rectangle(width / 2, height / 2, width, height, COLOR.ground).setStrokeStyle(4, COLOR.border).setDepth(DEPTH.ground);
    const g = s.add.graphics().setDepth(DEPTH.ground);
    g.lineStyle(1, COLOR.groundLine, 0.6);
    for (let x = 100; x < width; x += 100) g.lineBetween(x, 0, x, height);
    for (let y = 100; y < height; y += 100) g.lineBetween(0, y, width, y);
  }

  createPlayer(init: { id: string; isSelf: boolean }): PlayerSprite {
    return new PlaceholderPlayer(this.scene, init.isSelf);
  }

  createMonster(_init: { id: string; typeId: string }): MonsterSprite {
    return new PlaceholderMonster(this.scene);
  }

  createDrop(init: { id: string; itemTypeId: string; qty: number }): DropSprite {
    return new PlaceholderDrop(this.scene, init.qty);
  }

  createTelegraph(area: AreaShape, opts: { hostile: boolean }): TelegraphHandle {
    return new PlaceholderTelegraph(this.scene, area, opts.hostile);
  }

  playSwing(spec: SwingSpec): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.swing).setPosition(spec.from.x, spec.from.y);
    const color = spec.kind === "skill" ? COLOR.swingSkill : COLOR.swingBasic;
    const a0 = spec.angle - spec.arc / 2;
    const a1 = spec.angle + spec.arc / 2;
    const inner = spec.reach * 0.45;
    g.fillStyle(color, spec.own ? 0.75 : 0.5);
    g.beginPath();
    g.arc(0, 0, spec.reach, a0, a1, false);
    g.arc(0, 0, inner, a1, a0, true);
    g.closePath();
    g.fillPath();
    this.scene.tweens.add({
      targets: g,
      alpha: { from: 1, to: 0 },
      scale: { from: 0.85, to: 1.05 },
      duration: spec.durationMs,
      ease: "Quad.easeOut",
      onComplete: () => g.destroy(),
    });
  }

  showDamage(spec: DamageSpec): void {
    const color = spec.onSelf ? "#ff6b6b" : spec.critical ? "#ffd60a" : "#ffffff";
    const text = this.scene.add
      .text(spec.at.x + (Math.random() - 0.5) * 16, spec.at.y - 28, `${spec.amount}${spec.critical ? "!" : ""}`, {
        fontFamily: FONT,
        fontSize: spec.critical ? "26px" : "19px",
        fontStyle: "bold",
        color,
        stroke: "#000000",
        strokeThickness: 4,
        resolution: TEXT_RES,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.damage);
    this.scene.tweens.add({
      targets: text,
      y: text.y - 38,
      alpha: { from: 1, to: 0 },
      duration: 780,
      ease: "Cubic.easeOut",
      onComplete: () => text.destroy(),
    });
  }
}
