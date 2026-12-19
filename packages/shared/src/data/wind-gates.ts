import type { MapLayout } from "./maps.ts";

// The west path leaves the forest horizontally. Never cut the entire west rim.
const axis = 2090;
const gap = 115;
export const WIND_GATE_SPRITES = {
  "wind-paving": {id:"wind-paving", file:"../v64/gates/path-west.webp", cell:[1204,240],
    anchor:[602,120], worldHeight:180, worldWidth:1150, layer:"water"},
  "wind-post": {id:"wind-post", file:"../wind-rise-01/props/post.webp", cell:[455,514],
    anchor:[150,463], worldHeight:355, worldWidth:355*455/514, layer:"depth", shadow:[113,25]},
};

export function westLamps(base: MapLayout): MapLayout {
  const rim = base.defs!.rimW!;
  const top = axis-gap, bottom = axis+gap;
  return {
    ...base,
    links:[...base.links!,{id:"wind-lamps",label:"เนินรวงลม",x:555,y:axis,radius:60,
      arrive:{x:840,y:axis},to:"wind-rise-01"}],
    props:[...base.props.filter(p=>p.id==="rimW" || p.x>800 || p.y<axis-205 || p.y>axis+376),
      {id:"wind-paving",x:274,y:axis},
      {id:"wind-post",x:434,y:axis-218,flip:true}, {id:"wind-post",x:434,y:axis+386,flip:true}],
    defs:{...base.defs,
      "wind-paving":{id:"wind-paving",label:"ทางผ่านเนิน",height:180,colliders:[]},
      "wind-post":{id:"wind-post",label:"เสาโคมคู่",height:355,colliders:[{shape:"circle",dx:0,dy:0,r:35}]},
      rimW:{...rim,colliders:[
        {shape:"rect",dx:0,dy:(top-base.height)/2,w:366,h:top},
        {shape:"rect",dx:0,dy:bottom/2,w:366,h:base.height-bottom},
      ]}},
  };
}
