// Rasterize the nine sections onto one surface before the HUD's fractional scale.
// Native border-image can leave transparent seams at the joins in Chromium.
//
// (G18.79 แชมป์ 25 ธ.ค. 2026 · หัวหน้าสั่ง) เปิดกระเป๋า/หน้าสกิลครั้งแรกค้าง 588–797 / 446–509 ms:
// แผงใหญ่วาดลงแคนวาส 2 เท่า (กระเป๋า 2 แผง ~4.1 ล้านจุด · หน้าสกิล 2528×1360 ~3.4 ล้านจุด) แล้ว toDataURL WebP
// เข้ารหัสบนเธรดหลักรวดเดียว (ผลแคชไว้ = ครั้งที่สองไม่ค้าง) · ตอนนี้:
//   - กล่องที่ซ่อนชิ้นหลัง (::before display:none) ไม่วาดผิว: กรอบหน้าสกิล (.skw .skw-frame::before) ใช้พื้นสีเรียบ
//     ผิว 2528×1360 ที่วาดทุกครั้งที่เปิดครั้งแรกไม่เคยขึ้นจอ
//   - แผงใหญ่ (เกิน ASYNC_AREA) เข้ารหัสด้วย toBlob: ตัวเข้ารหัสและค่าคุณภาพเดิม (ภาพเดิม) แต่ทำนอกเธรดหลัก
//     ได้ blob: แทน data: แล้วถอดรหัสไว้ก่อนใส่ CSS (เฟรมที่แผงขึ้นจอไม่ต้องถอดรหัสเอง)
//   - กล่องเล็ก (ช่องกระเป๋า ปุ่ม) toDataURL แบบเดิม: เร็ว และขึ้นจอเฟรมเดียวกับที่เปิดเหมือนเดิม
//   - หน้าต่างที่ยังปิดวัดขนาดแผงแบบมองไม่เห็น (measureHidden) แล้ววาดผิวล่วงหน้าทีละแผงต่อเฟรม (SurfaceWarm)
//     เมื่อกรอบกระดานพร้อม: เปิดครั้งแรกเจอผิวในแคช ไม่วาดใหม่
import { afterWindowPictures, laterPicture } from "../art/ui/board-picture.ts";

/**
 * แคนวาสใหญ่กว่านี้ (จุด) เข้ารหัสนอกเธรดหลัก · แผงกระเป๋า 1532×1534 และ 1186×1510 เกิน
 * ช่องกระเป๋า ~144×144 ปุ่ม และกล่องรายละเอียด ~720×800 ไม่เกิน = แบบเดิมทุกอย่าง (ขึ้นจอเฟรมเดียวกับที่เปิด)
 */
export const ASYNC_AREA = 1024 * 1024;

/** (G18.79) ตัวเลขไว้ดูตอนพัฒนา (__upclassSurfaces) และเทสต์ e2e · mainMs = เวลาบนเธรดหลักของการวาดผิว */
export const surfaceStat = { made: 0, async: 0, mainMs: 0, worstMs: 0, worstSize: "", warmed: 0, hits: 0, misses: 0 };
if (import.meta.env?.DEV) Object.assign(globalThis, { __upclassSurfaces: surfaceStat });

const clock = () => (typeof performance === "undefined" ? 0 : performance.now());
const textures = new Map<string, Promise<HTMLImageElement>>();
const surfaces = new Map<string, Promise<string>>();
/** ผิวที่เข้ารหัสเป็น blob: (คืนหน่วยความจำตอนหน้าต่างทั้งหมดถูกทิ้ง) · รูปที่ถอดรหัสไว้ถือไว้ให้อยู่ในแคช */
const blobs = new Map<string, HTMLImageElement | undefined>();

function encode(canvas: HTMLCanvasElement): string | Promise<string> {
  if (canvas.width * canvas.height <= ASYNC_AREA || typeof canvas.toBlob !== "function") return canvas.toDataURL("image/webp", .96);
  surfaceStat.async++;
  return new Promise<string>((ok, fail) => {
    canvas.toBlob((blob) => (blob ? ok(URL.createObjectURL(blob)) : fail(new Error("toBlob"))), "image/webp", .96);
  }).then((url) => {
    blobs.set(url, undefined);
    const img = new Image();
    img.src = url;
    // ถอดรหัสไม่ได้ก็ยังใช้ได้ (เบราว์เซอร์ถอดตอนวาด)
    return img.decode().then(() => void blobs.set(url, img), () => undefined).then(() => url);
  });
}

function raster(src: string, w: number, h: number, slice: number[], edge: number[]) {
  const key = JSON.stringify([src,w,h,slice,edge]);
  const cached = surfaces.get(key);
  if (cached) return cached;
  if (!textures.has(src)) {
    const img = new Image();
    const load = (): Promise<HTMLImageElement> => {
      img.src = src;
      return img.decode().then(()=>img);
    };
    // (G9.85 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) กรอบกระดาน (BOARD_URL 1.14 MB) รอภาพเล็กกับไอคอนของหน้าต่างที่เพิ่งเปิดเหมือนสำเนาใน board-picture
    // วัดที่ 1.6 Mbps (5280435c): ตัวนี้ขอกรอบ 0.06 วินาทีหลังคลิกกระเป๋า นอกกติกา · ระหว่างรอ กรอบสำรองแสดงแทน (ยังไม่มี data-smooth)
    textures.set(src, laterPicture(src) ? new Promise<void>((go)=>afterWindowPictures(go)).then(load) : load());
  }
  const result = textures.get(src)!.then(img=>{
    const t0 = clock();
    const canvas = document.createElement("canvas");
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext("2d")!;
    const axis = (size:number, start:number, end:number) => [0,start,size-end,size];
    const sx = axis(img.naturalWidth,slice[3]!,slice[1]!);
    const sy = axis(img.naturalHeight,slice[0]!,slice[2]!);
    const dx = axis(canvas.width,Math.round(edge[3]!*2),Math.round(edge[1]!*2));
    const dy = axis(canvas.height,Math.round(edge[0]!*2),Math.round(edge[2]!*2));
    for (let i=0;i<3;i++) for(let j=0;j<3;j++) {
      ctx.drawImage(img,sx[i]!,sy[j]!,sx[i+1]!-sx[i]!,sy[j+1]!-sy[j]!,
        dx[i]!,dy[j]!,dx[i+1]!-dx[i]!,dy[j+1]!-dy[j]!);
    }
    // WebP keeps the CSS value below Chromium's size limit for a full panel.
    const url = encode(canvas);
    const ms = clock() - t0;
    surfaceStat.made++;
    surfaceStat.mainMs = Math.round((surfaceStat.mainMs + ms) * 10) / 10;
    if (ms > surfaceStat.worstMs) {
      surfaceStat.worstMs = Math.round(ms * 10) / 10;
      surfaceStat.worstSize = `${canvas.width}x${canvas.height}`;
    }
    return url;
  });
  // Bounded set of fixed HUD sprite sizes, shared by the two windows.
  surfaces.set(key,result);
  return result;
}

let users = 0;
export function smoothPanels(stage: HTMLElement) {
  users++;
  const selector = ".d2-panel,.v88-pop,.d2-skin";
  const last = new WeakMap<HTMLElement,string>();
  function render(node: HTMLElement) {
    const { w, h, pad, value } = boxOf(node);
    const key = w + "/" + h + value;
    if (last.get(node)===key) return;
    last.set(node,key);
    delete node.dataset.smooth;
    const a = parseSurface(value, w, h, pad);
    if (!a || !surfaceShown(node)) return;
    // (G18.79) แผงที่ขึ้นจอเจอผิวที่วาดไว้แล้ว (ล่วงหน้าหรือครั้งก่อน) = hits
    if (surfaces.has(surfaceKey(a))) surfaceStat.hits++;
    else surfaceStat.misses++;
    raster(a.src,a.w,a.h,a.slice,a.edge).then(url=>{
      if (last.get(node)!==key || !node.isConnected || stopped) return;
      node.style.setProperty("--panel-surface",'url("'+url+'")');
      node.dataset.smooth = "1";
    }).catch(()=>{ /* Keep the original border-image if a texture is unavailable. */ });
  }
  const resize = new ResizeObserver(rows=>rows.forEach(row=>render(row.target as HTMLElement)));
  function track(root:HTMLElement, on:boolean) {
    const apply = (n:HTMLElement) => { if(on) {resize.observe(n); render(n)} else {resize.unobserve(n); last.delete(n)} };
    if(root.matches(selector)) apply(root);
    root.querySelectorAll<HTMLElement>(selector).forEach(apply);
  }
  const changed = new MutationObserver(records=>{
    for(const r of records) {
      if(r.type==="attributes") {
        const node = r.target as HTMLElement;
        if(node === stage) stage.querySelectorAll<HTMLElement>(selector).forEach(render);
        else if(node.matches(selector)) render(node);
        else {last.delete(node);delete node.dataset.smooth;}
      } else {
        r.removedNodes.forEach(n=>{if(n instanceof HTMLElement) track(n,false)});
        r.addedNodes.forEach(n=>{if(n instanceof HTMLElement) track(n,true)});
      }
    }
  });
  changed.observe(stage,{childList:true,subtree:true,attributes:true,attributeFilter:["style","class"]});
  let stopped = false;
  track(stage,true);
  return ()=>{
    if (stopped) return;
    stopped = true;
    changed.disconnect();
    resize.disconnect();
    if (--users === 0) {
      surfaces.clear();
      textures.clear();
      for (const url of blobs.keys()) URL.revokeObjectURL(url);
      blobs.clear();
    }
  };
}

/** (G18.79) ค่าที่ใช้วาดผิวของกล่อง (ตรงกับ raster ของ render ทุกตัว) */
export interface SurfaceArgs { src: string; w: number; h: number; slice: number[]; edge: number[] }

const surfaceKey = (a: SurfaceArgs) => JSON.stringify([a.src,a.w,a.h,a.slice,a.edge]);

/** ขนาดและค่า CSS ของกล่องตอนนี้ (อ่าน offsetWidth = จัดหน้าถ้าจำเป็น) แบบเดียวกับ render */
function boxOf(node: HTMLElement): { w: number; h: number; pad: number; value: string } {
  const isSkin = node.classList.contains("d2-skin");
  const pad = isSkin ? 8 : 0;
  const prop = isSkin ? "--d2-skin" : node.classList.contains("v88-pop") ? "--v88-board" : "--d2-board";
  return { w: node.offsetWidth + pad, h: node.offsetHeight + pad, pad, value: node.style.getPropertyValue(prop) };
}

/** (G18.79) ผิววาดที่ชิ้นหลัง (::before) ของกล่อง · กล่องที่ซ่อนชิ้นหลังไว้ (กรอบหน้าสกิล) ไม่ต้องวาดผิว */
function surfaceShown(node: HTMLElement): boolean {
  return typeof getComputedStyle !== "function" || getComputedStyle(node, "::before").display !== "none";
}

/** ค่า border-image แบบ url("…") ตัด fill / ขอบ stretch → ค่าวาดผิว · วาดไม่ได้ (ขนาด 0 ไม่ตัด ขอบเกิน) = undefined */
export function parseSurface(value: string, w: number, h: number, pad = 0): SurfaceArgs | undefined {
  if (w<=pad || h<=pad) return undefined;
  const parts = /^url\("([^"]+)"\) (.+) fill \/ (.+) stretch$/.exec(value);
  if (!parts) return undefined;
  const slice = parts[2]!.split(" ").map(Number);
  if (!slice.some(Boolean)) return undefined;
  const edge = parts[3]!.split(" ").map(parseFloat);
  if (edge[1]!+edge[3]!>w || edge[0]!+edge[2]!>h) return undefined;
  return { src: parts[1]!, w, h, slice, edge };
}

/**
 * (G18.79) วัดแผงของหน้าต่างที่ยังปิด: แสดงชั่วคราวแบบไม่วาดอะไรบนจอ (คืนสภาพก่อนเบราว์เซอร์วาดเฟรม)
 * ข้างในแผงใช้ content-visibility:hidden = ไม่จัดหน้าและไม่คิดสไตล์ของข้างใน (แผงมีกว้างสูงของตัวเอง)
 * layout = จัดตำแหน่งแบบตอนเปิด (กระเป๋าชิดขวาจอ: ขนาดที่ปัดเป็นจุดขึ้นกับตำแหน่ง) · คืนค่าวาดผิวของแผงที่วาดได้
 */
export function measureHidden(root: HTMLElement, panels: readonly HTMLElement[], layout?: () => void): SurfaceArgs[] {
  const was = { hidden: root.hidden, visibility: root.style.visibility };
  const states = panels.map((p) => ({ p, hidden: p.hidden, cv: p.style.getPropertyValue("content-visibility") }));
  root.style.visibility = "hidden";
  root.hidden = false;
  for (const s of states) {
    s.p.hidden = false;
    s.p.style.setProperty("content-visibility", "hidden");
  }
  try {
    layout?.();
    return panels.flatMap((p) => {
      const { w, h, pad, value } = boxOf(p);
      const a = parseSurface(value, w, h, pad);
      return a && surfaceShown(p) ? [a] : [];
    });
  } finally {
    for (const s of states) {
      if (s.cv) s.p.style.setProperty("content-visibility", s.cv);
      else s.p.style.removeProperty("content-visibility");
      s.p.hidden = s.hidden;
    }
    root.hidden = was.hidden;
    root.style.visibility = was.visibility;
  }
}

/** (G18.79) วาดผิวนี้ล่วงหน้า (ผลเข้าแคชเดียวกับตอนเปิด) */
export function warmSurface(a: SurfaceArgs): Promise<string> {
  surfaceStat.warmed++;
  return raster(a.src, a.w, a.h, a.slice, a.edge);
}

/**
 * (G18.79) วาดผิวแผงของหน้าต่างที่ยังปิดไว้ล่วงหน้า ทีละขั้นต่อเฟรม: วัดหน้าต่างละเฟรม แล้ววาดทีละแผง
 * รอแผงก่อนเข้ารหัสและถอดรหัสเสร็จก่อนเริ่มแผงถัดไป · ไม่ต่อคิวจอโหลด (เข้าเกมไม่ช้าลง)
 * ฉากเรียก tick ทุกเฟรม · ready = กรอบกระดานจริงพร้อม (ไม่โหลดกรอบเอง ไม่แซงคิวภาพ G9.80)
 */
export class SurfaceWarm {
  private measures: (() => SurfaceArgs[])[] | undefined;
  private readonly queue: SurfaceArgs[] = [];
  private busy = false;
  done = false;

  constructor(
    private readonly targets: () => (() => SurfaceArgs[])[],
    private readonly warm: (a: SurfaceArgs) => Promise<unknown> = warmSurface,
  ) {}

  tick(ready: boolean): void {
    if (this.done || this.busy || !ready) return;
    this.measures ??= this.targets();
    const measure = this.measures.shift();
    if (measure) {
      try {
        this.queue.push(...measure());
      } catch {
        // วัดไม่ได้: เปิดจริงค่อยวาดแบบเดิม
      }
      return;
    }
    const next = this.queue.shift();
    if (!next) {
      this.done = true;
      return;
    }
    this.busy = true;
    void this.warm(next).catch(() => undefined).finally(() => {
      this.busy = false;
    });
  }
}
