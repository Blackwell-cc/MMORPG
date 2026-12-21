import type { MapLayout } from "./maps.ts";

// Reserve the northern shoulder of Frostglass until both rooms are open.
export function shadowRoad(base: MapLayout): MapLayout {
  const x = Math.round(base.width * 864 / 1672), y = 270;
  const props = base.props.filter(p => p.y > 1470 || Math.abs(p.x - x) > 320);
  return {
    ...base,
    props: [...props, {id: "shadow-track", x, y: 720},
      {id: "shadow-lamp", x: x - 205, y: y + 25},
      {id: "shadow-lamp", x: x + 205, y: y + 25}],
    defs: {...base.defs,
      "shadow-track": {id:"shadow-track", label:"ทางศาลาม่านเงา", height:1470, colliders:[]},
      "shadow-lamp": {id:"shadow-lamp", label:"โคมชายแอ่งเกลือ", height:291, colliders:[{shape:"circle",dx:0,dy:0,r:30}]}
    },
    links: [...base.links!, {id:"shadow-north", label:"ศาลาม่านเงา", x, y, radius:60,
      arrive:{x,y:y+320},to:"shadowveil-pavilion-01"}],
  };
}
