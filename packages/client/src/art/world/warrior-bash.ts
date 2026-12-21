import { SHIELD_ADVANCE, WARRIOR_BASH } from "@upclass/shared/data/warrior.ts";
import { thrustProgress } from "@upclass/shared/rules/skill-area.ts";
import { bashPose as basePose } from "./codex/warrior-v99g/warrior-play-v101/motion.mjs";
import { paintCast } from "./codex/warrior-v99g/warrior-play-v99f/cast.mjs";
import type { Rig } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import type { StrikeBurst, StrikeCast, StrikeGroundParams } from "./warrior-strikes.ts";
import { energyShield } from "./warrior-shield-orbit.ts";

type Ctx = CanvasRenderingContext2D;
const hitAt = WARRIOR_BASH.beats[0]!.atMs / 1000;
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const strength = (t: number) => clamp((t - .12) / .14) * (1 - clamp((t - .34) / .2));

export function bashPose(t: number, dy: number, hit: boolean): Rig {
  const rig = basePose(t, dy, hit);
  rig.left.hand.a += dy * 52 * strength(t);
  return rig;
}

export function bashPoint(cast: StrikeCast & { limit?: number }) {
  const distance = (cast.limit ?? 0) + (WARRIOR_BASH.offset ?? 82.5);
  return { x: cast.x + cast.dx * distance, y: cast.y + cast.dy * distance - 32 };
}

export function bashGround(c: Ctx, t: number, { cast }: StrikeGroundParams, calm: boolean) {
  if (t < 0 || t > .65) return;
  paintCast(c, t, { x: cast.x, y: cast.y, contactS: hitAt }, calm);
  if (calm || t < SHIELD_ADVANCE.fromMs / 1000 || t > .4) return;
  const u = thrustProgress((t * 1000 - SHIELD_ADVANCE.fromMs) / (SHIELD_ADVANCE.toMs - SHIELD_ADVANCE.fromMs));
  const distance = cast.limit * u;
  c.save(); c.globalAlpha *= 1 - clamp((t - hitAt) / .12); c.lineCap = "round";
  for (const side of [-1, 1]) {
    const x = cast.x - cast.dy * side * 19, y = cast.y + cast.dx * side * 19;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + cast.dx * distance, y + cast.dy * distance);
    c.strokeStyle = "#28c7df90"; c.lineWidth = 8; c.stroke();
    c.strokeStyle = "#fff0aa"; c.lineWidth = 2; c.stroke();
  }
  c.restore();
}

export function bashEdge(c: Ctx, t: number, { rig }: { rig: Rig }, calm: boolean) {
  const k = strength(t);
  if (!(k > 0)) return;
  const hand = rig.left.hand;
  c.save(); c.translate(hand.x, hand.y); c.rotate(hand.a * Math.PI / 180);
  c.scale(2.5, 2.7); c.globalAlpha *= k * (calm ? .4 : .68);
  energyShield(c); c.restore();
}

// Project a shield plane perpendicular to the charge. Keep vertical height upright.
export function bashBurst(c: Ctx, age: number, { point, dx, dy, points = [] }: StrikeBurst, calm: boolean) {
  if (age < 0 || age >= .58) return;
  const open = clamp(age / .07), fade = 1 - clamp((age - .18) / .4);
  const advance = calm ? 0 : 18 * (1 - (1 - clamp(age / .3)) ** 3);
  c.save(); c.globalAlpha *= fade * (calm ? .72 : 1);
  c.translate(point.x + dx * advance, point.y + dy * advance);
  const size = 1.35 + open * .4;
  c.save(); c.transform(Math.sign(-dy || dx || 1) * (.35 + .65 * Math.abs(dy)), .28 * dx, 0, 1, 0, 0); c.scale(size, size);
  energyShield(c, 1 - clamp(age / .18)); c.restore();
  if (!calm) for (let i = 0; i < 14; i++) {
    const spread = ((i % 7) / 6 - .5) * 1.8, a = Math.atan2(dy, dx) + spread;
    const d = (22 + i % 4 * 16) * open + age * 80;
    const x = Math.cos(a) * d, y = Math.sin(a) * d * .65;
    c.beginPath(); c.moveTo(x * .54, y * .54); c.lineTo(x, y);
    c.strokeStyle = i % 3 ? "#b8ffff" : "#ffe59b";
    c.lineWidth = (1 - clamp(age / .58)) * (i % 3 ? 2 : 3); c.stroke();
  }
  c.restore();
  for (const p of points) {
    c.save(); c.translate(p.x, p.y); c.globalAlpha *= fade;
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 30 + 10 * open);
    glow.addColorStop(0, "#fff6b09c"); glow.addColorStop(1, "#67deff00");
    c.fillStyle = glow; c.fillRect(-40, -40, 80, 80); c.restore();
  }
}
