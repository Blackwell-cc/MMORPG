import assert from "node:assert/strict";
import { test } from "node:test";
import { itemArm, noviceLayers, setNoviceParts } from "../src/art/world/novice-outfit.mjs";

type Rig = Parameters<typeof itemArm>[1];
type Matrix = [number, number, number, number, number, number];
type Point = { x: number; y: number };

const image = (width: number, height: number, natural = false) => ({
  width, height, ...(natural ? { naturalWidth: width + 12, naturalHeight: height + 16 } : {}),
});
const art = {
  upperNear: image(104, 140, true), upperFar: image(110, 150), forearm: image(77, 102),
  torso: image(220, 280), neckCollar: image(310, 230),
};
const install = (parts: Record<string, unknown>) => setNoviceParts(parts as Record<string, CanvasImageSource>);

function recorder() {
  const draws: { image: unknown; matrix: Matrix }[] = [];
  const clips: unknown[] = [];
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];
  const ctx = new Proxy({}, {
    get(_target, name) {
      if (name === "transform") return (...args: Matrix) => { matrix = args; };
      if (name === "drawImage") return (img: unknown) => { draws.push({ image: img, matrix }); };
      if (name === "clip") return (path: unknown) => { clips.push(path); };
      if (name === "createLinearGradient") return () => ({ addColorStop() {} });
      return () => {};
    },
  }) as CanvasRenderingContext2D;
  return { ctx, draws, clips };
}

function assertSleeve(matrix: Matrix, from: Point, to: Point, width: number, start: number, end: number, w: number, h: number) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const distance = Math.hypot(to.y - from.y, to.x - from.x);
  const [a, b, c, d, e, f] = matrix;
  // Compare every old strip boundary, including its shared corners, with the
  // new whole-raster transform. Intrinsic pixel dimensions must still match.
  for (const t of [0, .25, .5, .75, 1]) for (const u of [0, .5, 1]) {
    const x = (u - .5) * width;
    const y = start + (distance + end - start) * t;
    const expectedX = from.x + Math.cos(angle) * y + Math.cos(angle - Math.PI / 2) * x;
    const expectedY = from.y + Math.sin(angle) * y + Math.sin(angle - Math.PI / 2) * x;
    assert.ok(Math.abs(a * u * w + c * t * h + e - expectedX) < 1e-9);
    assert.ok(Math.abs(b * u * w + d * t * h + f - expectedY) < 1e-9);
  }
}

test("G18.89: straight sleeves use one draw on each segment and preserve all old strip coordinates", () => {
  install(art);
  for (const side of ["right", "left"] as const) for (const cover of [false, true]) for (const [x, y] of [[57, 22], [-71, 18], [5, -63], [2, 3]]) {
    const limb = { shoulder: { x: 11, y: -82 }, elbow: { x, y }, hand: { x: x! + 37, y: y! - 38 }, cover };
    const { ctx, draws, clips } = recorder();
    itemArm(ctx, { [side]: limb } as unknown as Rig, side);
    assert.equal(draws.length, cover ? 1 : 2);
    assert.equal(clips.length, 0, "no redundant triangle clips");
    if (!cover) {
      assert.equal(draws[0]!.image, art.forearm);
      assertSleeve(draws[0]!.matrix, limb.elbow as Point, limb.hand, 44, -12, 0, 77, 102);
    }
    const upper = draws.at(-1)!;
    assert.equal(upper.image, side === "right" ? art.upperNear : art.upperFar);
    assertSleeve(upper.matrix, limb.shoulder, limb.elbow as Point, 55, -18, cover ? -8 : 15,
      side === "right" ? 116 : 110, side === "right" ? 156 : 150);
  }
});

test("G18.90: the four immutable garment clips are constructed only once across outfit variants and positions", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "Path2D");
  const constructions = new Map<string, unknown[]>();
  class RecordedPath {
    constructor(readonly svg: string) {
      constructions.set(svg, [...(constructions.get(svg) ?? []), this]);
    }
  }
  Object.defineProperty(globalThis, "Path2D", { configurable: true, value: RecordedPath });
  try {
    const torso = noviceLayers(undefined, 0);
    const mixed = noviceLayers({ chest() {}, legs() {} } as Parameters<typeof noviceLayers>[0], 0);
    const seen = new Set<unknown>();
    for (const withCollar of [true, false]) for (let i = 0; i < 3; i++) {
      install({ ...art, torso: image(220 + i, 280 + i), neckCollar: withCollar ? art.neckCollar : undefined });
      const r = { chest: { x: i, y: i * 3, a: -i * 7 }, neck: { x: i * 2, y: -120, a: i * 3 } } as unknown as Rig;
      const { ctx, clips } = recorder();
      torso.chest!(ctx, r);
      mixed.legs!(ctx, r);
      for (const clip of clips) seen.add(clip);
    }
    const prefixes = ["M21 35", "M84 13", "M-47 -139", "M-34 -36"];
    for (const prefix of prefixes) {
      const entries = [...constructions.entries()].filter(([svg]) => svg.startsWith(prefix));
      assert.equal(entries.length, 1);
      assert.equal(entries[0]![1].length, 1, `${prefix}: one Path2D across six frames`);
      assert.ok(seen.has(entries[0]![1][0]), `${prefix}: cached path used to clip`);
    }
  } finally {
    if (original) Object.defineProperty(globalThis, "Path2D", original);
    else Reflect.deleteProperty(globalThis, "Path2D");
  }
});
