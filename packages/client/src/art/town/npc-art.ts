// NPC ในเมืองด้วยภาพจริง (cast.png ของ Codex v68) · เจ้าของไฟล์: ลูกทีม ค (12 ธันวาคม 2026)
//
// อ่านทุกอย่างจาก public/art/v68/reference.json ตรงตัว ไม่พิมพ์ตัวเลขภาพซ้ำในโค้ด:
// - atlas.sprites[].rect = กรอบภาพหลังตัดขอบ (alpha > 32) จุดยึด = กลางขอบล่างของกรอบ
// - visibleHeight = ความสูงที่แสดง (125 พิกเซลโลก เท่า Warrior) กว้างตามสัดส่วนภาพ
// - actors[] = ตัวไหนยืนตรงไหน หันทางไหน (flipX) จับคู่กับ NPC ด้วยจุดเท้าที่ตรงกัน
// - markers[].labelBottomCenter = กลางขอบล่างของป้ายชื่อ (กระดาน 491,241 · เจ้าหน้าที่ 1175,386)
// เงาและป้ายวาดตามสูตรใน previews/main-town/village/scale/render.cjs ของ Codex (draw() และ tag())
// ภาพและป้ายเป็นงานของ Codex ที่นี่แค่วางตามข้อมูล ไม่วาดตัวละครใหม่
import type { NpcInit, NpcSprite } from "../../view/renderer.ts";

const BASE = `${import.meta.env.BASE_URL}art/v68/`;
const FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';
/** ความละเอียดภาพที่เตรียมไว้ (เท่าของขนาดที่แสดง) พอสำหรับจอ 2x */
const PREP_SCALE = 2;

interface Reference {
  visibleHeight: number;
  atlas: { file: string; sprites: Array<{ id: string; rect: [number, number, number, number] }> };
  actors: Array<{ sprite: string; foot: [number, number]; flipX: boolean; role: string }>;
  markers: Array<{ id: string; kind: string; labelBottomCenter: [number, number] }>;
}

interface PreparedSprite {
  body: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  /** ขนาดที่แสดงในพิกเซลโลก */
  w: number;
  h: number;
  /** ระยะจากกลางเงาถึงมุมซ้ายบนของภาพเงา (พิกเซลโลก) */
  shadowPad: number;
}

/** โหลด reference.json กับ cast.png ครั้งเดียว ใช้ร่วมกันทุก NPC */
export class TownCast {
  private static instance: TownCast | undefined;
  ref: Reference | undefined;
  private atlas: HTMLImageElement | undefined;
  private readonly prepared = new Map<string, PreparedSprite>();
  failed = false;

  static shared(): TownCast {
    TownCast.instance ??= new TownCast();
    return TownCast.instance;
  }

  private constructor() {
    void this.load();
  }

  get ready(): boolean {
    return this.ref !== undefined && this.atlas !== undefined;
  }

  private async load(): Promise<void> {
    try {
      const res = await fetch(`${BASE}reference.json`);
      if (!res.ok) throw new Error(`reference.json ${res.status}`);
      const ref = (await res.json()) as Reference;
      const img = new Image();
      img.src = BASE + ref.atlas.file;
      await img.decode();
      this.ref = ref;
      this.atlas = img;
    } catch (err) {
      this.failed = true;
      console.warn("[town] โหลดภาพ NPC ไม่ได้ (วาดแค่ป้าย)", err);
    }
  }

  /** ตัวละครในภาพอ้างอิงที่ยืนตรงจุดเท้านี้ (คลาดได้ 2 พิกเซล) */
  actorAt(x: number, y: number): Reference["actors"][number] | undefined {
    return this.ref?.actors.find((a) => Math.abs(a.foot[0] - x) <= 2 && Math.abs(a.foot[1] - y) <= 2 && a.role !== "player");
  }

  marker(id: string): [number, number] | undefined {
    return this.ref?.markers.find((m) => m.id === id)?.labelBottomCenter;
  }

  get visibleHeight(): number {
    return this.ref?.visibleHeight ?? 125;
  }

  /** ภาพตัวและเงาที่ย่อไว้แล้ว (เตรียมครั้งแรกที่ใช้) */
  sprite(id: string): PreparedSprite | undefined {
    const done = this.prepared.get(id);
    if (done) return done;
    const rect = this.ref?.atlas.sprites.find((s) => s.id === id)?.rect;
    if (!rect || !this.atlas) return undefined;
    const [sx, sy, sw, sh] = rect;
    const h = this.visibleHeight;
    const w = (h * sw) / sh;
    const body = document.createElement("canvas");
    body.width = Math.ceil(w * PREP_SCALE);
    body.height = Math.ceil(h * PREP_SCALE);
    const g = body.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(this.atlas, sx, sy, sw, sh, 0, 0, body.width, body.height);
    // เงาแบบ render.cjs: วงรีเบลอ (กว้าง 0.54w สูง 0.08h) + วงรีเข้มตรงเท้า (0.38w × 0.046h)
    const pad = Math.ceil(w * 0.54 + 12);
    const shadow = document.createElement("canvas");
    shadow.width = Math.ceil(pad * 2 * PREP_SCALE);
    shadow.height = Math.ceil(pad * 2 * PREP_SCALE);
    const sg = shadow.getContext("2d")!;
    sg.scale(PREP_SCALE, PREP_SCALE);
    sg.translate(pad, pad);
    sg.filter = "blur(5px)";
    oval(sg, 0, 1, w * 0.54, h * 0.08, "#37261949");
    sg.filter = "none";
    oval(sg, 0, -1, w * 0.38, h * 0.046, "#38230d45");
    const out = { body, shadow, w, h, shadowPad: pad };
    this.prepared.set(id, out);
    return out;
  }
}

function oval(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill?: string, edge?: string, lw = 2): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = lw;
    c.stroke();
  }
}

/** NPC 1 ตัวบนจอ ตัววาดโลกเรียก drawShadow/drawBody/drawTag ทุกเฟรมในพิกัดโลก */
export class NpcArtView implements NpcSprite {
  inRange = false;
  private gone = false;

  constructor(
    readonly init: NpcInit,
    private readonly cast: TownCast,
    private readonly onDestroy: () => void,
  ) {}

  get x(): number {
    return this.init.x;
  }

  get y(): number {
    return this.init.y;
  }

  setInRange(inRange: boolean): void {
    this.inRange = inRange;
  }

  destroy(): void {
    if (this.gone) return;
    this.gone = true;
    this.onDestroy();
  }

  /** กระดานวาดอยู่ในภาพพื้นแล้ว ไม่มีตัว */
  get hasBody(): boolean {
    return this.init.role !== "board";
  }

  private art(): { s: PreparedSprite; flip: boolean } | undefined {
    if (!this.hasBody || !this.cast.ready) return undefined;
    const actor = this.cast.actorAt(this.init.x, this.init.y);
    const id = actor?.sprite ?? this.init.id;
    const s = this.cast.sprite(id);
    return s ? { s, flip: actor?.flipX ?? false } : undefined;
  }

  drawShadow(ctx: CanvasRenderingContext2D): void {
    const a = this.art();
    if (!a) return;
    const p = a.s.shadowPad;
    ctx.drawImage(a.s.shadow, this.x - p, this.y - p, p * 2, p * 2);
  }

  drawBody(ctx: CanvasRenderingContext2D): void {
    const a = this.art();
    if (!a) return;
    ctx.save();
    ctx.translate(this.x, this.y);
    if (a.flip) ctx.scale(-1, 1);
    ctx.drawImage(a.s.body, -a.s.w / 2, -a.s.h, a.s.w, a.s.h);
    ctx.restore();
  }

  /** ป้ายชื่อ: เจ้าหน้าที่ = ฟองคำพูดเขียว · กระดาน = เพชรทอง · ตัวประกอบไม่มีป้าย · อยู่ในระยะแสดงปุ่ม E */
  drawTag(ctx: CanvasRenderingContext2D, now: number, keyLabel: string): void {
    const role = this.init.role;
    if (role === "ambient") return;
    const speech = role === "talk";
    const at = this.cast.marker(this.init.id) ?? [this.x, this.y - this.cast.visibleHeight - 14];
    const [x, y] = at;
    const name = this.init.name;
    const edge = speech ? "#96ecc0" : "#ffdb82";
    ctx.save();
    ctx.font = `600 18px ${FONT}`;
    const w = Math.ceil(ctx.measureText(name).width) + 54;
    box(ctx, x - w / 2, y - 36, w, 36, 10, "#1f241eab", "#3f311c", 4);
    box(ctx, x - w / 2, y - 36, w, 36, 10, speech ? "#153e34" : "#5c3a1c", edge, 2);
    const a = x - w / 2 + 21;
    if (speech) {
      box(ctx, a - 11, y - 26, 22, 15, 6, edge);
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.moveTo(a - 6, y - 14);
      ctx.lineTo(a - 6, y - 6);
      ctx.lineTo(a + 1, y - 14);
      ctx.fill();
      for (const d of [-5, 0, 5]) oval(ctx, a + d, y - 18, 1.45, 1.45, "#153e34");
    } else {
      ctx.save();
      ctx.translate(a, y - 18);
      ctx.rotate(Math.PI / 4);
      box(ctx, -7, -7, 14, 14, 2, edge);
      ctx.restore();
    }
    ctx.fillStyle = "#fff6d7";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, x + 13, y - 18);
    if (this.inRange) {
      // ปุ่ม E ข้างป้าย กะพริบเบา ๆ ให้รู้ว่ากดคุยได้
      const pulse = 0.82 + 0.18 * Math.sin(now * 5);
      const kx = x + w / 2 + 8;
      ctx.globalAlpha = pulse;
      box(ctx, kx, y - 33, 30, 30, 7, "#fff1cf", "#3f311c", 2.5);
      ctx.fillStyle = "#173b31";
      ctx.font = `600 17px ${FONT}`;
      ctx.fillText(keyLabel, kx + 15, y - 17.5);
    }
    ctx.restore();
  }
}
