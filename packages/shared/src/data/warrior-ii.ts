import type { MoveDef } from "./moves.ts";

// One class per isolated playtest realm. Never read a player-supplied class or speed.
export const paths = {
  berserker: { id: 1, title: "Berserker", cuts: ["สับซ้าย","สับขวา","สับคู่"],
    frames: [0,24,52,128], contact: [15,37,84], swing: [10,30,77], damage: [42,47,76], near: 77, reach: 132 },
  lionKnight: { id: 2, title: "Lion Knight", cuts: ["ฟันเฉียงลง","กวาดย้อนขึ้น","ผ่าลงเต็มแรง"],
    frames: [0,44,86,168], contact: [29,68,120], swing: [21,62,110], damage: [49,56,94], near: 86, reach: 135 },
} as const;
export type Path = typeof paths[keyof typeof paths];
export const warriorIIRate = 1.10;
declare const __WARRIOR_II_REALM__: string;
const requested = typeof __WARRIOR_II_REALM__ !== "undefined" ? __WARRIOR_II_REALM__ :
  typeof process !== "undefined" && process.env.UPCLASS_PLAYTEST==="1" && process.env.UPCLASS_ENV!=="production"
    ? process.env.UPCLASS_WARRIOR_II : undefined;
export const warriorII = requested==="berserker" || requested==="lionKnight" ? paths[requested] : undefined;

// Round cumulative boundaries, not each interval. The usual equipment and buff rate
// is applied later, by the same attack clock as Warrior I.
export function classCombo(path: Path): readonly MoveDef[] {
  const ms = (frame:number)=>Math.round(frame*1000/(60*warriorIIRate));
  return path.cuts.map((name,i)=>{
    const start=ms(path.frames[i]!);
    const durationMs=ms(path.frames[i+1]!)-start;
    return {moveId:"warrior.basic",name,actor:"player",targeting:"lock",telegraphed:false,
      durationMs,cooldownMs:durationMs, beats:[{
        swingAtMs:ms(path.swing[i]!)-start, atMs:ms(path.contact[i]!)-start,
        damage:path.damage[i]!, reach:path.reach, push:i===2?32:0, hitStopMs:0, lunge:0,
      }]};
  });
}
