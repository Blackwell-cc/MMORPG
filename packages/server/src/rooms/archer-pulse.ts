import { PULSE_TARGETS, pulseInterval, pulseMp } from "@upclass/shared/data/archer.ts";
import type { PlayerState } from "./state.ts";

export interface PulseSeries { bow:string | undefined; count:number; every:number; mp:number }
export interface PulseShot { series:PulseSeries; targets:Set<string> }
interface Shooter { state:PlayerState; pulse?:PulseSeries }

// One series per Archer. Each cast keeps its own contacts, even when two showers overlap.
export function startPulse(owner:Shooter, rank:number):PulseShot | undefined {
  const every = pulseInterval(rank), mp = pulseMp(rank);
  if (!every) return;
  const bow = owner.state.gear.get("left-hand");
  if (owner.pulse?.bow !== bow || owner.pulse?.every !== every || owner.pulse?.mp !== mp) {
    owner.pulse = {bow,count:0,every,mp};
  }
  return {series:owner.pulse,targets:new Set()};
}

export function countPulse(owner:Shooter, cast:{pulse?:PulseShot}, targetId:string) {
  const shot = cast.pulse;
  const p = owner.state;
  // An old projectile cannot start a fresh series after death, gear or skill changes.
  if (!shot || shot.series !== owner.pulse || !p.archerTrial || p.hp<=0 || p.disconnected) return;
  if (shot.series.bow !== p.gear.get("left-hand")) {
    delete owner.pulse;
    return;
  }
  shot.targets.add(targetId);
  if (shot.targets.size < PULSE_TARGETS) return;
  delete cast.pulse;
  const {every,mp} = shot.series;
  const count = ++shot.series.count;
  if (count === every) shot.series.count = 0;
  return {count,every,mp};
}
