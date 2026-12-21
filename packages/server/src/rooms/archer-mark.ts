import { ARCHER_BASIC, MARK_MOVES, MARK_SETS, markPercent } from "@upclass/shared/data/archer.ts";
import type { PlayerState } from "./state.ts";

// Focus identity protects a new lock from arrows still travelling after a switch,
// even if the Archer has already switched back to the original monster.
export interface MarkFocus { id:string; spawn:number; bow:string | undefined }
interface Owner { state:PlayerState; markFocus?:MarkFocus }
export interface MarkAttempt { focus:MarkFocus; rank:number }
interface Cast { hunt?:MarkAttempt }

export function resetMark(owner:Owner) {
  if (!owner.markFocus) return;
  delete owner.markFocus;
  owner.state.markTargetId = "";
  owner.state.markCount = 0;
}

export function aimMark(owner:Owner, cast:Cast, id:string, spawn:number, move:string, rank:number) {
  const bow = owner.state.gear.get("left-hand");
  const focus = owner.markFocus;
  if (focus && (focus.id !== id || focus.spawn !== spawn || focus.bow !== bow)) resetMark(owner);
  // Normal attacks between skills keep the lock but cannot add a set.
  if (!rank || !MARK_MOVES.has(move)) return;
  owner.markFocus ??= {id,spawn,bow};
  owner.state.markTargetId = id;
  cast.hunt = {focus:owner.markFocus,rank};
}

export function contactMark(owner:Owner, cast:Cast, id:string, spawn:number, power:number) {
  const attempt = cast.hunt;
  if (!attempt || attempt.focus !== owner.markFocus ||
    attempt.focus.id !== id || attempt.focus.spawn !== spawn) return;
  // This is the first accepted hit on the original target for the entire cast.
  delete cast.hunt;
  const count = owner.state.markCount + 1;
  owner.state.markCount = count % MARK_SETS;
  const bonusPct = count === MARK_SETS ? markPercent(attempt.rank) : 0;
  const arrow = Math.round(ARCHER_BASIC.beats[0].damage * power);
  return {count, bonusPct, bonus:Math.round(arrow * bonusPct / 100)};
}

export function missMark(owner:Owner, cast:Cast) {
  if (cast.hunt && owner.markFocus === cast.hunt.focus) owner.state.markCount = 0;
  delete cast.hunt;
}
