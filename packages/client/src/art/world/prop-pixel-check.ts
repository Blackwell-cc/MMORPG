// (G18.87 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ตรวจในหน้าเกมจริง: ของประกอบในจอวาดแบบใหม่กับแบบเดิมได้ภาพเดียวกันทุกพิกเซล
// Checks in the real game page that the props in view draw to the same pixels both ways:
//   new = o.draw(ctx, unit): each prop puts 1/UNIT into its own matrix (setTransform, plain-prop.ts)
//   old = save; scale(unit); o.draw(ctx); restore — the way world.ts drew them before G18.87, with MapArt forced onto its
//         save/translate/restore path (the code main had)
// Both use the same list of sortables (same pictures, same animation frames) on two canvases the size of the world
// canvas, with the camera matrix of the world. After every prop the canvas state must be what it was before (matrix,
// alpha, blend, filter, smoothing): whatever draws next sees the same state. Only for tools (world.ts hook, DEV build).
import type { Sortable } from "./props.ts";

export interface PropPixelResult {
  props: number;
  width: number;
  height: number;
  /** pixels whose RGBA differs between the two pictures */
  diffPixels: number;
  /** largest difference in one channel */
  maxDiff: number;
  /** pixels the props covered (alpha > 0 in the new picture): the check is about something */
  covered: number;
  /** state left behind that differs from the state before the prop (first few, "new"/"old" + prop index) */
  stateDiffs: string[];
}

type Matrix = [number, number, number, number, number, number];

function stateOf(ctx: CanvasRenderingContext2D): string {
  const m = ctx.getTransform();
  return [m.a, m.b, m.c, m.d, m.e, m.f, ctx.globalAlpha, ctx.globalCompositeOperation, ctx.filter, ctx.imageSmoothingEnabled, ctx.imageSmoothingQuality].join("|");
}

function paint(list: readonly Sortable[], width: number, height: number, matrix: Matrix, draw: (ctx: CanvasRenderingContext2D, o: Sortable) => void, tag: string, diffs: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.setTransform(...matrix);
  const before = stateOf(ctx);
  list.forEach((o, i) => {
    draw(ctx, o);
    const after = stateOf(ctx);
    if (after !== before && diffs.length < 6) diffs.push(`${tag} #${i}: ${before} → ${after}`);
  });
  return ctx.getImageData(0, 0, width, height).data;
}

/**
 * forceOld(true) puts MapArt on its save/translate/restore path, forceOld(false) puts it back.
 * matrix = the world's camera matrix (k, 0, 0, k, -view.x·k, -view.y·k), unit = 1/UNIT.
 */
export function propPixelCheck(list: readonly Sortable[], width: number, height: number, matrix: Matrix, unit: number, forceOld: (on: boolean) => void): PropPixelResult {
  const stateDiffs: string[] = [];
  const fresh = paint(list, width, height, matrix, (ctx, o) => o.draw(ctx, unit), "new", stateDiffs);
  let old: Uint8ClampedArray;
  forceOld(true);
  try {
    old = paint(list, width, height, matrix, (ctx, o) => {
      ctx.save();
      ctx.scale(unit, unit);
      o.draw(ctx);
      ctx.restore();
    }, "old", stateDiffs);
  } finally {
    forceOld(false);
  }
  let diffPixels = 0;
  let maxDiff = 0;
  let covered = 0;
  for (let i = 0; i < fresh.length; i += 4) {
    if (fresh[i + 3]! > 0) covered++;
    let differs = false;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(fresh[i + c]! - old[i + c]!);
      if (d) {
        differs = true;
        if (d > maxDiff) maxDiff = d;
      }
    }
    if (differs) diffPixels++;
  }
  return { props: list.length, width, height, diffPixels, maxDiff, covered, stateDiffs };
}
