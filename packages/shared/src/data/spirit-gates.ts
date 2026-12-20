import type { MapLayout } from "./maps.ts";

// Only change the existing rim when both matching passages are enabled.
export function spiritRoad(base:MapLayout, side:"south"|"east"):MapLayout {
  const south=side==="south";
  const x=south?base.width/2:7260, y=south?2610:1949;
  const props=base.props.filter(p=>south
    ? p.y<2170 || Math.abs(p.x-x)>300
    : p.x<6780 || Math.abs(p.y-y)>245);
  const post=south?"wreck-wheat":"wreck-lamp";
  const trail=south?"wreck-trail":"wreck-track";
  props.push(south?{id:trail,x:x+48,y:2670}:{id:trail,x:7150,y});
  for(const sign of [-1,1])props.push(south
    ? {id:post,x:x+sign*175,y:y+55,flip:sign===1}
    : {id:post,x:x+54,y:y+sign*215,flip:sign===1});
  return {...base,props,defs:{...base.defs,
    [trail]:{id:trail,label:"ทางสู่สุสาน",height:south?510:125,colliders:[]},
    [post]:{id:post,label:south?"ธงรวงข้าว":"โคมคนงาน",height:203,
      colliders:[{shape:"circle",dx:0,dy:0,r:25}]}
  },links:[...base.links!,{id:south?"wreck-south":"wreck-east",label:"สุสานเรือวิญญาณ",
    x,y,radius:60,arrive:south?{x,y:2340}:{x:6990,y},to:"spirit-wreck-01"}]};
}
