// Time is in seconds. The scene already removes repeated network hit IDs.
// One blast can hit dozens of targets, while delayed pulses share an action ID.
export class DamageSounds {
  private readonly recent = new Map<string, number>();
  private last = -1;
  accept(hit: { amount: number; dodged?: boolean; actionId?: string; moveId?: string }, now: number): boolean {
    if (!(hit.amount > 0) || hit.dodged || now - this.last < .018) return false;
    const key = (hit.actionId ?? "") + "/" + (hit.moveId ?? "");
    if (now - (this.recent.get(key) ?? -1) < .047) return false;
    for (const [id, at] of this.recent) if (now - at >= .047) this.recent.delete(id);
    this.recent.set(key, now);
    this.last = now;
    return true;
  }
}
