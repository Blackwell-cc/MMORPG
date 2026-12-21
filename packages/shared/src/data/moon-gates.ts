import type { MapLayout } from "./maps.ts";

// Only change the western approach when the destination is live.
export function westMoonRoad(base: MapLayout): MapLayout {
  const y=1406;
  return {
    ...base,
    links:[...base.links!,{id:"moon-stones",label:"แอ่งจันทร์สะท้อน",x:414,y,radius:60,
      arrive:{x:716,y},to:"moon-mirror-01"}],
    props:[...base.props.filter(p=>p.x>740 || Math.abs(p.y-y)>211),
      {id:"moon-road",x:451,y},
      {id:"moon-post",x:205,y:y-192}, {id:"moon-post",x:205,y:y+290}],
    defs:{...base.defs,
      "moon-road":{id:"moon-road",label:"ทางไปแอ่งจันทร์",height:156,colliders:[]},
      "moon-post":{id:"moon-post",label:"เสาหินหลังคาแดง",height:202,colliders:[{shape:"circle",dx:0,dy:0,r:31}]},
    },
  };
}
