// ตัววาดรูปทรงชั่วคราว: วงกลม วงรี สี่เหลี่ยม เส้น และตัวเลขธรรมดาเท่านั้น ไม่ใช่ภาพจริง
// ใช้ทดสอบว่าระบบทำงาน จนกว่าเจ้าของอนุมัติภาพของ Codex
import Phaser from "phaser";
import type { AreaShape, MonsterMode } from "@upclass/shared";
import { propDefsOf, type MapLayout, type PropDef, type PropPlacement } from "@upclass/shared/data/maps.ts";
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
  type NpcInit,
  type NpcSprite,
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
  copper: 0x9c5b2e,
  birchTrunk: 0xd8d2c0,
  birchLeaf: 0x6f9a3e,
  iris: 0x8f6bd6,
  daisy: 0xf4f1e6,
  hedge: 0x2c5a33,
  stone: 0x9b9a8e,
  stoneTop: 0xb8b7ab,
  cloth: 0xc9b48a,
  deck: 0x9a7048,
  deckLine: 0x6e4c2e,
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

/** หน้าตาชั่วคราวของของประกอบแต่ละชนิด (ผัง v64 ของ Codex) · ชนิดที่ไม่รู้จักวาดเป็นก้อนตามขอบชน */
type PropLook = "tree" | "pine" | "shrub" | "flower" | "rock" | "fence" | "wood" | "sign" | "hedge" | "water" | "bridge" | "block";
const LOOKS: Readonly<Record<string, PropLook>> = {
  oak: "tree",
  elm: "tree",
  birch: "tree",
  copper: "tree",
  spruce: "pine",
  fern: "shrub",
  bush: "shrub",
  iris: "flower",
  daisy: "flower",
  rock: "rock",
  cliff: "rock",
  rail: "fence",
  stump: "wood",
  log: "wood",
  sign: "sign",
  bridge: "bridge",
};
function lookOf(id: string): PropLook {
  if (id.startsWith("edge-")) return "hedge";
  if (id.startsWith("stream-")) return "water";
  return LOOKS[id] ?? "block";
}

interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const overlaps = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** ขอบเขตขอบชนของชนิดนี้ เทียบจุดยึด (ยังไม่กลับซ้ายขวา) */
function colliderBox(def: PropDef | undefined): Box {
  const out = { x0: 0, y0: 0, x1: 0, y1: 0 };
  for (const c of def?.colliders ?? []) {
    const hw = c.shape === "circle" ? c.r : c.w / 2;
    const hh = c.shape === "circle" ? c.r : c.h / 2;
    out.x0 = Math.min(out.x0, c.dx - hw);
    out.x1 = Math.max(out.x1, c.dx + hw);
    out.y0 = Math.min(out.y0, c.dy - hh);
    out.y1 = Math.max(out.y1, c.dy + hh);
  }
  return out;
}

/** ขอบเขตบนแมพที่ของชิ้นนี้อาจวาดทับ (ภาพรวมขอบชน) ใช้ตัดสินว่าอยู่ใกล้กล้องหรือไม่ */
function propBounds(p: PropPlacement, defs: Readonly<Record<string, PropDef>>): Box {
  const def = defs[p.id];
  const h = def?.height ?? 60;
  const cb = colliderBox(def);
  const half = Math.max(Math.abs(cb.x0), Math.abs(cb.x1), h * 0.3, 40);
  return { x0: p.x - half, x1: p.x + half, y0: p.y + Math.min(cb.y0, -h) - 8, y1: p.y + Math.max(cb.y1, 0) + 16 };
}

/**
 * ของประกอบ 1 ชิ้นเป็นรูปทรงง่าย ๆ จุดยึดอยู่ที่โคน (x, y) · ความลึกเรียงตามโคนแบบเดียวกับตัวละคร
 * น้ำและสะพานแบนอยู่ระดับพื้น ไม่บังตัวละคร · ไม่ใช่ภาพจริงของ Codex
 */
function drawProp(scene: Phaser.Scene, p: PropPlacement, defs: Readonly<Record<string, PropDef>>): Phaser.GameObjects.Container {
  const def = defs[p.id];
  const h = def?.height ?? 60;
  const look = lookOf(p.id);
  const parts: Phaser.GameObjects.GameObject[] = [];
  const shadow = (w: number, dy = 0) => parts.push(scene.add.ellipse(0, dy, w, w * 0.34, COLOR.shadow, 0.22));
  const cb = colliderBox(def);
  switch (look) {
    case "tree": {
      const r = Math.min(80, Math.max(50, h * 0.24));
      const leaf = p.id === "copper" ? COLOR.copper : p.id === "birch" ? COLOR.birchLeaf : COLOR.canopy;
      shadow(r * 1.5);
      parts.push(scene.add.rectangle(0, -h * 0.25, 18, h * 0.5, p.id === "birch" ? COLOR.birchTrunk : COLOR.trunk).setStrokeStyle(2, COLOR.outline));
      parts.push(scene.add.circle(0, -h + r, r, leaf, 0.92).setStrokeStyle(3, COLOR.canopyEdge));
      break;
    }
    case "pine":
      shadow(70);
      parts.push(scene.add.rectangle(0, -14, 14, 28, COLOR.trunk).setStrokeStyle(2, COLOR.outline));
      parts.push(scene.add.triangle(0, 0, 0, -h, -h * 0.2, -24, h * 0.2, -24, COLOR.pine, 0.95).setOrigin(0, 0).setStrokeStyle(3, COLOR.canopyEdge));
      break;
    case "shrub": {
      const w = Math.max(48, (cb.x1 - cb.x0) * 2.2);
      shadow(w, -2);
      parts.push(scene.add.ellipse(0, -h * 0.4, w, h * 0.75, COLOR.bush, 0.95).setStrokeStyle(2, COLOR.canopyEdge));
      break;
    }
    case "flower": {
      const petal = p.id === "iris" ? COLOR.iris : COLOR.daisy;
      for (const [dx, dy] of [[-8, -10], [7, -14], [0, -22]] as const) parts.push(scene.add.circle(dx, dy, 6, petal).setStrokeStyle(1, COLOR.outline));
      break;
    }
    case "rock": {
      const w = (cb.x1 - cb.x0) * 1.1;
      shadow(w, -2);
      parts.push(scene.add.ellipse(0, -h * 0.35, w, h * 0.7, COLOR.rock).setStrokeStyle(3, COLOR.rockEdge));
      break;
    }
    case "fence": {
      const w = cb.x1 - cb.x0;
      for (const x of [-w / 2 + 8, w / 2 - 8]) parts.push(scene.add.rectangle(x, -h * 0.32, 10, h * 0.64, COLOR.wood).setStrokeStyle(2, COLOR.outline));
      for (const y of [-h * 0.25, -h * 0.5]) parts.push(scene.add.rectangle(0, y, w, 8, COLOR.wood).setStrokeStyle(2, COLOR.outline));
      break;
    }
    case "wood": {
      const w = cb.x1 - cb.x0;
      shadow(w * 1.1, -2);
      if (p.id === "log") parts.push(scene.add.rectangle(0, -18, w, 34, COLOR.trunk).setStrokeStyle(2, COLOR.outline));
      else {
        parts.push(scene.add.rectangle(0, -20, w, 40, COLOR.trunk).setStrokeStyle(2, COLOR.outline));
        parts.push(scene.add.ellipse(0, -40, w, w * 0.45, COLOR.wood).setStrokeStyle(2, COLOR.outline));
      }
      break;
    }
    case "sign":
      parts.push(scene.add.rectangle(0, -h / 2, 10, h, COLOR.wood).setStrokeStyle(2, COLOR.outline));
      parts.push(scene.add.rectangle(10, -h + 22, 62, 24, COLOR.wood).setStrokeStyle(2, COLOR.outline));
      break;
    case "hedge":
      for (const c of def?.colliders ?? []) {
        if (c.shape !== "rect") continue;
        parts.push(scene.add.rectangle(c.dx, c.dy + c.h / 2 - h * 0.4, c.w, h * 0.8, COLOR.hedge, 0.95).setStrokeStyle(2, COLOR.canopyEdge));
      }
      break;
    case "water": {
      // ลำธาร: ขอบชนเป็นแถบกว้าง 16 พิกเซลเรียงตามสายน้ำ วาดแถบเดียวกันเป็นสีน้ำ
      const g = scene.add.graphics();
      g.fillStyle(COLOR.water, 0.8);
      for (const c of def?.colliders ?? []) if (c.shape === "rect") g.fillRect(c.dx - c.w / 2, c.dy - c.h / 2, c.w, c.h + 1);
      parts.push(g);
      break;
    }
    case "bridge": {
      // พื้นสะพานอยู่ระหว่างราวสองข้าง (ขอบชนบนสุดถึงล่างสุด) เดินผ่านได้ ราววาดตามขอบชน
      const g = scene.add.graphics();
      g.fillStyle(COLOR.deck, 1);
      g.fillRect(cb.x0, cb.y0, cb.x1 - cb.x0, cb.y1 - cb.y0);
      g.lineStyle(2, COLOR.deckLine, 0.8);
      for (let x = cb.x0 + 24; x < cb.x1; x += 24) g.lineBetween(x, cb.y0, x, cb.y1);
      g.fillStyle(COLOR.trunk, 1);
      for (const c of def?.colliders ?? []) if (c.shape === "rect") g.fillRect(c.dx - c.w / 2, c.dy - c.h / 2, c.w, c.h);
      parts.push(g);
      break;
    }
    case "block": {
      // สิ่งก่อสร้าง (ศาล ถ้ำ ประตูเมือง เต็นท์ ซุ้ม เกวียน บ่อน้ำ): ก้อนตามขอบชน ยกสูงขึ้นครึ่งหนึ่งของความสูงภาพ
      const lift = Math.min(200, h * 0.45);
      const fill = p.id === "tent" ? COLOR.cloth : p.id === "sanctuary" || p.id === "cart" ? COLOR.wood : COLOR.stone;
      shadow(Math.max(60, cb.x1 - cb.x0), 0);
      for (const c of def?.colliders ?? []) {
        if (c.shape === "rect") {
          parts.push(scene.add.rectangle(c.dx, c.dy + c.h / 2 - lift / 2, c.w, lift, fill).setStrokeStyle(3, COLOR.outline));
          parts.push(scene.add.rectangle(c.dx, c.dy + c.h / 2 - lift, c.w, c.h, COLOR.stoneTop, 0.9).setStrokeStyle(2, COLOR.outline));
        } else {
          parts.push(scene.add.rectangle(c.dx, c.dy - lift / 2, c.r * 2, lift, fill).setStrokeStyle(3, COLOR.outline));
          parts.push(scene.add.ellipse(c.dx, c.dy - lift, c.r * 2, c.r, COLOR.water, 0.9).setStrokeStyle(3, COLOR.outline));
        }
      }
      break;
    }
  }
  const c = scene.add.container(p.x, p.y, parts).setScale(p.flip ? -1 : 1, 1);
  c.setDepth(look === "water" ? DEPTH.ground + 0.5 : look === "bridge" ? DEPTH.ground + 0.6 : depthAt(p.y));
  return c;
}

/** ช่องตารางของเส้นขอบชน (ซ่อนช่องที่อยู่นอกกล้อง) */
const COLLIDER_CHUNK = 1024;

/**
 * ?debug=collide: เส้นขอบชนทุกชิ้นจากโลกชนจริง (ตัวเดียวกับที่ใช้ทายตำแหน่งและเซิร์ฟเวอร์) + จุดยึด
 * แบ่งเป็นช่องละ 1024 พิกเซล ช่องที่อยู่นอกกล้องซ่อนไว้ ไม่วาดทั้งแมพทุกเฟรม
 */
function drawColliders(scene: Phaser.Scene, layout: MapLayout, world: CollisionWorld): Array<{ g: Phaser.GameObjects.Graphics; b: Box }> {
  const chunks = new Map<string, { g: Phaser.GameObjects.Graphics; b: Box }>();
  const chunkAt = (x: number, y: number) => {
    const cx = Math.floor(x / COLLIDER_CHUNK);
    const cy = Math.floor(y / COLLIDER_CHUNK);
    const key = `${cx},${cy}`;
    let c = chunks.get(key);
    if (!c) {
      const g = scene.add.graphics().setDepth(DEPTH.damage - 1);
      // ขยายขอบช่องเผื่อชิ้นที่กินข้ามช่อง (ชิ้นใหญ่สุดกว้างราว 500)
      c = { g, b: { x0: cx * COLLIDER_CHUNK - 512, y0: cy * COLLIDER_CHUNK - 512, x1: (cx + 1) * COLLIDER_CHUNK + 512, y1: (cy + 1) * COLLIDER_CHUNK + 512 } };
      chunks.set(key, c);
    }
    return c.g;
  };
  for (const c of world.circles) {
    const g = chunkAt(c.x, c.y);
    g.lineStyle(2, COLOR.collider, 0.95);
    g.fillStyle(COLOR.collider, 0.12);
    g.fillCircle(c.x, c.y, c.r);
    g.strokeCircle(c.x, c.y, c.r);
  }
  for (const b of world.rects) {
    const g = chunkAt((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
    g.lineStyle(2, COLOR.collider, 0.95);
    g.fillStyle(COLOR.collider, 0.12);
    g.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
    g.strokeRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
  }
  for (const p of layout.props) {
    const g = chunkAt(p.x, p.y);
    g.lineStyle(1, 0xffffff, 0.9);
    g.lineBetween(p.x - 5, p.y, p.x + 5, p.y);
    g.lineBetween(p.x, p.y - 5, p.x, p.y + 5);
  }
  // จุดเกิดและวงที่ต้องว่าง
  const spawn = chunkAt(layout.spawn.x, layout.spawn.y);
  spawn.lineStyle(2, COLOR.body, 0.7);
  spawn.strokeCircle(layout.spawn.x, layout.spawn.y, layout.spawn.clearRadius);
  return [...chunks.values()];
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
  } else if (area.shape === "ellipse") {
    // (G5.15 แชมป์) วงรีของผ่าหนัก/คำรามท้ารบ: แนวนอน radius แนวตั้ง radius × yScale
    const rx = Math.max(0.5, area.radius * scale);
    const ry = rx * area.yScale;
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      const px = area.x + Math.cos(t) * rx;
      const py = area.y + Math.sin(t) * ry;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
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

/**
 * NPC ชั่วคราว (ลูกทีม ค เพิ่ม 12 ธ.ค.): ตัวเป็นวงรีสูงเท่า NPC จริงโดยประมาณ ป้ายกล่องเรียบ
 * talk = ขอบเขียว · board = ขอบทอง (ตัวกระดานคือกล่องขอบชนในผัง ไม่วาดตัว) · ambient = ไม่มีป้าย
 */
class PlaceholderNpc implements NpcSprite {
  private readonly root: Phaser.GameObjects.Container;
  private readonly key: Phaser.GameObjects.Text | undefined;

  constructor(scene: Phaser.Scene, init: NpcInit) {
    const parts: Phaser.GameObjects.GameObject[] = [];
    const talk = init.role === "talk";
    if (init.role !== "board") {
      parts.push(scene.add.ellipse(0, 0, 44, 14, COLOR.shadow, 0.25));
      parts.push(scene.add.ellipse(0, -48, 40, 96, talk ? 0x5fb88a : 0x8a7a66).setStrokeStyle(3, COLOR.outline));
      parts.push(scene.add.circle(0, -104, 16, 0xf0d2b0).setStrokeStyle(3, COLOR.outline));
    }
    let key: Phaser.GameObjects.Text | undefined;
    if (init.role !== "ambient") {
      // ป้ายลอย: เจ้าหน้าที่เหนือหัว · กระดานสูงกว่าโคนกระดานราวความสูงภาพกระดาน
      const ly = talk ? -139 : -184;
      const label = scene.add
        .text(0, ly, `${talk ? "…" : "◆"} ${init.name}`, { fontFamily: FONT, fontSize: "16px", color: "#fff6d7", resolution: TEXT_RES })
        .setOrigin(0.5, 1)
        .setPadding(10, 4, 10, 4)
        .setBackgroundColor(talk ? "#153e34" : "#5c3a1c");
      const edge = scene.add.rectangle(0, ly - label.height / 2, label.width + 4, label.height + 4).setStrokeStyle(2, talk ? 0x96ecc0 : 0xffdb82);
      key = scene.add
        .text(label.width / 2 + 10, ly, "E", { fontFamily: FONT, fontSize: "16px", color: "#173b31", resolution: TEXT_RES })
        .setOrigin(0, 1)
        .setPadding(7, 3, 7, 3)
        .setBackgroundColor("#fff1cf")
        .setVisible(false);
      parts.push(edge, label, key);
    }
    this.key = key;
    this.root = scene.add.container(init.x, init.y, parts).setDepth(init.role === "board" ? DEPTH.damage - 1 : depthAt(init.y));
  }

  setInRange(inRange: boolean): void {
    this.key?.setVisible(inRange);
  }

  destroy(): void {
    this.root.destroy();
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

/** สร้างของที่อยู่ห่างขอบกล้องไม่เกินนี้ และลบของที่ห่างเกิน FAR (เผื่อไว้ไม่ให้สร้าง/ลบซ้ำไปมาตรงขอบ) */
const PROP_NEAR = 240;
const PROP_FAR = 640;

export class PlaceholderWorld implements WorldRenderer {
  /** ของประกอบทั้งแมพ (ยังไม่สร้างภาพ) กับขอบเขตของแต่ละชิ้น */
  private layoutProps: Array<{ p: PropPlacement; b: Box }> = [];
  private layoutDefs: Readonly<Record<string, PropDef>> = propDefsOf({});
  /** ของที่สร้างภาพอยู่ตอนนี้ (เฉพาะใกล้กล้อง) ตามลำดับในผัง */
  private readonly live = new Map<number, Phaser.GameObjects.Container>();
  private colliderChunks: Array<{ g: Phaser.GameObjects.Graphics; b: Box }> = [];
  private showBodies = false;
  private cullKey = "";
  private ground: Phaser.GameObjects.GameObject[] = [];
  private readonly onPostUpdate = () => this.cull();

  constructor(private readonly scene: Phaser.Scene) {}

  setMapLayout(layout: MapLayout, opts: { collision: CollisionWorld; showColliders: boolean }): void {
    this.clearProps();
    this.layoutDefs = propDefsOf(layout);
    this.layoutProps = layout.props.map((p) => ({ p, b: propBounds(p, this.layoutDefs) }));
    this.showBodies = opts.showColliders;
    if (opts.showColliders) this.colliderChunks = drawColliders(this.scene, layout, opts.collision);
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
    this.scene.events.on(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
    this.cull();
  }

  /** จำนวนของประกอบที่สร้างภาพอยู่ / ทั้งแมพ (ตรวจว่าวาดเฉพาะของในกล้อง) */
  propCounts(): { live: number; total: number } {
    return { live: this.live.size, total: this.layoutProps.length };
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.POST_UPDATE, this.onPostUpdate);
    this.clearProps();
  }

  private clearProps(): void {
    for (const c of this.live.values()) c.destroy();
    this.live.clear();
    for (const c of this.colliderChunks) c.g.destroy();
    this.colliderChunks = [];
    this.layoutProps = [];
    this.cullKey = "";
  }

  /** สร้างภาพของที่เข้าใกล้กล้อง ลบของที่ไกลออกไป ทำเมื่อกล้องขยับเกิน 32 พิกเซล */
  private cull(): void {
    const v = this.scene.cameras.main.worldView;
    if (v.width <= 0 || v.height <= 0) return;
    const key = `${Math.round(v.x / 32)},${Math.round(v.y / 32)},${Math.round(v.width / 32)},${Math.round(v.height / 32)}`;
    if (key === this.cullKey) return;
    this.cullKey = key;
    const near: Box = { x0: v.x - PROP_NEAR, y0: v.y - PROP_NEAR, x1: v.right + PROP_NEAR, y1: v.bottom + PROP_NEAR };
    const far: Box = { x0: v.x - PROP_FAR, y0: v.y - PROP_FAR, x1: v.right + PROP_FAR, y1: v.bottom + PROP_FAR };
    this.layoutProps.forEach(({ p, b }, i) => {
      const have = this.live.get(i);
      if (!have) {
        if (overlaps(b, near)) this.live.set(i, drawProp(this.scene, p, this.layoutDefs));
      } else if (!overlaps(b, far)) {
        have.destroy();
        this.live.delete(i);
      }
    });
    for (const c of this.colliderChunks) c.g.setVisible(overlaps(c.b, far));
  }

  createGround(width: number, height: number): void {
    const s = this.scene;
    // เปลี่ยนแมพ: ลบพื้นเดิมก่อน
    for (const o of this.ground) o.destroy();
    const rect = s.add.rectangle(width / 2, height / 2, width, height, COLOR.ground).setStrokeStyle(4, COLOR.border).setDepth(DEPTH.ground);
    const g = s.add.graphics().setDepth(DEPTH.ground);
    this.ground = [rect, g];
    g.lineStyle(1, COLOR.groundLine, 0.6);
    for (let x = 100; x < width; x += 100) g.lineBetween(x, 0, x, height);
    for (let y = 100; y < height; y += 100) g.lineBetween(0, y, width, y);
  }

  createNpc(init: NpcInit): NpcSprite {
    return new PlaceholderNpc(this.scene, init);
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
      .text(spec.at.x + (Math.random() - 0.5) * 16, spec.at.y - 28, spec.dodged ? TH.r8.dodged : `${spec.amount}${spec.critical ? "!" : ""}`, {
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
