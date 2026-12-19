import { PICKUP_RANGE } from "@upclass/shared";
import { pickNearestDrop, type PickupCandidate } from "./targeting.ts";

// Touch the ground icon with the player's feet. Keep the wider server tolerance for latency.
export const CONTACT_RADIUS = Math.min(38, PICKUP_RANGE);

export class WalkPickup {
  private nextAt = 0;
  private readonly full = new Set<string>();
  private readonly retryAt = new Map<string, number>();

  reset(): void {
    this.full.clear();
    this.retryAt.clear();
    this.nextAt = 0;
  }

  bagChanged(): void {
    this.full.clear();
  }

  failed(id: string, full: boolean, now: number): void {
    if (full) this.full.add(id);
    else this.retryAt.set(id, now + 1200);
  }

  next(now: number, feet: { x: number; y: number }, drops: PickupCandidate[]): string | undefined {
    const touching = (d: PickupCandidate) => Math.hypot(d.x - feet.x, d.y - feet.y) <= CONTACT_RADIUS;
    for (const id of this.full) if (!drops.some(d => d.id === id && touching(d))) this.full.delete(id);
    for (const [id, until] of this.retryAt) if (now >= until) this.retryAt.delete(id);
    if (!drops.length || now < this.nextAt) return;
    const id = pickNearestDrop(drops.filter(d => !this.full.has(d.id) && !this.retryAt.has(d.id)), feet, CONTACT_RADIUS);
    if (id !== undefined) this.nextAt = now + 125;
    return id;
  }
}
