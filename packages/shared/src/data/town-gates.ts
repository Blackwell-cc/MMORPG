import { AMBER_OPEN, CAMP_OPEN, WEST_OPEN } from "./west-access.ts";
import type { MapLayout, MapLink, PropDef, PropPlacement } from "./maps.ts";

export const GATE_IDS = ["meadow-gate", "amber-gate", "camp-gate", "steps-gate"] as const;
export type GateId = typeof GATE_IDS[number];

export const GATE_NAMES: Record<GateId,string> = {
  "meadow-gate": "ทุ่งใบอ่อน", "amber-gate": "ป่ารากอำพัน",
  "camp-gate": "ค่ายกระโจม", "steps-gate": "บันไดป่า",
};

// x,y are the interaction and collision reference, not a top-left pixel.
export const NEW_LINKS: readonly MapLink[] = [
  {id:"amber-gate", label:"ทางไปป่ารากอำพัน", x:7190, y:2010, radius:60, arrive:{x:7080,y:2220}, to:AMBER_OPEN ? "amber-root-01" : null},
  {id:"camp-gate", label:"ทางไปค่ายกระโจม", x:3840, y:4010, radius:60, arrive:{x:3840,y:3770}, to:CAMP_OPEN ? "caravan-camp-01" : null},
  {id:"steps-gate", label:"ทางไปบันไดป่า", x:480, y:1810, radius:60, arrive:{x:730,y:1810}, to:WEST_OPEN ? "forest-stairs-01" : null},
];

function pair(dx:number, dy:number, w:number, h:number) {
  return [-dx,dx].map(x=>({shape:"rect" as const,dx:x,dy,w,h}));
}
function sprite(id:string, file:string, label:string, cell:[number,number], anchor:[number,number],
                worldWidth:number, colliders:PropDef["colliders"]) {
  return {id,file:"gates/"+file+".png",label,cell,anchor,worldWidth,
    worldHeight:worldWidth*cell[1]/cell[0],layer:"depth" as const,colliders};
}
export const ADDITIONS = [
  sprite("amber-gate","east","ซุ้มรากไม้ท้ายตลาด",[776,480],[388,454],702,pair(193,-26,208,94)),
  sprite("camp-gate","south","ด่านเกวียนข้างคอกม้า",[784,440],[392,408],646,pair(229,-24,163,87)),
  sprite("steps-gate","west","บันไดหินนอกกำแพง",[1509,1042],[1470,534],424,[
    // The two posts are on the east (village) end. The landing extends off the west edge.
    {shape:"rect",dx:-45,dy:-43,w:92,h:62},
    {shape:"rect",dx:-32,dy:103,w:82,h:59},
    {shape:"rect",dx:-221,dy:86,w:305,h:62},
    {shape:"rect",dx:-221,dy:-80,w:305,h:57}
  ]),
  sprite("camp-canopy","tent","กระโจมข้างด่าน",[536,448],[268,418],268,[{shape:"rect",dx:0,dy:-31,w:196,h:68}]),
];

// Leave the actual border colliders intact. Clear only canopy blocking the three new entrances.
const omit = new Set(["oak:146:1960","oak:7522:2120","fir:3555:4268","maple:3767:4238","pine:3912:4253","pine:4081:4254","stump:4154:4105"]);
export const keepVillageProp = (p:PropPlacement) => !omit.has(p.id+":"+p.x+":"+p.y);
export const EXTRA_PROPS: readonly PropPlacement[] = [
  // Depth-sort at the back of the stair entrance so a player walking west stays above the treads.
  ...NEW_LINKS.map(({id,x,y})=>id==="steps-gate" ? {id,x:x-82,y:y-32} : {id,x,y}),
  {id:"camp-canopy",x:4110,y:4270},{id:"wagon",x:3415,y:4025,flip:true},
];

export function withVillageGates(base: MapLayout):MapLayout {
  if (base.id !== "town-01" || !base.links?.some(l=>l.id==="meadow-gate")) throw Error("Expected town-01 with meadow-gate");
  if (NEW_LINKS.some(l=>base.links?.some(b=>b.id===l.id))) throw Error("Village gates already present");
  const defs = {...base.defs};
  for (const s of ADDITIONS) {
    defs[s.id] = {id:s.id,label:s.label,colliders:s.colliders,height:Math.round(s.worldHeight)};
  }
  return {...base,defs,props:[...base.props.filter(keepVillageProp),...EXTRA_PROPS],
    links:[...base.links,...NEW_LINKS]};
}
