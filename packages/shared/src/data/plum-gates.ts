import type { MapLayout, PropDef } from "./maps.ts";

// The dirt road already runs beneath the northern edge of Hollowwood here.
// A single optional cut through rimN gives the roots a clear centre aisle.
const axis = 3020;
const arch = {
  id:"plum-roots", file:"../plum-ridge-01/props/roots.webp",
  cell:[589,441], anchor:[295,415], worldHeight:528, worldWidth:528*589/441,
  layer:"depth", shadow:null,
};
export const GROVE_SPRITES = { [arch.id]:arch };

export function openPlumArch(base: MapLayout): MapLayout {
  const rim = base.defs!.rimN!;
  const roots: PropDef = {
    id:arch.id, label:"ซุ้มรากไม้ไปเนินเหมย", height:arch.worldHeight,
    colliders:[-185,185].map(dx=>({shape:"rect",dx,dy:-23,w:178,h:104})),
  };
  const gap = 125;
  const left = axis-gap, right = axis+gap;
  return {
    ...base,
    links:[...base.links!,{id:"plum-pass",label:"เนินเหมยชายสน",x:axis,y:648,radius:60,
      arrive:{x:3160,y:890},to:"plum-ridge-01"}],
    props:[...base.props.filter(p=>p.id==="rimN"||p.y>490||Math.abs(p.x-axis)>293),
      {id:arch.id,x:axis,y:529}],
    defs:{...base.defs,[roots.id]:roots,rimN:{...rim,colliders:[
      {shape:"rect",dx:(left-base.width)/2,dy:0,w:left,h:316},
      {shape:"rect",dx:right/2,dy:0,w:base.width-right,h:316},
    ]}},
  };
}
