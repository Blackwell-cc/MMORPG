// G9.29 · Approved field exits. All coordinates are world pixels, anchored at the feet.
import type { ColliderShape, MapLink, PropDef, PropPlacement } from "./maps.ts";

// One opt-in for the server and the matching Vite build. Locked by default.
import { PINES_OPEN, CRYSTAL_OPEN, HOLLOWWOOD_OPEN } from "./west-access.ts";
export { HOLLOWWOOD_OPEN };
export const FIELD_LINKS: readonly MapLink[] = [
  { id: "town-gate", label: "หมู่บ้านนักผจญภัย", x: 5500, y: 3990, radius: 56, arrive: { x: 5500, y: 3808 }, to: "town-01" },
  { id: "reserve-gate", label: PINES_OPEN ? "หุบสนระฆังเก่า" : "ด่านสำรอง", x: 6620, y: 650, radius: 48, arrive: { x: 6620, y: PINES_OPEN ? 904 : 755 }, to: PINES_OPEN ? "bell-pines-01" : null },
  { id: "hollow-gate", label: "ป่าโพรงไม้", x: 280, y: 2160, radius: 56, arrive: { x: 448, y: 2160 }, to: HOLLOWWOOD_OPEN ? "hollowwood-01" : null },
  { id: "crystal-gate", label: "ถ้ำผลึก", x: 7410, y: 2100, radius: 56, arrive: { x: 7160, y: 2100 }, to: CRYSTAL_OPEN ? "crystal-cavern-01" : null },
  // This interior dungeon is independent of the eastern crystal pass.
  { id: "cave", label: "ถ้ำผาหมอก", x: 960, y: 762, radius: 60, arrive: { x: 960, y: 860 }, to: null },
];

const rect = (dx:number, dy:number, w:number, h:number): ColliderShape => ({ shape:"rect", dx, dy, w, h });
const removed = new Set([
  "town-gate:6620:572", "elm:5333:3992", "bush:5335:4066", "fern:5390:3965", "rock:5660:4094",
  "rock:5663:3802", "elm:342:2272", "bush:227:2281", "birch:5466:4283", "oak:5665:4285",
  "oak:99:2194", "oak:51:2307", "oak:7595:2194", "elm:7615:2307",
]);

interface FieldPiece extends PropPlacement {
  file: string;
  cell: [number,number];
  anchor: [number,number];
  worldWidth: number;
  worldHeight: number;
  layer: "water" | "depth";
  shadow: [number,number] | null;
  colliders: ColliderShape[];
  label: string;
}

function gate(side:string,label:string,x:number,y:number,width:number,anchor:[number,number],colliders:ColliderShape[]):FieldPiece {
  return {id:"field-"+side,label,x,y,file:"gates/"+side+".webp",cell:[887,887],anchor,
    worldWidth:width,worldHeight:width,layer:"depth",shadow:side==="south"?null:[width*.42,49],colliders};
}

// The existing water pass is the underlay pass, below shadows, bridges, actors and props.
function path(side:string,x:number,y:number,w:number,h:number):FieldPiece {
  return {id:"path-"+side,label:"ทางดิน",x,y,file:"gates/path-"+side+".webp",cell:[w,h],
    anchor:[0,h],worldWidth:w,worldHeight:h,layer:"water",shadow:null,colliders:[]};
}
const pieces:FieldPiece[] = [
  gate("south","หอคู่ทางกลับหมู่บ้าน",5500,4140,720,[444,805],[rect(-198,-60,206,144),rect(198,-60,206,144)]),
  PINES_OPEN
    ? { ...gate("north","หอคู่ทางไปหุบสน",6620,566,558,[444,805],[rect(-154,-47,160,112),rect(154,-47,160,112)]),file:"gates/south.webp",shadow:null }
    : gate("north","ด่านสำรอง",6620,566,558,[444,798],[rect(0,-64,474,132)]),
  gate("west","โพรงไม้",249,2088,537,[624,765],[rect(-133,-94,176,166),rect(25,-130,195,87)]),
  gate("east","ช่องผาผลึก",7440,2056,558,[321,805],[rect(143,-88,180,181),rect(-12,-137,160,90)]),
  path("glade",3730,2594,220,514),
  path("south",5390,4320,220,960),
  path("west",30,2270,1204,240),
  path("east",7060,2210,590,220),
];
export const FIELD_SPRITES = Object.fromEntries(pieces.map(piece=>[piece.id,piece]));
export const FIELD_DEFS:Readonly<Record<string,PropDef>> = Object.fromEntries(
  pieces.map(({id,label,worldHeight,colliders})=>[id,{id,label,height:worldHeight,colliders}]),
);
export function fieldProps(base:readonly PropPlacement[]):PropPlacement[] {
  // Keep the two southern border colliders, replacing only their visible ferns.
  return [...base.filter(p=>!removed.has([p.id,p.x,p.y].join(":"))),...pieces.map(({id,x,y})=>({id,x,y}))];
}
