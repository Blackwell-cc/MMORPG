import { layoutForMap, roomForMap } from "@upclass/shared/data/world.ts";
import type { MapLink } from "@upclass/shared/data/maps.ts";

export interface GateLeg {
  from: string;
  to: string;
  gate: MapLink;
}

// Resolve the exact sequence shown by the atlas. Neither a disabled room nor
// a one-way or decorative opening can become an automatic travel target.
export function gateLegs(here: string, maps: readonly string[]): GateLeg[] {
  if (maps.length < 2 || maps[0] !== here || new Set(maps).size !== maps.length) return [];
  const legs: GateLeg[] = [];
  for (let i = 1; i < maps.length; i++) {
    const from = maps[i-1]!, to = maps[i]!;
    if (!roomForMap(from) || !roomForMap(to)) return [];
    const gate = layoutForMap(from)?.links?.find(l => l.to === to);
    if (!gate || !layoutForMap(to)?.links?.some(l => l.to === from)) return [];
    legs.push({ from, to, gate });
  }
  return legs;
}

// A leg is consumed only after the server's transfer event AND arrival in
// the expected room. Reaching the circle locally is not a room change.
export class WorldJourney {
  private index = 0;
  private crossing = false;
  private waitingUntil = Infinity;

  constructor(private readonly legs: readonly GateLeg[]) {}

  get current() { return this.legs[this.index]; }
  get destination() { return this.legs.at(-1)!.to; }
  get progress() { return (this.index + 1) + "/" + this.legs.length; }

  reachedGate(now: number) { this.waitingUntil = now + 5000; }
  timedOut(now: number) { return now >= this.waitingUntil; }

  transfer(from: string, to: string, id: string, now: number): boolean {
    const leg = this.current;
    if (!leg || this.crossing || leg.from !== from || leg.to !== to || leg.gate.id !== id) return false;
    this.crossing = true;
    this.waitingUntil = now + 45000;
    return true;
  }

  arrive(map: string): "next" | "done" | "unexpected" {
    if (!this.crossing || this.current?.to !== map) return "unexpected";
    this.index++;
    this.crossing = false;
    this.waitingUntil = Infinity;
    return this.current ? "next" : "done";
  }
}
