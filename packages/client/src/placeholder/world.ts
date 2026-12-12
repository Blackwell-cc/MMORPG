// ตัววาดรูปทรงชั่วคราว: วงกลม วงรี สี่เหลี่ยม เส้น และตัวเลขธรรมดาเท่านั้น ไม่ใช่ภาพจริง
// ใช้ทดสอบว่าระบบทำงาน จนกว่าเจ้าของอนุมัติภาพของ Codex
import Phaser from "phaser";
import type { AreaShape, MonsterMode } from "@upclass/shared";
import { PROP_DEFS, type MapLayout, type PropPlacement } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { DropClaim } from "../logic/world-rules.ts";
import { TH } from "../logic/text-th.ts";
import {
  DEPTH,
  type DamageSpec,
  type DropSprite,
  type LifePose,
  type MonsterSprite,
  type PlayerSprite,
  type SwingSpec,
  type TelegraphHandle,
  type WorldRenderer,
} from "../view/renderer.ts";

/** ท่าล้มช่วงแรกยาวเท่านี้ ที่เหลือนอนนิ่ง (ตามคำอธิบาย LifePose ใน view/renderer.ts) */
const FALL_MS = 600;
/** ความลึกของภาพตามจุดยึดที่โคน: ตัวที่อยู่ล่างจอบังตัวที่อยู่บน · ใช้ทั้งตัวละครและของประกอบ */
const depthAt = (y: number) => DEPTH.actor + y / 10000;

export const FONT = '"Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif';
const TEXT_RES = Math.min(2, globalThis.devicePixelRatio || 1);

const COLOR = {
  ground: 0x3f6b45,
  groundLine: 0x4a7a50,
  border: 0x24402a,
  self: 0xffd166,
  other: 0x8ecae6,
  trunk: 0x6b4a2f,
  canopy: 0x2f6b3a,
  canopyEdge: 0x1f4a28,
  pine: 0x2a5a3c,
  rock: 0x8a8f86,
  rockEdge: 0x4e534b,
  bush: 0x3f7f45,
  wood: 0x8a6440,
  water: 0x4aa3c7,
  shadow: 0x000000,
  collider: 0xff3df2,
  body: 0x00e5ff,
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
  /** ตัว + จมูก หมุนและจางตามท่าล้ม/ลุก (ป้ายชื่อและแถบเลือดไม่หมุนตาม) */
  private readonly figure: Phaser.GameObjects.Container;
  private readonly nose: Phaser.GameObjects.Arc;
  private readonly label: Phaser.GameObjects.Text;
  private readonly hp: HpBar;
  private labelText = "";
  private disconnected = false;
  private poseKey = "";

  constructor(
    scene: Phaser.Scene,
    private readonly isSelf: boolean,
    showBody: boolean,
  ) {
    const body = scene.add.circle(0, 0, 18, isSelf ? COLOR.self : COLOR.other).setStrokeStyle(3, COLOR.outline);
    this.nose = scene.add.circle(14, 0, 5, COLOR.outline);
    this.figure = scene.add.container(0, 0, [body, this.nose]);
    this.label = scene.add
      .text(0, -46, "", { fontFamily: FONT, fontSize: "14px", color: "#ffffff", stroke: "#000000", strokeThickness: 3, resolution: TEXT_RES })
      .setOrigin(0.5, 1);
    const parts: Phaser.GameObjects.GameObject[] = [this.figure, this.label];
    // ?debug=collide: วงรัศมีตัวที่ใช้ชนจริง (PLAYER.bodyRadius)
    if (showBody) parts.push(scene.add.circle(0, 0, PLAYER.bodyRadius).setStrokeStyle(2, COLOR.body).setFillStyle(0, 0));
    this.root = scene.add.container(0, 0, parts).setDepth(DEPTH.actor);
    this.hp = new HpBar(scene, this.root, -30, 40, COLOR.hpPlayer);
  }

  setPosition(x: number, y: number): void {
    this.root.setPosition(x, y).setDepth(depthAt(y));
  }

  /**
   * ท่าชั่วคราว: ล้ม = เอียงลงนอนใน FALL_MS แล้วจางครึ่งหนึ่ง · ลุก = เอียงกลับตั้งตรงและชัดขึ้นใน PLAYER.getUpMs
   * ใช้ elapsedMs จากฉากเลือกท่าอย่างเดียว ไม่จับเวลาเอง จึงตรงกันทุกเครื่อง
   */
  setLifePose(pose: LifePose): void {
    let tilt = 0;
    let alpha = 1;
    if (pose.kind === "down") {
      const k = Math.min(1, pose.elapsedMs / FALL_MS);
      tilt = (Math.PI / 2) * (1 - (1 - k) * (1 - k));
      alpha = 1 - 0.5 * k;
    } else if (pose.kind === "getUp") {
      const k = Math.min(1, pose.elapsedMs / PLAYER.getUpMs);
      tilt = (Math.PI / 2) * (1 - k * k);
      alpha = 0.5 + 0.5 * k;
    }
    const key = `${tilt.toFixed(3)}:${alpha.toFixed(3)}`;
    if (key === this.poseKey) return;
    this.poseKey = key;
    this.figure.setRotation(tilt).setAlpha(alpha);
    this.figure.setY(tilt * 6);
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
    if (disconnected === this.disconnected) return;
    this.disconnected = disconnected;
    this.root.setAlpha(disconnected ? 0.4 : 1);
  }

  destroy(): void {
    this.root.destroy();
  }
}

/**
 * ของประกอบ 1 ชิ้นเป็นรูปทรงง่าย ๆ จุดยึดอยู่ที่โคน (x, y) · ความลึกเรียงตามโคนแบบเดียวกับตัวละคร
 * ไม่ใช่ภาพจริง ภาพจริงของ Codex อยู่ในพื้นแล้ว (layout.paintedInGround)
 */
function drawProp(scene: Phaser.Scene, p: PropPlacement): Phaser.GameObjects.Container {
  const def = PROP_DEFS[p.id];
  const h = def?.height ?? 60;
  const kind = p.id.replace(/^temp\./, "");
  const parts: Phaser.GameObjects.GameObject[] = [];
  const shadow = (w: number, dy = 0) => parts.push(scene.add.ellipse(0, dy, w, w * 0.34, COLOR.shadow, 0.22));
  if (kind === "tree") {
    shadow(84);
    parts.push(scene.add.rectangle(0, -h * 0.25, 18, h * 0.5, COLOR.trunk).setStrokeStyle(2, COLOR.outline));
    parts.push(scene.add.circle(0, -h + 66, 66, COLOR.canopy, 0.92).setStrokeStyle(3, COLOR.canopyEdge));
  } else if (kind === "pine") {
    shadow(70);
    parts.push(scene.add.rectangle(0, -14, 14, 28, COLOR.trunk).setStrokeStyle(2, COLOR.outline));
    parts.push(scene.add.triangle(0, 0, 0, -h, -52, -24, 52, -24, COLOR.pine, 0.95).setOrigin(0, 0).setStrokeStyle(3, COLOR.canopyEdge));
  } else if (kind === "rock.big" || kind === "rock.small") {
    const big = kind === "rock.big";
    shadow(big ? 170 : 74, big ? -4 : 0);
    parts.push(scene.add.ellipse(0, big ? -40 : -16, big ? 160 : 70, big ? 112 : 48, COLOR.rock).setStrokeStyle(3, COLOR.rockEdge));
  } else if (kind === "bush") {
    shadow(120, -4);
    parts.push(scene.add.ellipse(0, -40, 118, 96, COLOR.bush, 0.95).setStrokeStyle(3, COLOR.canopyEdge));
  } else if (kind === "post") {
    parts.push(scene.add.rectangle(0, -h / 2, 12, h, COLOR.wood).setStrokeStyle(2, COLOR.outline));
  } else if (kind === "sign") {
    parts.push(scene.add.rectangle(0, -h / 2, 10, h, COLOR.wood).setStrokeStyle(2, COLOR.outline));
    parts.push(scene.add.rectangle(10, -h + 22, 62, 24, COLOR.wood).setStrokeStyle(2, COLOR.outline));
  } else if (kind === "water") {
    parts.push(scene.add.circle(0, 0, 58, COLOR.water, 0.75));
  } else {
    parts.push(scene.add.circle(0, -20, 20, COLOR.rock).setStrokeStyle(2, COLOR.outline));
  }
  const c = scene.add.container(p.x, p.y, parts).setScale(p.flip ? -1 : 1, 1);
  // น้ำแบนอยู่ระดับพื้น ไม่บังตัวละคร · ของอื่นเรียงความลึกตามโคน
  c.setDepth(kind === "water" ? DEPTH.ground + 0.5 : depthAt(p.y));
  return c;
}

/** ?debug=collide: เส้นขอบชนทุกชิ้นจากโลกชนจริง (ตัวเดียวกับที่ใช้ทายตำแหน่งและเซิร์ฟเวอร์) + จุดยึด */
function drawColliders(scene: Phaser.Scene, layout: MapLayout, world: CollisionWorld): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics().setDepth(DEPTH.damage - 1);
  g.lineStyle(2, COLOR.collider, 0.95);
  g.fillStyle(COLOR.collider, 0.12);
  for (const c of world.circles) {
    g.fillCircle(c.x, c.y, c.r);
    g.strokeCircle(c.x, c.y, c.r);
  }
  for (const b of world.rects) {
    g.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  }
  g.lineStyle(1, 0xffffff, 0.9);
  for (const p of layout.props) {
    g.lineBetween(p.x - 5, p.y, p.x + 5, p.y);
    g.lineBetween(p.x, p.y - 5, p.x, p.y + 5);
  }
  // จุดเกิดและวงที่ต้องว่าง
  g.lineStyle(2, COLOR.body, 0.7);
  g.strokeCircle(layout.spawn.x, layout.spawn.y, layout.spawn.clearRadius);
  return g;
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
    this.root.setPosition(x, y).setDepth(depthAt(y));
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
  private props: Phaser.GameObjects.GameObject[] = [];
  private showBodies = false;

  constructor(private readonly scene: Phaser.Scene) {}

  setMapLayout(layout: MapLayout, opts: { collision: CollisionWorld; showColliders: boolean }): void {
    for (const o of this.props) o.destroy();
    this.props = layout.props.map((p) => drawProp(this.scene, p));
    this.showBodies = opts.showColliders;
    if (opts.showColliders) this.props.push(drawColliders(this.scene, layout, opts.collision));
  }

  destroy(): void {
    for (const o of this.props) o.destroy();
    this.props = [];
  }

  createGround(width: number, height: number): void {
    const s = this.scene;
    s.add.rectangle(width / 2, height / 2, width, height, COLOR.ground).setStrokeStyle(4, COLOR.border).setDepth(DEPTH.ground);
    const g = s.add.graphics().setDepth(DEPTH.ground);
    g.lineStyle(1, COLOR.groundLine, 0.6);
    for (let x = 100; x < width; x += 100) g.lineBetween(x, 0, x, height);
    for (let y = 100; y < height; y += 100) g.lineBetween(0, y, width, y);
  }

  createPlayer(init: { id: string; isSelf: boolean }): PlayerSprite {
    return new PlaceholderPlayer(this.scene, init.isSelf, this.showBodies);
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
