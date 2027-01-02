// (G18.12 แชมป์ · 25 ธ.ค. 2026) เตรียมภาพที่ผู้เล่นจ่ายแค่ครั้งแรก ใต้จอโหลด บนแคนวาสโลกจริง
//
// ปัญหา: ภาพที่วาดครั้งแรกของหน้าเว็บทำให้การ์ดจอสร้างงานวาดใหม่และส่งภาพขึ้นการ์ดจอ เฟรมนั้นค้าง
//   (G18.12: กดกระแทกโล่ T ครั้งแรก เฟรม 154–225 ms ที่ 0.4–0.9 วินาทีหลังกด งานบนการ์ดจอ 178 ms ครั้งที่สองปกติ)
//   skill-warmup.ts เตรียมภาพสกิลบนแคนวาสแยกอยู่แล้วแต่ T ยังค้าง · สิ่งที่ยังไม่เคยเตรียม: ฝั่งมอนตอนโดน
//   (แสงขาววาบตอนโดนใช้ ctx.filter · ภาพสตัน/โล่แตก break-fx ที่ T ทำให้เกิดเสมอ · ท่าตาย) เลขดาเมจ เลเวลอัป แสงของตก
// ที่นี่: หลังของในจอครบและจอโหลดยังขึ้นอยู่ (FieldScene.coverRest) วาดของเหล่านี้ทีละชิ้นต่อเฟรมทับแคนวาสโลกจริง
//   (หลังโลกวาดเฟรมนั้นเสร็จ: postrender ต่อจาก world.ts) จอโหลดทึบบังอยู่ ผู้เล่นไม่เห็น เฟรมถัดไปโลกล้างจอเอง
//   แคนวาสเดียวกับที่เกมวาดจริง (ขนาด ชนิด และภาพบนการ์ดจอเดียวกัน) · ตัววาดและตัวมอนเป็นตัวเดียวกับเกม
//   ไม่แตะสถานะโลก (ไม่มีผู้เล่นหรือมอนปลอมใน world.ts ไม่มีเสียง)
// เลือกเฉพาะของที่ใช้: สกิลของอาชีพเรา (Warrior Novice Archer Mage: class-warm.ts) มอนชนิดที่อยู่ในแมพนี้
// ภาพมอนที่ยังโหลดไม่เสร็จไม่นับและไม่รอ (จอโหลดไม่ช้าลง) · ทำครั้งเดียวต่อหน้าเว็บ (ชื่องานซ้ำข้าม)
// ?firstwarm=0 = ไม่เตรียม (ไว้วัดเทียบ tools/e2e/first-use.mjs) · อ่านผลตอนพัฒนา: __upclassFirstUse
import { renderScale } from "../logic/render-scale.ts";
import { ON_GPU } from "./steady-canvas.ts";
import type Phaser from "phaser";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { FirstUseWarmer, HudView } from "../view/renderer.ts";
import { WindowWarm, windowWarmMode, type SceneWindow, type SceneWindowAction } from "../logic/window-warm.ts";
import { pictureItems } from "./ui/board-picture.ts";
import { hushWindowSounds } from "../ui/ui-sounds.ts";
import { firstWarmMode, firstWarmOff, warmFrameJobs, WARM_FRAME_JOBS, WARM_FRAME_MS, warmClassOf, warmMonsterTypes, WarmQueue, type WarmClass, type WarmJob, type WarmMode } from "../logic/first-use-warm.ts";
import { worldImages, type WorldImages } from "./world/assets.ts";
import { ellipse, makeLootPainters, paintAscension, paintNumbers, paintSlamImpact, paintSlamWarning, paintSparks, paintWarriorHurt, SKY_START } from "./world/codex/painters.js";
import { DropGlowPainter, type DropTier } from "./world/drop-glow.ts";
import { clipLayers } from "./world/filter-plate.ts";
import { ForestView } from "./world/forest-view.ts";
import { SLIME_ART_SCALE, SlimeView } from "./world/slime.ts";
import { UNIT } from "./world/units.ts";
import { YOUNGLEAF_LOOKS, youngleafKey } from "./world/youngleaf-look.ts";
import { YoungleafView } from "./world/youngleaf-view.ts";
import { flushWarmCanvas, skillWarmSteps } from "./skill-warmup.ts";
import { archerJobs, assassinJobs, bodyJob, clericJobs, mageJobs } from "./class-warm.ts";
import { QuietWarm } from "../logic/quiet-warm.ts";
import { lookBits } from "../logic/warrior-look.ts";

/** ที่วาดของงานหนึ่งชิ้น: ctx ตั้งหน่วยเดโมแล้ว จุด (0, 0) = กลางแคนวาส · now = วินาทีเดียวกับ world.ts (performance.now() / 1000) */
export interface WarmStage {
  ctx: CanvasRenderingContext2D;
  now: number;
  /** (G18.80 รอบ 3) เฟรมนี้ล้างแคนวาสแล้ว: งาน plain ชิ้นถัดไปในเฟรมเดียวกันวาดต่อในรอบวาดแรกเดิม ไม่ล้างซ้ำ */
  cleared?: boolean;
}

/** = DROP_ART_SCALE ใน world.ts (ไม่ import world.ts: ไฟล์ใหญ่และมี Phaser) · เทสต์ตรวจว่าตรงกัน */
export const DROP_SCALE = 0.8;

/**
 * Novice ใช้โครงเดียวกับ Warrior: เตรียมท่าเหวี่ยงกับม้วนหน้า และแสงสกิลของมือใหม่เอง (G5.85)
 * ไม่เตรียมวงเวท คลื่นไฟ รอยร้าวของดาบกวาด เพราะมือใหม่ไม่ใช้แล้ว · เปลี่ยนเป็น Warrior เมื่อไรเตรียมเพิ่มเอง (ชื่องานไม่ซ้ำ)
 */
const NOVICE_STEPS = new Set(["rig-swing", "rig-roll", "rig-hurt", "novice-slash", "novice-push", "novice-breath", "poses"]);

export interface FirstUsePlan {
  img: WorldImages | undefined;
  cls: WarmClass | undefined;
  monsterTypes: readonly string[];
  calm: boolean;
}

/** งานทุกชิ้นของแผนนี้ (เรียงตามที่ควรทำก่อน: สกิลของเรา → ภาพโดนทั่วไป → มอนในแมพ) */
export function firstUseJobs(plan: FirstUsePlan): WarmJob<WarmStage>[] {
  const { img, cls, calm } = plan;
  const types = warmMonsterTypes(plan.monsterTypes).filter((t) => MONSTER_TYPES[t]);
  const jobs: WarmJob<WarmStage>[] = [...classJobs(img, cls, calm, types[0] ?? "slime.leaf"), ...combatJobs(img, calm, types.length > 0)];
  for (const t of types) jobs.push(...monsterJobs(img, t, calm));
  jobs.push(alignedFillJob(), ovalGradientJob(), ...filteredImageJobs());
  return jobs;
}

/**
 * (G18.80 รอบ 2) สี่เหลี่ยมที่ตกพอดีพิกเซล: Chrome วาดแบบไม่ลบขอบ (CoverBounds NonAAFill) คนละ shader กับสี่เหลี่ยมทั่วไป
 * แสงกลม (halo = fillRect ไล่สีวงกลม) ของสกิลจะตกพอดีพิกเซลหรือไม่ขึ้นกับตำแหน่งตัวละครบนจอ เช่น B ค้าง 107 ms
 * ในรอบหนึ่งแต่อีกรอบไม่ค้าง · ไล่สีวงกลม/เส้นตรง 2–5 สี ทึบและจาง ผสมปกติและ lighter ภาพ ภาพที่มี filter และตัวอักษรไล่สี
 */
/**
 * (G18.80 รอบ 3) วงรี/วงกลมเล็กไล่สีวงกลมหลายสี (> 4 สี) จาง ในรอบวาดที่ลบขอบแบบ MSAA x4: trace brand ครั้งแรก 55 ms
 * = AnalyticRRect + RadialGradient8 + AlphaOnly ใน RP (x4->1) ที่ยังไม่มีใครวาด · เส้นทางใหญ่ก่อนให้รอบวาดเป็น x4 (งาน :plain ล้างจอเริ่มรอบใหม่)
 */
export function ovalGradientJob(): WarmJob<WarmStage> {
  return job("align:ovals", (st) => {
    const c = st.ctx;
    c.beginPath();
    c.moveTo(-140, -10);
    c.bezierCurveTo(-120, -120, 120, -120, 140, -10);
    c.closePath();
    c.fillStyle = "#33445501";
    c.fill();
    let x = -120;
    for (const n of [2, 5, 8]) {
      for (const shape of ["ellipse", "round"] as const) {
        const g = c.createRadialGradient(x + 10, 30, 0, x + 10, 30, 12);
        for (let i = 0; i < n; i++) g.addColorStop(i / (n - 1), i % 2 ? "#ffd27a90" : "#7fd0ff00");
        c.fillStyle = g;
        for (const alpha of [1, 0.6]) {
          for (const op of ["source-over", "lighter"] as const) {
            c.globalAlpha = alpha;
            c.globalCompositeOperation = op;
            c.beginPath();
            if (shape === "ellipse") c.ellipse(x + 10, 30, 10, 6, 0, 0, Math.PI * 2);
            else c.roundRect(x, 22, 20, 16, 6);
            c.fill();
          }
        }
        x += 24;
      }
    }
    // (G18.80 รอบ 4) กล่องไล่สีวงกลม (fillRect) ที่ตำแหน่งเศษพิกเซล/หมุนนิด แบบแสงไฟของ Archer brand (archer-fire bloom/flare)
    //   brand bt-1 ค้าง 80 ms: RP(x4->1) AnalyticRRect + RadialGradient8 AlphaOnly ยังสร้างตอนใช้จริง
    for (const [n, alpha, turn] of [[5, 0.6, 0], [5, 0.73, 0.12], [8, 0.6, 0.12], [4, 0.6, 0], [4, 0.48, 0.12]] as const) {
      c.save();
      c.translate(x + 12.37, 30.61);
      c.rotate(turn);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 11.3);
      for (let i = 0; i < n; i++) g.addColorStop(i / (n - 1), i % 2 ? "#ffb22c90" : "#fff7ac");
      c.fillStyle = g;
      c.globalAlpha = alpha;
      c.fillRect(-11.3, -11.3, 22.6, 22.6);
      c.restore();
      x += 24;
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  });
}

/** filter ที่โลกใช้กับภาพ (ตัวเราเจ็บ ตัวตาย มอนโดนตีสีขาว ภาพมืด/สว่าง) · ไล่ตาม world.ts slime.ts youngleaf-view.ts archer/mage-art */
export const WORLD_IMAGE_FILTERS = [
  "brightness(1.56)",
  "sepia(0.3) saturate(1.6) hue-rotate(329deg)",
  "grayscale(0.5)",
  "grayscale(1)",
  "brightness(0) invert(1)",
  "brightness(0.49)",
  "brightness(1.45)",
  "saturate(65%) brightness(95%)",
] as const;

/**
 * (G18.80 รอบ 3) ภาพที่ตกพอดีพิกเซลผ่าน filter สี (CoverBounds NonAAFill + Matrix/Table/ColorFilter ซ้อน): trace Y ครั้งแรก 43–59 ms
 * ทั้งรอบวาด x1 (ไม่มีเส้นทาง) และ x4 (มีเส้นทางใหญ่ก่อน) · ทึบ/จาง · มี/ไม่มีกรอบตัด · ย่อขยาย 1 และ 2 เท่า
 */
export function filteredImageJobs(): WarmJob<WarmStage>[] {
  const run = (msaa: boolean) => (st: WarmStage) => {
    const c = st.ctx;
    const doc = typeof document !== "undefined" ? document : undefined;
    const pic = doc?.createElement("canvas");
    if (!pic) return;
    pic.width = pic.height = 8;
    const p = pic.getContext("2d");
    if (p) { p.fillStyle = "#c86"; p.fillRect(0, 0, 8, 8); }
    if (msaa) {
      c.beginPath();
      c.moveTo(-140, 60);
      c.bezierCurveTo(-120, 160, 120, 160, 140, 60);
      c.closePath();
      c.fillStyle = "#33445501";
      c.fill();
    }
    // (G18.80 รอบ 4) เพิ่มตำแหน่งเศษพิกเซลและหมุนนิด (มอนจริงยืนตำแหน่งเศษ = PerEdgeAAQuad) · brand bt-1: PerEdgeAAQuad + TableColorFilter
    for (const [k, y, turn, dx] of [[1, 70, 0, 0], [2, 40, 0, 0], [1.37, 100, 0, 0.43], [1, 120, 0.1, 0.5]] as const) {
      c.save();
      c.setTransform(k * Math.cos(turn), k * Math.sin(turn), -k * Math.sin(turn), k * Math.cos(turn), dx, dx);
      let x = 4;
      for (const filter of WORLD_IMAGE_FILTERS) {
        for (const alpha of [1, 0.5]) {
          for (const clip of [false, true]) {
            c.save();
            // (G18.118) 128 ชิ้นต่อเฟรม: ชั้นของ filter เล็กเท่าชิ้น ไม่ใช่เต็มแคนวาส
            clipLayers(c, { left: x - 2, top: y - 2, right: x + 10, bottom: y + 10 });
            if (clip) {
              c.beginPath();
              c.rect(x, y, 6, 6);
              c.clip();
            }
            c.filter = filter;
            c.globalAlpha = alpha;
            c.drawImage(pic, x, y);
            c.restore();
            x += 10;
          }
        }
      }
      c.restore();
    }
  };
  // คู่ :plain เก็บ filter สีไว้: ได้รอบวาดแรก + filter สี (แบบที่ brand ค้าง) · งานอื่นคู่ :plain ยังปิด filter ทั้งหมดตามเดิม
  return [{ ...job("align:filters", run(false)), colorFilters: true }, { ...job("align:filters-msaa", run(true)), colorFilters: true }];
}

export function alignedFillJob(): WarmJob<WarmStage> {
  return job("align:fills", (st) => {
    const c = st.ctx;
    const doc = typeof document !== "undefined" ? document : undefined;
    const pic = doc?.createElement("canvas");
    if (pic) {
      pic.width = pic.height = 8;
      const p = pic.getContext("2d");
      if (p) { p.fillStyle = "#8cf"; p.fillRect(0, 0, 8, 8); }
    }
    const stops = (g: CanvasGradient, n: number) => {
      for (let i = 0; i < n; i++) g.addColorStop(i / (n - 1), i % 2 ? "#ffcc6680" : "#66ccff00");
      return g;
    };
    for (const [k, x0] of [[1, 0], [2, 0]] as const) {
      c.setTransform(k, 0, 0, k, x0, 0);
      let x = 4;
      for (const n of [2, 3, 5]) {
        for (const kind of ["radial", "linear"] as const) {
          const g = kind === "radial" ? c.createRadialGradient(x + 8, 24, 0, x + 8, 24, 8) : c.createLinearGradient(x, 16, x + 16, 32);
          c.fillStyle = stops(g, n);
          for (const alpha of [1, 0.5]) {
            for (const op of ["source-over", "lighter"] as const) {
              c.globalAlpha = alpha;
              c.globalCompositeOperation = op;
              c.fillRect(x, 16, 16, 16);
            }
          }
          x += 20;
        }
      }
      if (pic) {
        for (const filter of ["none", "brightness(1.5)"]) {
          for (const alpha of [1, 0.5]) {
            c.filter = filter;
            c.globalAlpha = alpha;
            c.globalCompositeOperation = "source-over";
            c.drawImage(pic, x, 16);
            x += 10;
          }
        }
        c.filter = "none";
      }
      // ตัวเลขดาเมจไล่สี (trace volley: BitmapText + LinearGradient4 ทึบและจาง)
      for (const px of [12, 22]) {
        c.font = `bold ${px}px sans-serif`;
        const g = c.createLinearGradient(0, 40 - px, 0, 40);
        g.addColorStop(0, "#fff6c8");
        g.addColorStop(1, "#ff9a3c");
        c.fillStyle = g;
        for (const alpha of [1, 0.5]) {
          c.globalAlpha = alpha;
          c.fillText("128", x, 40);
          x += px * 2;
        }
      }
    }
  });
}

/** วาดใน save/restore ของตัวเอง: สถานะ ctx ของงานหนึ่งไม่ค้างไปงานถัดไป */
function job(key: string, draw: (st: WarmStage) => void, ready?: () => boolean): WarmJob<WarmStage> {
  return {
    key,
    ...(ready ? { ready } : {}),
    run: (st) => {
      st.ctx.save();
      try {
        draw(st);
      } finally {
        st.ctx.restore();
      }
    },
  };
}

// ---------- สกิลของอาชีพเรา ----------

function classJobs(img: WorldImages | undefined, cls: WarmClass | undefined, calm: boolean, targetType: string): WarmJob<WarmStage>[] {
  // Archer/Mage: ตัววาดของอาชีพขับด้วยเหตุการณ์ของห้อง ป้อนเหตุการณ์ปลอมใส่ตัววาดชุดของตัวเอง (class-warm.ts)
  // เป้าเป็นมอนชนิดแรกในแมพ (หรือสไลม์ใบไม้) แบบเดียวกับ world.createMonster
  const target = () => warmMonsterView(`warm:target:${targetType}`, targetType);
  if (cls === "archer") return archerJobs(img ?? ({} as WorldImages), calm, target);
  if (cls === "mage") return mageJobs(img ?? ({} as WorldImages), calm, target);
  if (cls === "assassin") return assassinJobs(img ?? ({} as WorldImages), calm, target);
  if (cls === "cleric") return clericJobs(img ?? ({} as WorldImages), calm, target);
  if (cls !== "warrior" && cls !== "novice") return [];
  // ขั้นเดียวกับ skill-warmup.ts (ตัววาดของเกม) วาดรอบจุด (0, 0) · ชื่องานไม่มีอาชีพ: Novice → Warrior เพิ่มเฉพาะท่าใหม่
  return skillWarmSteps(img, 0, 0, calm)
    .filter((s) => (cls === "warrior" ? !s.name.startsWith("novice-") : NOVICE_STEPS.has(s.name)))
    .map((s) => job(`skill:${s.name}`, (st) => s.draw(st.ctx, st.now)));
}

// ---------- ภาพโดนทั่วไป (ทุกอาชีพ) ----------

type Effect = Record<string, unknown>;
const hitFx = (kind: string, critical: boolean, time: number, x: number): Effect => ({
  type: "hit", kind, index: 0, critical, broke: false, exposed: false, time, damage: 12, x, y: 0, id: "warm", angle: 0,
});

function combatJobs(img: WorldImages | undefined, calm: boolean, monsters: boolean): WarmJob<WarmStage>[] {
  const sheets = { slime: img?.slime, thrustFx: img?.hitFx, hitFx: img?.hitFx };
  const jobs = [
    // ประกายตอนโดน: ตีปกติ คริติคอล สกิล (world.ts paintSparks ไม่ส่ง broke)
    job("fx:sparks", (st) => {
      const t = st.now;
      paintSparks(st.ctx, [hitFx("basic", false, t - 0.04, -70), hitFx("basic", true, t - 0.12, 0), hitFx("sweep", false, t - 0.22, 70)], t, calm, sheets);
    }),
    // เลขดาเมจ (ฟอนต์ Warrior Combat): ปกติ สกิล คริติคอล หลายช่วงอายุ + เลขโล่สีเทาและป้ายโบนัสแบบ world.drawShieldNumbers
    job("fx:numbers", (st) => {
      const t = st.now;
      const ctx = st.ctx;
      // (G18.80 รอบ 6) เลขดาเมจไล่สี (codex painters: LinearGradient4 ทึบ/จาง) ในเกมวาดหลังชั้นที่ตัดรอบแล้ว = แบบ "w/ msaa load"
      //   trace brand: มีแต่แบบรอบวาดใหม่ใน load · ตัดรอบก่อนวาด (คู่ :plain ปิด filter จึงไม่ตัด = ได้แบบรอบวาดใหม่ตามเดิม)
      splitPass(ctx);
      paintNumbers(ctx, [hitFx("basic", false, t - 0.02, -90), hitFx("sweep", false, t - 0.2, 0), hitFx("basic", true, t - 0.4, 90)], t, calm, []);
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#302438";
      ctx.globalAlpha = 0.9;
      ctx.font = '700 24px "Warrior Combat", sans-serif';
      ctx.lineWidth = 4.2;
      ctx.fillStyle = "#d4d6da";
      ctx.strokeText("38", -26, -86);
      ctx.fillText("38", -26, -86);
      ctx.font = '700 18px "Warrior Combat", sans-serif';
      ctx.lineWidth = 4;
      ctx.fillStyle = "#ffe293";
      ctx.strokeText("+25%", 58, -112);
      ctx.fillText("+25%", 58, -112);
    }),
    // ตัวเราโดนตี (ภาพเจ็บของ Warrior ใช้กับทุกอาชีพ)
    job("fx:hurt", (st) => {
      // (รอบ 6) เลขที่เราโดนตีไล่สีเหมือนกัน: ได้ทั้งแบบ msaa load (งานนี้) และรอบวาดใหม่ (คู่ :plain)
      splitPass(st.ctx);
      for (const age of [0.05, 0.3]) {
        paintWarriorHurt(st.ctx, { time: st.now - age, angle: Math.PI, amount: 9, contactX: -20, contactY: -37, x: 0, y: 0 }, st.now, img?.hurtFx, calm);
      }
    }),
    // เลเวลอัป: แสงฟ้าและป้ายทั้งชั้นหลังและชั้นหน้า หลายช่วง (world.drawLevelUp: t = เวลาหลังเลเวลอัป + SKY_START)
    job("fx:levelup", (st) => {
      const loot = makeLootPainters(st.ctx, { checked: calm });
      const { glow, star, poly, label } = loot;
      for (const after of [0.05, 0.45, 1.0]) {
        for (const front of [false, true]) paintAscension(st.ctx, { x: 0, y: 0 }, after + SKY_START, front, calm, { glow, star, poly, label });
      }
    }),
    // แสงของตกทุกเกรด: ภาพแสงที่วาดไว้ใช้ร่วมกับ world.ts (drop-glow.ts) · ตอนลำแสงพุ่งและตอนวางนิ่ง
    job("fx:drops", (st) => {
      const glow = new DropGlowPainter();
      const k = DROP_SCALE;
      for (const tier of [0, 1, 2, 3] as DropTier[]) {
        const x = (tier - 1.5) * 70;
        glow.spot(st.ctx, "#213331", x, 0, 30 * k, 9 * k, 0.81);
        for (const age of [0.6, 3]) glow.ground(st.ctx, tier, x, 0, k, 1, age, st.now, calm);
        ellipse(st.ctx, x, 0, 18 * k, 8 * k, "#90edfbbb", 1.2);
        glow.halo(st.ctx, tier, x, -30 * k, k, st.now, calm);
      }
    }),
  ];
  if (monsters) {
    // วงเตือนท่าทุบของมอน (ช่วงต้นและเกือบลง) และภาพตอนกระแทก
    jobs.push(job("fx:slam", (st) => {
      const landing = { x: 0, y: 0 };
      for (const p of [0.35, 0.9]) paintSlamWarning(st.ctx, p, { start: 0, land: 1, landing, radius: 60 }, calm);
      for (const age of [0.08, 0.3]) paintSlamImpact(st.ctx, st.now, { land: st.now - age, landing, radius: 60 }, calm);
    }));
  }
  return jobs;
}

// ---------- มอนในแมพ ----------

/** ตัวมอนแบบเดียวกับ world.createMonster */
export function warmMonsterView(id: string, typeId: string): SlimeView {
  const key = youngleafKey(typeId);
  if (typeId.startsWith("hollow.")) return new ForestView(id, typeId);
  if (key && key !== "leaf-slime") return new YoungleafView(id, typeId, YOUNGLEAF_LOOKS[key]);
  return new SlimeView(id, typeId);
}

type Striker = SlimeView & { startStrike?: (now: number, elapsedS: number, windupS: number, actionId?: string) => void };

function monsterJobs(img: WorldImages | undefined, typeId: string, calm: boolean): WarmJob<WarmStage>[] {
  const id = `warm:${typeId}`;
  // ตัวตรวจภาพพร้อม (ภาพของชนิดนี้ใช้ร่วมทั้งหน้า) · สร้างแล้วเริ่มโหลดภาพเหมือนมอนจริงตัวแรก
  const probe = warmMonsterView(id, typeId);
  const ready = (): boolean => probe.artReady();
  const art = img ?? ({} as WorldImages);
  const def = MONSTER_TYPES[typeId];
  const fresh = (st: WarmStage): SlimeView => {
    const v = warmMonsterView(id, typeId);
    v.moveTo(0, 0, st.now - 1);
    v.setHp(60, 100);
    if (def?.shield) v.setShield(def.shield.max, def.shield.max);
    return v;
  };
  const show = (st: WarmStage, v: SlimeView): void => {
    v.tick(st.now);
    v.draw(st.ctx, art, st.now);
    v.drawBar(st.ctx, st.now);
  };
  // ลำดับเดียวกับ world.showDamage (m.hit แล้ว m.serverHit) และสถานะห้อง (setMode setStun)
  const struck = (st: WarmStage, age: number, power: number, hit: { killed?: boolean; broke?: boolean; stunLeftMs?: number }): SlimeView => {
    const v = fresh(st);
    const at = st.now - age;
    v.hit(at, power, 0, hit.killed === true);
    v.serverHit(at, hit);
    if (hit.killed) v.setMode("dead", at);
    else if (hit.stunLeftMs) {
      v.setMode("stunned", at);
      v.setStun(hit.stunLeftMs - age * 1000, st.now);
    }
    return v;
  };
  const jobs = [
    // โดนตี: แสงขาววาบ (ctx.filter) 47 ms แรก แล้วเด้งกลับ
    job(`mob:${typeId}:hit`, (st) => {
      for (const [age, power] of [[0.02, 0.75], [0.12, 0.53]] as const) show(st, struck(st, age, power, {}));
    }, ready),
    // สตัน (กระแทกโล่ T สตันมอนทุกชนิด): ช่วงระเบิดและช่วงดาววน
    job(`mob:${typeId}:stun`, (st) => {
      for (const age of [0.1, 0.7, 1.5]) show(st, struck(st, age, 0.53, { stunLeftMs: 2600 }));
    }, ready),
    // ท่าตาย (สไลม์แตกตัวเป็นชิ้นแบบ world.burstSlime · มอน rig ใช้ท่าตายของตัวเอง)
    job(`mob:${typeId}:death`, (st) => {
      for (const age of [0.06, 0.25, 0.42]) show(st, struck(st, age, 0.53, { killed: true }));
      if (probe.constructor === SlimeView) {
        const death = (age: number): Effect => ({ type: "death", kind: "basic", time: st.now - age, x: 0, y: 0, id, angle: 0, facing: 1 });
        st.ctx.scale(SLIME_ART_SCALE, SLIME_ART_SCALE);
        paintSparks(st.ctx, [death(0.1), death(0.3)], st.now, calm, { slime: img?.slime, thrustFx: img?.hitFx, hitFx: img?.hitFx });
      }
    }, ready),
  ];
  if (def?.shield) {
    // โล่แตก (BREAK) ของมอนที่มีโล่: ช่วงระเบิดหนักที่สุดของ break-fx
    jobs.push(job(`mob:${typeId}:break`, (st) => {
      for (const age of [0.05, 0.4]) {
        const v = struck(st, age, 0.75, { broke: true, stunLeftMs: 3000 });
        v.setShield(0, def.shield!.max);
        show(st, v);
      }
    }, ready));
  }
  if (typeof (probe as Striker).startStrike === "function") {
    // ท่าตีของมอน rig: ช่วงง้างและหลังโดน
    jobs.push(job(`mob:${typeId}:attack`, (st) => {
      for (const elapsed of [0.3, 0.75]) {
        const v = fresh(st) as Striker;
        v.startStrike?.(st.now, elapsed, 0.6, "warm");
        show(st, v);
      }
    }, ready));
  } else {
    // สไลม์: ท่าทุบ (ลอยตัวและกระแทก)
    jobs.push(job(`mob:${typeId}:attack`, (st) => {
      for (const elapsed of [0.5, 1.05]) {
        const v = fresh(st);
        v.startSlam(st.now, elapsed, 1, 60);
        show(st, v);
      }
    }, ready));
  }
  return jobs;
}

// ---------- รอบวาดต้นเฟรม (G18.80) ----------
//
// (G18.80 แชมป์ 25 ธ.ค. 2026) ศรผ่าแนว (pierce) ครั้งแรกยังค้าง 160–200 ms แม้เตรียมงาน archer:pierce แล้ว
// trace ของ Chrome (หมวด gpu.dawn: tools/e2e/first-use.mjs --trace load,pierce) บอกว่าการ์ดจอคอมไพล์งานวาดใหม่ 2 ชิ้น
//   "RP((RGBA8+D24_S8 x4->1).rgba) + AnalyticRRect / TessellateWedges[Convex] + ไล่สี + จาง (AlphaOnlyPaintColor) + AnalyticClip"
//   = ลำแสงของศรตอนกำลังจาง (windFlight ในกรอบ clip) วาดในรอบวาดแรกของเฟรม
// ตัวเตรียมเดิมวาดของเดียวกันครบ แต่ได้แบบ "w/ msaa load" (รอบวาดที่โหลดภาพเดิมกลับมาก่อนวาดต่อ)
//   เพราะในงานเดียวกันมีภาพที่ใช้ filter หรือเงา (Chrome ตัดรอบวาดตรงนั้น) และวาดต่อจากโลกที่ตัดรอบไปแล้ว
//   Chrome (Skia Graphite + Dawn) แยกงานวาดสองแบบนี้ คอมไพล์แยกกัน ของที่เตรียมไว้จึงใช้ไม่ได้
// ที่นี่: ทุกงานมีคู่ ":plain" ล้างทั้งแคนวาสก่อน (รอบวาดใหม่ เหมือนต้นเฟรมของโลก) และปิด filter/เงาเฉพาะตอนวาดคู่นี้
//   ของทุกชิ้นจึงลงรอบวาดแรกครบ · งานเดิมยังวาดตามเดิม (ได้แบบ msaa load ที่เกมใช้หลังภาพมีชั้นแยก)
//   (รอบ 2) ลองรวมสองแบบในเฟรมเดียว (?firstwarm=joined) จอโหลดสั้นลงราว 0.5 วินาที แต่ Archer ขาดบางแบบ: ค่าเริ่มยังเป็นคู่
//   ล้างแคนวาสได้: จอโหลดทึบบังอยู่ และโลกวาดใหม่ทั้งจอทุกเฟรม · วาดแบบไม่มี filter ไม่ได้ไปถึงผู้เล่น

/** ค่าที่ทำให้ Chrome ตัดรอบวาด (วาดลงชั้นแยกแล้ววางกลับ) · คู่ :plain ให้ค่าว่างแทนชั่วคราว */
const LAYER_PROPS: ReadonlyArray<readonly [string, unknown]> = [["filter", "none"], ["shadowBlur", 0]];

/** วาดงานหนึ่งเป็นรอบวาดแรกของแคนวาส: ล้างทั้งแคนวาส แล้ววาดโดยไม่มี filter และเงา (ตั้งค่าได้ แต่ไม่มีผล) */
export function runPlain(st: WarmStage, job: WarmJob<WarmStage>): void {
  const c = st.ctx;
  const cv = c.canvas as HTMLCanvasElement | undefined;
  if (!st.cleared) {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv?.width ?? 0, cv?.height ?? 0);
    c.restore();
    st.cleared = true;
  }
  for (const [prop, value] of LAYER_PROPS) {
    const native = job.colorFilters && prop === "filter" ? nativeSetter(c, prop) : undefined;
    if (native) {
      // filter สีล้วนผ่านไปถึงแคนวาส · blur/เงา/url = ไม่มีผล (ตัดรอบวาด)
      let shown: unknown = value;
      Object.defineProperty(c, prop, { configurable: true, get: () => shown, set: (v: unknown) => { shown = v; native.call(c, colorOnlyFilter(String(v)) ? v : value); } });
    } else Object.defineProperty(c, prop, { configurable: true, get: () => value, set: () => {} });
  }
  try {
    job.run(st);
  } finally {
    for (const [prop] of LAYER_PROPS) Reflect.deleteProperty(c, prop);
  }
}

/** filter ที่ Chrome ใส่ในสีของการวาดเลย (ไม่วาดลงชั้นแยก) */
export function colorOnlyFilter(f: string): boolean {
  return f !== "none" && !/blur|drop-shadow|url\(/.test(f);
}

function nativeSetter(c: object, prop: string): ((v: unknown) => void) | undefined {
  for (let p = Object.getPrototypeOf(c); p; p = Object.getPrototypeOf(p)) {
    const d = Object.getOwnPropertyDescriptor(p, prop);
    if (d) return d.set;
  }
  return undefined;
}

/**
 * ตัดรอบวาดของแคนวาส: วาดจุดเดียวด้วย blur (Chrome วาดลงชั้นแยกแล้ววางกลับ) งานที่วาดต่อจากนี้ได้แบบ msaa load
 * (filter สี เช่น brightness ไม่ตัด: Chrome ใส่ในสีของการวาดนั้นเลย จึงใช้ blur) · จอโหลดบังอยู่ จุดนี้ไม่มีใครเห็น
 */
export function splitPass(c: CanvasRenderingContext2D): void {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "source-over";
  c.filter = "blur(1px)";
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 2, 2);
  c.restore();
}

/**
 * pairs (ค่าเริ่ม) = งานเดิมตามด้วยคู่ ":plain" ทันที (ของพร้อมพร้อมกัน ลำดับความสำคัญเดิม)
 * joined = สองแบบในเฟรมเดียว: รอบวาดแรก (runPlain) → ตัดรอบ (splitPass) → แบบเดิม (ไว้วัดเทียบ) · single = แบบเดิม
 */
export function withPlainPass(jobs: readonly WarmJob<WarmStage>[], mode: WarmMode = "pairs"): WarmJob<WarmStage>[] {
  if (mode === "single") return [...jobs];
  if (mode === "pairs") return jobs.flatMap((j) => [j, { key: `${j.key}:plain`, pass: "plain" as const, ...(j.ready ? { ready: j.ready } : {}), run: (st: WarmStage) => runPlain(st, j) }]);
  return jobs.map((j) => ({
    ...j,
    pass: "alone" as const,
    run: (st: WarmStage) => {
      runPlain(st, j);
      splitPass(st.ctx);
      j.run(st);
    },
  }));
}

// ---------- ตัวขับใต้จอโหลด ----------

const REDUCED = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
/** (G5.91) แคนวาสที่ไม่แสดงของงานหลังจอเปิด: กว้างพอให้ผู้ใช้สกิลกับเป้า (ห่าง 240) อยู่ในภาพ */
const QUIET_CANVAS = { width: 1024, height: 768 } as const;
/** ชื่อเหตุการณ์ Phaser.Core.Events.POST_RENDER (ไม่ import Phaser ตอนรัน) */
const POST_RENDER = "postrender";

/**
 * ตัวเตรียมของฉากหนึ่ง · สร้างหลัง createArtWorld (postrender ของเราต่อจากโลกในเฟรมเดียวกัน: วาดทับหลังโลกวาดเสร็จ
 * ถ้าวาดก่อน โลกล้างทั้งจอแล้ว Chrome ทิ้งคำสั่งที่ยังไม่ส่ง การ์ดจอไม่ได้วาดจริง)
 */
/**
 * (G18.82) หน้าต่างของ HUD เปิดใต้จอโหลดแรกได้ไหม (กดปุ่มเมนู + ตรวจว่าเปิดอยู่) · ไม่มี = ไม่เตรียมหน้าต่าง
 * thin: #arrival (จอโหลดแรก) โปร่ง 0.1% เฉพาะเฟรมที่หน้าต่างเปิด (?winwarm=thin)
 */
function windowWarm(hud: Pick<HudView, "pressShortcut" | "windowOpen"> | undefined, extra: () => Partial<Record<SceneWindowAction, SceneWindow>>): WindowWarm | undefined {
  const press = hud?.pressShortcut?.bind(hud);
  const open = hud?.windowOpen?.bind(hud);
  if (!press || !open || typeof location === "undefined") return undefined;
  return new WindowWarm(
    {
      press,
      anyOpen: open,
      picturesReady: () => {
        const p = pictureItems();
        return p.done >= p.total;
      },
      hush: () => hushWindowSounds(500),
      extra,
      thin: (on) => {
        const cover = document.querySelector<HTMLElement>("#arrival");
        if (cover) cover.style.opacity = on ? "0.999" : "";
      },
    },
    windowWarmMode(location.search),
  );
}

export function createFirstUseWarm(scene: Phaser.Scene, hud?: Pick<HudView, "pressShortcut" | "windowOpen">): FirstUseWarmer {
  const off = typeof location !== "undefined" && firstWarmOff(location.search);
  const mode = typeof location !== "undefined" ? firstWarmMode(location.search) : "pairs";
  // (G18.80 รอบ 3) ?warmjobs=2 = งานเล็กแบบเดียวกันสองชิ้นต่อเฟรม (ไว้วัดเทียบก่อนเปิดเป็นค่าเริ่ม)
  const frameJobs = typeof location !== "undefined" ? warmFrameJobs(location.search) : WARM_FRAME_JOBS;
  const queue = new WarmQueue<WarmStage>();
  let active = false;
  let img: WorldImages | undefined;
  let sceneWindows: Partial<Record<SceneWindowAction, SceneWindow>> = {};
  const win = off ? undefined : windowWarm(hud, () => sceneWindows);
  if (import.meta.env?.DEV) Object.assign(globalThis, { __upclassFirstUse: { stat: queue.stat, items: () => queue.items(), runs: queue.runs, off, mode, frameJobs, win } });
  const worldCanvas = (): HTMLCanvasElement | null => {
    const host = scene.game.canvas?.parentElement ?? document;
    return host.querySelector<HTMLCanvasElement>("canvas.art-world");
  };
  const stageScale = (): number => renderScale() * (scene.cameras.main?.zoom || 1) * UNIT;
  // (G5.91) เปลี่ยนอาชีพสด: งานเดียวกันบนแคนวาสที่ไม่แสดง ขนาดและสเกลเดียวกับโลก (ไม่มีจอโหลดบัง จึงวาดทับโลกไม่ได้)
  let offscreen: { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | undefined;
  const quiet = new QuietWarm<WarmStage>(queue, {
    clock: () => performance.now(),
    stage: () => {
      if (!offscreen) {
        const cv = document.createElement("canvas");
        cv.width = QUIET_CANVAS.width;
        cv.height = QUIET_CANVAS.height;
        const ctx = cv.getContext("2d", ON_GPU);
        if (!ctx) return undefined;
        offscreen = { cv, ctx };
      }
      const { cv, ctx } = offscreen;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      // งานแบบปกติวาดต่อจากภาพเดิม (msaa load) เหมือนวาดทับโลก · คู่ :plain ล้างใหม่เองใน runPlain
      splitPass(ctx);
      const s = stageScale();
      ctx.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2);
      return { ctx, now: performance.now() / 1000 };
    },
    flush: () => (offscreen ? flushWarmCanvas(offscreen.cv, offscreen.ctx) : Promise.resolve()),
    idle: () => { offscreen = undefined; },
  });
  const calmNow = (): boolean => REDUCED?.matches ?? false;
  if (import.meta.env?.DEV) Object.assign(globalThis, { __upclassQuietWarm: quiet });
  // (G18.80 รอบ 3) ความยาวเฟรมหลังงานแต่ละชิ้น: เทียบว่างานไหนแพง/ไม่ได้สร้างอะไรใหม่ (__upclassFirstUse.runs)
  let lastAt = 0;
  let lastFrom = 0;
  let lastTo = 0;
  const onPostRender = (): void => {
    const t = performance.now();
    if (lastTo > lastFrom && lastAt > 0) for (let i = lastFrom; i < lastTo; i++) queue.runs[i]!.frameMs = Math.round(t - lastAt);
    lastFrom = lastTo = queue.runs.length;
    lastAt = t;
    win?.frame(active);
    if (!active && !off) {
      quiet.frame();
      lastTo = queue.runs.length;
      return;
    }
    if (!active || queue.pending() === 0) return;
    const cv = worldCanvas();
    if (!cv || !cv.width || !cv.height) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const s = stageScale();
    ctx.save();
    ctx.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2);
    try {
      queue.step({ ctx, now: performance.now() / 1000 }, () => performance.now(), WARM_FRAME_MS, frameJobs);
      lastTo = queue.runs.length;
    } finally {
      ctx.restore();
    }
  };
  scene.game.events.on(POST_RENDER, onPostRender);
  // จอโหลดเรียก plan ทุกเฟรม: สร้างงานเฉพาะเมื่อมีอาชีพหรือชนิดมอนที่ยังไม่เคยวางแผน
  const seenClasses = new Set<string>();
  const seenTypes = new Set<string>();
  let planned = false;
  return {
    plan({ jobId, monsterTypes }) {
      if (off) return;
      const cls = warmClassOf(jobId);
      win?.plan(cls);
      const newClass = cls !== undefined && !seenClasses.has(cls);
      const newTypes = warmMonsterTypes(monsterTypes).filter((t) => !seenTypes.has(t));
      if (!newClass && newTypes.length === 0 && planned) return;
      planned = true;
      if (cls) seenClasses.add(cls);
      for (const t of newTypes) seenTypes.add(t);
      try {
        img ??= worldImages(scene);
        queue.add(withPlainPass(firstUseJobs({ img, cls: newClass ? cls : undefined, monsterTypes: newTypes, calm: REDUCED?.matches ?? false }), mode));
      } catch (err) {
        // เตรียมไม่ได้ = เล่นแบบเดิม (จ่ายตอนใช้ครั้งแรก) ไม่ทำให้เกมพัง
        console.warn("[first-use-warm] วางแผนไม่ได้", err);
      }
    },
    items: () => {
      if (off) return { done: 0, total: 0 };
      const a = queue.items();
      const b = win?.items() ?? { done: 0, total: 0 };
      return { done: a.done + b.done, total: a.total + b.total };
    },
    setActive(on) {
      active = on && !off;
    },
    bodyReady(jobId, look) {
      const cls = warmClassOf(jobId);
      if (off || !cls || cls === "novice" || cls === "assassin" || cls === "cleric" || cls === "soul-binder") return true; // Assassin and Cleric preload their own rig in jobArtReady.
      try {
        return quiet.bodyReady(cls, () => {
          img ??= worldImages(scene);
          const body = { bits: lookBits(look.gear), starterOutfit: look.starterOutfit === true, ...(look.appearance ? { appearance: look.appearance } : {}) };
          return withPlainPass([bodyJob(cls, img ?? ({} as WorldImages), body, calmNow())], mode);
        });
      } catch (err) {
        console.warn("[first-use-warm] เตรียมตัวของอาชีพไม่ได้", err);
        return true;
      }
    },
    quietSkills(jobId, on) {
      quiet.skillsOn = on && !off;
      const cls = warmClassOf(jobId);
      if (!quiet.skillsOn || !cls || seenClasses.has(cls)) return;
      seenClasses.add(cls);
      try {
        img ??= worldImages(scene);
        quiet.addSkills(withPlainPass(classJobs(img, cls, calmNow(), [...seenTypes][0] ?? "slime.leaf"), mode));
      } catch (err) {
        console.warn("[first-use-warm] เตรียมสกิลของอาชีพใหม่ไม่ได้", err);
      }
    },
    setWindows(windows) {
      sceneWindows = windows;
    },
    destroy() {
      active = false;
      win?.frame(false);
      scene.game.events.off(POST_RENDER, onPostRender);
    },
  };
}
