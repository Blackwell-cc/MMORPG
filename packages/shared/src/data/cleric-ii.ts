// G7.189 · One isolated realm per path. Never trust URL, join options or saved gear
// to grant a class. The base channel and reward calculations stay with Cleric.
export const clericPaths = {
  dawn: {
    id: 0, title: "Dawn Bishop", career: "dawn-bishop", attack: "ชี้คทาปีกขาว",
    release: 350, duration: 960,
    grip: [94.48517524, -213.6007964, 90], head: [(209 - 215) * .78, (99 - 290) * .78], lantern: [0, 0],
  },
  apostate: {
    id: 1, title: "Apostate", career: "apostate", attack: "สะบัดคทาต้องสาป",
    release: 360, duration: 960,
    grip: [87.1468516, -220.070079, 89], head: [(213 - 180) * .76, (123 - 304) * .76], lantern: [53.96, 42],
  },
} as const;

declare const __CLERIC_II_REALM__: string;
const selected = typeof __CLERIC_II_REALM__ !== "undefined" ? __CLERIC_II_REALM__ :
  typeof process !== "undefined" && process.env.UPCLASS_PLAYTEST === "1" && process.env.UPCLASS_ENV !== "production"
    ? process.env.UPCLASS_CLERIC_II : undefined;
export const clericII = selected === "dawn" || selected === "apostate" ? clericPaths[selected] : undefined;

// This experimental skill needs an explicitly enabled local Dawn realm on both ends.
declare const __DAWN_WINGS__: boolean;
export const dawnEnabled = clericII?.id === 0 && (typeof __DAWN_WINGS__ !== "undefined"
  ? __DAWN_WINGS__ : typeof process !== "undefined" && process.env.UPCLASS_DAWN_WINGS === "1");
export const WINGS = {
  id: "cleric.wings", name: "ปีกสุริยัน", mp: 18, cooldown: 1300, max: 10, charge: 5, echoMs: 230,
  path: {speed: 1170, shaft: 64, halfWidth: 109, nose: 18, targets: 7, reach: 720},
  damage: (rank: number) => Math.round(155 + 105 * (Math.min(10,Math.max(1,rank))-1) / 9),
} as const;

// Neutral release socket in world pixels. The renderer adds per-frame gait and breath.
// The hanging lantern rotates around the hook, independently of the staff pitch.
export function clericIITip(path: typeof clericPaths[keyof typeof clericPaths], aim: number) {
  const [x,y,angle] = path.grip, [u,v] = path.head, [length,sway] = path.lantern;
  const rad = Math.PI / 180, a = (angle + aim) * rad, b = sway * rad;
  return {
    x: (x + u*Math.cos(a) - v*Math.sin(a) - length*Math.sin(b)) * .28044,
    y: (y + u*Math.sin(a) + v*Math.cos(a) + length*Math.cos(b)) * .28044,
  };
}

declare const __DAWN_FULL__:boolean;
export const dawnFull = dawnEnabled && (typeof __DAWN_FULL__!=="undefined" ? __DAWN_FULL__ :
  typeof process!=="undefined" && process.env.UPCLASS_DAWN_FULL==="1");
export const dawnKeys = ["wings","river","chime","sunrise","reflection","nectar","refuge","cathedral"] as const;
export type DawnKey = typeof dawnKeys[number];
export const dawnCell = (id:string) => dawnKeys.findIndex(k => id==="cleric."+k);
export function dawnPower(rank:number) {
  const step=(lo:number,hi:number,max=5)=>Math.round(lo+(hi-lo)*(rank-1)/(max-1));
  return {
    river:step(140,225,10), riverHeal:step(65,115,10), chime:step(90,150),
    attack:step(5,10), healing:step(10,20), seconds:step(12,16),
    reflection:step(40,100), nectar:step(15,35), refuge:step(10,20),
    wave:step(90,140), finale:step(150,250), reduction:step(10,20),
  };
}
