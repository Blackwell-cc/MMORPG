import { MAGE_BASIC, MAGE_RATE, MAGE_PERIOD_MS } from "@upclass/shared/data/mage.ts";
import { isEarthCast, EARTH_CAST_MS, elementSpell, FIRE_BALL, FLAME_PILLAR, PILLAR_CAST_MS, FIRE_CAST_MS, TRIAL_MAGE_DURATION } from "@upclass/shared/data/mage-541.ts";
import { skeleton, scale } from "./codex/mage/mage.mjs";
import { at, sizes } from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";

type Studio = typeof import("./codex/archer/archer.mjs");
type Movement = {kit:Record<string,string>; moving:boolean; time:number; walked:number; carry?:number; gait:"jog"};

// Spells retain their own animation clock even when basic attack speed changes.
export function mageClock(moveId:string, speed:number) {
  const spell=elementSpell(moveId);
  const cast=moveId.endsWith(".advanced") ? 1000 : isEarthCast(moveId) ? EARTH_CAST_MS
    : spell?.cast;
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

// The shared jog covers this distance per full left/right cycle (studio locomotion).
export const MAGE_JOG_STRIDE = (1400 / 3) * scale;

// Ease only the carrying arm into motion. Feet stay on the shared distance clock.
export function carryWeight(previous:number, moving:boolean, dt:number) {
  return Math.max(0,Math.min(1,previous+Math.max(0,dt)*(moving ? 1/.12 : -1/.16)));
}

function carryPose(studio:Studio, motion:Movement) {
  const r=studio.skeleton(motion,0);
  if(motion.kit["right-hand"]!=="staff")return r;
  const amount=motion.carry ?? (motion.moving ? 1 : 0);
  if(!motion.moving && amount===0)return r;
  const w=amount*amount*(3-2*amount);
  const t=2*Math.PI*motion.walked/MAGE_JOG_STRIDE;
  // The staff arm retreats when the near boot leads. The elbow folds on
  // the return, and the wrist follows a little later to clear the trailing heel.
  const drive=Math.cos(t-.08), fore=Math.cos(t-.42), follow=Math.cos(t-.52);
  const upper=138+w*(8+18*drive);
  const lower=161+w*(23-3*fore+1.5*Math.sin(2*t-.55));
  const neutral=-9.5+.32*Math.sin(motion.time*2*Math.PI/3700);
  const wrist=(1-w)*neutral+w*(2.2-7.4*follow+1.3*Math.sin(2*t-.3));
  const shoulder={...r.right.shoulder,a:upper};
  const elbow=at(shoulder,sizes.upper,0,lower-upper);
  const hand=at(elbow,sizes.fore,0,wrist-lower);
  r.right={shoulder,elbow,hand};
  r.crystal=at(hand,0,-111);
  r.tip=at(hand,0,-165);
  return Object.assign(r,{butt:at(hand,0,185)});
}

export function magePose(studio:Studio, motion:Movement, phase?:number) {
  // Both solvers use the same signed travel and jog foot contacts, even while kiting.
  if (phase === undefined) return carryPose(studio,motion);
  const pose = skeleton({...motion,cast:true},phase);
  const edge = Math.min(phase,1250-phase);
  if (edge >= 106) return pose;

  // Ease into and out of the staff motion without stretching the arms or changing release.
  const rest = carryPose(studio,motion);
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
