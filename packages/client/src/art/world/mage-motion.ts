import { MAGE_BASIC, MAGE_RATE, MAGE_PERIOD_MS } from "@upclass/shared/data/mage.ts";
import { isEarthCast, EARTH_CAST_MS, elementSpell, FIRE_BALL, FLAME_PILLAR, PILLAR_CAST_MS, FIRE_CAST_MS, TRIAL_MAGE_DURATION } from "@upclass/shared/data/mage-541.ts";
import { skeleton } from "./codex/mage/mage.mjs";
import { at, sizes } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Studio = typeof import("./codex/archer/archer.mjs");
type Movement = {kit:Record<string,string>; moving:boolean; time:number; walked:number; gait:"jog"};

// Spells retain their own animation clock even when basic attack speed changes.
export function mageClock(moveId:string, speed:number) {
  const spell=elementSpell(moveId);
  const cast=moveId.endsWith(".advanced") ? 1000 : isEarthCast(moveId) ? EARTH_CAST_MS
    : /^mage541\.(haste|cooldown|mana)$/.test(moveId) ? 500 : spell?.cast;
  if (cast) return {rate:speed*FIRE_CAST_MS/cast,duration:cast/speed+250};
  if (moveId===FIRE_BALL || moveId===FLAME_PILLAR) {
    const castMs=moveId===FLAME_PILLAR ? PILLAR_CAST_MS : FIRE_CAST_MS;
    return {rate:speed*FIRE_CAST_MS/castMs,duration:castMs/speed+TRIAL_MAGE_DURATION-FIRE_CAST_MS};
  }
  const basic = moveId === MAGE_BASIC.moveId;
  const rate = basic ? MAGE_RATE : 1.2;
  return { rate:rate*speed, duration:(basic ? MAGE_PERIOD_MS : 1250/rate)/speed };
}

// Reuse the approved staff arc. Gather high, pause, snap down, then recover
// independently of cast speed. Keep the release socket exactly at pose 500.
export function firePhase(elapsed:number,speed:number) {
  const charge = Math.max(0,elapsed*speed);
  if (charge < 420) return 438 * Math.sin(charge/420*Math.PI/2);
  if (charge < 680) return 438 + 9*(charge-420)/260;
  if (charge < FIRE_CAST_MS) return 447 + 53*((charge-680)/(FIRE_CAST_MS-680))**2;
  const recovery = Math.min(1,(elapsed-FIRE_CAST_MS/speed)/(TRIAL_MAGE_DURATION-FIRE_CAST_MS));
  return 500 + 750*recovery;
}

export function magePose(studio:Studio, motion:Movement, phase?:number) {
  // Both solvers use the same signed travel and jog foot contacts, even while kiting.
  if (phase === undefined) return studio.skeleton(motion,0);
  const pose = skeleton({...motion,cast:true},phase);
  const edge = Math.min(phase,1250-phase);
  if (edge >= 106) return pose;

  // Ease into and out of the staff motion without stretching the arms or changing release.
  const rest = studio.skeleton(motion,0);
  const u = Math.max(0,edge/106);
  const weight = u*u*(3-2*u);
  const mix = (a:number,b:number) => a+(b-a)*weight;
  for (const arm of ["left","right"] as const) {
    const from = rest[arm], to = pose[arm];
    const shoulder = {x:mix(from.shoulder.x,to.shoulder.x),y:mix(from.shoulder.y,to.shoulder.y),
      a:mix(from.shoulder.a,to.shoulder.a)};
    const elbow = at(shoulder,sizes.upper,0,mix(from.elbow.a,to.elbow.a)-shoulder.a);
    const hand = at(elbow,sizes.fore,0,mix(from.hand.a,to.hand.a)-elbow.a);
    pose[arm] = {shoulder,elbow,hand};
  }
  return pose;
}
