import { type Portrait, alignHead, dyes, type Slot } from "../../ui/creator-art.ts";
import type { CharacterHead } from "./character-look.ts";
import url from "./headwear.png?url";
import { afterCover, onPicturesPaused } from "../ui/board-picture.ts";

export const hats = ["wizard", "steel", "hood"] as const;
export type Hat = (typeof hats)[number];
export type Cover = "hat.fg" | "hat.iq" | Hat | "hat.field-helm" | "hat.field-brim" | "hat.lined-hood" | "hat.hw-mage" | "hat.hw-helm" | "hat.hw-hood" | "hat.oak-guard" | "hat.spore-sage" | "hat.ranger-leaf" | "ag-crest" | "wt-crest" | "wb-crest" | "fs-slate-helm";
type C = CanvasRenderingContext2D;
type Pass = (c: C) => void;
// (G9.80 ต่อ 2 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) แผ่นหมวก 1.5 MB (หมวกฝึก หมวกพ่อมด ฮู้ด) ไม่โหลดตอนโหลดโมดูลแล้ว
// เดิมโหลดพร้อมหัวแรกและหัวทุกหัวรอแผ่นนี้ วัดที่ 1.6 Mbps: แย่งเน็ตกับภาพในจอแรกตลอดจอโหลดและยังไม่ครบตอนจอเปิด
// ตอนนี้: เริ่มเมื่อมีคนสวมหมวกจากแผ่นนี้ (fit · รวมตัวเราที่สวมหมวกฝึก) หรือหลังภาพในจอแรกครบ · หัวไม่รอแผ่นนี้
// ระหว่างรอ หมวกจากแผ่นนี้ = หัวไม่สวมหมวก (เหมือนเดิมตอนแผ่นโหลดพลาด) แผ่นถอดรหัสเสร็จแล้วค่อยสวม (ไม่อบภาพครึ่งแผ่น)
// (G9.100 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) ไม่มีใครในแมพสวม = โหลดหลังจอโหลดปิด (afterCover) จอไม่รอ 1.5 MB นี้
// มีคนในแมพสวมหมวกฝึก (world.ts hatSheetItems อ่านบิตชุดจากห้อง) = needSheet: เริ่มทันทีและจอโหลดรอจนมาเหมือนเดิม
const image = new Image();
let started = false;
let sheetReady = false;
let sheetDone = false;
/** (G9.80 ต่อ 4) มีคนสวมหมวกจากแผ่นนี้แล้ว (ต้องใช้บนจอ): จอเปลี่ยนแมพขึ้นก็โหลดต่อ */
let sheetWorn = false;
/** รอบโหลด: รอบที่ถูกหยุดแล้วไม่ตั้ง sheetReady/sheetDone (decode ของรอบเก่าพลาดเพราะถูกหยุด ไม่ใช่แผ่นเสีย) */
let round = 0;
// (G9.80 ต่อ 5) คืน promise ของการถอดรหัส: คิวของ board-picture นับช่องจนแผ่นนี้โหลดเสร็จ
function startSheet(): Promise<unknown> | undefined {
  if (started) return undefined;
  started = true;
  image.src = url;
  const r = ++round;
  return image.decode().then(() => { if (r === round) sheetReady = true; }, () => undefined).finally(() => { if (r === round) settle(); });
}
/** (G9.100) ผู้รอแผ่นนี้ (needSheet) */
const settled: (() => void)[] = [];
function settle(): void {
  sheetDone = true;
  for (const done of settled.splice(0)) done();
}
function wantSheet(): void {
  sheetWorn = true;
  startSheet();
}
/**
 * (G9.100) มีคนในแมพสวมหมวกจากแผ่นนี้ (ก่อนหัวของเขาอบเสร็จ): เริ่มทันที (จอเปลี่ยนแมพไม่หยุด) · จบเมื่อแผ่นมาหรือโหลดพลาด
 */
export function needSheet(): Promise<void> {
  wantSheet();
  return sheetDone ? Promise.resolve() : new Promise((done) => settled.push(done));
}
afterCover(startSheet);
// (G9.80 ต่อ 4 · หัวหน้าสั่ง) จอเปลี่ยนแมพขึ้นตอนแผ่นยังโหลดไม่เสร็จและไม่มีใครสวม: หยุด แล้วรอภาพในจอใหม่กับรอบจอครบอีกครั้ง
// วัดที่ 1.6 Mbps: แผ่นนี้ 1.5 MB เริ่มตอนเมืองเปิด ยังโหลดใต้จอเข้าทุ่งจนถึงวินาทีที่ 64
onPicturesPaused(() => {
  if (!started || sheetDone || sheetWorn) return;
  round++;
  started = false;
  image.removeAttribute("src");
  afterCover(startSheet);
});

// Authored in texture space. The rear lining is behind the face. The front
// edge and the guards occlude the fringe. Keep the original texture immutable.
const pieces = {
  wizard: {
    rect: [350, 0, 840, 490],
    anchor: [792, 454],
    scale: [0.37, 0.365],
    open: "M419 450 C391 360 585 338 755 299 C964 249 1162 188 1169 279 L1181 489 H400Z",
  },
  steel: {
    rect: [170, 510, 490, 460],
    anchor: [408, 934],
    scale: [0.459, 0.392],
    open: "M327 731 C408 701 512 693 593 724 Q610 872 566 898 L546 967 L367 966 L365 899 C305 879 313 826 327 731Z M194 828 Q193 792 246 763 L242 895 L184 901Z",
  },
  hood: {
    rect: [842, 490, 518, 528],
    anchor: [1117, 845],
    scale: [0.47, 0.46],
    open: "M970 803 C1034 684 1148 603 1241 619 C1290 627 1347 681 1323 723 Q1284 779 1306 822 C1322 863 1248 847 1213 882 L1160 913 C1108 876 950 865 970 803Z",
  },
} as const;

// Narrow the cloth below the jaw so its ends follow the shoulders instead of floating.
const collar = new Path2D(
  "M902 876 Q946 885 944 896 Q906 925 918 954 M1260 878 Q1284 886 1284 910 Q1302 928 1281 968",
);
const drape = new Path2D(
  "M820 460 H1360 V867 L1260 878 Q1284 886 1284 910 Q1302 928 1281 968 V1024 H918 V954 Q906 925 944 896 Q946 885 902 876 L820 874Z",
);
function equipment(kind: keyof typeof pieces) {
  const {
    rect: [x, y, w, h],
    anchor: [ax, ay],
    scale: [sx, sy],
    open,
  } = pieces[kind];
  const hole = new Path2D(open);
  const front = new Path2D();
  front.rect(0, 0, 1536, 1024);
  front.addPath(hole);
  const pass = (top: boolean) => (c: C) => {
    c.save();
    c.scale(sx, sy);
    c.translate(-ax, -ay);
    if (top) c.clip(front, "evenodd");
    if (kind === "hood") c.clip(drape);
    c.drawImage(image, x, y, w, h, x, y, w, h);
    if (kind === "hood") {
      c.strokeStyle = "#271a11";
      c.lineWidth = 13;
      c.stroke(collar);
    }
    c.restore();
  };
  return { back: pass(false), front: pass(true) };
}
const items = { wizard: equipment("wizard"), steel: equipment("steel"), hood: equipment("hood") };
// The crimson crest and steel helmet expose the same hair at the temples and nape.
const steelOpening = new Path2D("M-98 -57 Q-40 -124 85 -105 Q94 -74 93 -40 Q84 -5 62 34 L-84 35 Q-106 -11 -98 -57Z");
const windows = {
  "hat.fg":new Path2D("M-60 -65 Q-14 -137 63 -112 L79 -67 L69 3 Q25 26 -49 -12Z"),
  "hat.iq":new Path2D("M-60 -65 Q-14 -137 63 -112 L79 -67 L69 3 Q25 26 -49 -12Z"),
  // Keep long locks tucked at the nape without cropping a straight line across the tips.
  "hat.field-helm":new Path2D("M-79 -71 Q-34 -127 69 -108 L93 -54 Q91 -5 53 11 Q10 21 -18 9 Q-72 -6 -79 -71Z"),
  "hat.field-brim":new Path2D("M-104 -76 Q-64 -118 53 -122 Q98 -106 101 -52 L87 -12 Q43 13 16 26 Q-16 11 -48 26 L-70 39 Q-67 32 -66 24 L-86 30 Q-80 20 -82 15 L-101 21 Q-92 5 -98 -7 L-110 -2Z"),
  "hat.lined-hood":new Path2D("M-47 -76 Q16 -147 87 -103 Q107 -64 94 -18 L67 17 L10 26 L-44 5Z"),
  "hat.hw-mage":new Path2D("M-111 -83 Q-61 -124 43 -148 L79 -141 Q103 -84 101 -37 L75 12 L44 35 L-104 33Z"),
  "hat.hw-helm":new Path2D("M-83 -59 Q-50 -131 75 -106 L93 -56 L80 -4 L34 20 H-68Z"),
  "hat.hw-hood":new Path2D("M-94 -75 Q18 -158 95 -97 L102 -24 Q58 21 10 38 L-66 19Z"),
  "hat.oak-guard": new Path2D("M-85 -81 Q-60 -133 66 -100 L86 -27 L53 0 H-83Z"),
  "hat.spore-sage": new Path2D("M-116 -72 L38 -132 L102 -90 L103 -15 L50 33 H-109Z"),
  "hat.ranger-leaf": new Path2D("M-105 -68 L48 -135 L104 -89 L106 -28 L76 21 H-105Z"),
  "ag-crest": new Path2D("M-71 -44 Q-62 -132 14 -136 Q68 -111 83 -62 L85 -31 Q81 -14 65 -6 L42 6 L27 11 L-44 -4Z"),
  "wt-crest": steelOpening,
  "wb-crest": new Path2D("M-110 -85 Q-10 -168 85 -119 L98 -18 L80 30 H-100Z"),
  "fs-slate-helm": new Path2D("M-74 -78 Q-14 -134 72 -109 Q104 -66 76 -30 Q71 -15 56 5 L20 24 L-47 16 Q-64 -2 -74 -78Z"),
  wizard: new Path2D(
    "M-110 -24 Q-92 -48 -52 -69 L66 -99 L90 -88 Q127 -37 90 1 Q71 40 54 36 H-80 Q-130 15 -125 -26Z",
  ),
  steel: steelOpening,
  hood: new Path2D(
    "M-89 -42 Q-26 -133 65 -121 Q121 -90 98 -47 Q80 -26 95 -10 L78 15 L29 50 L-66 30 Q-86 6 -89 -42Z",
  ),
};

export function surface(draw: Pass) {
  const el = document.createElement("canvas");
  el.width = 800;
  el.height = 640;
  const c = el.getContext("2d")!;
  c.scale(2, 2);
  c.translate(200, 230);
  draw(c);
  return el;
}
function bake(draw: Pass): Pass {
  const el = surface(draw);
  // The field normally reduces this 2x layer to about 10%. Filtering it
  // once preserves the light rim, eyes and hair at normal playing scale.
  const small = document.createElement("canvas");
  small.width = 120;
  small.height = 96;
  const down = small.getContext("2d")!;
  down.imageSmoothingQuality = "high";
  down.drawImage(el, 0, 0, small.width, small.height);
  return (c) => {
    const { a, b } = c.getTransform();
    c.save();
    c.imageSmoothingEnabled = true;
    c.drawImage(Math.hypot(a,b) < 0.3 ? small : el, -200, -230, 400, 320);
    c.restore();
  };
}

/**
 * (G7.223 แชมป์ 3 ม.ค. 2027 · เจ้าของสั่งให้ยึดทรงผมผู้เล่น) หัวตอนหันหลัง: รูปหัวเดิมเติมด้วยสีผมของผู้เล่นและเส้นผม
 * ไม่มีภาพใหม่ · ผมด้านหลัง ด้านบน และด้านข้างยังเป็นชิ้นของทรงที่ผู้เล่นเลือก
 */
function nape(face: Pass, dye: string): Pass {
  const tone = (k: number) => "rgb(" + [0, 2, 4].map((n) => Math.min(255, Math.round(parseInt(dye.slice(n, n + 2), 16) * k))).join() + ")";
  let head: HTMLCanvasElement | undefined;
  return (c) => {
    head ??= surface((x) => {
      face(x);
      x.globalCompositeOperation = "source-atop";
      const fill = x.createLinearGradient(0, -150, 0, 10);
      fill.addColorStop(0, tone(0.95));
      fill.addColorStop(0.55, tone(0.78));
      fill.addColorStop(1, tone(0.5));
      x.fillStyle = fill;
      x.fillRect(-200, -230, 400, 320);
      x.lineCap = "round";
      const lock = (path: string, k: number, width: number) => { x.strokeStyle = tone(k); x.lineWidth = width; x.stroke(new Path2D(path)); };
      lock("M-62 -104 Q-58 -42 -34 -4 M-34 -128 Q-28 -56 -12 2 M4 -138 Q6 -60 10 4 M40 -130 Q40 -56 30 2 M66 -104 Q66 -46 48 -8", 0.42, 5);
      lock("M-48 -116 Q-44 -66 -30 -34 M-14 -134 Q-10 -76 -4 -40 M22 -134 Q24 -78 22 -42 M54 -116 Q54 -70 44 -36", 1.25, 4);
    });
    c.drawImage(head, -200, -230, 400, 320);
  };
}

// Keep a bounded cache across actors, not a single last hat per hair style.
// Two players with the same appearance can wear different covers every frame.
const worn = new Map<string, CharacterHead>();

export async function createFitting(key: string, base: Portrait): Promise<CharacterHead> {
  const id = key.slice(0, 3);
  const long = ["F01", "F04", "F05", "F06", "F07", "F09", "M07"].includes(id);
  function hair(c: C, ...slots: Slot[]) {
    c.save();
    alignHead(c);
    for (const slot of slots) base.layer(c, slot);
    c.restore();
  }
  let bare: CharacterHead;
  let standIn: CharacterHead | undefined;
  /** แผ่นหมวกพร้อมแล้ว (หรือโหลดพลาด) · เรียกแล้วเริ่มโหลด: ตัวเราที่สวมหมวกฝึกใช้แผ่นนี้บนจอแรก */
  const hatSheet = () => {
    wantSheet();
    return sheetDone;
  };
  function fit(hat: Cover | "bare"): CharacterHead {
    if (hat === "bare" && bare) return bare;
    const cacheKey = key + "/" + hat;
    const known = worn.get(cacheKey);
    if (known) {
      worn.delete(cacheKey);
      worn.set(cacheKey, known);
      return known;
    }
    const item = hat === "wizard" || hat === "steel" || hat === "hood" ? items[hat] : null;
    if (item && !sheetReady) {
      if (sheetDone) return fit("bare");
      wantSheet();
      return (standIn ??= { ...fit("bare"), waiting: true });
    }
    const external = hat.startsWith("hat.") || hat === "ag-crest" || hat === "wb-crest" || hat === "fs-slate-helm";
    const bounds = hat === "bare" ? null : windows[hat];
    const rearHair: Pass = (c) => {
      if (!bounds) {
        hair(c, "back");
        return;
      }
      if (hat === "hood") return;
      if (external) {
        c.save();
        // Dark lining follows the hood behind the face; never cover an exposed jaw.
        if (hat === "hat.hw-hood" || hat === "hat.hw-helm") {
          c.fillStyle = hat === "hat.hw-hood" ? "#281922" : "#281918";
          c.fill(new Path2D(hat === "hat.hw-hood"
            ? "M-83 -76 Q30 -160 98 -94 L81 -39 L80 -8 L19 20 L-76 -11Z"
            : "M-92 -88 Q0 -155 88 -99 L76 -38 L62 -6 L-79 -11Z"));
        }
        c.clip(bounds);
        if(long && (hat==="hat.field-helm"||(hat==="hat.iq"||hat==="hat.fg"))){ c.translate(2,-21); c.scale(.62,.56); }
        else if(long && hat==="hat.field-brim"){ c.translate(0,-6); c.scale(.73,.62); }
        else if(long) { c.translate(0,-9); c.scale(.85,.73); }
        hair(c, "back");
        c.restore();
        return;
      }
      if (long) {
        // Retie the same long hair at the nape, behind the collar.
        c.save();
        c.translate(id === "F05" ? -12 : 0, 40);
        c.scale(0.76, 0.53);
        hair(c, "back");
        c.restore();
      } else {
        c.save();
        c.beginPath();
        c.rect(-133, hat === "wizard" ? -40 : -51, 261, 103);
        c.clip();
        if (id === "M08" || id === "F03" || id === "F02") {
          c.translate(0, -18);
          c.scale(0.78, 0.7);
        } else {
          c.translate(-1, 0);
          c.scale(1, 0.83);
        }
        hair(c, "back");
        c.restore();
      }
    };
    const tucked: Pass = (c) => {
      if (hat === "hood" && !long) {
        c.save();
        c.translate(-6, -11);
        c.scale(0.74, 0.67);
        hair(c, "back");
        c.restore();
      }
    };
    const fringe: Pass = (c) => {
      c.save();
      if (bounds) {
        c.clip(bounds);
        if (id === "M01" && hat!=="hat.iq" && hat!=="hat.fg") c.scale(0.94, 1);
      }
      if(hat==="hat.fg" && (id==="M07"||id==="F01")) c.translate(0,id==="M07"?23:15);
      hair(c, "crown", "front");
      c.restore();
    };
    const side: Pass = (c) => {
      c.save();
      if (external && bounds) c.clip(bounds);
      hair(c, "side");
      c.restore();
    };
    type Layer = { pass: Pass; joint: "behind" | "above"; turned?: Pass };
    const layers: Layer[] = [];
    function add(pass: Pass, joint: Layer["joint"] = "above", turned?: Pass) {
      layers.push({ pass, joint, turned });
    }
    if (item) add(item.back, "behind");
    if (hat !== "hood") add(rearHair, "behind");
    if (hat === "hood" && !long) add(tucked);
    const face = (draw: Pass): Pass => (c) => {
      c.save();
      if (external && bounds && hat!=="hat.iq" && hat!=="hat.fg") c.clip(bounds);
      else if (item || hat === "wt-crest") { c.beginPath(); c.rect(-150,-120,300,190); c.clip(); }
      draw(c);
      c.restore();
    };
    add(face((c) => hair(c, "face")), "above", face(nape((c) => hair(c, "face"), dyes[Number(key[4])]!)));
    add(fringe);
    if (hat !== "hood" && base.has("side")) add(side);
    if (item)
      add((c) => {
        c.save();
        c.shadowColor = "#39121365";
        c.shadowOffsetY = 5;
        c.shadowBlur = 7;
        item.front(c);
        c.restore();
      });
    if (hat === "hood" && base.has("side")) add(side);
    const group = (joint: Layer["joint"]) =>
      bake((c) => {
        for (const layer of layers) if (layer.joint === joint) layer.pass(c);
      });
    const back = group("behind"),
      front = group("above");
    // (G7.223) อบเมื่อหันหลังครั้งแรกเท่านั้น: มีแค่ท่าหมุนสองรอบของ Assassin ที่ใช้
    let turned: Pass | undefined;
    const behind: Pass = (c) => (turned ??= bake((x) => {
      for (const joint of ["behind", "above"] as const) for (const layer of layers) if (layer.joint === joint) (layer.turned ?? layer.pass)(x);
    }))(c);
    const result = { key, back, front, behind, fit, hatSheet };
    if (hat === "bare") bare = result;
    else {
      worn.set(cacheKey, result);
      if (worn.size > 24) worn.delete(worn.keys().next().value!);
    }
    return result;
  }
  return fit("bare");
}
