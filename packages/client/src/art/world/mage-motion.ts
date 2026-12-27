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

// Ease the upper body and carrying arm into motion. Feet stay on the shared distance clock.
export function carryWeight(previous:number, moving:boolean, dt:number) {
  return Math.max(0,Math.min(1,previous+Math.max(0,dt)*(moving ? 1/.22 : -1/.26)));
}

// Keep the standing grip throughout the stride. During the lowest part of
// the transition, lift the forearm just enough to keep the ferrule clear.
function alignStaff(r:ReturnType<typeof skeleton>) {
  const {elbow,hand}=r.right;
  const projection=r.projection ?? 1;
  const limit=-190*projection*Math.cos(hand.a*Math.PI/180);
  if (hand.y>limit) {
    const bend=Math.asin(Math.max(-1,Math.min(1,(limit-elbow.y)/sizes.fore)))*180/Math.PI;
    elbow.a=hand.x<elbow.x ? 180-bend : bend;
    r.right.hand=at(elbow,sizes.fore,0,hand.a-elbow.a);
  }
  const grip=r.right.hand;
  r.crystal=at(grip,0,-111*projection);
  r.tip=at(grip,0,-165*projection);
  return Object.assign(r,{butt:at(grip,0,185*projection)});
}

function carryPose(studio:Studio, motion:Movement) {
  const r=studio.skeleton(motion,0);
  if(motion.kit["right-hand"]!=="staff")return r;
  const amount=motion.carry ?? (motion.moving ? 1 : 0);
  if(!motion.moving && amount===0)return r;
  const w=amount*amount*(3-2*amount);
  const t=2*Math.PI*motion.walked/MAGE_JOG_STRIDE;
  // Rotate the upper body about the waist. Keep the eyes closer to level
  // and keep the book arm attached without moving the hips or foot contacts.
  const lean=w*(12+1.1*Math.sin(2*t-.5));
  const pivot={...r.chest,a:lean};
  const rotate=(p:typeof pivot)=>at(pivot,p.x-pivot.x,p.y-pivot.y,p.a);
  const head=rotate(r.head);
  r.neck=rotate(r.neck);
  r.neck.a-=lean*.54;
  r.head=at({...r.neck,a:-lean*.54},head.x-r.neck.x,head.y-r.neck.y,head.a);
  r.chest.a+=lean;
  r.left={shoulder:rotate(r.left.shoulder),elbow:rotate(r.left.elbow),hand:rotate(r.left.hand)};

  // Fold the arm in to the waist, leading with the crystal. Lift the ferrule
  // first on entry so it clears the boots as the wrist turns forward.
  const drive=Math.cos(t-.08), follow=Math.cos(t-.48);
  const tuck=w*w*(2-w);
  const upper=138+tuck*(-37+14*drive);
  const lower=161+tuck*(-147-12*follow+2*Math.sin(2*t-.55));
  const neutral=-9.5+.32*Math.sin(motion.time*2*Math.PI/3700);
  const wrist=(1-w)*neutral+w*(65-3.5*follow+1.6*Math.sin(2*t-.3))+36*Math.sin(Math.PI*w);
  const shoulder={...rotate(r.right.shoulder),a:upper};
  const elbow=at(shoulder,sizes.upper,0,lower-upper);
  const hand=at(elbow,sizes.fore,0,wrist-lower);
  r.right={shoulder,elbow,hand};
  return alignStaff(r);
}

export function magePose(studio:Studio, motion:Movement, phase?:number) {
  // Both solvers use the same signed travel and jog foot contacts, even while kiting.
  if (phase === undefined) return carryPose(studio,motion);
  const pose = skeleton({...motion,cast:true},phase);
  const edge = Math.min(phase,1250-phase);
  if (edge >= 106) {
    if (edge<180 && (motion.moving || motion.carry) && motion.kit["right-hand"]==="staff") alignStaff(pose);
    return pose;
  }

  // Ease into and out of the staff motion without stretching the arms or changing release.
  const rest = carryPose(studio,motion);
  const u = Math.max(0,edge/106);
  const weight = u*u*(3-2*u);
  const mix = (a:number,b:number) => a+(b-a)*weight;
  for (const joint of ["chest","neck","head"] as const) {
    const from=rest[joint], to=pose[joint];
    pose[joint]={x:mix(from.x,to.x),y:mix(from.y,to.y),a:mix(from.a,to.a)};
  }
  for (const arm of ["left","right"] as const) {
    const from = rest[arm], to = pose[arm];
    const shoulder = {x:mix(from.shoulder.x,to.shoulder.x),y:mix(from.shoulder.y,to.shoulder.y),
      a:mix(from.shoulder.a,to.shoulder.a)};
    const elbow = at(shoulder,sizes.upper,0,mix(from.elbow.a,to.elbow.a)-shoulder.a);
    // Dip the crystal under the face as the arm opens into the cast.
    const dip=arm==="right" && motion.kit["right-hand"]==="staff"
      ? 38*Math.sin(Math.PI*weight)*(motion.carry ?? (motion.moving ? 1 : 0)) : 0;
    const hand = at(elbow,sizes.fore,0,mix(from.hand.a,to.hand.a)+dip-elbow.a);
    pose[arm] = {shoulder,elbow,hand};
  }
  if(motion.kit["right-hand"]==="staff") alignStaff(pose);
  return pose;
}
