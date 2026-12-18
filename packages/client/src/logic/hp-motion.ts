/** HP gameplay stays authoritative. Only the painted edge and the delayed damage trail move. */
export class HpMotion {
  private hp = 0;
  private max = 0;
  private from = 0;
  private loss = 0;
  private start = 0;
  private end = 0;

  set(hp: number, max: number, now: number): void {
    if (hp === this.hp && max === this.max) return;
    const next = max > 0 ? Math.max(0, Math.min(1, hp / max)) : 0;
    const snap = max !== this.max || this.hp <= 0;
    const previous = this.sample(now);
    this.from = snap ? next : previous.fill;
    this.loss = !snap && hp < this.hp ? Math.max(previous.trail, previous.fill) : 0;
    this.hp = hp;
    this.max = max;
    this.start = now;
    this.end = now + (snap ? 0 : this.loss ? 580 : 170);
  }

  sample(now: number) {
    const goal = this.max > 0 ? Math.max(0, Math.min(1, this.hp / this.max)) : 0;
    if (now >= this.end) return { fill: goal, trail: goal, flash: 0, moving: false };
    const age = Math.max(0, now - this.start);
    const fill = goal + (this.from - goal) * Math.max(0, 1 - age / 170) ** 3;
    const t = Math.max(0, age - 130) / 450;
    const trail = this.loss ? goal + (this.loss - goal) * (1 - t * t * (3 - 2 * t)) : fill;
    return { fill, trail, flash: this.loss ? Math.max(0, 1 - age / 140) : 0, moving: true };
  }
}
