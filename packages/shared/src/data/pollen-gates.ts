import type { MapLayout } from "./maps.ts";

// Reuse the village steps in reverse, directly at the west end of the fork.
// Both the manifest and the approach stay untouched while the switch is off.
export function westStairs(base: MapLayout): MapLayout {
  const id = "pollen-path";
  const step = "village-steps";
  return {
    ...base,
    links: [...base.links!, { id, label: "ทุ่งกระดิ่งเกสร", x: 461, y: 1596,
      radius: 60, arrive: {x: 861, y: 1588}, to: "pollen-bells-01" }],
    props: [...base.props.filter(p => p.id !== "rock-33" && p.id !== "rim-0-5" && !(p.x < 410 && p.y > 1420 && p.y < 1710)),
      {id:"pollen-paving",x:637,y:1578}, {id: step, x: 208, y: 1596, flip: true},
      {id:"pollen-border",x:578,y:1450}, {id:"pollen-border",x:705,y:1760,flip:true}],
    defs: {...base.defs,
      "pollen-paving": {id:"pollen-paving",label:"ทางดิน",height:138,colliders:[]},
      "pollen-border": {id:"pollen-border",label:"ดอกไม้ชายทุ่ง",height:104,colliders:[]},
    },
  };
}
