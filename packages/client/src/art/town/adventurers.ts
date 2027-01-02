// (G15.88 แชมป์ 2 ม.ค. 2027) ตัววาด NPC นักผจญภัยในเมือง · เส้นทาง เวลา และคำพูดอยู่ที่ logic/town-adventurers.ts
// ใช้ภาพตัวละครเดิมของเกม แต่เก็บแยกจากรายการผู้เล่น: ไม่มีป้ายชื่อผู้เล่น หลอดเลือด เมนู จุดบนแผนที่ และคลิกหรือปุ่ม E ผ่านไปของข้างหลัง
import { classGear } from "../../logic/class-change.ts";
import type { PlateBounds } from "../../logic/nameplates.ts";
import { ADVENTURERS, adventurerAt, townTipAt, type AdventurerLook } from "../../logic/town-adventurers.ts";
import { lookBits, type WornGear } from "../../logic/warrior-look.ts";
import { STARTER_ARMS } from "@upclass/shared/data/items.ts";
import { UNIT } from "../world/units.ts";
import { WarriorView } from "../world/warrior.ts";
import { drawTownTag, townTagWidth } from "./town-tags.ts";

/** ภาพครบแล้วค่อยปรากฏภายในเท่านี้ (วินาที) */
const FADE_S = 0.6;
/** คำแนะนำที่เริ่มไปนานกว่านี้ตอนเพิ่งเข้าเมืองไม่ขึ้น (ms) */
const TIP_LATE_MS = 1500;
/** ขอบล่างของป้ายเหนือเท้า (พิกเซลโลก) ระดับเดียวกับป้ายชื่อผู้เล่น */
const PLATE_FOOT = 134;
const PLATE_HALF = 18;
/**
 * ตัวละครหนึ่งตัวมีชิ้นภาพหลายร้อยชิ้น วาดสดทุกเฟรมแพงเท่าผู้เล่นหนึ่งคน · นักผจญภัยจึงวาดลงแผ่นของตัวเองแล้ววางแผ่นทุกเฟรม
 * แผ่นวาดใหม่ตามเวลานี้ (วินาที) และอย่างมากหนึ่งตัวต่อเฟรม: เครื่องช้าเสียเวลาเพิ่มไม่เกินหนึ่งตัวไม่ว่ามีกี่คน
 */
const REPAINT_S = { desk: { walk: 1 / 20, rest: 1 / 8 }, touch: { walk: 1 / 10, rest: 1 / 3 } } as const;
/** เครื่องช้า: วาดแผ่นหนึ่งครั้งใช้ c วินาที = เว้นอย่างน้อย 12c ก่อนครั้งถัดไป (ไม่เกินราว 8% ของเวลา) */
const REST_PER_COST = 12;
/** กรอบแผ่นรอบเท้า (หน่วยเดโม) */
const SHEET = { side: 90, up: 140, down: 30 } as const;

const GEAR: Readonly<Record<AdventurerLook, WornGear>> = {
  swordsman: classGear("warrior", Object.fromEntries(STARTER_ARMS) as WornGear),
  mage: classGear("mage", {}),
  novice: Object.fromEntries(STARTER_ARMS) as WornGear,
};

export interface AdventurerHost {
  /** ลงทะเบียนตัวที่วาดด้วยโครงนักเวท */
  setMage(id: string, on: boolean): void;
  /** ภาพของตัวนี้ครบไหม (ถามแล้วเริ่มโหลดชิ้นที่ขาด) */
  ready(view: WarriorView, mage: boolean): boolean;
  say(id: string, text: string | undefined): void;
}

export interface AdventurerFigure {
  id: string;
  label: string;
  look: AdventurerLook;
  view: WarriorView;
  /** เวลาที่ภาพครบ (วินาทีของนาฬิกาวาด) */
  shownAt?: number;
  /** ป้ายยกหนีป้ายอื่นอยู่เท่านี้ (หน่วยเดโม) */
  lift: number;
  /** ภาพตัวที่วาดล่าสุด · scale = พิกเซลของแผ่นต่อหน่วยเดโม */
  sheet?: { canvas: HTMLCanvasElement; scale: number; paintedAt: number };
}

const near = (f: AdventurerFigure, view: { x: number; y: number; width: number; height: number }): boolean =>
  f.view.wx > view.x - 160 && f.view.wx < view.x + view.width + 160 && f.view.wy > view.y - 40 && f.view.wy < view.y + view.height + 260;

export class TownAdventurers {
  readonly figures: AdventurerFigure[];
  private spoke = 0;
  private gone = false;
  private nextPaintAt = 0;

  constructor(private readonly host: AdventurerHost, private readonly touch: boolean, count: number) {
    this.figures = ADVENTURERS.slice(0, count).map((a, i) => {
      const view = new WarriorView(`adventurer:${i}`, false);
      view.novice = a.look === "novice";
      view.starterOutfit = a.look === "novice";
      view.look.set(touch ? a.lite : a.appearance);
      view.setGear(lookBits(GEAR[a.look]));
      if (a.look === "mage") host.setMage(view.id, true);
      return { id: view.id, label: a.label, look: a.look, view, lift: 0 };
    });
  }

  has(id: string): boolean {
    return !this.gone && this.figures.some((f) => f.id === id);
  }

  /** ทุกเฟรม: ตำแหน่งจากเวลาเซิร์ฟเวอร์ (ms) · now = นาฬิกาวาด (วินาที) */
  update(serverNow: number, now: number): void {
    if (this.gone) return;
    for (const [i, f] of this.figures.entries()) {
      const at = adventurerAt(i, serverNow);
      f.view.moveTo(at.x, at.y, now);
      f.view.setFacingAngle(at.facing);
      f.view.tick(now);
      if (f.shownAt === undefined && this.host.ready(f.view, f.look === "mage")) f.shownAt = now;
    }
    const tip = townTipAt(serverNow, this.figures.length, this.touch);
    if (!tip || tip.startAt === this.spoke) return;
    this.spoke = tip.startAt;
    if (serverNow - tip.startAt < TIP_LATE_MS) this.host.say(this.figures[tip.speaker]!.id, tip.text);
  }

  /** เฟรมใหม่: วาดแผ่นใหม่ให้ตัวที่ค้างนานสุดหนึ่งตัว · scale = พิกเซลจอต่อหน่วยเดโม */
  repaint(shown: readonly { f: AdventurerFigure }[], now: number, scale: number, draw: (ctx: CanvasRenderingContext2D, view: WarriorView) => void): void {
    if (now < this.nextPaintAt) return;
    const every = REPAINT_S[this.touch ? "touch" : "desk"];
    const due = shown
      .map(({ f }) => ({ f, late: !f.sheet || f.sheet.scale !== scale ? Number.POSITIVE_INFINITY : now - f.sheet.paintedAt - (f.view.moving ? every.walk : every.rest) }))
      .filter((d) => d.late >= 0)
      .sort((a, b) => b.late - a.late)[0]?.f;
    if (!due) return;
    const began = performance.now();
    const sheet = (due.sheet ??= { canvas: document.createElement("canvas"), scale: 0, paintedAt: 0 });
    const w = Math.ceil(SHEET.side * 2 * scale), h = Math.ceil((SHEET.up + SHEET.down) * scale);
    if (sheet.canvas.width !== w || sheet.canvas.height !== h) { sheet.canvas.width = w; sheet.canvas.height = h; }
    const ctx = sheet.canvas.getContext("2d")!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.setTransform(scale, 0, 0, scale, (SHEET.side - due.view.x) * scale, (SHEET.up - due.view.y) * scale);
    draw(ctx, due.view);
    sheet.scale = scale;
    sheet.paintedAt = now;
    this.nextPaintAt = now + ((performance.now() - began) / 1000) * REST_PER_COST;
  }

  /** วางแผ่นของตัวนี้ที่เท้า ตรงพิกเซลจอ (ไม่เบลอ) */
  paint(ctx: CanvasRenderingContext2D, f: AdventurerFigure, alpha: number): void {
    if (!f.sheet) return;
    const { canvas, scale } = f.sheet, m = ctx.getTransform();
    const x = Math.round(m.e + (f.view.x - SHEET.side) * m.a), y = Math.round(m.f + (f.view.y - SHEET.up) * m.d);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(canvas, x, y, (canvas.width * m.a) / scale, (canvas.height * m.d) / scale);
    ctx.restore();
  }

  /** ตัวที่วาดในเฟรมนี้ · alpha = กำลังปรากฏ */
  visible(view: { x: number; y: number; width: number; height: number }, now: number): { f: AdventurerFigure; alpha: number }[] {
    return this.figures.flatMap((f) => (f.shownAt === undefined || !near(f, view) ? [] : [{ f, alpha: Math.min(1, Math.max(0.05, (now - f.shownAt) / FADE_S)) }]));
  }

  /**
   * ป้าย "บทบาท · NPC" หน้าตาเดียวกับ NPC ของเมือง (ไม่มีปุ่ม E ไม่ย่อชื่อ) · ctx อยู่ในหน่วยเดโม
   * หลบป้าย NPC ตัวจริงขึ้นข้างบน แล้วจองที่ใน taken ให้ป้ายผู้เล่นและกล่องข้อความหลบ
   */
  paintTags(ctx: CanvasRenderingContext2D, view: { x: number; y: number; width: number; height: number }, now: number, zoom: number, taken: PlateBounds[], hidden: (x: number, y: number) => boolean): void {
    const unit = 1 / UNIT / zoom;
    for (const { f, alpha } of this.visible(view, now)) {
      const half = (townTagWidth(ctx, f.label) / 2) * unit, tall = PLATE_HALF * unit, x = f.view.x;
      const rest = f.view.y - PLATE_FOOT / UNIT - tall;
      let y = rest;
      for (const b of [...taken].sort((p, q) => q.bottom - p.bottom)) {
        if (x + half > b.left && x - half < b.right && y + tall > b.top && y - tall < b.bottom) y = b.top - tall - 3 * unit;
      }
      f.lift += (rest - y - f.lift) * 0.2;
      if (Math.abs(rest - y - f.lift) < unit / 2) f.lift = rest - y;
      y = rest - f.lift;
      if (hidden(x * UNIT, y * UNIT)) continue;
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.translate(x, y);
      ctx.scale(unit, unit);
      drawTownTag(ctx, { kind: "talk", label: f.label, x: 0, y: 0 }, false, now, "");
      ctx.restore();
      taken.push(this.plateOf(ctx, f, zoom));
    }
  }

  /** กรอบป้ายที่วาดอยู่ (หน่วยเดโม) */
  plateOf(ctx: CanvasRenderingContext2D, f: AdventurerFigure, zoom: number): PlateBounds {
    const unit = 1 / UNIT / zoom, half = (townTagWidth(ctx, f.label) / 2) * unit;
    const bottom = f.view.y - PLATE_FOOT / UNIT - f.lift;
    return { left: f.view.x - half, right: f.view.x + half, top: bottom - PLATE_HALF * 2 * unit, bottom };
  }

  destroy(): void {
    if (this.gone) return;
    this.gone = true;
    for (const f of this.figures) {
      this.host.say(f.id, undefined);
      if (f.look === "mage") this.host.setMage(f.id, false);
      if (f.sheet) f.sheet.canvas.width = f.sheet.canvas.height = 0; // คืนหน่วยความจำภาพทันที
    }
    this.figures.length = 0;
  }
}
