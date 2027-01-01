import type { MoveDef } from "./moves.ts";

// Stage 7 only. Called in the isolated game process and its matching client.
// No new RPC, permanent class grant, skill, item or combat stats.
export function useGaleTiming(move: MoveDef): void {
  const times = [350, 535, 760] as const;
  if (move.moveId !== "assassin.basic" || move.beats.length !== times.length) throw Error("Check Gale Dancer combo");
  move.durationMs = 1140;
  move.beats = move.beats.map((beat, i) => ({ ...beat, atMs: times[i]! }));
}
