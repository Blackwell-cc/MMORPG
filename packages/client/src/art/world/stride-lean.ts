import type { Rig, Joint } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Walker = "novice" | "warrior" | "archer";
type Upper = Pick<Rig,"chest"|"neck"|"head"|"left"|"right"> & { nock?: Joint; tail?: Joint };

// Signed travel drives the stride. Only the start and brake use elapsed time.
export class StrideLean {
  private amount = 0;
  private last?: number;
  sample(now: number, moving: boolean, blocked = false) {
    const dt = now - (this.last ?? now);
    this.last = now;
    if (blocked || dt < 0 || dt > .25) this.amount = 0;
    else this.amount = Math.max(0, Math.min(1, this.amount + dt * (moving ? 1/.22 : -1/.26)));
    return this.amount ** 2 * (3 - 2 * this.amount);
  }
}

// Work in unmirrored rig space. Warrior and Novice already lean in the jog,
// so target a total angle rather than adding another full Mage tilt.
export function leanStride<T extends Upper>(r: T, role: Walker, phase: number, weight: number): T {
  if (weight <= 0) return r;
  const t = 2 * Math.PI * phase;
  const pitch = role === "warrior" ? 12 : role === "novice" ? 11 : 13;
  const lean = weight * (pitch + 1.35 * Math.sin(2*t - .65) + .45 * Math.cos(t) - r.chest.a);
  const rad = lean * Math.PI/180, cos = Math.cos(rad), sin = Math.sin(rad);
  const rotate = (p: Joint): Joint => {
    const x = p.x - r.chest.x, y = p.y - r.chest.y;
    return {x:r.chest.x + x*cos - y*sin, y:r.chest.y + x*sin + y*cos, a:p.a + lean};
  };
  const neck = rotate(r.neck);
  // Counter-rotate at the neck to keep the gaze up.
  const nod = weight * (5.6 + .65*Math.sin(2*t - 1.25) - r.neck.a);
  neck.a = r.neck.a + nod;
  const angle = nod * Math.PI/180, dx = r.head.x - r.neck.x, dy = r.head.y - r.neck.y;
  const head = {x:neck.x + dx*Math.cos(angle) - dy*Math.sin(angle),
                y:neck.y + dx*Math.sin(angle) + dy*Math.cos(angle), a:r.head.a + nod};
  // Let the hands follow the shoulders while preserving the weapon angles.
  const arm = (a: Rig["left"]) => ({
    shoulder:rotate(a.shoulder), elbow:rotate(a.elbow), hand:{...rotate(a.hand), a:a.hand.a}
  });
  const left = arm(r.left);
  const pose = {...r, chest:{...r.chest, a:r.chest.a + lean}, neck, head, left, right:arm(r.right)};
  for (const key of ["nock","tail"] as const) {
    const p = r[key];
    if (p) pose[key] = {...p,x:p.x+left.hand.x-r.left.hand.x,y:p.y+left.hand.y-r.left.hand.y};
  }
  return pose;
}
