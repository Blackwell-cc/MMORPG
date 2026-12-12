// ภาพแมพแบบแยกชิ้นตาม manifest.json ของ Codex (ทุ่งใบอ่อน v64) · เจ้าของไฟล์: หัวหน้า (12 ธ.ค. 2026)
//
// - พื้น: ชิ้น 960 × 720 หน่วยโลก 48 ชิ้น (8 × 6) โหลดเฉพาะชิ้นที่อยู่ในกล้องและรอบ ๆ
//   ชิ้นที่ห่างกล้องเกินระยะปล่อยจะถูกคืนหน่วยความจำ (ImageBitmap.close) ชิ้นที่ยังโหลดไม่เสร็จวาดจาก minimap.png แทน
// - ของประกอบ: ลำดับวาด พื้น → น้ำ (water) → เงา → สะพาน (deck) → ของที่เรียงลึกกับตัวละคร (depth) ตามตำแหน่งเท้า
// - ต้นไม้และของสูงโปร่งลงเมื่อบังตัวเรา (กติกาเดียวกับ previews/youngleaf-v64/explore.mjs ของ Codex)
// - ภาพทุกชิ้นถูกย่อตอนถอดรหัสให้เท่าขนาดที่แสดงจริง × ความละเอียดจอ (ไม่เกิน 2) เพื่อประหยัดหน่วยความจำ
//
// ตำแหน่งและจุดยึดทั้งหมดอ่านจาก manifest.json ตรงตัว ไม่แก้ภาพหรือย้ายของเอง
import type { MapLayout, PropPlacement } from "@upclass/shared/data/maps.ts";

/** โฟลเดอร์ภาพของแต่ละแมพ แมพที่ไม่อยู่ในนี้ใช้พื้นแบบเดิม */
const MAP_ART_DIRS: Readonly<Record<string, string>> = {
  "meadow-01": "art/v64/",
  // หมู่บ้านนักผจญภัย v69 (Codex art/final/village-v69 @ 11142cb · tools/sync-village-v69.mjs)
  "town-01": "art/v69/",
};

export function hasMapArt(mapId: string): boolean {
  return mapId in MAP_ART_DIRS;
}

type Layer = "water" | "deck" | "depth";

interface TileSpec {
  file: string;
  x: number;
  y: number;
  worldWidth: number;
  worldHeight: number;
}

interface SpriteSpec {
  id: string;
  file: string;
  cell: [number, number];
  anchor: [number, number];
  worldWidth: number;
  worldHeight: number;
  layer: Layer;
  shadow?: [number, number] | null;
}

interface Manifest {
  width: number;
  height: number;
  tiles: TileSpec[];
  sprites: Record<string, SpriteSpec>;
  shadow: { file: string };
  minimap: { file: string };
}

/** ของ 1 ชิ้นบนแมพที่คำนวณกรอบไว้ล่วงหน้า (พิกเซลโลก) */
interface PlacedProp {
  index: number;
  p: PropPlacement;
  spec: SpriteSpec;
  /** ระยะจากจุดยึดถึงขอบซ้ายและบนของภาพ (หลังย่อขนาดแล้ว) */
  ax: number;
  ay: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Entry {
  bitmap?: ImageBitmap;
  failed?: boolean;
  bytes: number;
}

/** ตัวเลขไว้ตรวจการโหลดพื้นระหว่างเดิน (?fps=1 และ e2e) */
export interface MapArtStats {
  ready: boolean;
  tilesShown: number;
  tilesLoaded: number;
  tilesPending: number;
  tilesFallback: number;
  imagesLoaded: number;
  decodedMB: number;
  loads: number;
  releases: number;
  failures: number;
  propsDrawn: number;
}

/** ระยะโหลดล่วงหน้ารอบกล้อง และระยะที่ปล่อยภาพคืน (ต้องห่างกว่าระยะโหลด จะได้ไม่โหลดซ้ำไปมาที่ขอบ) */
const PRELOAD_PAD = 720;
const RELEASE_PAD = 1680;
/** ความทึบของของที่บังตัวเรา (ค่าเดียวกับเดโมของ Codex) */
const FADE_ALPHA = 0.58;

const intersects = (a: Rect, x0: number, y0: number, x1: number, y1: number, pad = 0): boolean =>
  x1 > a.x - pad && x0 < a.x + a.width + pad && y1 > a.y - pad && y0 < a.y + a.height + pad;

export class MapArt {
  private manifest: Manifest | undefined;
  private readonly base: string;
  private readonly cache = new Map<string, Entry>();
  /** ภาพที่กำลังโหลด → เลขคำขอ (คำขอเก่าที่ถูกยกเลิกแล้วโหลดเสร็จทีหลังจะถูกทิ้ง ไม่ค้างในหน่วยความจำ) */
  private readonly pending = new Map<string, number>();
  private ticket = 0;
  private water: PlacedProp[] = [];
  private deck: PlacedProp[] = [];
  private depth: PlacedProp[] = [];
  private readonly fade = new Map<number, number>();
  private lastFadeAt = 0;
  private stat = { loads: 0, releases: 0, failures: 0, tilesShown: 0, tilesFallback: 0, propsDrawn: 0 };
  private disposed = false;

  constructor(
    readonly layout: MapLayout,
    private readonly scale: () => number,
  ) {
    this.base = `${import.meta.env.BASE_URL}${MAP_ART_DIRS[layout.id] ?? ""}`;
    void this.loadManifest();
  }

  get ready(): boolean {
    return this.manifest !== undefined;
  }

  dispose(): void {
    this.disposed = true;
    for (const e of this.cache.values()) e.bitmap?.close();
    this.cache.clear();
  }

  private async loadManifest(): Promise<void> {
    try {
      const res = await fetch(this.base + "manifest.json");
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      const m = (await res.json()) as Manifest;
      if (this.disposed) return;
      if (m.width !== this.layout.width || m.height !== this.layout.height) {
        console.warn(`[map-art] ขนาด manifest (${m.width}×${m.height}) ไม่ตรงผัง ${this.layout.id} (${this.layout.width}×${this.layout.height})`);
      }
      const placed: PlacedProp[] = [];
      this.layout.props.forEach((p, index) => {
        const spec = m.sprites[p.id];
        if (!spec) {
          console.warn(`[map-art] ไม่มีภาพของ ${p.id}`);
          return;
        }
        const k = spec.worldHeight / spec.cell[1];
        const ax = spec.anchor[0] * k;
        const ay = spec.anchor[1] * k;
        // กลับภาพที่โคน: ฝั่งซ้ายของภาพกลายเป็นฝั่งขวา
        const left = p.flip ? p.x - (spec.worldWidth - ax) : p.x - ax;
        let top = p.y - ay;
        let bottom = top + spec.worldHeight;
        let l = left;
        let r = left + spec.worldWidth;
        if (spec.shadow) {
          const [sw, sh] = spec.shadow;
          l = Math.min(l, p.x - sw);
          r = Math.max(r, p.x + sw);
          top = Math.min(top, p.y - sh);
          bottom = Math.max(bottom, p.y + sh);
        }
        placed.push({ index, p, spec, ax, ay, left: l, top, right: r, bottom });
      });
      const byY = (a: PlacedProp, b: PlacedProp) => a.p.y - b.p.y || a.index - b.index;
      this.water = placed.filter((o) => o.spec.layer === "water").sort(byY);
      this.deck = placed.filter((o) => o.spec.layer === "deck").sort(byY);
      this.depth = placed.filter((o) => o.spec.layer === "depth").sort(byY);
      this.manifest = m;
      this.request(m.minimap.file, 1920, 1080);
      this.request(m.shadow.file);
    } catch (err) {
      console.warn("[map-art] โหลด manifest ไม่ได้ ใช้พื้นสีเรียบแทน", err);
      this.stat.failures += 1;
    }
  }

  /** ขอภาพ (ถ้ายังไม่มี) ย่อให้เท่าขนาดที่แสดง × ความละเอียดจอ */
  private request(file: string, worldW?: number, worldH?: number): void {
    if (this.cache.has(file) || this.pending.has(file) || this.disposed) return;
    const ticket = ++this.ticket;
    this.pending.set(file, ticket);
    this.stat.loads += 1;
    const k = this.scale();
    void (async () => {
      try {
        const res = await fetch(this.base + file);
        if (!res.ok) throw new Error(`${file} ${res.status}`);
        const blob = await res.blob();
        const opts: ImageBitmapOptions =
          worldW && worldH ? { resizeWidth: Math.max(1, Math.round(worldW * k)), resizeHeight: Math.max(1, Math.round(worldH * k)), resizeQuality: "high" } : {};
        const bitmap = await createImageBitmap(blob, opts);
        if (this.disposed || this.pending.get(file) !== ticket) {
          bitmap.close();
          return;
        }
        this.cache.set(file, { bitmap, bytes: bitmap.width * bitmap.height * 4 });
      } catch (err) {
        console.warn("[map-art] โหลดภาพไม่ได้", file, err);
        this.stat.failures += 1;
        if (this.pending.get(file) === ticket) this.cache.set(file, { failed: true, bytes: 0 });
      } finally {
        if (this.pending.get(file) === ticket) this.pending.delete(file);
      }
    })();
  }

  private release(file: string): void {
    const e = this.cache.get(file);
    if (e) {
      e.bitmap?.close();
      this.cache.delete(file);
      this.stat.releases += 1;
    }
    this.pending.delete(file);
  }

  private bitmap(file: string): ImageBitmap | undefined {
    return this.cache.get(file)?.bitmap;
  }

  /** เรียกทุกเฟรมก่อนวาด: ขอภาพที่จะเข้ากล้อง และคืนภาพที่ห่างไปแล้ว */
  update(view: Rect): void {
    const m = this.manifest;
    if (!m) return;
    for (const t of m.tiles) {
      const x1 = t.x + t.worldWidth;
      const y1 = t.y + t.worldHeight;
      if (intersects(view, t.x, t.y, x1, y1, PRELOAD_PAD)) this.request(t.file, t.worldWidth, t.worldHeight);
      else if (!intersects(view, t.x, t.y, x1, y1, RELEASE_PAD) && (this.cache.has(t.file) || this.pending.has(t.file))) this.release(t.file);
    }
    // ภาพของประกอบ: ใช้ไฟล์ร่วมกันหลายชิ้น ขอเมื่อมีชิ้นไหนเข้าใกล้กล้อง คืนเมื่อไม่มีชิ้นไหนอยู่ใกล้เลย
    const near = new Set<string>();
    const keep = new Set<string>();
    for (const list of [this.water, this.deck, this.depth]) {
      for (const o of list) {
        if (intersects(view, o.left, o.top, o.right, o.bottom, PRELOAD_PAD)) near.add(o.spec.file);
        if (intersects(view, o.left, o.top, o.right, o.bottom, RELEASE_PAD)) keep.add(o.spec.file);
      }
    }
    for (const list of [this.water, this.deck, this.depth]) {
      for (const o of list) if (near.has(o.spec.file)) this.request(o.spec.file, o.spec.worldWidth, o.spec.worldHeight);
    }
    const spriteFiles = new Set(Object.values(m.sprites).map((s) => s.file));
    for (const file of [...this.cache.keys(), ...this.pending.keys()]) {
      if (spriteFiles.has(file) && !keep.has(file)) this.release(file);
    }
  }

  /** พื้น (พิกเซลโลก) ชิ้นที่ยังไม่มาวาดจากมินิแมปขยาย 4 เท่าไปก่อน */
  drawGround(ctx: CanvasRenderingContext2D, view: Rect): void {
    const m = this.manifest;
    if (!m) {
      ctx.fillStyle = "#6f8a4a";
      ctx.fillRect(view.x, view.y, view.width, view.height);
      return;
    }
    const under = this.bitmap(m.minimap.file);
    const ux = under ? under.width / m.width : 0;
    const uy = under ? under.height / m.height : 0;
    let shown = 0;
    let fallback = 0;
    for (const t of m.tiles) {
      if (!intersects(view, t.x, t.y, t.x + t.worldWidth, t.y + t.worldHeight)) continue;
      shown += 1;
      const tex = this.bitmap(t.file);
      // ขยายขอบ 0.5 พิกเซลกันเส้นรอยต่อระหว่างชิ้นตอนกล้องอยู่ที่พิกัดเศษ
      if (tex) ctx.drawImage(tex, t.x - 0.25, t.y - 0.25, t.worldWidth + 0.5, t.worldHeight + 0.5);
      else {
        fallback += 1;
        if (under) ctx.drawImage(under, t.x * ux, t.y * uy, t.worldWidth * ux, t.worldHeight * uy, t.x, t.y, t.worldWidth, t.worldHeight);
        else {
          ctx.fillStyle = "#6f8a4a";
          ctx.fillRect(t.x, t.y, t.worldWidth, t.worldHeight);
        }
      }
    }
    this.stat.tilesShown = shown;
    this.stat.tilesFallback = fallback;
    this.stat.propsDrawn = 0;
  }

  /** ชั้นแบนที่อยู่ใต้ตัวละครทั้งหมด: น้ำ → เงาของประกอบ → สะพาน */
  drawFlat(ctx: CanvasRenderingContext2D, view: Rect): void {
    const m = this.manifest;
    if (!m) return;
    for (const o of this.water) this.drawSprite(ctx, o, view, 1);
    const shade = this.bitmap(m.shadow.file);
    if (shade) {
      for (const o of this.depth) {
        const s = o.spec.shadow;
        if (!s || !intersects(view, o.p.x - s[0], o.p.y - s[1], o.p.x + s[0], o.p.y + s[1])) continue;
        ctx.drawImage(shade, o.p.x - s[0], o.p.y - s[1], s[0] * 2, s[1] * 2);
      }
    }
    for (const o of this.deck) this.drawSprite(ctx, o, view, 1);
  }

  /**
   * ของที่เรียงลึกกับตัวละคร (พิกเซลโลก) เรียงตาม y ที่โคนแล้ว
   * focus = เท้าตัวเรา ใช้ทำให้ของที่บังตัวเราโปร่งลง (ค่อย ๆ จางเข้าออก)
   */
  depthSortables(view: Rect, focus: { x: number; y: number } | undefined, nowMs: number): Array<{ y: number; draw: (ctx: CanvasRenderingContext2D) => void }> {
    const out: Array<{ y: number; draw: (ctx: CanvasRenderingContext2D) => void }> = [];
    if (!this.manifest) return out;
    const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFadeAt) / 1000));
    this.lastFadeAt = nowMs;
    const step = dt * 6;
    for (const o of this.depth) {
      if (!intersects(view, o.left, o.top, o.right, o.bottom, 12)) {
        this.fade.delete(o.index);
        continue;
      }
      const covers =
        focus !== undefined &&
        o.p.y > focus.y &&
        o.p.y - focus.y < o.spec.worldHeight * 0.87 &&
        Math.abs(o.p.x - focus.x) < o.spec.worldWidth * 0.4;
      const target = covers ? FADE_ALPHA : 1;
      const prev = this.fade.get(o.index) ?? target;
      const alpha = prev < target ? Math.min(target, prev + step) : Math.max(target, prev - step);
      if (alpha >= 1) this.fade.delete(o.index);
      else this.fade.set(o.index, alpha);
      out.push({ y: o.p.y, draw: (ctx) => this.drawSprite(ctx, o, view, alpha) });
    }
    return out;
  }

  private drawSprite(ctx: CanvasRenderingContext2D, o: PlacedProp, view: Rect, alpha: number): void {
    const s = o.spec;
    const top = o.p.y - o.ay;
    const left = o.p.flip ? o.p.x - (s.worldWidth - o.ax) : o.p.x - o.ax;
    if (!intersects(view, left, top, left + s.worldWidth, top + s.worldHeight, 12)) return;
    const img = this.bitmap(s.file);
    if (!img) return;
    this.stat.propsDrawn += 1;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(o.p.x, o.p.y);
    if (o.p.flip) ctx.scale(-1, 1);
    ctx.drawImage(img, -o.ax, -o.ay, s.worldWidth, s.worldHeight);
    ctx.restore();
  }

  stats(): MapArtStats {
    const m = this.manifest;
    let tilesLoaded = 0;
    let tilesPending = 0;
    let bytes = 0;
    let images = 0;
    const tileFiles = new Set(m?.tiles.map((t) => t.file) ?? []);
    for (const [file, e] of this.cache) {
      bytes += e.bytes;
      if (e.bitmap) images += 1;
      if (tileFiles.has(file) && e.bitmap) tilesLoaded += 1;
    }
    for (const file of this.pending.keys()) if (tileFiles.has(file)) tilesPending += 1;
    return {
      ready: this.ready,
      tilesShown: this.stat.tilesShown,
      tilesLoaded,
      tilesPending,
      tilesFallback: this.stat.tilesFallback,
      imagesLoaded: images,
      decodedMB: Math.round((bytes / 1048576) * 10) / 10,
      loads: this.stat.loads,
      releases: this.stat.releases,
      failures: this.stat.failures,
      propsDrawn: this.stat.propsDrawn,
    };
  }
}

// ---------- แมพที่เป็นภาพเดียว (ลานกิลด์ v68) · ลูกทีม ค เพิ่ม 12 ธ.ค. 2026 ตามที่หัวหน้าอนุญาตรอบนี้ ----------

/**
 * ภาพพื้นทั้งแมพเป็นไฟล์เดียว วาดเต็มโลก (ยืดตามขนาดโลกในผัง) ของประกอบวาดติดในภาพแล้ว (paintedInGround)
 * ลานกิลด์: square.png ของ Codex 1672 × 941 วาดเต็ม 1920 × 1080 แบบ 1:1 กับ plaza.png (ดู TOWN_01 ใน shared)
 */
const MAP_PICTURES: Readonly<Record<string, string>> = {
  // ว่าง: ลานกิลด์ v68 (square.png) ถูกแทนด้วยเมืองเต็ม v69 ที่วาดแยกชิ้นตาม manifest แล้ว (13 ธ.ค. 2026)
};

export function hasMapPicture(mapId: string): boolean {
  return mapId in MAP_PICTURES;
}

export class MapPicture {
  private bitmap: ImageBitmap | undefined;
  private failed = false;
  private disposed = false;
  private drawn = 0;
  readonly url: string;

  constructor(
    readonly layout: MapLayout,
    base = import.meta.env.BASE_URL,
  ) {
    this.url = `${base}${MAP_PICTURES[layout.id] ?? ""}`;
    void this.load();
  }

  get ready(): boolean {
    return this.bitmap !== undefined;
  }

  private async load(): Promise<void> {
    try {
      const res = await fetch(this.url);
      if (!res.ok) throw new Error(`${res.status} ${this.url}`);
      // ถอดที่ขนาดเดิมของภาพ (ขยายตอนวาด) ภาพ 1672 × 941 ใช้หน่วยความจำราว 6 MB
      const bitmap = await createImageBitmap(await res.blob());
      if (this.disposed) bitmap.close();
      else this.bitmap = bitmap;
    } catch (err) {
      this.failed = true;
      console.warn("[map-picture] โหลดภาพพื้นไม่ได้ ใช้พื้นสำรอง", err);
    }
  }

  /** วาดเฉพาะส่วนที่อยู่ในกล้อง คืน false ถ้ายังไม่พร้อม (ตัววาดใช้พื้นสำรองแทน) */
  drawGround(ctx: CanvasRenderingContext2D, view: Rect): boolean {
    const img = this.bitmap;
    if (!img) return false;
    const { width: W, height: H } = this.layout;
    const x0 = Math.max(0, view.x);
    const y0 = Math.max(0, view.y);
    const x1 = Math.min(W, view.x + view.width);
    const y1 = Math.min(H, view.y + view.height);
    if (x1 <= x0 || y1 <= y0) return true;
    const sx = img.width / W;
    const sy = img.height / H;
    ctx.drawImage(img, x0 * sx, y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy, x0, y0, x1 - x0, y1 - y0);
    this.drawn = 1;
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.bitmap?.close();
    this.bitmap = undefined;
  }

  /** รูปแบบเดียวกับ MapArtStats (ภาพเดียว = 1 ชิ้น) ให้ e2e และ ?fps=1 อ่านได้แบบเดียวกัน */
  stats(): MapArtStats {
    const b = this.bitmap;
    return {
      ready: this.ready,
      tilesShown: this.drawn,
      tilesLoaded: b ? 1 : 0,
      tilesPending: b || this.failed ? 0 : 1,
      tilesFallback: b ? 0 : 1,
      imagesLoaded: b ? 1 : 0,
      decodedMB: b ? Math.round(((b.width * b.height * 4) / 1048576) * 10) / 10 : 0,
      loads: b ? 1 : 0,
      releases: 0,
      failures: this.failed ? 1 : 0,
      propsDrawn: 0,
    };
  }
}
