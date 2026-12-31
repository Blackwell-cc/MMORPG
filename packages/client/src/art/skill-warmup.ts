// เตรียมการ์ดจอให้ภาพสกิล Q ก่อนผู้เล่นกดครั้งแรก · เจ้าของไฟล์: ลูกทีม ก (รอบ 20 · 14 ธ.ค. 2026 · กระดานงาน T12)
//
// ปัญหา (วัดด้วย tools/e2e/frame-budget.mjs --skill · 1366 headless 3 รอบ ผลตรงกัน):
//   Q ครั้งแรกของหน้า: เฟรม ~235 ms ที่ +83 ms (ช่วงชาร์จ: ตราพื้น แสงปลายดาบ) และ ~205 ms ที่ +335 ms (ตอนโดน: คลื่นดาบ รอยแตก ควัน)
//   JS ในเฟรมนั้นแค่ 1–2 ms แต่การ์ดจอไม่ว่าง ~900 ms = Chrome สร้าง shader ของการวาดแบบใหม่ครั้งแรก (แบบเดียวกับประตูเมือง gpu-warmup.ts)
//   Q ครั้งที่ 2–3 ช้าสุด 6.6 ms · Phaser ทิ้งปุ่มที่กดและปล่อยภายในเฟรมยาวเฟรมเดียว ปุ่มลัดที่กดตอนนั้นจึงหาย (ทีม ข พบ)
// ที่นี่: ตอนโลกวาดครั้งแรก วาดของสกิลจริงทุกชิ้นด้วยตัววาดเดียวกับเกม (painters.js ของ Codex · WarriorView)
//   บนแคนวาสที่ไม่แสดง ขนาดและสเกลเดียวกับโลก ทีละชิ้นต่อเฟรม (ไม่กองเป็นเฟรมยาวเฟรมเดียว)
//   ส่งงานวาดไปการ์ดจอด้วย createImageBitmap (เธรดหลักไม่ต้องรอ) · หน้าตาเกมไม่เปลี่ยน
// ?skillwarm=0 = ไม่เตรียม (ไว้วัดเทียบ) · อ่านผลตอนพัฒนา: __upclassSkillWarm
// Warrior V99g (G16.8 · แชมป์ 15 ธ.ค.): ค่าเริ่มวาดด้วยโครง ขั้นภาพท่าจึงเตรียมตัววาดของ V99g แทน (วงเวท ท่าเหวี่ยง คลื่นและรอยร้าว)
import { ON_GPU } from "./steady-canvas.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { DASH } from "@upclass/shared/data/dash.ts";
import { GAME_RULES } from "../config/tuning.ts";
import type { WorldImages } from "./world/assets.ts";
import { ATTACK, paintBlade, paintBladeEdge, paintCharge, paintSparks, paintWarriorGround } from "./world/codex/painters.js";
import { toDemo, UNIT } from "./world/units.ts";
import { makeAction, WarriorView } from "./world/warrior.ts";
import { drawFiltered } from "./world/filter-plate.ts";
import { BODY_REACH } from "./world/player-reach.ts";
import { RIG_ON, type RigArt } from "./world/warrior-rig.ts";
import { NOVICE_STRIKES, STRIKES, warmStrikeSounds, type StrikeDef } from "./world/warrior-strikes.ts";
import { WARRIOR_GUARD } from "@upclass/shared/data/warrior.ts";
import { NOVICE_BREATH_S, NOVICE_HIT_S, paintNoviceHit } from "./world/novice-fx.ts";
import { markers as rallyMarkers } from "./world/codex/warrior-v99g/warrior-play-v103/effects.mjs";

/** ผลการเตรียม · mainMs = เวลาบนเธรดหลักรวมทุกขั้น · readyMs = จากเริ่มจนการ์ดจอวาดขั้นสุดท้ายเสร็จ */
export const skillWarmStat = { steps: 0, total: 0, mainMs: 0, readyMs: -1, skipped: "", errors: 0 };

/** ขนาดแคนวาสเตรียม: ใหญ่พอให้ Chrome วาดด้วยการ์ดจอ (เล็กไป Chrome วาดด้วย CPU ไม่ได้เตรียมอะไร) */
export const WARM_CANVAS = 512;

export type WarmStep = { name: string; draw: (ctx: CanvasRenderingContext2D, now: number) => void };

/**
 * ขั้นการวาด (ไม่แตะ DOM เทสต์ด้วย ctx ปลอมได้) · ctx ต้องตั้งสเกลหน่วยเดโมแล้ว (เหมือนโลก: กล้อง × UNIT)
 * cx, cy = กลางแคนวาสในหน่วยเดโม · img ไม่มี = ข้ามภาพท่าดาบ (ยังเตรียมเอฟเฟกต์ได้)
 */
export function skillWarmSteps(img: WorldImages | undefined, cx: number, cy: number, calm: boolean): WarmStep[] {
  const move = getMove(GAME_RULES.skillMoveId, 0);
  const tl = ATTACK.sweep;
  const reach = toDemo(move?.beats[0]?.reach ?? 150);
  const degrees = ((move?.spread ?? Math.PI / 2) * 180) / Math.PI;
  // ผู้เล่นปลอมยืนกลางแคนวาส หันขวา (ไม่ใช่ผู้เล่นจริง ไม่อยู่ในโลก)
  const hero = (startAgoS: number, now: number): WarriorView => {
    const p = new WarriorView("skill-warmup", false);
    p.moveTo(cx * UNIT, cy * UNIT, now);
    const a = makeAction({ moveId: GAME_RULES.skillMoveId, kind: "skill", angle: 0, startAt: now - startAgoS, own: false });
    if (a) p.startAction(a);
    return p;
  };
  // เวลาในท่า (วินาทีเดโม) → เวลานาฬิกาจริงที่ต้องย้อนไป: ใช้ตารางเวลาของท่าเอง (poseTime) ผ่าน action.serverMs/demoS
  const agoFor = (p: WarriorView, demoT: number): number => {
    const a = p.action;
    if (!a) return 0;
    const { serverMs, demoS } = a;
    for (let i = 1; i < demoS.length; i++) {
      if (demoT <= demoS[i]!) {
        const u = demoS[i]! > demoS[i - 1]! ? (demoT - demoS[i - 1]!) / (demoS[i]! - demoS[i - 1]!) : 1;
        return (serverMs[i - 1]! + (serverMs[i]! - serverMs[i - 1]!) * u) / 1000;
      }
    }
    return serverMs.at(-1)! / 1000;
  };
  const slash = (now: number, age: number, p: WarriorView) => {
    const f = p.frame(now);
    const tip = f.type === "attack" ? p.blade(f.index).tip : [cx, cy - 40];
    return { type: "slash", kind: "sweep", index: 0, actionId: -1, time: now - age, x: cx, y: cy, angle: 0, radius: reach, degrees, bladeTip: tip, facing: 1 };
  };
  const sheets = { slime: img?.slime, thrustFx: img?.hitFx, hitFx: img?.hitFx };
  const steps: WarmStep[] = [
    {
      // ช่วงชาร์จ: ตราพื้นเริ่มจาง (power ต่ำ) และเกือบเต็ม (power > .45 มีเส้นโค้งเพิ่ม) + แสงปลายดาบ
      name: "charge",
      draw: (ctx, now) => {
        for (const frac of [0.25, 0.85]) {
          const probe = hero(0, now);
          const p = hero(agoFor(probe, tl.activeFrom * frac), now);
          const a = p.action!;
          paintWarriorGround(ctx, [], { kind: "sweep", contacted: false, t: tl.contact * frac, spec: a.timeline, angle: 0 }, p, now, calm);
          const f = p.frame(now);
          if (f.type === "attack") paintCharge(ctx, p.blade(f.index), frac, now, calm);
        }
      },
    },
    {
      // รอยดาบกว้างระหว่างเหวี่ยง + คมดาบ
      name: "blade",
      draw: (ctx, now) => {
        const probe = hero(0, now);
        const p = hero(agoFor(probe, (tl.activeFrom + tl.activeTo) / 2), now);
        const f = p.frame(now);
        const i = f.type === "attack" ? f.index : (tl.poses[0]?.[1] ?? 0);
        const b0 = p.blade(i);
        const b1 = p.blade(Math.min(i + 1, tl.poses.at(-1)?.[1] ?? i));
        const t1 = { root: b1.root, tip: [b1.tip[0] + 18, b1.tip[1] + 22] as [number, number] };
        const samples = [
          { ...b0, time: now - 0.02 },
          { ...t1, time: now - 0.01 },
        ];
        paintBlade(ctx, samples, now, true, calm, 0);
        paintBladeEdge(ctx, t1, true, calm);
      },
    },
    {
      // ตอนโดน: รอยแตกร้อน ควัน ตราพื้นจาง (scorch) + คลื่นดาบกวาด (slash) หลายช่วงอายุ
      name: "contact",
      draw: (ctx, now) => {
        const probe = hero(0, now);
        const p = hero(agoFor(probe, tl.contact), now);
        for (const age of [0.03, 0.12, 0.3]) {
          const e = slash(now, age, p);
          paintWarriorGround(ctx, [e], null, p, now, calm);
          paintSparks(ctx, [e], now, calm, sheets);
        }
      },
    },
  ];
  if (img && RIG_ON) steps.push(...rigWarmSteps(img, cx, cy, calm));
  else if (img) {
    steps.push({
      // ภาพท่าดาบกวาดทุกเฟรม (combo.png / between.png) ส่งขึ้นการ์ดจอครั้งแรก
      name: "poses",
      draw: (ctx, now) => {
        const p = hero(0, now);
        for (const [, index] of tl.poses) p.draw(ctx, img, { type: "attack", index }, now);
      },
    });
  }
  return steps;
}

const BODY_BOX = { left: -BODY_REACH.side, right: BODY_REACH.side, top: -BODY_REACH.up, bottom: BODY_REACH.down };

/** filter ตอนตัวเราสะดุ้ง (world.ts drawPlayer: < 0.038 s brightness · หลังจากนั้น sepia ตามแรงสะดุ้ง) */
export const HURT_FILTERS = ["brightness(1.56)", "sepia(0.3) saturate(1.6) hue-rotate(329deg)"] as const;

/**
 * (G18.80 รอบ 2) เวลาในท่า (วินาที) ที่เตรียมแสงพื้น/แสงตอนโดนเพิ่ม: ช่วงร่าย (วงร่ายโตขึ้น เช่นตั้งโล่ B)
 * ก่อนโดนนิดเดียว และหลังโดนหลายช่วงจนแสงพื้นหมด (คลื่นโตขึ้น) · ไม่ซ้ำสองเวลาที่วาดตัวอยู่แล้ว
 */
export function strikeLightTimes(def: { wind: number; impact: number; lightS: number }): number[] {
  const out: number[] = [];
  const at = [def.impact * 0.25, def.impact * 0.7, ...[-0.03, 0.01, 0.03, 0.11, 0.18, 0.3, 0.5, 0.8].map((dt) => def.impact + dt)];
  for (const t of at) {
    if (t > 0 && t < def.lightS && Math.abs(t - (def.impact + 0.065)) > 0.01 && Math.abs(t - def.wind * 0.5) > 0.01) out.push(Math.round(t * 1000) / 1000);
  }
  return out;
}

/**
 * ขั้นของ Warrior V99g (ตัววาดเดียวกับเกม: RigState) · วงเวทที่เท้า ท่าฟันลงพร้อมแสงดาบ (ชุดเริ่มต้นและชุดหมาป่าคราม) คลื่นและรอยร้าว
 * พื้น (วงเวท คลื่น) วาดในพิกเซลโลกเหมือน world.drawRigGround
 */
function rigWarmSteps(img: WorldImages, cx: number, cy: number, calm: boolean): WarmStep[] {
  const ROLL_S = DASH.durationMs / 1000;
  const move = getMove(GAME_RULES.skillMoveId, 0);
  const contactS = (move?.beats[0]?.atMs ?? 0) / 1000;
  const swingS = (move?.beats[0]?.swingAtMs ?? 0) / 1000;
  const hero = (agoS: number, now: number, bits = 0): WarriorView => {
    const p = new WarriorView("skill-warmup", false);
    p.moveTo(cx * UNIT, cy * UNIT, now);
    p.setGear(bits);
    const a = makeAction({ moveId: GAME_RULES.skillMoveId, kind: "skill", angle: 0, startAt: now - agoS, own: false });
    if (a) p.startAction(a);
    return p;
  };
  const ground = (ctx: CanvasRenderingContext2D, p: WarriorView, now: number): void => {
    ctx.save();
    ctx.scale(1 / UNIT, 1 / UNIT);
    p.rig.paintGround(ctx, p, now, calm);
    ctx.restore();
  };
  /** นักรบใส่ชุดเต็ม อยู่ที่เวลา t (วินาที) ของท่า def · เลยจังหวะโดน = โดนมอนหนึ่งตัวแล้ว */
  const striker = (def: StrikeDef, t: number, now: number): WarriorView | undefined => {
    const p = new WarriorView("skill-warmup", false);
    p.moveTo(cx * UNIT, cy * UNIT, now);
    p.setGear(15);
    const a = makeAction({ moveId: def.moveId, kind: "skill", angle: 0, startAt: now - t, own: false });
    if (!a) return undefined;
    p.startAction(a);
    const run = p.rig.run;
    if (!run) return undefined;
    run.setPath({ x: p.wx, y: p.wy, toX: p.wx + 300, toY: p.wy });
    if (t > def.impact) {
      run.touch();
      run.addHit("warm", p.wx + 110, p.wy, now - 0.04, UNIT);
    }
    return p;
  };
  return [
    {
      name: "rig-cast",
      draw: (ctx, now) => {
        for (const frac of [0.25, 0.85]) ground(ctx, hero(contactS * frac, now), now);
      },
    },
    {
      name: "rig-swing",
      draw: (ctx, now) => {
        for (const bits of [0, 15]) {
          const p = hero((swingS + contactS) / 2, now, bits);
          p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
        }
      },
    },
    {
      // ม้วนหน้า (Shift): ชุดหมุนหลายมุม ทั้งสองทิศ · การ์ดจอเตรียมการวาดภาพแบบหมุนก่อนม้วนครั้งแรก
      name: "rig-roll",
      draw: (ctx, now) => {
        for (const face of [1, -1]) {
          for (const u of [0.2, 0.45, 0.7]) {
            const p = new WarriorView("skill-warmup", false);
            p.moveTo(cx * UNIT, cy * UNIT, now);
            p.dash = { startAt: (now - u * ROLL_S) * 1000, moveS: ROLL_S, path: [{ x: cx * UNIT, y: cy * UNIT }, { x: cx * UNIT + face * 180, y: cy * UNIT }], town: false } as WarriorView["dash"];
            p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
          }
        }
      },
    },
    {
      name: "rig-sweep",
      draw: (ctx, now) => {
        for (const age of [0.03, 0.12, 0.3]) {
          const p = hero(contactS + age, now);
          const a = p.action;
          if (!a) continue;
          p.rig.cancelCast();
          p.rig.release(a, { x: p.wx, y: p.wy, angle: 0, radius: move?.beats[0]?.reach ?? 150, spread: move?.spread ?? Math.PI / 2 }, 0, now - age);
          ground(ctx, p, now);
        }
      },
    },
    // (G5.19 แชมป์) สกิล R T G B Y: แสงพื้น ท่าโครงกับแสงติดตัว และแสงตอนโดน ช่วงชาร์จและหลังโดน (V101 controller warm)
    ...[...STRIKES.values()].map(
      (def): WarmStep => ({
        name: `rig-${def.id}`,
        draw: (ctx, now) => {
          // (G18.80 รอบ 2) แสงพื้นและแสงตอนโดนหลายช่วงของท่า ก่อนวาดตัว (เกมวาดแสงพื้นก่อนตัวทุกคน = รอบวาดแรกของเฟรม)
          // คลื่นวงกลม pulse ของ Y (V103) โตจากเล็กไปใหญ่: Chrome วาดรูปเล็กผ่านแผ่นรวม (atlas) แต่รูปใหญ่ตัดเป็นสามเหลี่ยม
          // (TessellateWedges) คนละ shader · เดิมเตรียมแค่ตอนเพิ่งโดน (คลื่นยังเล็ก) จึงยังค้างตอนกด Y ครั้งแรก
          for (const t of strikeLightTimes(def)) {
            const p = striker(def, t, now);
            if (!p) continue;
            ctx.save();
            ctx.scale(1 / UNIT, 1 / UNIT);
            p.rig.paintGround(ctx, p, now, calm, img as unknown as RigArt);
            p.rig.paintFront(ctx, p, now, calm);
            ctx.restore();
          }
          for (const t of [def.wind * 0.5, def.impact + 0.065]) {
            const p = striker(def, t, now);
            if (!p) continue;
            ctx.save();
            ctx.scale(1 / UNIT, 1 / UNIT);
            p.rig.paintGround(ctx, p, now, calm, img as unknown as RigArt);
            ctx.restore();
            p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
            ctx.save();
            ctx.scale(1 / UNIT, 1 / UNIT);
            p.rig.paintFront(ctx, p, now, calm);
            ctx.restore();
          }
        },
      }),
    ),
    {
      // (V108) บัฟตั้งโล่: วงเวท ตราใบไม้ช่วงแสงพุ่ง ริบบิ้นข้างตัว แสงตอนโดนตี (ระดับ 5 วาดครบ) · เครื่องหมายเหนือมอนที่ถูกคำรามเรียก · คลื่นเสียงที่สังเคราะห์ล่วงหน้าได้
      name: "rig-ward",
      draw: (ctx, now) => {
        const p = new WarriorView("skill-warmup", false);
        p.moveTo(cx * UNIT, cy * UNIT, now);
        p.setGear(15);
        const cast = makeAction({ moveId: WARRIOR_GUARD.moveId, kind: "skill", angle: 0, startAt: now - 0.6, own: false });
        if (cast) p.startAction(cast);
        p.rig.setWard(8, 5, now);
        p.rig.struck(now - 0.1);
        ctx.save();
        ctx.scale(1 / UNIT, 1 / UNIT);
        p.rig.paintGround(ctx, p, now, calm, img as unknown as RigArt);
        ctx.restore();
        p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
        ctx.save();
        ctx.scale(1 / UNIT, 1 / UNIT);
        p.rig.paintFront(ctx, p, now, calm);
        const mobs = new Map([[{ x: p.wx + 120, y: p.wy, hp: 1 }, { called: now + 1, mark: now - 0.2, cracked: 0 }]]);
        rallyMarkers(ctx, { mobs, time: now, seconds: () => now }, calm);
        ctx.restore();
        warmStrikeSounds();
      },
    },
    {
      // (G18.80 รอบ 3) เราโดนตีครั้งแรก 52–63 ms: world.ts วาดตัวเราใต้ filter ตอนสะดุ้ง (ช่วงแรก brightness แล้ว sepia saturate hue-rotate)
      // ตัวนักรบใส่ชุดและตัวมือใหม่ เอียงแบบเดียวกับตอนสะดุ้ง · โหมดสงบเกมไม่ใช้ filter (ข้าม)
      name: "rig-hurt",
      draw: (ctx, now) => {
        if (calm) return;
        for (const novice of [false, true]) {
          const p = new WarriorView("skill-warmup", false);
          if (novice) {
            p.novice = true;
            p.starterOutfit = true;
          } else p.setGear(15);
          p.moveTo(cx * UNIT, cy * UNIT, now);
          for (const filter of HURT_FILTERS) {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(0.1);
            // (G18.118) ทางเดียวกับ world.drawWarrior: ตัดกรอบเท่าระยะเอื้อมของตัว ไม่ให้ทุกชิ้นเปิดชั้นเต็มแคนวาส
            drawFiltered(ctx, filter, BODY_BOX, (c) => p.draw(c, img, { type: "idle" }, now, 0, 0, calm));
            ctx.restore();
          }
        }
      },
    },
    ...noviceWarmSteps(img, cx, cy, calm),
  ];
}

/**
 * (G5.85) สกิลของมือใหม่ ด้วยตัววาดเดียวกับเกม (RigState ของคนที่ novice = true) · แผ่นภาพทุกแผ่นขึ้นการ์ดจอก่อนกดครั้งแรก
 * ฟันฉับ: ช่วงเหวี่ยง ตรงจังหวะโดน และหลังโดน ทั้งหันขวาและซ้าย · โล่ผลัก: ไถล ผลัก · พักหายใจ: หลังและหน้าตัว · ดาวตอนโดน
 */
function noviceWarmSteps(img: WorldImages, cx: number, cy: number, calm: boolean): WarmStep[] {
  const art = img as unknown as RigArt;
  const q = getMove(GAME_RULES.skillMoveId, 0);
  const hitS = (q?.beats[0]?.atMs ?? 0) / 1000;
  const novice = (now: number): WarriorView => {
    const p = new WarriorView("skill-warmup", false);
    p.novice = true;
    p.starterOutfit = true;
    p.moveTo(cx * UNIT, cy * UNIT, now);
    return p;
  };
  const world = (ctx: CanvasRenderingContext2D, draw: () => void): void => {
    ctx.save();
    ctx.scale(1 / UNIT, 1 / UNIT);
    draw();
    ctx.restore();
  };
  return [
    {
      name: "novice-slash",
      draw: (ctx, now) => {
        for (const angle of [0, Math.PI]) {
          for (const age of [-0.03, 0.02, 0.15]) {
            const p = novice(now);
            const a = makeAction({ moveId: GAME_RULES.skillMoveId, kind: "skill", angle, startAt: now - hitS - age, own: false });
            if (!a) continue;
            p.startAction(a);
            if (age >= 0) p.rig.release(a, { x: p.wx, y: p.wy, angle, radius: q?.beats[0]?.reach ?? 320, spread: q?.spread ?? Math.PI / 2 }, 0, now - age);
            world(ctx, () => p.rig.paintGround(ctx, p, now, calm, art));
            p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
          }
        }
      },
    },
    {
      name: "novice-push",
      draw: (ctx, now) => {
        for (const def of NOVICE_STRIKES.values()) {
          for (const t of [def.wind + 0.03, def.impact + 0.065]) {
            const p = novice(now);
            const a = makeAction({ moveId: def.moveId, kind: "skill", angle: 0, startAt: now - t, own: false });
            if (!a) continue;
            p.startAction(a);
            const run = p.rig.run;
            if (!run) continue;
            run.setPath({ x: p.wx, y: p.wy, toX: p.wx + 100, toY: p.wy });
            if (t > def.impact) {
              run.touch();
              run.addHit("warm", p.wx + 180, p.wy, now - 0.04, UNIT);
            }
            world(ctx, () => p.rig.paintGround(ctx, p, now, calm, art));
            p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
            world(ctx, () => p.rig.paintFront(ctx, p, now, calm, art));
          }
        }
      },
    },
    {
      name: "novice-breath",
      draw: (ctx, now) => {
        for (const u of [0.25, 0.6]) {
          const p = novice(now);
          p.rig.breathe(now - u * NOVICE_BREATH_S);
          p.draw(ctx, img, { type: "idle" }, now, p.x, p.y, calm);
        }
        world(ctx, () => {
          for (const u of [0.1, 0.5]) paintNoviceHit(ctx, img, u * NOVICE_HIT_S, cx * UNIT + 90, cy * UNIT, u > 0.3, calm);
        });
      },
    },
  ];
}

let started = false;

/** ส่งงานวาดของแคนวาสที่ไม่แสดงไปการ์ดจอ (เธรดหลักไม่ต้องรอ) · ใช้ร่วมกับ first-use-warm.ts (G5.91) */
export function flushWarmCanvas(cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D): Promise<void> {
  const flushed =
    typeof createImageBitmap === "function"
      ? createImageBitmap(cv).then((b) => b.close())
      : Promise.resolve(void ctx.getImageData(0, 0, 1, 1));
  return flushed.catch(() => void ctx.getImageData(0, 0, 1, 1));
}

/**
 * เตรียมครั้งเดียวต่อหน้า (เรียกซ้ำได้) · scale = สเกลหน่วยเดโมของโลกตอนนี้ (dpr × ซูมกล้อง × UNIT)
 * ขั้นละเฟรม (requestAnimationFrame) · พังเองไม่ทำให้เกมพัง
 */
export function warmSkillFx(img: WorldImages | undefined, scale: number, calm: boolean): void {
  if (started) return;
  started = true;
  if (typeof document === "undefined" || typeof location === "undefined") {
    skillWarmStat.skipped = "no-dom";
    return;
  }
  if (new URLSearchParams(location.search).get("skillwarm") === "0") {
    skillWarmStat.skipped = "off";
    return;
  }
  if (import.meta.env?.DEV) Object.assign(globalThis, { __upclassSkillWarm: skillWarmStat });
  const cv = document.createElement("canvas");
  cv.width = WARM_CANVAS;
  cv.height = WARM_CANVAS;
  const ctx = cv.getContext("2d", ON_GPU);
  if (!ctx) {
    skillWarmStat.skipped = "no-2d";
    return;
  }
  const s = scale > 0 && Number.isFinite(scale) ? scale : UNIT;
  const center = WARM_CANVAS / 2 / s;
  const steps = skillWarmSteps(img, center, center, calm);
  skillWarmStat.total = steps.length;
  const t0 = performance.now();
  const next = (i: number): void => {
    const step = steps[i];
    if (!step) return;
    const s0 = performance.now();
    try {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, WARM_CANVAS, WARM_CANVAS);
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.save();
      step.draw(ctx, performance.now() / 1000);
      ctx.restore();
    } catch (err) {
      skillWarmStat.errors++;
      console.warn(`[skill-warmup] ${step.name} วาดไม่ได้`, err);
    }
    skillWarmStat.mainMs = Math.round((skillWarmStat.mainMs + performance.now() - s0) * 10) / 10;
    skillWarmStat.steps = i + 1;
    const last = i === steps.length - 1;
    void flushWarmCanvas(cv, ctx).then(() => {
      if (last) skillWarmStat.readyMs = Math.round(performance.now() - t0);
    });
    if (!last) requestAnimationFrame(() => next(i + 1));
  };
  requestAnimationFrame(() => next(0));
}
