import type { MapLayout } from "./maps.ts";

// Open only the southern approach. Keep the camp, bridge and optional west road intact.
export function southThunderRoad(tower:MapLayout):MapLayout {
  const x=tower.width/2;
  return {
    ...tower,
    links:[...tower.links!, {id:"thunder-pass",label:"ที่ราบอัสนีบาต",x,y:2420,radius:60,
      arrive:{x,y:2150},to:"thunder-plateau-01"}],
    props:[...tower.props.filter(p=>p.y<2000 || Math.abs(p.x-x)>245),
      {id:"thunder-road",x,y:2495},
      {id:"thunder-post",x:x-182,y:2510},{id:"thunder-post",x:x+182,y:2510}],
    defs:{...tower.defs,
      "thunder-road":{id:"thunder-road",label:"ทางสู่ที่ราบ",height:550,colliders:[]},
      "thunder-post":{id:"thunder-post",label:"เสาทางผ่าน",height:184,
        colliders:[{shape:"circle",dx:0,dy:0,r:30}]},
    }
  };
}
