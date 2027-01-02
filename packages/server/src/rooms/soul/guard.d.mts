import type { PlayerState } from "../state.ts";
/** ทหารกระดูกหนึ่งตัว (rooms/soul/combat.mjs keeper) */
export interface Soldier { x: number; y: number; hp: number; max: number; born: number; until: number; hurt?: number }
export const GUARD: Readonly<{ near: number; angry: number; angryMs: number; closer: number; keep: number; radius: number }>;
export function post(room: object, list: readonly { u: Soldier; rt: unknown }[]): void;
export function provoke(u: Soldier, id: string, t: number): void;
export function soldierFor(room: { now: number }, m: { id: string; state: { x: number; y: number }; soldier: Soldier | null }, p: PlayerState): Soldier | undefined;
export function strike<A>(room: { now: number; soldierHurt(rt: never): void }, m: { state: { x: number; y: number } }, attack: { actionId: string; area?: A; soldier?: Soldier; ringPass?: number; sweep?: { pass: number } }, beat: { reach: number; damage: number }, inside: (area: A, u: Soldier) => boolean, hurt: (rt: never, damage: number) => number): void;
