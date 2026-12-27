import { test } from "node:test";
import assert from "node:assert/strict";

type Command = [string, ...unknown[]];

class RecordingPath {
  static created = 0;
  commands: Command[] = [];
  constructor() { RecordingPath.created++; }
  moveTo(...args: number[]) { this.commands.push(["moveTo", ...args]); }
  lineTo(...args: number[]) { this.commands.push(["lineTo", ...args]); }
  arc(...args: (number | boolean)[]) { this.commands.push(["arc", ...args]); }
  closePath() { this.commands.push(["closePath"]); }
}

function recordingContext() {
  const painted: Array<{ commands: Command[]; style: string }> = [];
  const paths: RecordingPath[] = [];
  let current: RecordingPath | undefined;
  const recorder = {
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    globalAlpha: 1, fillStyle: "",
    beginPath() { current = new RecordingPath(); },
    moveTo(...args: number[]) { current!.moveTo(...args); },
    lineTo(...args: number[]) { current!.lineTo(...args); },
    arc(...args: (number | boolean)[]) { current!.arc(...args); },
    closePath() { current!.closePath(); },
    fill(path = current!) {
      paths.push(path);
      painted.push({ commands: path.commands, style: this.fillStyle });
    },
  };
  return { ctx: recorder as unknown as CanvasRenderingContext2D, painted, paths };
}

test("G18.91: completed and repeated growing fissures reuse exact six paths; stone facets reuse three", async () => {
  // The original V102 JavaScript painter also runs in environments without Path2D.
  const modulePath = "../src/art/world/codex/warrior-v99g/warrior-play-v102/light.mjs";
  const { fractures, stone } = await import(modulePath) as {
    fractures(c: CanvasRenderingContext2D, age: number, calm: boolean): void;
    stone(c: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void;
  };
  const previous = globalThis.Path2D;
  try {
    const frames = [.02, .10, .19, .25, .8, 1.23];
    // Capture the same geometry through the non-Path2D fallback.
    Object.assign(globalThis, { Path2D: undefined });
    const fallback = frames.map(age => {
      const { ctx, painted } = recordingContext();
      fractures(ctx, age, true);
      return painted;
    });
    const fallbackStone = recordingContext();
    stone(fallbackStone.ctx, 4, 9, 3, .8);

    Object.assign(globalThis, { Path2D: RecordingPath });
    RecordingPath.created = 0;
    for (const [i, age] of frames.entries()) {
      const first = recordingContext();
      fractures(first.ctx, age, true);
      assert.deepEqual(first.painted, fallback[i], `exact layer geometry at ${age}s`);
      const allocated = RecordingPath.created;
      const repeat = recordingContext();
      fractures(repeat.ctx, age, true);
      assert.equal(RecordingPath.created, allocated, `same front at ${age}s`);
      assert.ok(first.paths.every((p, j) => p === repeat.paths[j]));
    }
    assert.equal(RecordingPath.created, 24, "three fronts plus the complete front, six layers each");
    for (let i = 1; i <= 12; i++) fractures(recordingContext().ctx, i / 1000, true);
    const count = RecordingPath.created;
    fractures(recordingContext().ctx, .001, true);
    assert.equal(RecordingPath.created - count, 6, "the old growing front was evicted");
    const completeCount = RecordingPath.created;
    fractures(recordingContext().ctx, 1.1, true);
    assert.equal(RecordingPath.created, completeCount, "the completed shape stays cached");

    const firstStone = recordingContext();
    stone(firstStone.ctx, 4, 9, 3, .8);
    assert.deepEqual(firstStone.painted, fallbackStone.painted);
    const countAfterStone = RecordingPath.created;
    const nextStone = recordingContext();
    stone(nextStone.ctx, -7, 10, 8, 1.1);
    assert.equal(RecordingPath.created, countAfterStone);
    assert.ok(firstStone.paths.every((p, j) => p === nextStone.paths[j]));
  } finally {
    Object.assign(globalThis, { Path2D: previous });
  }
});
